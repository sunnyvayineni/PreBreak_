import re
import os
from typing import List, Tuple
from parsers.base_parser import BaseParser
from parsers.text_utils import mask_source, line_of, match_close, split_top_level
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType

# One or more annotations, on the same line as the declaration or on lines above it
_ANN = r'(?P<ann>(?:@(?!interface\b)[\w.]+(?:\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))?\s*)*)'

_CLASS_RE = re.compile(
    r'(?<![\w.@])' + _ANN +
    r'(?P<mods>(?:(?:public|protected|private|abstract|static|final|sealed|strictfp)\s+)*)'
    r'(?P<kind>class|interface|enum|record)\s+(?P<name>\w+)(?P<tail>[^{;]*)\{')

_METHOD_RE = re.compile(
    r'(?<![\w.@])' + _ANN +
    r'(?P<mods>(?:(?:public|protected|private|static|final|synchronized|abstract|default|native)\s+)*)'
    r'(?:<[^>{}()]*>\s*)?'
    r'(?P<ret>[\w.]+(?:\s*<[^;{}()=]*?>)?(?:\s*\[\s*\])*)\s+(?P<name>\w+)\s*\(')

_NOT_TYPES = {
    "new", "return", "throw", "else", "public", "private", "protected", "static", "final", "case",
    "abstract", "default", "synchronized", "native", "assert", "yield", "package", "import", "do", "instanceof",
}
_NOT_METHODS = {"if", "for", "while", "switch", "catch", "try", "synchronized", "equals", "hashCode", "toString"}
_NOT_OBJECTS = {"this", "super", "System", "Math", "Arrays", "Collections", "Objects", "Optional", "String", "Stream", "log", "logger"}
_BUILTIN_TYPES = {
    "String", "Long", "Integer", "Double", "Float", "Boolean", "Short", "Byte", "Character", "Object", "List", "Set",
    "Map", "Optional", "Collection", "Iterable", "Date", "BigDecimal", "LocalDate", "LocalDateTime", "Instant", "UUID", "Void",
}
_MAPPING_RE = re.compile(r'@(Get|Post|Put|Delete|Patch|Request)Mapping\b\s*(\((?:[^()]|\([^()]*\))*\))?')


def _mapping(annotations: str):
    """Returns (http_method, path) from a Spring mapping annotation, or None."""
    m = _MAPPING_RE.search(annotations)
    if not m:
        return None
    kind, args = m.group(1), m.group(2) or ""
    method = kind.upper()
    if kind == "Request":
        verb = re.search(r'RequestMethod\.(\w+)', args)
        method = verb.group(1) if verb else "GET"
    path = re.search(r'(?:\(\s*|(?:value|path)\s*=\s*)\{?\s*"([^"]*)"', args)
    return method, (path.group(1) if path else "")


_FIELD_RE = re.compile(
    r'(?<![\w.@])' + _ANN + r'(?:(?:public|protected|private|final|transient|volatile)\s+)+'
    r'(?P<type>[\w.]+(?:\s*<[^;{}()=]*?>)?(?:\s*\[\s*\])*)\s+(?P<name>\w+)\s*[;=]')
_REQUIRED_RE = re.compile(r'@(NotNull|NotBlank|NotEmpty|NonNull)\b')


def snake(name: str) -> str:
    """Default column and table naming: totalAmount -> total_amount."""
    return re.sub(r'(?<=[a-z0-9])(?=[A-Z])', '_', name).lower()


def _params(text: str) -> List[dict]:
    """Structured view of a parameter list, including how Spring binds each one."""
    params = []
    for part in split_top_level(text):
        ann = re.match(_ANN, part).group("ann") if part.startswith("@") else ""
        m = re.match(r'(?:final\s+)?(.+?)\s+(\w+)$', part[len(ann):].strip(), re.S)
        if not m:
            continue
        bind = re.search(r'@(RequestBody|RequestParam|PathVariable|RequestHeader)\b', ann)
        alias = re.search(r'\(\s*(?:(?:value|name)\s*=\s*)?"([^"]+)"', ann)
        params.append({
            "name": alias.group(1) if alias and bind else m.group(2),
            "type": "".join(m.group(1).split()),
            "in": {"RequestBody": "body", "RequestParam": "query", "PathVariable": "path", "RequestHeader": "header"}.get(
                bind.group(1)) if bind else None,
            "required": not re.search(r'required\s*=\s*false|defaultValue\s*=', ann) and not m.group(1).startswith("Optional"),
        })
    return params


def _join_path(prefix: str, path: str) -> str:
    return "/" + "/".join(p.strip("/") for p in (prefix, path) if p.strip("/"))


