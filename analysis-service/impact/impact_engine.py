import networkx as nx
from typing import Dict, List, Optional
from models.schemas import (
    GraphNode,
    ImpactAnalysisResult,
    LayerType,
    NodeType,
    RiskLevel
)
from graph.traversal import GraphTraversal
from analyzers.risk_engine import RiskEngine

class ImpactEngine:
    """Core Change Impact Analysis Engine computing blast radius and cascading effects."""

    @classmethod
    def analyze_impact(
        cls,
        g: nx.DiGraph,
        all_nodes: Dict[str, GraphNode],
        target_component_id: str,
        max_depth: int = 5
    ) -> ImpactAnalysisResult:
        # Find matched node - Exact match first
        target_node = all_nodes.get(target_component_id)
        
        # Clean potential prefix like 'service:OrderService' or 'class:OrderService'
        clean_target = target_component_id.split(":")[-1].strip() if ":" in target_component_id else target_component_id.strip()

        if not target_node:
            # 1. Exact label match or ID suffix match
            for nid, node in all_nodes.items():
                if (
                    node.label.strip() == clean_target or
                    node.label.replace("()", "").strip() == clean_target or
                    nid.endswith(f"#{clean_target}") or
                    nid == target_component_id
                ):
                    target_node = node
                    target_component_id = nid
                    break

        if not target_node:
            # 2. Fuzzy match by prefix/suffix
            for nid, node in all_nodes.items():
                if (
                    clean_target.lower() in node.label.lower() or
                    clean_target.lower() in node.file_path.lower() or
                    clean_target.lower() in nid.lower()
                ):
                    target_node = node
                    target_component_id = nid
                    break

        if not target_node:
            raise ValueError(f"Component '{target_component_id}' not found in codebase graph.")

        # 1. Compute direct and indirect dependents
        direct_ids, indirect_ids, chains = GraphTraversal.get_dependents(g, target_component_id, max_depth=max_depth)

        direct_nodes = [all_nodes[nid] for nid in direct_ids if nid in all_nodes]
        indirect_nodes = [all_nodes[nid] for nid in indirect_ids if nid in all_nodes]
        all_affected_nodes = [target_node] + direct_nodes + indirect_nodes

        # 2. Extract categorized impacts
        affected_apis = [n for n in all_affected_nodes if n.node_type == NodeType.API_ENDPOINT]
        affected_db = [n for n in all_affected_nodes if n.layer in [LayerType.MODEL, LayerType.DATABASE] or n.node_type == NodeType.DB_ENTITY]
        affected_frontend = [n for n in all_affected_nodes if n.layer == LayerType.FRONTEND or n.node_type == NodeType.FRONTEND_COMPONENT]
        affected_tests = [n for n in all_affected_nodes if n.layer == LayerType.TEST or n.node_type == NodeType.TEST_CASE]

        # 3. Unique affected files
        affected_files = sorted(list(set(n.file_path for n in all_affected_nodes)))

        # 4. Compute Max Depth reached in chains
        reached_depth = max([len(c) for c in chains], default=1)

        # 5. Calculate Deterministic Risk Score & Evidence
        risk_level, risk_score, risk_evidence = RiskEngine.calculate_risk(
            target_node=target_node,
            direct_dependents=direct_nodes,
            indirect_dependents=indirect_nodes,
            affected_apis=affected_apis,
            affected_tests=affected_tests,
            max_depth=reached_depth
        )

        # 6. Generate Actionable Refactoring & Testing Recommendations
        recommendations: List[str] = []
        if affected_apis:
            recommendations.append(f"Ensure backward compatibility for {len(affected_apis)} exposed API endpoints or bump API minor version.")
        if affected_tests:
            recommendations.append(f"Re-run and verify the {len(affected_tests)} directly mapped test suites before committing changes.")
        else:
            recommendations.append("Author new unit/integration tests for this module to close the detected test coverage gap.")
        if len(direct_nodes) > 5:
            recommendations.append("Consider applying Interface Segregation or Facade pattern to reduce the high fan-in coupling.")

        # Blast radius score (0-100)
        blast_radius = min(100, int((len(all_affected_nodes) / max(len(all_nodes), 1)) * 100) + risk_score // 2)

        return ImpactAnalysisResult(
            target_component=target_node,
            risk_level=risk_level,
            risk_score=risk_score,
            risk_evidence=risk_evidence,
            direct_dependents=direct_nodes,
            indirect_dependents=indirect_nodes,
            affected_files=affected_files,
            affected_apis=affected_apis,
            affected_database_entities=affected_db,
            affected_frontend_components=affected_frontend,
            affected_tests=affected_tests,
            dependency_chain=chains[:10], # Top 10 chains
            blast_radius_score=blast_radius,
            refactoring_recommendations=recommendations
        )
