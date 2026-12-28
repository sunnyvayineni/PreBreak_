"""Compares the public surface of two scans: HTTP endpoints, payload fields and method signatures."""
import re
from typing import Dict, List, Optional

from core.scan import Scan
from parsers.text_utils import mask_source, match_close, split_top_level
from models.schemas import ContractChange, EndpointContract, GraphNode, NodeType


def _path_key(path: str) -> str:
    return "/".join("*" if re.match(r'[{:\[<]', s) else s for s in path.strip("/").split("/"))


def _endpoints(scan: Scan) -> Dict[tuple, GraphNode]:
    return {(n.details.get("http_method"), _path_key(n.details.get("endpoint_path") or "")): n
            for n in scan.nodes.values() if n.node_type == NodeType.API_ENDPOINT}


def _models(scan: Scan) -> Dict[str, GraphNode]:
    return {n.label: n for n in scan.nodes.values() if n.id.startswith("class:")}


def callers(scan: Scan, node_id: str, include_tests: bool = True) -> List[GraphNode]:
    if node_id not in scan.graph:
        return []
    found = [scan.nodes[p] for p in scan.graph.predecessors(node_id) if p in scan.nodes]
    return [n for n in found if include_tests or n.layer.value != "TEST"]


def _payload_changes(old_type: str, new_type: str, old: Scan, new: Scan, response: bool) -> List[ContractChange]:
    """Field-level differences in every model reachable from a payload type."""
    changes: List[ContractChange] = []
    where = "Response" if response else "Request"
    if old_type != new_type:
        changes.append(ContractChange(breaking=True, message=f"{where} type changed from `{old_type or 'untyped'}` to `{new_type or 'untyped'}`"))
    old_models, new_models = _models(old), _models(new)
    queue, seen = re.findall(r'\w+', new_type), set()
    while queue:
        name = queue.pop()
        if name in seen or name not in old_models or name not in new_models:
            continue
        seen.add(name)
        before, after = (m[name].details.get("fields") or {} for m in (old_models, new_models))
        for f in before.keys() - after.keys():
            changes.append(ContractChange(
                breaking=response,
                message=f"{where} field `{name}.{f}` was removed" + ("" if response else "; clients that still send it will be ignored or rejected")))
        for f in after.keys() - before.keys():
            required = after[f]["required"] and not response
            changes.append(ContractChange(breaking=required, message=f"{where} field `{name}.{f}` was added{' and is required' if required else ''}"))
        for f in before.keys() & after.keys():
            if before[f]["type"] != after[f]["type"]:
                changes.append(ContractChange(breaking=True, message=f"{where} field `{name}.{f}` changed from `{before[f]['type']}` to `{after[f]['type']}`"))
            elif after[f]["required"] and not before[f]["required"] and not response:
                changes.append(ContractChange(breaking=True, message=f"Request field `{name}.{f}` is now required"))
            queue += re.findall(r'\w+', after[f]["type"])
    return changes


def _param_changes(old: GraphNode, new: GraphNode) -> List[ContractChange]:
    changes: List[ContractChange] = []
    # Path variables are matched by the route itself and the body by its type
    pick = lambda n: {p["name"]: p for p in n.details.get("params") or [] if p.get("in") not in ("path", "body")
                      and p["type"] not in ("Authentication", "Principal", "HttpServletRequest", "HttpServletResponse", "Request", "Pageable")}
    before, after = pick(old), pick(new)
    for name in before.keys() - after.keys():
        changes.append(ContractChange(breaking=True, message=f"Parameter `{name}` was removed"))
    for name, p in after.items():
        if name not in before:
            changes.append(ContractChange(breaking=p["required"], message=f"Parameter `{name}` was added{' and is required' if p['required'] else ''}"))
        elif p["type"] != before[name]["type"]:
            changes.append(ContractChange(breaking=True, message=f"Parameter `{name}` changed from `{before[name]['type']}` to `{p['type']}`"))
        elif p["required"] and not before[name]["required"]:
            changes.append(ContractChange(breaking=True, message=f"Parameter `{name}` is now required"))
    return changes


def _describe(node: GraphNode) -> str:
    return f"{node.file_path}:{node.line_number}"


def list_contracts(scan: Scan) -> List[EndpointContract]:
    """The current API surface with the code that calls each endpoint."""
    return sorted((EndpointContract(
        method=n.details.get("http_method") or "", path=n.details.get("endpoint_path") or "", status="CURRENT",
        location=_describe(n), params=n.details.get("params") or [], return_type=n.details.get("return_type") or "",
        callers=callers(scan, n.id)) for n in _endpoints(scan).values()), key=lambda c: (c.path, c.method))


