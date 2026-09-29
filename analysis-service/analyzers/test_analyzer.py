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

        services = [n for n in all_nodes if n.layer == LayerType.SERVICE]
        controllers = [n for n in all_nodes if n.layer == LayerType.API]
        tests = [n for n in all_nodes if n.layer == LayerType.TEST]

        tested_components = set()
        for test in tests:
            if test.id in g:
                for target in g.neighbors(test.id):
                    tested_components.add(target)

        # Check uncovered critical business services
        uncovered_services = [s for s in services if s.id not in tested_components]

        for s in uncovered_services:
            findings.append(Finding(
                id=f"TEST-{finding_id_seq:04d}",
                category=FindingCategory.TESTING,
                severity=FindingSeverity.HIGH if len(list(g.predecessors(s.id))) > 3 else FindingSeverity.MEDIUM,
                title=f"Missing Unit/Integration Tests for `{s.label}`",
                file_path=s.file_path,
                line_number=s.line_number,
                evidence=f"Service `{s.label}` has {len(list(g.predecessors(s.id)))} dependent callers but 0 associated test suites.",
                explanation="Modifications to untested core services propagate regressions directly to runtime users.",
                remediation=f"Create a unit test suite (e.g. `{s.label}Test`) mocking repository dependencies."
            ))
            finding_id_seq += 1

        # Calculate test score (0-100)
        total_critical = len(services) + len(controllers)
        if total_critical == 0:
            test_score = 80
        else:
            covered_ratio = len(tested_components) / max(total_critical, 1)
            test_score = int(min(100, max(20, covered_ratio * 100)))

        return findings, test_score
