import networkx as nx
from typing import Dict, List, Tuple
from models.schemas import Finding, FindingCategory, FindingSeverity, GraphNode, LayerType, EdgeType

class TestAnalyzer:
    """Analyzes test coverage intelligence, maps tests to target modules, and identifies uncovered areas."""

    @classmethod
    def analyze_test_health(
        cls,
        g: nx.DiGraph,
        all_nodes: List[GraphNode]
    ) -> Tuple[List[Finding], int]:
        findings: List[Finding] = []
        finding_id_seq = 1

        # Coverage is judged per file: a test that reaches a class also covers its methods
        tested_files = set()
        for test in (n for n in all_nodes if n.layer == LayerType.TEST and n.id in g):
            for target in g.neighbors(test.id):
                tested_files.add(g.nodes[target].get("file_path"))

        def by_file(layer: LayerType) -> Dict[str, GraphNode]:
            files: Dict[str, GraphNode] = {}
            for n in all_nodes:
                if n.layer == layer:
                    files.setdefault(n.file_path, n)
            return files

        services = by_file(LayerType.SERVICE)
        controllers = by_file(LayerType.API)

        for path, s in services.items():
            if path in tested_files:
                continue
            members = {n.id for n in all_nodes if n.file_path == path}
            callers = {p for m in members if m in g for p in g.predecessors(m)} - members
            findings.append(Finding(
                id=f"TEST-{finding_id_seq:04d}",
                category=FindingCategory.TESTING,
                severity=FindingSeverity.HIGH if len(callers) > 3 else FindingSeverity.MEDIUM,
                title=f"Missing Unit/Integration Tests for `{s.label}`",
                file_path=path,
                line_number=s.line_number,
                evidence=f"`{path}` has {len(callers)} dependent callers but no test reaches it.",
                explanation="Modifications to untested core services propagate regressions directly to runtime users.",
                remediation="Create a unit test suite for this file, mocking its repository and network dependencies."
            ))
            finding_id_seq += 1

        # Calculate test score (0-100)
        critical_files = set(services) | set(controllers)
        if not critical_files:
            test_score = 80
        else:
            test_score = int(max(20, 100 * len(critical_files & tested_files) / len(critical_files)))

        return findings, test_score
