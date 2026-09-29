import os
import re
from typing import List
from models.schemas import Finding, FindingCategory, FindingSeverity

class PerformanceAnalyzer:
    """Detects performance anti-patterns including N+1 database queries and unpaginated collections."""

    @classmethod
    def analyze(cls, project_root: str) -> List[Finding]:
        findings: List[Finding] = []
        finding_id_seq = 1

        for root, dirs, files in os.walk(project_root):
            dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv"}]

            for file in files:
                if not any(file.endswith(ext) for ext in [".java", ".py", ".js", ".ts"]):
                    continue

                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, project_root)

                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        lines = f.readlines()
                except Exception:
                    continue

                # 1. Detect N+1 Query Patterns (DB calls inside loops)
                inside_loop = False
                loop_start_line = 0

                for idx, line in enumerate(lines):
                    l_str = line.strip()
                    if l_str.startswith("//") or l_str.startswith("#"):
                        continue

                    if re.search(r'\b(?:for|while|forEach)\s*\(', l_str):
                        inside_loop = True
                        loop_start_line = idx + 1
                    elif "}" in l_str and inside_loop:
                        inside_loop = False

                    if inside_loop:
                        # Check for database repository or finder calls inside loop
                        if re.search(r'\b(?:findById|findBy|getOne|repository\.find|db\.query|session\.get)\s*\(', l_str):
                            findings.append(Finding(
                                id=f"PERF-{finding_id_seq:04d}",
                                category=FindingCategory.PERFORMANCE,
                                severity=FindingSeverity.HIGH,
                                title="Potential N+1 Database Query Anti-Pattern",
                                file_path=rel_path,
                                line_number=idx + 1,
                                evidence=f"Database query `{l_str[:60]}` invoked inside loop initiated at line {loop_start_line}.",
                                explanation="Invoking individual queries inside a loop results in N+1 network roundtrips, causing severe database latency under load.",
                                remediation="Batch fetch required entities using `findAllById()` or an eager JOIN FETCH query."
                            ))
                            finding_id_seq += 1
                            inside_loop = False # reset after reporting

                # 2. Detect Unpaginated findAll in REST Controllers
                if "controller" in rel_path.lower() or "api" in rel_path.lower():
                    for idx, line in enumerate(lines):
                        if re.search(r'public\s+List<.*>\s+getAll|findAll\(\)', line):
                            findings.append(Finding(
                                id=f"PERF-{finding_id_seq:04d}",
                                category=FindingCategory.PERFORMANCE,
                                severity=FindingSeverity.MEDIUM,
                                title="Unbounded / Unpaginated Query in API Controller",
                                file_path=rel_path,
                                line_number=idx + 1,
                                evidence=f"Method returns unbounded collection: `{line.strip()[:70]}`",
                                explanation="Returning unpaginated database collections can exhaust server memory and cause high payload serialization overhead.",
                                remediation="Use Spring `Pageable` / `Page<T>` or cursor pagination."
                            ))
                            finding_id_seq += 1

        return findings
