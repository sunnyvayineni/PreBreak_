import ast
import os
from typing import List, Tuple
from parsers.base_parser import BaseParser
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType

class PythonParser(BaseParser):
    """Parser for Python codebases (FastAPI, Flask, Django, SQLAlchemy, Pytest)."""

    def can_parse(self, file_path: str) -> bool:
        return file_path.endswith(".py")

    @staticmethod
    def _class_details(cls: ast.ClassDef) -> dict:
        """Typed fields (pydantic, dataclasses, SQLAlchemy) and the mapped table, if any."""
        fields, details = {}, {}
        for stmt in cls.body:
            if isinstance(stmt, ast.AnnAssign) and isinstance(stmt.target, ast.Name):
                kind = ast.unparse(stmt.annotation)
                default = ast.unparse(stmt.value) if stmt.value else None
                required = default is None or default.replace(" ", "").startswith("Field(...")
                fields[stmt.target.id] = {"type": kind, "required": required, "column": stmt.target.id, "line": stmt.lineno}
            elif isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
                name = stmt.targets[0].id
                if name == "__tablename__" and isinstance(stmt.value, ast.Constant):
                    details["table"] = str(stmt.value.value)
                elif isinstance(stmt.value, ast.Call) and ast.unparse(stmt.value.func).split(".")[-1] in ("Column", "mapped_column"):
                    kind = ast.unparse(stmt.value.args[0]) if stmt.value.args else ""
                    fields[name] = {"type": kind, "required": False, "column": name, "line": stmt.lineno}
        return {**details, **({"fields": fields} if fields else {})}

    @staticmethod
    def _params(func, endpoint_path: str) -> List[dict]:
        args = [a for a in func.args.posonlyargs + func.args.args if a.arg not in ("self", "cls")]
        defaults = [None] * (len(args) - len(func.args.defaults)) + list(func.args.defaults) if len(args) >= len(func.args.defaults) else [None] * len(args)
        params = []
        for arg, default in list(zip(args, defaults)) + list(zip(func.args.kwonlyargs, func.args.kw_defaults)):
            text = ast.unparse(default) if default is not None else None
            if text and text.startswith("Depends("):
                continue
            params.append({
                "name": arg.arg,
                "type": ast.unparse(arg.annotation) if arg.annotation else "",
                "in": "path" if "{" + arg.arg in endpoint_path else None,
                "required": text is None or "(..." in text,
            })
        return params

    def parse_file(self, file_path: str, content: str, project_root: str) -> Tuple[List[GraphNode], List[GraphEdge]]:
        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []
        rel_path = os.path.relpath(file_path, project_root)
        lines = content.split("\n")

        # Layer classification
        lower_path = rel_path.lower()
        file_layer = LayerType.SERVICE
        if "test" in lower_path:
            file_layer = LayerType.TEST
        elif "api" in lower_path or "route" in lower_path or "controller" in lower_path or "endpoint" in lower_path:
            file_layer = LayerType.API
        elif "model" in lower_path or "schema" in lower_path or "entity" in lower_path:
            file_layer = LayerType.MODEL
        elif "crud" in lower_path or "repository" in lower_path or "db" in lower_path:
            file_layer = LayerType.REPOSITORY
        elif "config" in lower_path or "setting" in lower_path:
            file_layer = LayerType.CONFIG
        elif "util" in lower_path or "helper" in lower_path:
            file_layer = LayerType.UTIL

        file_node_id = f"file:{rel_path}"

        try:
            tree = ast.parse(content, filename=file_path)
        except Exception:
            # Fallback for syntax errors in untrusted files
            nodes.append(GraphNode(
                id=file_node_id,
                label=os.path.basename(file_path),
                file_path=rel_path,
                node_type=NodeType.FILE,
                layer=file_layer,
                line_number=1,
                metrics={"loc": len(lines)}
            ))
            return nodes, edges

        imports = []  # (local_name, module, symbol, relative_level, line)
        for item in tree.body:
            # 1. Imports
            if isinstance(item, ast.Import):
                for alias in item.names:
                    imports.append((alias.asname or alias.name.split(".")[0], alias.name, "*", 0, item.lineno))
            elif isinstance(item, ast.ImportFrom):
                for alias in item.names:
                    imports.append((alias.asname or alias.name, item.module or "", alias.name, item.level, item.lineno))

            # 2. Classes
            elif isinstance(item, ast.ClassDef):
                c_name = item.name
                c_bases = [b.id if isinstance(b, ast.Name) else (b.attr if isinstance(b, ast.Attribute) else "") for b in item.bases]
                is_model = any(b in ["Base", "Model", "BaseModel", "Document"] for b in c_bases)
                is_test = "Test" in c_name or file_layer == LayerType.TEST

                layer = LayerType.MODEL if is_model else (LayerType.TEST if is_test else file_layer)
                node_type = NodeType.DB_ENTITY if is_model else (NodeType.TEST_CASE if is_test else NodeType.CLASS)

                c_node_id = f"class:{rel_path}#{c_name}"
                nodes.append(GraphNode(
                    id=c_node_id,
                    label=c_name,
                    file_path=rel_path,
                    node_type=node_type,
                    layer=layer,
                    line_number=item.lineno,
                    end_line_number=getattr(item, "end_lineno", item.lineno),
                    details={"bases": c_bases, **self._class_details(item)}
                ))

                for base in c_bases:
                    if base:
                        edges.append(GraphEdge(
                            source=c_node_id,
                            target=f"ref:{base}",
                            edge_type=EdgeType.EXTENDS
                        ))

            # 3. Functions / FastAPI Endpoints
            elif isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                f_name = item.name
                decorators = []
                is_api = False
                http_method = "GET"
                endpoint_path = ""
                response_model = ""

                for dec in item.decorator_list:
                    if isinstance(dec, ast.Call):
                        if isinstance(dec.func, ast.Attribute):
                            dec_name = f"{dec.func.attr}"
                            decorators.append(dec_name)
                            methods = next((k.value for k in dec.keywords if k.arg == "methods"), None)
                            if dec_name == "route" and dec.args:  # Flask
                                first = methods.elts[0] if isinstance(methods, (ast.List, ast.Tuple)) and methods.elts else None
                                dec_name = str(first.value) if isinstance(first, ast.Constant) else "get"
                            if dec_name.lower() in ["get", "post", "put", "delete", "patch"]:
                                is_api = True
                                http_method = dec_name.upper()
                                if dec.args and isinstance(dec.args[0], ast.Constant):
                                    endpoint_path = str(dec.args[0].value)
                                response_model = next((ast.unparse(k.value) for k in dec.keywords if k.arg == "response_model"), "")

                is_test = f_name.startswith("test_") or file_layer == LayerType.TEST
                node_type = NodeType.API_ENDPOINT if is_api else (NodeType.TEST_CASE if is_test else NodeType.FUNCTION)
                layer = LayerType.API if is_api else (LayerType.TEST if is_test else file_layer)

                f_node_id = f"func:{rel_path}#{f_name}"
                nodes.append(GraphNode(
                    id=f_node_id,
                    label=f"{http_method} {endpoint_path}" if is_api else f"{f_name}()",
                    file_path=rel_path,
                    node_type=node_type,
                    layer=layer,
                    line_number=item.lineno,
                    end_line_number=getattr(item, "end_lineno", item.lineno),
                    details={
                        "is_api": is_api,
                        "http_method": http_method if is_api else None,
                        "endpoint_path": endpoint_path if is_api else None,
                        "is_test": is_test,
                        "decorators": decorators,
                        "method_name": f_name,
                        "params": self._params(item, endpoint_path),
                        "return_type": response_model or (ast.unparse(item.returns) if item.returns else "")
                    }
                ))

        # Attribute imports and same-file references to the definitions that use them
        definitions = {}
        module_level_names = set()
        for item in tree.body:
            names = {n.id for n in ast.walk(item) if isinstance(n, ast.Name)}
            if isinstance(item, ast.ClassDef):
                definitions[f"class:{rel_path}#{item.name}"] = (item.name, names)
            elif isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                definitions[f"func:{rel_path}#{item.name}"] = (item.name, names)
            else:
                module_level_names |= names

        for local, module, symbol, level, line in imports:
            users = [nid for nid, (_, names) in definitions.items() if local in names]
            if not users and (local in module_level_names or symbol == "*"):
                users = [file_node_id]
            for user in users:
                edges.append(GraphEdge(
                    source=user,
                    target=f"module:{module}",
                    edge_type=EdgeType.IMPORTS,
                    metadata={"symbols": [symbol], "level": level, "line": line}
                ))
        for source, (_, names) in definitions.items():
            for target, (name, _) in definitions.items():
                if source != target and name in names:
                    edges.append(GraphEdge(source=source, target=target, edge_type=EdgeType.CALLS))

        if not nodes:
            nodes.append(GraphNode(
                id=file_node_id,
                label=os.path.basename(file_path),
                file_path=rel_path,
                node_type=NodeType.FILE,
                layer=file_layer,
                line_number=1,
                metrics={"loc": len(lines)}
            ))

        return nodes, edges
