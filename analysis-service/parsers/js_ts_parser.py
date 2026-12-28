import re
import os
from typing import List, Tuple
from parsers.base_parser import BaseParser
from parsers.text_utils import mask_source, line_of
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType

_PARAMS = r'\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)'
_FUNC_RE = re.compile(
    r'^(?P<indent>[ \t]*)(?P<export>export\s+)?(?P<default>default\s+)?(?:async\s+)?'
    r'(?:function\s*\*?\s*(?P<fn>\w+)'
    r'|(?:const|let|var)\s+(?P<var>\w+)\s*(?::[^=]{1,400}(?:=>[^=]{1,200})?)?=\s*'
    r'(?:(?:React\.)?(?:memo|forwardRef)\s*(?:<[^;=]*?>)?\s*\(\s*)?'
    r'(?:async\s+)?(?:function\b|(?:<[^>()]*>\s*)?' + _PARAMS + r'\s*(?::[^=;{]+)?=>|\w+\s*=>))', re.M)
_CLASS_RE = re.compile(
    r'^(?P<indent>[ \t]*)(?P<export>export\s+)?(?P<default>default\s+)?(?:abstract\s+)?'
    r'class\s+(?P<name>\w+)(?:\s*<[^{]*?>)?(?:\s+extends\s+(?P<ext>[\w.]+))?', re.M)
_IMPORT_RE = re.compile(r'\bimport\s+(?:type\s+)?([^;\'"()]+?)\s+from\s+[\'"]([^\'"]+)[\'"]')
_REQUIRE_RE = re.compile(r'(?:const|let|var)\s+(\{[^}]*\}|\w+)\s*=\s*require\(\s*[\'"]([^\'"]+)[\'"]\s*\)')
_API_CALL_RE = re.compile(
    r'(?:\bfetch|\b\w+\.(get|post|put|delete|patch))\s*(?:<[^()]*?>)?\s*\(\s*([`\'"])([^\'"`\n]+)\2')
_ROUTE_RE = re.compile(r'\b(?:app|router|server|\w*[rR]outer)\.(get|post|put|delete|patch)\s*\(\s*[\'"`](/[^\'"`]*)[\'"`]')
_HTTP = {"GET", "POST", "PUT", "DELETE", "PATCH"}


def _imported_symbols(clause: str):
    """Yields (local_name, imported_name) for an import clause; '*' means the whole module."""
    named = re.search(r'\{([^}]*)\}', clause)
    for part in (named.group(1).split(",") if named else []):
        part = re.sub(r'^type\s+', '', part.strip())
        if part:
            bits = re.split(r'\s+as\s+|\s*:\s*', part)
            yield bits[-1].strip(), bits[0].strip()
    rest = re.sub(r'\{[^}]*\}', '', clause)
    star = re.search(r'\*\s+as\s+(\w+)', rest)
    if star:
        yield star.group(1), "*"
        rest = rest.replace(star.group(), "")
    default = re.search(r'\w+', rest)
    if default:
        yield default.group(), "default"


