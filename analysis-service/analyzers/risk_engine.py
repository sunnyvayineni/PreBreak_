from typing import List, Tuple, Dict
from models.schemas import RiskLevel, GraphNode, LayerType, NodeType

class RiskEngine:
    """Calculates deterministic risk scores based on concrete graph metrics and structural evidence."""

    @classmethod
    def calculate_risk(
        cls,
        target_node: GraphNode,
        direct_dependents: List[GraphNode],
        indirect_dependents: List[GraphNode],
        affected_apis: List[GraphNode],
        affected_tests: List[GraphNode],
        max_depth: int
    ) -> Tuple[RiskLevel, int, List[str]]:
        evidence: List[str] = []
        score = 10 # Base score

        total_deps = len(direct_dependents) + len(indirect_dependents)

        # 1. Dependency Volume Factor
        if len(direct_dependents) > 10:
            score += 35
            evidence.append(f"High direct coupling: {len(direct_dependents)} components directly depend on this component.")
        elif len(direct_dependents) > 4:
            score += 20
            evidence.append(f"Moderate direct coupling: {len(direct_dependents)} components directly depend on this component.")
        elif len(direct_dependents) > 0:
            score += 10
            evidence.append(f"{len(direct_dependents)} direct dependent components identified.")
        else:
            evidence.append("Isolated component with zero detected incoming dependencies.")

        # 2. Transitive Ripple Factor
        if len(indirect_dependents) > 15:
            score += 25
            evidence.append(f"Severe transitive ripple: {len(indirect_dependents)} indirect components are affected across the dependency graph.")
        elif len(indirect_dependents) > 5:
            score += 15
            evidence.append(f"Noticeable downstream ripple: {len(indirect_dependents)} indirect downstream components.")

        # 3. Public API Exposure Factor
        if len(affected_apis) > 0:
            score += 25
            evidence.append(f"API Surface Exposure: Changes here directly impact {len(affected_apis)} exposed REST/API endpoints.")

        # 4. Critical Layer Factor (Model / Database / Core Service)
        if target_node.layer in [LayerType.MODEL, LayerType.DATABASE]:
            score += 20
            evidence.append("Database / Data Model entity modification carries cross-table schema risk.")
        elif target_node.layer == LayerType.SERVICE:
            score += 15
            evidence.append("Core business logic tier change may affect multi-layer transaction guarantees.")

        # 5. Test Safety Ratio Factor
        if total_deps > 2 and len(affected_tests) == 0:
            score += 20
            evidence.append("Zero covering unit or integration tests detected for this dependency branch (CRITICAL SAFETY GAP).")
        elif len(affected_tests) > 0:
            test_coverage_ratio = len(affected_tests) / max(total_deps, 1)
            if test_coverage_ratio < 0.3:
                score += 10
                evidence.append(f"Low test coverage: Only {len(affected_tests)} tests safeguard {total_deps} dependent components.")
            else:
                score -= 10
                evidence.append(f"Protected by {len(affected_tests)} automated test suites.")

        # 6. Depth Multiplier
        if max_depth >= 4:
            score += 15
            evidence.append(f"Deep architectural propagation depth: Reaches {max_depth} cascading layers.")

        # Clamp score to [5, 100]
        final_score = max(5, min(100, score))

        if final_score >= 75:
            level = RiskLevel.CRITICAL
        elif final_score >= 50:
            level = RiskLevel.HIGH
        elif final_score >= 25:
            level = RiskLevel.MEDIUM
        else:
            level = RiskLevel.LOW

        return level, final_score, evidence
