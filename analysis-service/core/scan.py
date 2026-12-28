import datetime
import os
from dataclasses import dataclass
from typing import Dict

import networkx as nx

from analyzers.performance_analyzer import PerformanceAnalyzer
from analyzers.quality_analyzer import QualityAnalyzer
from analyzers.security_analyzer import SecurityAnalyzer
from analyzers.test_analyzer import TestAnalyzer
from graph.graph_builder import GraphBuilder
from models.schemas import EngineeringHealth, FindingSeverity, GraphNode, ProjectAnalysisResponse
from parsers.language_detector import LanguageDetector


@dataclass
class Scan:
    """One analyzed copy of a codebase: its files, graph and report."""
    path: str
    name: str
    graph: nx.DiGraph
    nodes: Dict[str, GraphNode]
    report: ProjectAnalysisResponse

    def read(self, rel_path: str) -> str:
        """Text of a project file. Raises FileNotFoundError for anything outside the project."""
        root = os.path.realpath(self.path)
        full = os.path.realpath(os.path.join(root, rel_path))
        if os.path.commonpath([root, full]) != root or not os.path.isfile(full):
            raise FileNotFoundError(rel_path)
        with open(full, "r", encoding="utf-8", errors="replace") as f:
            return f.read()


def scan_project(project_path: str, project_id: str, name: str = "") -> Scan:
    """Parses a folder, builds its dependency graph and runs every static analyzer."""
    # 1. Detect Technologies & Languages
    tech_info = LanguageDetector.detect(project_path)

    # 2. Build Dependency Graph
    g, nodes, edges = GraphBuilder().build_graph(project_path)

    node_dict = {n.id: n for n in nodes}

    # 3. Run Static Analyzers
    quality_findings = QualityAnalyzer.analyze(project_path)
    security_findings = SecurityAnalyzer.analyze(project_path)
    perf_findings = PerformanceAnalyzer.analyze(project_path)
    test_findings, test_score = TestAnalyzer.analyze_test_health(g, nodes)

    all_findings = quality_findings + security_findings + perf_findings + test_findings

    # 4. Count findings by severity & category
    findings_count = {
        "total": len(all_findings),
        "critical": len([f for f in all_findings if f.severity == FindingSeverity.CRITICAL]),
        "high": len([f for f in all_findings if f.severity == FindingSeverity.HIGH]),
        "medium": len([f for f in all_findings if f.severity == FindingSeverity.MEDIUM]),
        "low": len([f for f in all_findings if f.severity == FindingSeverity.LOW]),
        "security": len(security_findings),
        "quality": len(quality_findings),
        "performance": len(perf_findings),
        "testing": len(test_findings)
    }

    # 5. Compute Rule-Based Engineering Health Scores
    sec_penalty = findings_count["critical"] * 25 + findings_count["high"] * 10 + findings_count["medium"] * 3
    security_score = max(20, min(100, 100 - sec_penalty))

    qual_penalty = len(quality_findings) * 5
    quality_score = max(25, min(100, 100 - qual_penalty))

    perf_penalty = len(perf_findings) * 8
    perf_score = max(30, min(100, 100 - perf_penalty))

    # Architecture score based on circular dependencies & average coupling
    # Groups of mutually dependent components. Enumerating every simple cycle is exponential.
    cycles = [c for c in nx.strongly_connected_components(g) if len(c) > 1]
    arch_penalty = len(cycles) * 15
    arch_score = max(35, min(100, 95 - arch_penalty))

    maintainability = int((quality_score * 0.4) + (arch_score * 0.3) + (test_score * 0.3))
    overall_health = int((security_score * 0.25) + (arch_score * 0.2) + (quality_score * 0.2) + (test_score * 0.2) + (perf_score * 0.15))

    health = EngineeringHealth(
        overall_score=overall_health,
        architecture=arch_score,
        code_quality=quality_score,
        security=security_score,
        testing=test_score,
        performance=perf_score,
        maintainability=maintainability,
        findings_count=findings_count,
        summary=f"Analysis of {len(nodes)} components across {tech_info['total_files']} files. Engineering health is {overall_health}/100 with {findings_count['critical']} critical security vectors and {findings_count['high']} high-priority items."
    )

    response = ProjectAnalysisResponse(
        project_id=project_id,
        detected_technologies=tech_info["detected_technologies"],
        primary_language=tech_info["primary_language"],
        frameworks=tech_info["frameworks"],
        total_files=tech_info["total_files"],
        total_components=len(nodes),
        total_dependencies=len(edges),
        nodes=nodes,
        edges=edges,
        findings=all_findings,
        health=health,
        timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    )
    return Scan(path=project_path, name=name or project_id, graph=g, nodes=node_dict, report=response)