class JsTsParser(BaseParser):
    """Parser for JavaScript, TypeScript, React components, and Next.js / Express routes."""

    def can_parse(self, file_path: str) -> bool:
        return any(file_path.endswith(ext) for ext in [".js", ".jsx", ".ts", ".tsx", ".mjs"])

    @staticmethod
    def _path_layer(rel_path: str) -> LayerType:
        lower_path = rel_path.lower()
        if "test" in lower_path or "spec" in lower_path:
            return LayerType.TEST
        if any(k in lower_path for k in ("api", "route", "controller", "server")):
            return LayerType.API
        if any(k in lower_path for k in ("service", "store", "hook")):
            return LayerType.SERVICE
        if any(k in lower_path for k in ("model", "types", "schema")):
            return LayerType.MODEL
        if "config" in lower_path:
            return LayerType.CONFIG
        if "util" in lower_path or "lib" in lower_path:
            return LayerType.UTIL
        return LayerType.FRONTEND

    def parse_file(self, file_path: str, content: str, project_root: str) -> Tuple[List[GraphNode], List[GraphEdge]]:
        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []
        rel_path = os.path.relpath(file_path, project_root) if project_root else file_path
        loc = content.count("\n") + 1
        code, masked = mask_source(content, js=True)
        file_layer = self._path_layer(rel_path)
        file_node_id = f"file:{rel_path}"
        base_indent = min((len(l) - len(l.lstrip()) for l in masked.split("\n") if l.strip()), default=0)
        is_react = bool(re.search(r'\buse(State|Effect|Callback|Memo|Context)\b|</|/>', masked))

        # 1. Classes, components and functions
        decls = []  # (offset, node_id, is_top_level)
        for m in _CLASS_RE.finditer(masked):
            node_id = f"class:{rel_path}#{m.group('name')}"
            decls.append((m.start(), node_id, len(m.group("indent")) <= base_indent))
            nodes.append(GraphNode(
                id=node_id, label=m.group("name"), file_path=rel_path, layer=file_layer,
                node_type=NodeType.TEST_CASE if file_layer == LayerType.TEST else NodeType.CLASS,
                line_number=line_of(content, m.start("indent")), metrics={"loc": loc},
                details={"extends": m.group("ext"), "default_export": bool(m.group("default"))}))
            if m.group("ext"):
                edges.append(GraphEdge(source=node_id, target=f"ref:{m.group('ext').split('.')[-1]}", edge_type=EdgeType.EXTENDS))

        for m in _FUNC_RE.finditer(masked):
            name = m.group("fn") or m.group("var")
            top = len(m.group("indent")) <= base_indent
            is_component = name[0].isupper() and is_react and file_layer != LayerType.TEST and name not in _HTTP
            is_test = file_layer == LayerType.TEST
            is_route = bool(m.group("export")) and name in _HTTP and bool(re.search(r'(^|/)route\.[jt]s$', rel_path))
            node_id = f"func:{rel_path}#{name}"
            if any(d[1] == node_id for d in decls):
                node_id += f"@{line_of(content, m.start())}"
            endpoint = None
            if is_route:  # Next.js app router: app/orders/[id]/route.ts
                folder = re.sub(r'^.*?\bapp/|/?route\.[jt]s$', '', rel_path)
                endpoint = "/" + re.sub(r'\([^)]*\)/', '', re.sub(r'\[[.]*(\w+)\]', r'{\1}', folder))
            decls.append((m.start(), node_id, top))
            nodes.append(GraphNode(
                id=node_id,
                label=f"{name} {endpoint}" if is_route else (f"<{name} />" if is_component else f"{name}()"),
                file_path=rel_path,
                node_type=NodeType.API_ENDPOINT if is_route else NodeType.FRONTEND_COMPONENT if is_component
                else NodeType.TEST_CASE if is_test else NodeType.FUNCTION,
                layer=LayerType.API if is_route else LayerType.FRONTEND if is_component else file_layer,
                line_number=line_of(content, m.start("indent")),
                details={"is_component": is_component, "is_test": is_test, "default_export": bool(m.group("default")),
                         "endpoint_path": endpoint, "http_method": name if is_route else None}))

        decls.sort()
        tops = [d for d in decls if d[2]]

        # A declaration runs until the next one at the same level
        ends = {}
        for i, (offset, node_id, top) in enumerate(decls):
            later = [d for d in decls[i + 1:] if d[2] or not top]
            end = later[0][0] if later else len(content)
            ends[node_id] = line_of(content, max(offset, len(content[:end].rstrip())))
        for n in nodes:
            n.end_line_number = ends.get(n.id, n.line_number)

        def owner(offset: int) -> str:
            """Top-level declaration containing the offset, else the file itself."""
            before = [d for d in tops if d[0] <= offset]
            return before[-1][1] if before else file_node_id

        # A helper nested in a component is part of it
        for offset, node_id, top in decls:
            if not top and owner(offset) != file_node_id:
                edges.append(GraphEdge(source=owner(offset), target=node_id, edge_type=EdgeType.CALLS))

        # Text belonging to each top-level declaration
        spans = [(node_id, masked[offset:(tops[i + 1][0] if i + 1 < len(tops) else len(masked))])
                 for i, (offset, node_id, _) in enumerate(tops)] or [(file_node_id, masked)]

        def uses(text: str, name: str) -> bool:
            return bool(re.search(rf'(?<![\w$.]){re.escape(name)}(?![\w$])', text))

        # 2. Imports, attributed to the declarations that actually use the symbol
        for regex in (_IMPORT_RE, _REQUIRE_RE):
            for m in regex.finditer(code):
                clause = m.group(1)
                if regex is _REQUIRE_RE and not clause.startswith("{"):
                    symbols = [(clause, "*")]
                else:
                    symbols = list(_imported_symbols(clause))
                body_after = m.end()
                for local, symbol in symbols:
                    users = [nid for nid, text in spans if nid != file_node_id and uses(text, local)]
                    if not users and uses(masked[body_after:], local):
                        users = [file_node_id]
                    for user in users:
                        edges.append(GraphEdge(
                            source=user, target=f"module:{m.group(2)}", edge_type=EdgeType.IMPORTS,
                            metadata={"symbols": [symbol], "line": line_of(content, m.start())}))

        # Same-file references
        for _, target, _ in tops:
            name = target.split("#")[-1].split("@")[0]
            for user, text in spans:
                if user not in (target, file_node_id) and uses(text, name):
                    edges.append(GraphEdge(source=user, target=target, edge_type=EdgeType.CALLS))

        # 3. Express-style routes
        routes = []
        for m in _ROUTE_RE.finditer(code):
            method, path = m.group(1).upper(), m.group(2)
            node_id = f"route:{rel_path}#{method} {path}"
            routes.append(m.start())
            nodes.append(GraphNode(
                id=node_id, label=f"{method} {path}", file_path=rel_path, node_type=NodeType.API_ENDPOINT,
                layer=LayerType.API, line_number=line_of(content, m.start()),
                details={"is_api": True, "http_method": method, "endpoint_path": path}))
            text = masked[m.end():m.end() + 1500].split("\n\n")[0]
            for _, target, _ in tops:
                if uses(text, target.split("#")[-1].split("@")[0]):
                    edges.append(GraphEdge(source=node_id, target=target, edge_type=EdgeType.CALLS))

        # 4. HTTP calls (fetch, axios and axios-like clients)
        for m in _API_CALL_RE.finditer(code):
            url = m.group(3)
            if m.start() in routes or "/" not in url:
                continue
            verb = m.group(1)
            if not verb:
                opt = re.search(r'method\s*:\s*[\'"](\w+)[\'"]', code[m.end():m.end() + 200].split("fetch(")[0])
                verb = opt.group(1) if opt else "GET"
            edges.append(GraphEdge(
                source=owner(m.start()), target=f"api:{url}", edge_type=EdgeType.USES,
                metadata={"line": line_of(content, m.start()), "endpoint": url, "http_method": verb.upper()}))

        # 5. Test blocks (describe, it, test)
        if file_layer == LayerType.TEST:
            for m in re.finditer(r'(?<![\w.])(?:describe|it|test)\s*\(\s*([\'"`])(.+?)\1', code):
                nodes.append(GraphNode(
                    id=f"test:{rel_path}#{m.group(2)}", label=f"test: {m.group(2)}", file_path=rel_path,
                    node_type=NodeType.TEST_CASE, layer=LayerType.TEST, line_number=line_of(content, m.start()),
                    details={"title": m.group(2)}))

        if not nodes:
            nodes.append(GraphNode(
                id=file_node_id, label=os.path.basename(file_path), file_path=rel_path,
                node_type=NodeType.FILE, layer=file_layer, line_number=1, metrics={"loc": loc}))
        return nodes, edges