class JavaParser(BaseParser):
    """Parser for Java source files, Spring Boot components, JPA entities, and JUnit tests."""

    def can_parse(self, file_path: str) -> bool:
        return file_path.endswith(".java")

    @staticmethod
    def _path_layer(rel_path: str) -> LayerType:
        lower_path = rel_path.lower()
        if "test" in lower_path:
            return LayerType.TEST
        if "controller" in lower_path or "api" in lower_path:
            return LayerType.API
        if "service" in lower_path:
            return LayerType.SERVICE
        if "repository" in lower_path or "dao" in lower_path:
            return LayerType.REPOSITORY
        if any(k in lower_path for k in ("model", "entity", "domain", "dto")):
            return LayerType.MODEL
        if "config" in lower_path:
            return LayerType.CONFIG
        if "util" in lower_path:
            return LayerType.UTIL
        return LayerType.UNKNOWN

    def parse_file(self, file_path: str, content: str, project_root: str) -> Tuple[List[GraphNode], List[GraphEdge]]:
        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []
        rel_path = os.path.relpath(file_path, project_root) if project_root else file_path
        loc = content.count("\n") + 1
        code, masked = mask_source(content)
        file_layer = self._path_layer(rel_path)

        pkg = re.search(r'^\s*package\s+([\w.]+)\s*;', masked, re.M)
        imports = re.findall(r'^\s*import\s+(?:static\s+)?([\w.*]+)\s*;', masked, re.M)

        # 1. Classes, interfaces, enums and records
        classes = []  # (start, end, node_id, name, kind, path_prefix)
        for m in _CLASS_RE.finditer(masked):
            ann = code[m.start("ann"):m.end("ann")]
            name, kind = m.group("name"), m.group("kind")
            tail = m.group("tail")
            open_brace = m.end() - 1

            layer, node_type = file_layer, NodeType.CLASS
            if re.search(r'@(Rest)?Controller\b', ann):
                layer = LayerType.API
            elif re.search(r'@Service\b', ann):
                layer = LayerType.SERVICE
            elif re.search(r'@Repository\b', ann):
                layer = LayerType.REPOSITORY
            elif re.search(r'@(Entity|Table|Document)\b', ann):
                layer, node_type = LayerType.MODEL, NodeType.DB_ENTITY
            elif re.search(r'@Configuration\b', ann):
                layer = LayerType.CONFIG
            elif "@SpringBootTest" in ann or re.search(r'(^Test|Tests?$)', name):
                layer = LayerType.TEST
            if layer == LayerType.TEST:
                node_type = NodeType.TEST_CASE

            ext = re.search(r'\bextends\s+(.*?)(?=\bimplements\b|\bpermits\b|$)', tail, re.S)
            impl = re.search(r'\bimplements\s+(.*?)(?=\bpermits\b|$)', tail, re.S)
            node_id = f"class:{rel_path}#{name}"
            line_start = m.start("mods") if m.group("mods") else m.start("kind")
            end = match_close(masked, open_brace, "{", "}")
            nodes.append(GraphNode(
                id=node_id, label=name, file_path=rel_path, node_type=node_type, layer=layer,
                line_number=line_of(content, line_start), end_line_number=line_of(content, end),
                metrics={"loc": loc, "import_count": len(imports)},
                details={
                    "kind": kind,
                    "package": pkg.group(1) if pkg else "",
                    "annotations": re.findall(r'@[\w.]+', ann),
                    "extends": ext.group(1).strip() if ext else None,
                    "implements": impl.group(1).strip() if impl else None,
                }))
            if node_type == NodeType.DB_ENTITY:
                table = re.search(r'@Table\s*\([^)]*\bname\s*=\s*"([^"]+)"', ann)
                nodes[-1].details["table"] = table.group(1) if table else snake(name)
            if kind == "record":
                header = re.search(r'\((.*)\)', code[m.start("tail"):m.end("tail")], re.S)
                nodes[-1].details["fields"] = {
                    p["name"]: {"type": p["type"], "required": bool(_REQUIRED_RE.search(raw)), "column": snake(p["name"])}
                    for raw in split_top_level(header.group(1) if header else "") for p in _params(raw)}
            mapping = _mapping(ann)
            classes.append((open_brace, end, node_id, name, kind, mapping[1] if mapping else ""))

            for group, edge_type in ((ext, EdgeType.EXTENDS), (impl, EdgeType.IMPLEMENTS)):
                for parent in split_top_level(group.group(1)) if group else []:
                    # JpaRepository<Order, Long> also depends on Order
                    for i, t in enumerate(re.findall(r'\w+', parent)):
                        if t not in _BUILTIN_TYPES:
                            edges.append(GraphEdge(source=node_id, target=f"ref:{t}",
                                                   edge_type=edge_type if i == 0 else EdgeType.USES))

        if not nodes:
            nodes.append(GraphNode(
                id=f"file:{rel_path}", label=os.path.basename(file_path), file_path=rel_path,
                node_type=NodeType.FILE, layer=file_layer, line_number=1, metrics={"loc": loc}))
            return nodes, edges

        def owner(offset: int):
            """Innermost class containing the offset."""
            inside = [c for c in classes if c[0] <= offset <= c[1]]
            return max(inside, key=lambda c: c[0]) if inside else None

        by_id = {n.id: n for n in nodes}
        for m in _FIELD_RE.finditer(masked):
            cls = owner(m.start("type"))
            if not cls or "static" in masked[max(0, m.start() - 8):m.end()]:
                continue
            ann = code[m.start("ann"):m.end("ann")]
            column = re.search(r'@(?:Join)?Column\s*\([^)]*\bname\s*=\s*"([^"]+)"', ann)
            by_id[cls[2]].details.setdefault("fields", {})[m.group("name")] = {
                "type": "".join(m.group("type").split()),
                "required": bool(_REQUIRED_RE.search(ann)),
                "column": column.group(1) if column else snake(m.group("name")),
                "line": line_of(content, m.start("type")),
            }

        # 2. Methods, API endpoints and tests
        seen = set()
        for m in _METHOD_RE.finditer(masked):
            name, ret = m.group("name"), m.group("ret")
            cls = owner(m.start("ret"))
            if not cls or name in _NOT_METHODS or name == cls[3] or ret.split("<")[0].strip() in _NOT_TYPES:
                continue
            close = match_close(masked, m.end() - 1, "(", ")")
            after = re.match(r'\s*(?:throws\s+[\w.,\s]+?)?\s*([{;])', masked[close + 1:close + 300])
            if not after:
                continue
            if after.group(1) == ";" and cls[4] != "interface" and "abstract" not in m.group("mods"):
                continue

            ann = code[m.start("ann"):m.end("ann")]
            mapping = _mapping(ann)
            is_api = mapping is not None
            is_test = bool(re.search(r'@(Test|ParameterizedTest|RepeatedTest)\b', ann))
            line = line_of(content, m.start("mods") if m.group("mods") else m.start("ret"))
            http_method, endpoint = (mapping[0], _join_path(cls[5], mapping[1])) if is_api else (None, None)

            node_id = f"method:{rel_path}#{name}"
            if node_id in seen:  # overloads
                node_id = f"{node_id}@{line}"
            seen.add(node_id)
            nodes.append(GraphNode(
                id=node_id,
                label=f"{http_method} {endpoint}" if is_api else f"{name}()",
                file_path=rel_path,
                node_type=NodeType.API_ENDPOINT if is_api else (NodeType.TEST_CASE if is_test else NodeType.METHOD),
                layer=LayerType.API if is_api else (LayerType.TEST if is_test else file_layer),
                line_number=line,
                end_line_number=line_of(content, match_close(masked, close + after.end(), "{", "}")) if after.group(1) == "{" else line,
                details={
                    "params": _params(code[m.end():close]),
                    "method_name": name,
                    "return_type": ret,
                    "parameters": " ".join(code[m.end():close].split()),
                    "is_api": is_api, "http_method": http_method, "endpoint_path": endpoint, "is_test": is_test,
                }))
            # Edges point from dependent to dependency. An endpoint is served by its
            # controller, so a controller change must ripple out to the endpoint's callers.
            if is_api:
                edges.append(GraphEdge(source=node_id, target=cls[2], edge_type=EdgeType.DEPENDS_ON))
            else:
                edges.append(GraphEdge(source=cls[2], target=node_id,
                                       edge_type=EdgeType.TESTS if is_test else EdgeType.CALLS))

        # 3. Types and objects each class refers to
        found = set()

        def link(offset: int, name: str, edge_type: EdgeType, **meta):
            cls = owner(offset)
            if cls and name != cls[3] and (cls[2], name) not in found:
                found.add((cls[2], name))
                edges.append(GraphEdge(source=cls[2], target=f"ref:{name}", edge_type=edge_type,
                                       metadata={"line": line_of(content, offset), **meta}))

        for m in re.finditer(r'(?:^|[;{}])\s*(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:private|protected|public|static|final)\s+)*'
                             r'([A-Z]\w*(?:<[\w<>,.?\s]+>)?)\s+(\w+)\s*[;=]', masked, re.M):
            for t in re.findall(r'[A-Z]\w*', m.group(1)):
                if t not in _BUILTIN_TYPES:
                    link(m.start(1), t, EdgeType.DEPENDS_ON, field_name=m.group(2), type=t)
        for m in re.finditer(r'\b([a-zA-Z_]\w*)\s*\.\s*([a-zA-Z_]\w*)\s*\(', masked):
            if m.group(1) not in _NOT_OBJECTS:
                link(m.start(), m.group(1), EdgeType.CALLS, method=m.group(2))
        for m in re.finditer(r'\b[A-Z]\w*\b', masked):  # parameters, return types, `new X()`, X.class
            if m.group() not in _BUILTIN_TYPES:
                link(m.start(), m.group(), EdgeType.USES)

        return nodes, edges
