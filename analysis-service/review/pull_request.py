"""Reviews a change: which components it touches, what they can break, and what it adds."""
import os
import shutil
import tempfile
from collections import Counter
from typing import Dict, List, Optional

from core.scan import Scan, scan_project
from impact.impact_engine import ImpactEngine
from models.schemas import ChangedFile, GraphNode, ReviewResult
from review.contracts import broken_references, compare_contracts
from review.diff import FileDiff, apply_diff, parse_diff


class DiffDoesNotMatch(ValueError):
    pass


def _touched(scan: Scan, diff: FileDiff) -> List[GraphNode]:
    """The innermost components that contain a changed line."""
    if not diff.old_path:
        return []
    members = [n for n in scan.nodes.values() if n.file_path == diff.old_path]
    if diff.status == "deleted":
        return [n for n in members if n.id.startswith(("class:", "func:", "file:"))]
    found: Dict[str, GraphNode] = {}
    for line in diff.changed_old_lines():
        around = [n for n in members if (n.line_number or 1) <= line <= (n.end_line_number or 0) and not n.id.startswith("file:")]
        if around:
            node = min(around, key=lambda n: n.end_line_number - n.line_number)
            found[node.id] = node
    if not found and diff.hunks:
        found = {n.id: n for n in members if n.id.startswith("file:")}
    return list(found.values())


def _new_findings(old: Scan, new: Scan):
    key = lambda f: (f.title, f.file_path)
    before = Counter(key(f) for f in old.report.findings)
    added = []
    for f in new.report.findings:
        if before[key(f)] > 0:
            before[key(f)] -= 1
        else:
            added.append(f)
    return added


def _patched_copy(scan: Scan, diffs: List[FileDiff], target: str) -> List[str]:
    """Copies the project and applies the diff to it. Returns the files it did not fit."""
    ignore = shutil.ignore_patterns(".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv")
    shutil.copytree(scan.path, target, dirs_exist_ok=True, ignore=ignore)
    root = os.path.realpath(target)
    skipped = []
    for d in diffs:
        paths = [os.path.realpath(os.path.join(root, p)) for p in (d.old_path, d.new_path) if p]
        if any(os.path.commonpath([root, p]) != root for p in paths):
            raise DiffDoesNotMatch(f"The diff contains an unsafe path: {d.path}")
        text = ""
        if d.old_path:
            try:
                text = scan.read(d.old_path)
            except FileNotFoundError:
                skipped.append(d.path)
                continue
        result = apply_diff(text, d)
        if result is None:
            skipped.append(d.path)
            continue
        if d.old_path and d.old_path != d.new_path:
            os.remove(os.path.join(root, d.old_path))
        if d.new_path:
            full = os.path.join(root, d.new_path)
            os.makedirs(os.path.dirname(full), exist_ok=True)
            with open(full, "w", encoding="utf-8") as f:
                f.write(result)
    return skipped


def review_diff(scan: Scan, text: str) -> ReviewResult:
    diffs = parse_diff(text)
    if not diffs:
        raise DiffDoesNotMatch("No changes found. Paste the output of `git diff` or a pull request's .diff file.")
    existing = [d for d in diffs if d.old_path]
    if existing and not any(os.path.isfile(os.path.join(scan.path, d.old_path)) for d in existing):
        raise DiffDoesNotMatch("None of the changed files exist in this project. Is the right project open, and is it up to date?")
    with tempfile.TemporaryDirectory() as tmp:
        skipped = _patched_copy(scan, diffs, tmp)
        return review_change(scan, scan_project(tmp, scan.report.project_id, scan.name), diffs, skipped)


