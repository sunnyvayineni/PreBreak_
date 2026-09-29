import os
import networkx as nx
from typing import List, Dict, Tuple, Set
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType
from parsers.java_parser import JavaParser
from parsers.js_ts_parser import JsTsParser
from parsers.python_parser import PythonParser

class GraphBuilder:
    """Builds a multi-layer directed dependency graph across all supported files in a repository."""

    def __init__(self):
        self.parsers = [JavaParser(), JsTsParser(), PythonParser()]

    def build_graph(self, project_root: str) -> Tuple[nx.DiGraph, List[GraphNode], List[GraphEdge]]:
        g = nx.DiGraph()
        all_nodes: Dict[str, GraphNode] = {}
        raw_edges: List[GraphEdge] = []
        symbol_table: Dict[str, List[str]] = {} # symbol_name -> [node_id1, node_id2]
        api_table: Dict[str, str] = {} # endpoint_path -> node_id

        # 1. Walk directory and parse every file
        for root, dirs, files in os.walk(project_root):
            dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv", ".idea"}]

            for file in files:
                file_path = os.path.join(root, file)
                for parser in self.parsers:
                    if parser.can_parse(file_path):
                        try:
                            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                                content = f.read()
                            nodes, edges = parser.parse_file(file_path, content, project_root)
                            for node in nodes:
                                all_nodes[node.id] = node
                                # Register symbol in symbol table
                                sym = node.label.replace("()", "").replace("<", "").replace("/>", "").strip()
                                symbol_table.setdefault(sym, []).append(node.id)
                                if node.node_type == NodeType.API_ENDPOINT and node.details.get("endpoint_path"):
                                    api_table[node.details["endpoint_path"]] = node.id
                            raw_edges.extend(edges)
                        except Exception as e:
                            # Log and skip corrupted files gracefully
                            pass
                        break

        # 2. Resolve references & unresolved edges
        resolved_edges: List[GraphEdge] = []
        for edge in raw_edges:
            target = edge.target
            source = edge.source

            # Resolve ref:Symbol
            if target.startswith("ref:"):
                sym = target.replace("ref:", "").strip()
                if sym in symbol_table:
                    for matched_node_id in symbol_table[sym]:
                        if matched_node_id != source:
                            resolved_edges.append(GraphEdge(
                                source=source,
                                target=matched_node_id,
                                edge_type=edge.edge_type,
                                metadata=edge.metadata
                            ))
                else:
                    # Look for case-insensitive or partial match
                    for k, v in symbol_table.items():
                        if k.lower() == sym.lower() or k.endswith(sym):
                            for matched_node_id in v:
                                if matched_node_id != source:
                                    resolved_edges.append(GraphEdge(
                                        source=source,
                                        target=matched_node_id,
                                        edge_type=edge.edge_type,
                                        metadata=edge.metadata
                                    ))

            # Resolve module:path
            elif target.startswith("module:"):
                mod_path = target.replace("module:", "").strip()
                mod_base = os.path.basename(mod_path).split(".")[0]
                if mod_base in symbol_table:
                    for matched_node_id in symbol_table[mod_base]:
                        if matched_node_id != source:
                            resolved_edges.append(GraphEdge(
                                source=source,
                                target=matched_node_id,
                                edge_type=EdgeType.IMPORTS,
                                metadata=edge.metadata
                            ))

            # Resolve api:endpoint
            elif target.startswith("api:"):
                ep = target.replace("api:", "").strip()
                for api_path, api_node_id in api_table.items():
                    if api_path in ep or ep in api_path:
                        resolved_edges.append(GraphEdge(
                            source=source,
                            target=api_node_id,
                            edge_type=EdgeType.INVOKES_API if hasattr(EdgeType, "INVOKES_API") else EdgeType.USES,
                            metadata=edge.metadata
                        ))

            elif target in all_nodes:
                resolved_edges.append(edge)

        # 3. Add to NetworkX DiGraph
        for node_id, node in all_nodes.items():
            g.add_node(node_id, **node.model_dump())

        for edge in resolved_edges:
            if edge.source in all_nodes and edge.target in all_nodes:
                g.add_edge(edge.source, edge.target, edge_type=edge.edge_type, **edge.metadata)

        # 4. Infer Cross-Layer Architectural Connections (e.g. Controller -> Service -> Repository -> Model)
        self._infer_architectural_links(g, all_nodes, resolved_edges)

        node_list = list(all_nodes.values())
        return g, node_list, resolved_edges

    def _infer_architectural_links(self, g: nx.DiGraph, all_nodes: Dict[str, GraphNode], edges: List[GraphEdge]):
        """Infers logical connections between layers based on naming conventions and call semantics."""
        services = [n for n in all_nodes.values() if n.layer == LayerType.SERVICE]
        repos = [n for n in all_nodes.values() if n.layer == LayerType.REPOSITORY]
        models = [n for n in all_nodes.values() if n.layer == LayerType.MODEL]
        controllers = [n for n in all_nodes.values() if n.layer == LayerType.API]
        tests = [n for n in all_nodes.values() if n.layer == LayerType.TEST]

        # Connect Tests to Target components (e.g. OrderServiceTest -> OrderService)
        for test_node in tests:
            test_label = test_node.label.replace("Test", "").replace("test", "").replace("()", "").strip()
            for comp_node in services + controllers + repos + models:
                comp_label = comp_node.label.replace("()", "").strip()
                if test_label and (test_label == comp_label or test_label.lower() in comp_label.lower()):
                    if not g.has_edge(test_node.id, comp_node.id):
                        g.add_edge(test_node.id, comp_node.id, edge_type=EdgeType.TESTS)
                        edges.append(GraphEdge(source=test_node.id, target=comp_node.id, edge_type=EdgeType.TESTS))

        # Connect Controllers to Services if not directly linked
        for c in controllers:
            for s in services:
                c_base = c.label.replace("Controller", "").replace("Resource", "").strip()
                s_base = s.label.replace("Service", "").replace("Manager", "").strip()
                if c_base and s_base and c_base.lower() == s_base.lower():
                    if not g.has_edge(c.id, s.id):
                        g.add_edge(c.id, s.id, edge_type=EdgeType.DEPENDS_ON)
                        edges.append(GraphEdge(source=c.id, target=s.id, edge_type=EdgeType.DEPENDS_ON))