def compare_contracts(old: Scan, new: Scan) -> List[EndpointContract]:
    before, after = _endpoints(old), _endpoints(new)
    result: List[EndpointContract] = []
    for key in before.keys() | after.keys():
        a, b = before.get(key), after.get(key)
        node = b or a
        body = lambda n: next((p["type"] for p in n.details.get("params") or [] if p.get("in") == "body"), "")
        if not b:
            status, changes = "REMOVED", [ContractChange(breaking=True, message="Endpoint was removed or its path changed")]
        elif not a:
            status, changes = "ADDED", []
        else:
            changes = (_param_changes(a, b) + _payload_changes(body(a), body(b), old, new, response=False)
                       + _payload_changes(a.details.get("return_type") or "", b.details.get("return_type") or "", old, new, response=True))
            status = "BREAKING" if any(c.breaking for c in changes) else "CHANGED" if changes else "UNCHANGED"
        result.append(EndpointContract(
            method=node.details.get("http_method") or "", path=node.details.get("endpoint_path") or "", status=status,
            location=_describe(node), params=node.details.get("params") or [], return_type=node.details.get("return_type") or "",
            changes=sorted(changes, key=lambda c: not c.breaking), callers=callers(old, a.id) if a else callers(new, b.id)))
    order = ["REMOVED", "BREAKING", "CHANGED", "ADDED", "UNCHANGED"]
    return sorted(result, key=lambda c: (order.index(c.status), c.path, c.method))


def _uses(new: Scan, file_path: str, pattern: str, arities: Optional[List[tuple]]) -> Optional[int]:
    """
    First line of the file, after the change, that still uses the name. With `arities`
    ((required, total) per remaining overload), calls that fit one of them are fine.
    """
    try:
        text = new.read(file_path)
    except FileNotFoundError:
        return None
    is_python = file_path.endswith(".py")
    _, masked = (None, re.sub(r'#[^\n]*', lambda m: " " * len(m.group()), text)) if is_python else mask_source(
        text, js=not file_path.endswith(".java"))
    for m in re.finditer(pattern, masked):
        line_start = masked.rfind("\n", 0, m.start()) + 1
        if re.match(r'\s*(import|from|package)\b', masked[line_start:m.start() + 1]):
            continue
        if arities is not None:
            open_paren = re.compile(r'\s*\(').match(masked, m.end())
            if not open_paren:
                continue  # a mention, not a call
            close = match_close(masked, open_paren.end() - 1, "(", ")")
            args = split_top_level(masked[open_paren.end():close])
            if any(low <= len(args) <= high for low, high in arities):
                continue
        return text.count("\n", 0, m.start()) + 1
    return None


def broken_references(old: Scan, new: Scan) -> List[ContractChange]:
    """Code that still uses a class, function or method which the change removed or gave a new signature."""

    def declared(scan: Scan) -> Dict[tuple, List[GraphNode]]:
        found: Dict[tuple, List[GraphNode]] = {}
        for n in scan.nodes.values():
            if "#" in n.id and n.id.startswith(("class:", "func:", "method:")) and n.layer.value != "TEST":
                kind, name = n.id.split(":")[0], n.id.split("#")[-1].split("@")[0]
                # Classes and functions may move between files; a method stays with its class
                found.setdefault((n.file_path if kind == "method" else "", name, kind), []).append(n)
        return found

    def shapes(nodes: List[GraphNode]) -> List[tuple]:
        return [tuple((p["type"], p["required"]) for p in n.details["params"]) for n in nodes]

    changes: List[ContractChange] = []
    before, after = declared(old), declared(new)
    new_files = {n.file_path for n in new.nodes.values()}
    for key, nodes in before.items():
        _, name, kind = key
        remaining, arities = after.get(key), None
        if remaining:
            if any(n.details.get("params") is None for n in nodes + remaining) or set(shapes(nodes)) <= set(shapes(remaining)):
                continue
            arities = [(sum(required for _, required in s), len(s)) for s in shapes(remaining)]
            problem = "does not match its new signature"
        elif kind == "method" and nodes[0].file_path not in new_files:
            continue  # the class itself is gone and reported on its own
        else:
            problem = "no longer exists"

        users = set()
        for n in nodes:
            owners = [p for p in old.graph.predecessors(n.id) if p.startswith("class:")] if kind == "method" else [n.id]
            users |= {c.file_path for o in owners for c in callers(old, o)}
            users |= {c.file_path for c in callers(old, n.id)}
        users -= {n.file_path for n in nodes}
        pattern = rf'\.\s*{re.escape(name)}\b(?=\s*\()' if kind == "method" else rf'(?<![\w$.]){re.escape(name)}(?![\w$])'
        for path in sorted(users):
            line = _uses(new, path, pattern, arities)
            if line:
                changes.append(ContractChange(breaking=True, message=f"{path}:{line} uses `{name}`, which {problem}"))
    return changes
