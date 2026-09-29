import networkx as nx
from typing import Dict, List, Set, Tuple
from models.schemas import GraphNode, NodeType, LayerType

class GraphTraversal:
    """Cycle-safe graph traversal for change impact analysis and architectural metrics."""

    @staticmethod
    def get_reverse_graph(g: nx.DiGraph) -> nx.DiGraph:
        """Returns the reversed graph so traversal follows impact propagation (from callee to caller)."""
        return g.reverse(copy=True)

    @classmethod
    def get_dependents(cls, g: nx.DiGraph, target_node_id: str, max_depth: int = 5) -> Tuple[List[str], List[str], List[List[str]]]:
        """
        Computes direct dependents, indirect dependents, and traversal chains for a target component.
        Uses BFS over the reversed graph to prevent infinite loops on cycles.
        """
        rev_g = cls.get_reverse_graph(g)
        if target_node_id not in rev_g:
            return [], [], []

        direct_dependents: List[str] = list(rev_g.neighbors(target_node_id))
        indirect_dependents: Set[str] = set()
        chains: List[List[str]] = []

        # BFS with depth tracking
        visited: Set[str] = {target_node_id}
        queue: List[Tuple[str, int, List[str]]] = [(target_node_id, 0, [target_node_id])]

        while queue:
            curr, depth, path = queue.pop(0)
            if depth >= max_depth:
                continue

            for neighbor in rev_g.neighbors(curr):
                if neighbor not in visited:
                    visited.add(neighbor)
                    new_path = path + [neighbor]
                    chains.append(new_path)
                    if depth > 0:
                        indirect_dependents.add(neighbor)
                    queue.append((neighbor, depth + 1, new_path))

        # Separate direct from indirect
        indirect_final = [n for n in indirect_dependents if n not in direct_dependents]
        return direct_dependents, indirect_final, chains

    @classmethod
    def calculate_coupling_metrics(cls, g: nx.DiGraph, node_id: str) -> Dict[str, any]:
        """Calculates in-degree (fan-in), out-degree (fan-out), and instability for a node."""
        if node_id not in g:
            return {"fan_in": 0, "fan_out": 0, "instability": 0.0}

        fan_in = g.in_degree(node_id) # Number of incoming dependencies
        fan_out = g.out_degree(node_id) # Number of outgoing dependencies
        total = fan_in + fan_out
        instability = (fan_out / total) if total > 0 else 0.0

        return {
            "fan_in": fan_in,
            "fan_out": fan_out,
            "total_coupling": total,
            "instability": round(instability, 2)
        }
