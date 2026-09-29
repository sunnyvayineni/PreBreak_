import ast
import os
from typing import List, Tuple
from parsers.base_parser import BaseParser
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType

class PythonParser(BaseParser):
    """Parser for Python codebases (FastAPI, Flask, Django, SQLAlchemy, Pytest)."""

    def can_parse(self, file_path: str) -> bool:
        return file_path.endswith(".py")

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

        for item in tree.body:
            # 1. Imports
            if isinstance(item, ast.Import):
                for alias in item.names:
                    edges.append(GraphEdge(
                        source=file_node_id,
                        target=f"module:{alias.name}",
                        edge_type=EdgeType.IMPORTS,
                        metadata={"line": item.lineno}
                    ))
            elif isinstance(item, ast.ImportFrom):
                module = item.module or ""
                symbols = [a.name for a in item.names]
                edges.append(GraphEdge(
                    source=file_node_id,
                    target=f"module:{module}",
                    edge_type=EdgeType.IMPORTS,
                    metadata={"symbols": symbols, "line": item.lineno}
                ))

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
                    details={"bases": c_bases}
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

                for dec in item.decorator_list:
                    if isinstance(dec, ast.Call):
                        if isinstance(dec.func, ast.Attribute):
                            dec_name = f"{dec.func.attr}"
                            decorators.append(dec_name)
                            if dec_name.lower() in ["get", "post", "put", "delete", "patch"]:
                                is_api = True
                                http_method = dec_name.upper()
                                if dec.args and isinstance(dec.args[0], ast.Constant):
                                    endpoint_path = str(dec.args[0].value)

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
                        "decorators": decorators
                    }
                ))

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
