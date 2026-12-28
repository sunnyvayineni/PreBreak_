import logging
import os
import re
import networkx as nx
from typing import List, Dict, Tuple, Set
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType
from parsers.java_parser import JavaParser
from parsers.js_ts_parser import JsTsParser
from parsers.python_parser import PythonParser

log = logging.getLogger(__name__)

class GraphBuilder:
    """Builds a multi-layer directed dependency graph across all supported files in a repository."""

    def __init__(self):
        self.parsers = [JavaParser(), JsTsParser(), PythonParser()]

    def build_graph(self, project_root: str) -> Tuple[nx.DiGraph, List[GraphNode], List[GraphEdge]]:
        g = nx.DiGraph()
        all_nodes: Dict[str, GraphNode] = {}
        raw_edges: List[GraphEdge] = []
        symbol_table: Dict[str, List[str]] = {} # symbol_name -> [node_id1, node_id2]
        symbol_table_lower: Dict[str, List[str]] = {}
        api_table: List[Tuple[str, str, str]] = [] # (node_id, http_method, endpoint_path)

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
                                if node.id.startswith("class:") or node.node_type == NodeType.FRONTEND_COMPONENT:
                                    symbol_table.setdefault(sym, []).append(node.id)
                                    symbol_table_lower.setdefault(sym.lower(), []).append(node.id)
                                if node.node_type == NodeType.API_ENDPOINT and node.details.get("endpoint_path"):
                                    api_table.append((node.id, node.details.get("http_method"), node.details["endpoint_path"]))
                            raw_edges.extend(edges)
                        except Exception:
                            # One unreadable file must not abort the scan, but it must be visible
                            log.exception("Skipping %s: parser failed", file_path)
                        break

        # 2. Resolve references & unresolved edges
        file_index = {self._module_key(n.file_path): n.file_path for n in all_nodes.values()}
        nodes_by_file: Dict[str, List[GraphNode]] = {}
        for n in all_nodes.values():
            nodes_by_file.setdefault(n.file_path, []).append(n)

        def ensure_file_node(rel_path: str) -> str:
            """Module-level code has no symbol of its own, so it is represented by the file."""
            node_id = f"file:{rel_path}"
            if node_id not in all_nodes:
                all_nodes[node_id] = GraphNode(
                    id=node_id, label=os.path.basename(rel_path), file_path=rel_path,
                    node_type=NodeType.FILE, layer=nodes_by_file[rel_path][0].layer)
            return node_id

        resolved_edges: List[GraphEdge] = []
        seen_edges: Set[Tuple[str, str]] = set()

        def connect(edge: GraphEdge, target_id: str):
            source = edge.source
            if source.startswith("file:") and source[5:] in nodes_by_file:
                source = ensure_file_node(source[5:])
            if source != target_id and source in all_nodes and (source, target_id) not in seen_edges:
                seen_edges.add((source, target_id))
                resolved_edges.append(GraphEdge(
                    source=source, target=target_id, edge_type=edge.edge_type, metadata=edge.metadata))

        for edge in raw_edges:
            target = edge.target

            # ref:Symbol -> a class, entity or component; `orderService` matches OrderService
            if target.startswith("ref:"):
                sym = target[4:].strip()
                for node_id in symbol_table.get(sym) or symbol_table_lower.get(sym.lower(), []):
                    connect(edge, node_id)

            # module:path -> the imported symbol in the imported file
            elif target.startswith("module:"):
                source_file = edge.source.split(":", 1)[1].split("#")[0]
                for symbol in edge.metadata.get("symbols", ["*"]):
                    for node_id in self._resolve_import(
                            source_file, target[7:], symbol, edge.metadata.get("level", 0),
                            file_index, nodes_by_file, ensure_file_node):
                        connect(edge, node_id)

            # api:url -> the endpoint that serves it
            elif target.startswith("api:"):
                verb = edge.metadata.get("http_method")
                for node_id, method, path in api_table:
                    if method == verb and self._same_endpoint(target[4:], path):
                        connect(edge, node_id)

            elif target in all_nodes:
                connect(edge, target)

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

    @staticmethod
    def _module_key(rel_path: str) -> str:
        key = os.path.splitext(rel_path.replace(os.sep, "/"))[0]
        return re.sub(r'/(index|__init__)$', '', key)

    @classmethod
    def _resolve_import(cls, source_file, module, symbol, level, file_index, nodes_by_file, ensure_file_node) -> List[str]:
        """Finds the graph nodes an import refers to; third-party packages resolve to nothing."""
        folder = os.path.dirname(source_file).replace(os.sep, "/")
        if source_file.endswith(".py"):
            path = module.replace(".", "/")
            if level:
                for _ in range(level - 1):
                    folder = os.path.dirname(folder)
                candidates = [os.path.normpath("/".join(filter(None, [folder, path, p]))) for p in (symbol, "")]
                files = [file_index[c] for c in candidates if c in file_index]
            else:
                candidates = [f"{path}/{symbol}", path]
                files = [f for c in candidates for f in cls._by_suffix(c, folder, file_index)]
        elif module.startswith("."):
            key = cls._module_key(os.path.normpath(os.path.join(folder, module)))
            raw = os.path.normpath(os.path.join(folder, module))
            files = [file_index[k] for k in (raw, key) if k in file_index]
        elif module.startswith(("@/", "~/")):
            files = cls._by_suffix(module[2:], folder, file_index)
        else:
            return []
        if not files:
            return []

        members = nodes_by_file[files[0]]
        named = [n.id for n in members if n.id.startswith(("class:", "func:"))
                 and n.id.split("#")[-1].split("@")[0] == symbol]
        if named:
            return named[:1]
        if symbol == "default":
            default = [n.id for n in members if n.details.get("default_export")]
            if default:
                return default[:1]
        return [ensure_file_node(files[0])]

    @staticmethod
    def _by_suffix(path: str, folder: str, file_index: Dict[str, str]) -> List[str]:
        """Files whose module path ends with `path`, nearest to the importing file first."""
        hits = [(k, f) for k, f in file_index.items() if k == path or k.endswith("/" + path)]
        hits.sort(key=lambda kf: (-len(os.path.commonprefix([kf[0], folder])), len(kf[0])))
        return [f for _, f in hits[:1]]

    @staticmethod
    def _same_endpoint(url: str, path: str) -> bool:
        """Compares a called URL with a declared route, treating path variables as wildcards."""
        def segments(p: str) -> List[str]:
            p = re.sub(r'\$\{[^}]*\}', '*', p)
            p = re.sub(r'^(\w+:)?//[^/]+', '', p).split("?")[0].split("#")[0]
            return ["*" if re.match(r'^[{:\[<]|.*\*', s) else s for s in p.split("/") if s]
        called, declared = segments(url), segments(path)
        if not declared or len(called) < len(declared):
            return False
        extra = len(called) - len(declared)  # e.g. a base URL or proxy prefix
        if extra and all(s == "*" for s in declared):
            return False
        pairs = list(zip(called[extra:], declared))
        # Wildcards alone prove nothing, so at least one literal segment has to match
        return all(a == b or "*" in (a, b) for a, b in pairs) and (
            called == declared or any(a == b != "*" for a, b in pairs))

    def _infer_architectural_links(self, g: nx.DiGraph, all_nodes: Dict[str, GraphNode], edges: List[GraphEdge]):
        """Infers logical connections between layers based on naming conventions and call semantics."""
        services = [n for n in all_nodes.values() if n.layer == LayerType.SERVICE]
        repos = [n for n in all_nodes.values() if n.layer == LayerType.REPOSITORY]
        models = [n for n in all_nodes.values() if n.layer == LayerType.MODEL]
        controllers = [n for n in all_nodes.values() if n.layer == LayerType.API]
        tests = [n for n in all_nodes.values() if n.layer == LayerType.TEST]

        # Connect Tests to Target components (e.g. OrderServiceTest -> OrderService)
        for test_node in tests:
            test_label = test_node.label.replace("()", "").replace("Tests", "").replace("Test", "").replace("test_", "").strip()
            for comp_node in services + controllers + repos + models:
                comp_label = comp_node.label.replace("()", "").strip()
                if test_label and test_label.lower() == comp_label.lower() and comp_node.id.startswith(("class:", "func:")):
                    if not g.has_edge(test_node.id, comp_node.id):
                        g.add_edge(test_node.id, comp_node.id, edge_type=EdgeType.TESTS)
                        edges.append(GraphEdge(source=test_node.id, target=comp_node.id, edge_type=EdgeType.TESTS))

        # Connect Controllers to Services if not directly linked
        for c in (c for c in controllers if c.id.startswith("class:")):
            for s in (s for s in services if s.id.startswith("class:")):
                c_base = c.label.replace("Controller", "").replace("Resource", "").strip()
                s_base = s.label.replace("Service", "").replace("Manager", "").strip()
                if c_base and s_base and c_base.lower() == s_base.lower():
                    if not g.has_edge(c.id, s.id):
                        g.add_edge(c.id, s.id, edge_type=EdgeType.DEPENDS_ON)
                        edges.append(GraphEdge(source=c.id, target=s.id, edge_type=EdgeType.DEPENDS_ON))
