import re
import os
from typing import List, Tuple, Dict, Optional
from parsers.base_parser import BaseParser
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType

class JavaParser(BaseParser):
    """Parser for Java source files, Spring Boot components, JPA entities, and JUnit tests."""

    def can_parse(self, file_path: str) -> bool:
        return file_path.endswith(".java")

    def parse_file(self, file_path: str, content: str, project_root: str) -> Tuple[List[GraphNode], List[GraphEdge]]:
        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []
        rel_path = os.path.relpath(file_path, project_root)
        lines = content.split("\n")

        # 1. Create File Node
        file_node_id = f"file:{rel_path}"
        file_layer = LayerType.UNKNOWN

        # Layer heuristics from path
        lower_path = rel_path.lower()
        if "test" in lower_path:
            file_layer = LayerType.TEST
        elif "controller" in lower_path or "api" in lower_path:
            file_layer = LayerType.API
        elif "service" in lower_path:
            file_layer = LayerType.SERVICE
        elif "repository" in lower_path or "dao" in lower_path:
            file_layer = LayerType.REPOSITORY
        elif "model" in lower_path or "entity" in lower_path or "domain" in lower_path or "dto" in lower_path:
            file_layer = LayerType.MODEL
        elif "config" in lower_path:
            file_layer = LayerType.CONFIG
        elif "util" in lower_path:
            file_layer = LayerType.UTIL

        # Extract package and imports
        package_name = ""
        imports: List[str] = []
        for line in lines:
            pkg_match = re.match(r'^\s*package\s+([\w\.]+);', line)
            if pkg_match:
                package_name = pkg_match.group(1)
            imp_match = re.match(r'^\s*import\s+([\w\.\*]+);', line)
            if imp_match:
                imports.append(imp_match.group(1))

        # Check class level annotations
        class_regex = re.compile(
            r'((?:@\w+(?:\([^)]*\))?\s*)*)' # Annotations
            r'(?:public|protected|private|abstract|static|final|\s)*'
            r'(class|interface|enum)\s+(\w+)' # Type & Name
            r'(?:\s+extends\s+([\w\<\>\,\s]+))?' # Extends
            r'(?:\s+implements\s+([\w\<\>\,\s]+))?' # Implements
        )

        for i, line in enumerate(lines):
            match = class_regex.search(line)
            if match and not line.strip().startswith("//"):
                raw_annotations = match.group(1) or ""
                kind = match.group(2)
                class_name = match.group(3)
                extends_name = match.group(4)
                implements_name = match.group(5)

                layer = file_layer
                if "@RestController" in raw_annotations or "@Controller" in raw_annotations:
                    layer = LayerType.API
                elif "@Service" in raw_annotations:
                    layer = LayerType.SERVICE
                elif "@Repository" in raw_annotations:
                    layer = LayerType.REPOSITORY
                elif "@Entity" in raw_annotations or "@Table" in raw_annotations or "@Document" in raw_annotations:
                    layer = LayerType.MODEL
                elif "@Configuration" in raw_annotations:
                    layer = LayerType.CONFIG
                elif "Test" in class_name or "@SpringBootTest" in raw_annotations:
                    layer = LayerType.TEST

                class_node_id = f"class:{rel_path}#{class_name}"
                class_node = GraphNode(
                    id=class_node_id,
                    label=class_name,
                    file_path=rel_path,
                    node_type=NodeType.CLASS if layer != LayerType.TEST else NodeType.TEST_CASE,
                    layer=layer,
                    line_number=i + 1,
                    metrics={"loc": len(lines), "import_count": len(imports)},
                    details={
                        "kind": kind,
                        "package": package_name,
                        "annotations": [a.strip() for a in raw_annotations.split("\n") if a.strip()],
                        "extends": extends_name.strip() if extends_name else None,
                        "implements": implements_name.strip() if implements_name else None
                    }
                )
                nodes.append(class_node)

                # Inheritance edges
                if extends_name:
                    for ext in extends_name.split(","):
                        ext_clean = ext.strip().split("<")[0]
                        edges.append(GraphEdge(
                            source=class_node_id,
                            target=f"ref:{ext_clean}",
                            edge_type=EdgeType.EXTENDS
                        ))

                if implements_name:
                    for imp in implements_name.split(","):
                        imp_clean = imp.strip().split("<")[0]
                        edges.append(GraphEdge(
                            source=class_node_id,
                            target=f"ref:{imp_clean}",
                            edge_type=EdgeType.IMPLEMENTS
                        ))

        # 2. Extract Methods & API Endpoints & Tests
        method_regex = re.compile(
            r'((?:@\w+(?:\([^)]*\))?\s*)*)' # Annotations
            r'(?:public|protected|private|static|final|synchronized|\s)+'
            r'([\w\<\>\[\]]+)\s+' # Return type
            r'(\w+)\s*\(([^)]*)\)' # Method name and params
        )

        current_class_id = nodes[0].id if nodes else file_node_id

        for i, line in enumerate(lines):
            m_match = method_regex.search(line)
            if m_match and not line.strip().startswith("//") and not any(kw in line for kw in ["if ", "while ", "for ", "switch ", "catch "]):
                raw_annot = m_match.group(1) or ""
                return_type = m_match.group(2)
                method_name = m_match.group(3)
                params = m_match.group(4)

                if method_name in ["equals", "hashCode", "toString", "getter", "setter"]:
                    continue

                # Check if it's an API endpoint
                is_api = any(a in raw_annot for a in ["@GetMapping", "@PostMapping", "@PutMapping", "@DeleteMapping", "@RequestMapping", "@PatchMapping"])
                is_test = "@Test" in raw_annot or method_name.startswith("test")

                method_node_id = f"method:{rel_path}#{method_name}"
                method_layer = LayerType.API if is_api else (LayerType.TEST if is_test else file_layer)
                method_type = NodeType.API_ENDPOINT if is_api else (NodeType.TEST_CASE if is_test else NodeType.METHOD)

                # Extract endpoint path if API
                endpoint_path = ""
                http_method = "GET"
                if is_api:
                    path_match = re.search(r'@(?:Get|Post|Put|Delete|Patch|Request)Mapping\s*\(\s*(?:value\s*=\s*)?["\']([^"\']*)["\']', raw_annot)
                    if path_match:
                        endpoint_path = path_match.group(1)
                    if "@PostMapping" in raw_annot:
                        http_method = "POST"
                    elif "@PutMapping" in raw_annot:
                        http_method = "PUT"
                    elif "@DeleteMapping" in raw_annot:
                        http_method = "DELETE"
                    elif "@PatchMapping" in raw_annot:
                        http_method = "PATCH"

                method_node = GraphNode(
                    id=method_node_id,
                    label=f"{http_method} {endpoint_path}" if is_api else f"{method_name}()",
                    file_path=rel_path,
                    node_type=method_type,
                    layer=method_layer,
                    line_number=i + 1,
                    metrics={},
                    details={
                        "return_type": return_type,
                        "parameters": params,
                        "is_api": is_api,
                        "http_method": http_method if is_api else None,
                        "endpoint_path": endpoint_path if is_api else None,
                        "is_test": is_test
                    }
                )
                nodes.append(method_node)

                # Link class to method
                edges.append(GraphEdge(
                    source=current_class_id,
                    target=method_node_id,
                    edge_type=EdgeType.EXPOSES if is_api else (EdgeType.TESTS if is_test else EdgeType.CALLS)
                ))

        # 3. Extract Field Injections & Member Variables
        field_regex = re.compile(
            r'^\s*(?:@\w+\s+)*(?:private|protected|public)?\s*(?:final\s+)?([A-Z]\w*(?:<[\w\<\>,\s]+>)?)\s+(\w+)\s*;'
        )
        for i, line in enumerate(lines):
            f_match = field_regex.search(line)
            if f_match and not line.strip().startswith("//"):
                raw_type = f_match.group(1)
                field_name = f_match.group(2)
                # Strip generics
                dep_type = raw_type.split("<")[0].strip()
                if dep_type not in ["String", "Long", "Integer", "Double", "Float", "Boolean", "List", "Set", "Map", "Optional", "Date", "BigDecimal"]:
                    edges.append(GraphEdge(
                        source=current_class_id,
                        target=f"ref:{dep_type}",
                        edge_type=EdgeType.DEPENDS_ON,
                        metadata={"field_name": field_name, "type": dep_type, "line": i + 1}
                    ))

        # 4. Extract Method Invocation References in body
        call_regex = re.compile(r'(\b[a-zA-Z_]\w*)\s*\.\s*([a-zA-Z_]\w*)\s*\(')
        for i, line in enumerate(lines):
            if not line.strip().startswith("//"):
                for obj_name, invoked_method in call_regex.findall(line):
                    if obj_name not in ["this", "super", "System", "Math", "Arrays", "Collections", "Objects", "Optional", "String", "Stream", "log", "logger"]:
                        edges.append(GraphEdge(
                            source=current_class_id,
                            target=f"ref:{obj_name}",
                            edge_type=EdgeType.CALLS,
                            metadata={"method": invoked_method, "line": i + 1}
                        ))

        # Create primary File Node if no classes were extracted
        if not nodes:
            file_node = GraphNode(
                id=file_node_id,
                label=os.path.basename(file_path),
                file_path=rel_path,
                node_type=NodeType.FILE,
                layer=file_layer,
                line_number=1,
                metrics={"loc": len(lines)}
            )
            nodes.append(file_node)

        return nodes, edges
