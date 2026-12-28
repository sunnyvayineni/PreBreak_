import re
from typing import Dict, List, Optional

import networkx as nx

from impact.impact_engine import ImpactEngine
from models.schemas import AIExplanationResponse, Finding, GraphNode, ProjectAnalysisResponse

HOW_TO = """### How to use PreBreak

1. **Import a project** in the Projects Hub: upload a ZIP or paste a public GitHub URL.
2. **Read the Overview** for health scores and priority findings.
3. **Open Change Impact**, pick the class, endpoint or component you plan to edit, and see what depends on it.
4. **Explore the Architecture Map** to follow callers and dependencies.
5. **Work through Findings** for secrets, N+1 queries and test gaps.
6. **Ask here** about a component by name, e.g. "What breaks if I change `{example}`?" """

ABOUT = """### I'm PreBreak AI Co-Pilot

I answer one question: **if I change this component, what else could break?** My answers come from the dependency graph and findings of **{name}**. Name a component, or ask about security, performance, testing or code quality."""

TOPICS = {
    "PERFORMANCE": ("n+1", "performance", "slow", "query", "latency"),
    "SECURITY": ("security", "secret", "vulnerab", "injection", "credential", "leak"),
    "TESTING": ("test", "coverage"),
    "QUALITY": ("quality", "smell", "complex", "refactor", "maintain"),
}


def _bullets(items: List[str], empty: str = "- None found", limit: int = 8) -> str:
    lines = [f"- {i}" for i in items[:limit]]
    if len(items) > limit:
        lines.append(f"- …and {len(items) - limit} more")
    return "\n".join(lines) or empty


class GroundedAssistant:
    """Builds answers only from what static analysis found in one project."""

    def __init__(self, name: str, analysis: ProjectAnalysisResponse, graph: nx.DiGraph, nodes: Dict[str, GraphNode]):
        self.name, self.analysis, self.graph, self.nodes = name, analysis, graph, nodes

    def answer(self, prompt: str, selected_id: Optional[str] = None) -> AIExplanationResponse:
        text = prompt.lower()
        if re.search(r"how (to|do i|does (it|this|prebreak)) (work|use)|how it works|steps to use", text):
            return self._reply(HOW_TO.replace("{example}", self._example()))
        if re.search(r"who are you|about (yo)?u\b|what (is|can) (prebreak|you)|^help( me)?\W*$", text):
            return self._reply(ABOUT.replace("{name}", self.name))

        component = self._mentioned(prompt)
        topics = [c for c, words in TOPICS.items() if any(w in text for w in words)]
        if topics and not re.search(r"\b(break|change|modify|impact|edit|delete|remove|rename)\w*", text):
            return self._findings(topics, component)
        component = component or self.nodes.get(selected_id or "")
        return self._impact(component) if component else self._overview()

    def _reply(self, body: str, evidence: Optional[List[str]] = None, actions: Optional[List[str]] = None):
        a = self.analysis
        return AIExplanationResponse(
            response=body,
            grounded_evidence=evidence or [f"{self.name}: {a.total_components} components and {a.total_dependencies} dependencies in {a.total_files} files"],
            suggested_actions=actions or [f"What breaks if I change {self._example()}?", "Show security findings", "Show performance findings"])

    def _example(self) -> str:
        """The most depended-on class or component."""
        candidates = [n for n in self.nodes.values() if n.id.startswith(("class:", "func:")) and n.layer.value != "TEST"]
        best = max(candidates or self.nodes.values(), key=lambda n: self.graph.in_degree(n.id), default=None)
        return self._name(best) if best else "a component"

    @staticmethod
    def _name(node: GraphNode) -> str:
        return node.label.strip("</> ").replace("()", "")

    def _mentioned(self, prompt: str) -> Optional[GraphNode]:
        words = set(re.findall(r"[\w$]+", prompt))
        lowered = {w.lower() for w in words}
        hits = [n for n in self.nodes.values() if self._name(n) in words
                or (len(self._name(n)) > 5 and self._name(n).lower() in lowered)
                or (n.details.get("endpoint_path") and len(n.details["endpoint_path"]) > 1 and n.details["endpoint_path"] in prompt)]
        # Prefer the longest name, then classes over their methods
        return max(hits, key=lambda n: (len(self._name(n)), n.id.startswith("class:")), default=None)

    def _impact(self, node: GraphNode) -> AIExplanationResponse:
        r = ImpactEngine.analyze_impact(self.graph, self.nodes, node.id)
        show = lambda ns: [f"`{n.label}` ({n.file_path})" for n in ns]
        body = (
            f"### Changing `{node.label}`\n\n"
            f"**Risk: {r.risk_level.value} ({r.risk_score}/100)**\n\n"
            f"**Depends on it directly**\n{_bullets(show(r.direct_dependents))}\n\n"
            f"**Reached indirectly**\n{_bullets(show(r.indirect_dependents))}\n\n"
            f"**API endpoints affected**\n{_bullets(show(r.affected_apis))}\n\n"
            f"**Tests to re-run**\n{_bullets(show(r.affected_tests), '- None. No test reaches this component.')}\n\n"
            f"**Before you change it**\n{_bullets(r.refactoring_recommendations)}")
        return self._reply(body, [f"{node.label}: {node.file_path}:{node.line_number}"] + r.risk_evidence,
                           ["Show testing findings", "Show security findings"])

    def _findings(self, topics: List[str], component: Optional[GraphNode]) -> AIExplanationResponse:
        found: List[Finding] = [f for f in self.analysis.findings if f.category.value in topics
                                and (component is None or f.file_path == component.file_path)]
        rank = ["CRITICAL", "HIGH", "MEDIUM", "LOW"]
        found.sort(key=lambda f: rank.index(f.severity.value))
        label = " and ".join(t.lower() for t in topics)
        where = f"`{component.label}`" if component else self.name
        if not found:
            return self._reply(f"### No {label} findings in {where}\n\nThe static rules matched nothing here. That is not proof there are no problems.")
        body = f"### {len(found)} {label} finding{'s' if len(found) != 1 else ''} in {where}\n\n" + "\n\n".join(
            f"**[{f.severity.value}] {f.title}**\n- Where: `{f.file_path}:{f.line_number}`\n- Why: {f.explanation}\n- Fix: {f.remediation}"
            for f in found[:6])
        return self._reply(body, [f"{f.id}: {f.file_path}:{f.line_number}" for f in found[:6]])

    def _overview(self) -> AIExplanationResponse:
        a = self.analysis
        top = sorted((n for n in self.nodes.values() if n.layer.value != "TEST"),
                     key=lambda n: -self.graph.in_degree(n.id))[:5]
        return self._reply(
            f"### {self.name}\n\n{a.health.summary}\n\n"
            f"**Technologies:** {', '.join(a.detected_technologies) or a.primary_language}\n\n"
            f"**Most depended-on components**\n"
            + _bullets([f"`{n.label}`: {self.graph.in_degree(n.id)} dependents" for n in top])
            + "\n\nI couldn't match your question to a specific component. Mention one by name for its change impact.")