def review_change(old: Scan, new: Scan, diffs: List[FileDiff], skipped: Optional[List[str]] = None, max_depth: int = 5) -> ReviewResult:
    """Compares two scans of the same project. `diffs` says which lines separate them."""
    changed = {n.id: n for d in diffs for n in _touched(old, d)}
    affected: Dict[str, GraphNode] = {}
    apis, tests, frontend = {}, {}, {}
    risk, evidence = 0, []
    for node in changed.values():
        if node.layer.value == "TEST":
            tests[node.id] = node
            continue
        impact = ImpactEngine.analyze_impact(old.graph, old.nodes, node.id, max_depth)
        for bucket, found in ((apis, impact.affected_apis), (tests, impact.affected_tests), (frontend, impact.affected_frontend_components),
                              (affected, impact.direct_dependents + impact.indirect_dependents)):
            bucket.update({n.id: n for n in found if n.id not in changed or bucket is not affected})
        if impact.risk_score > risk:
            risk = impact.risk_score
            evidence = [f"Riskiest change: `{node.label}` ({impact.risk_score}/100)"] + impact.risk_evidence

    contracts = [c for c in compare_contracts(old, new) if c.status != "UNCHANGED"]
    breaking = [f"{c.method} {c.path}: {x.message}" for c in contracts for x in c.changes if x.breaking]
    breaking += [c.message for c in broken_references(old, new)]
    findings = _new_findings(old, new)
    serious = [f for f in findings if f.severity.value in ("CRITICAL", "HIGH")]

    code_changed = any(n.layer.value != "TEST" for n in changed.values())
    reasons = []
    if breaking:
        reasons.append(f"{len(breaking)} breaking change{'s' if len(breaking) != 1 else ''}")
    if any(f.severity.value == "CRITICAL" for f in findings):
        reasons.append("introduces a critical finding")
    verdict = "BLOCK" if reasons else "PASS"
    if verdict == "PASS":
        if serious:
            reasons.append(f"introduces {len(serious)} high-severity finding{'s' if len(serious) != 1 else ''}")
        if code_changed and not tests:
            reasons.append("no test reaches the changed code")
        if risk >= 75:
            reasons.append("many parts of the codebase depend on the changed code")
        if skipped:
            reasons.append(f"{len(skipped)} file{'s' if len(skipped) != 1 else ''} could not be compared")
        verdict = "REVIEW" if reasons else "PASS"

    return ReviewResult(
        verdict=verdict, reasons=reasons or ["No breaking changes found, and tests cover the changed code" if code_changed else "No code with dependents was changed"],
        risk_score=100 if breaking and risk > 90 else risk, risk_evidence=evidence,
        changed_files=[ChangedFile(path=d.path, status=d.status, additions=d.count("+"), deletions=d.count("-")) for d in diffs],
        changed_components=list(changed.values()), affected_components=list(affected.values()),
        affected_apis=list(apis.values()), affected_frontend_components=list(frontend.values()), affected_tests=list(tests.values()),
        breaking_changes=breaking, contract_changes=contracts, new_findings=findings, skipped_files=skipped or [])


def to_markdown(r: ReviewResult) -> str:
    """The review as a pull request comment."""
    icon = {"BLOCK": "🔴 Breaking changes", "REVIEW": "🟡 Needs review", "PASS": "🟢 Looks safe"}[r.verdict]
    out = ["## BugBefore: " + icon, "", f"**Impact risk {r.risk_score}/100**: " + "; ".join(r.reasons) + ".", ""]

    def section(title: str, items: List[str], limit: int = 10):
        if items:
            out.extend([f"### {title}", ""] + [f"- {i}" for i in items[:limit]])
            if len(items) > limit:
                out.append(f"- and {len(items) - limit} more")
            out.append("")

    where = lambda n: f"`{n.label}` ({n.file_path})"
    section("Breaking changes", r.breaking_changes)
    section("New findings", [f"**{f.severity.value}** {f.title}: `{f.file_path}:{f.line_number}`" for f in r.new_findings])
    section("Endpoints affected", [where(n) for n in r.affected_apis])
    section("Screens affected", [where(n) for n in r.affected_frontend_components])
    section("Tests to run", [where(n) for n in r.affected_tests])
    section("Changed components", [where(n) for n in r.changed_components])
    section("Files that could not be compared", [f"`{p}`" for p in r.skipped_files])
    return "\n".join(out).rstrip() + "\n"
