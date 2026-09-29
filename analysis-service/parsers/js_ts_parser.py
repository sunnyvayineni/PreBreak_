import re
import os
from typing import List, Tuple, Dict
from parsers.base_parser import BaseParser
from models.schemas import GraphNode, GraphEdge, NodeType, LayerType, EdgeType

class JsTsParser(BaseParser):
    """Parser for JavaScript, TypeScript, React components, and Next.js / Express routes."""

    def can_parse(self, file_path: str) -> bool:
        return any(file_path.endswith(ext) for ext in [".js", ".jsx", ".ts", ".tsx", ".mjs"])

    def parse_file(self, file_path: str, content: str, project_root: str) -> Tuple[List[GraphNode], List[GraphEdge]]:
        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []
        rel_path = os.path.relpath(file_path, project_root)
        lines = content.split("\n")

        # Layer determination
        lower_path = rel_path.lower()
        file_layer = LayerType.FRONTEND
        if "test" in lower_path or "spec" in lower_path:
            file_layer = LayerType.TEST
        elif "api" in lower_path or "route" in lower_path or "controller" in lower_path or "server" in lower_path:
            file_layer = LayerType.API
        elif "service" in lower_path or "store" in lower_path or "hook" in lower_path:
            file_layer = LayerType.SERVICE
        elif "model" in lower_path or "types" in lower_path or "schema" in lower_path:
            file_layer = LayerType.MODEL
        elif "config" in lower_path:
            file_layer = LayerType.CONFIG
        elif "util" in lower_path or "lib" in lower_path:
            file_layer = LayerType.UTIL

        file_node_id = f"file:{rel_path}"
        primary_node_id = file_node_id

        # 1. Imports extraction
        import_regex = re.compile(
            r'import\s+(?:(?:\{([^}]+)\}|\*\s+as\s+(\w+)|(\w+))\s+from\s+)?[\'"]([^\'"]+)[\'"]'
        )
        for i, line in enumerate(lines):
            match = import_regex.search(line)
            if match:
                named_imports = match.group(1)
                alias_import = match.group(2)
                default_import = match.group(3)
                module_path = match.group(4)

                symbols = []
                if named_imports:
                    symbols.extend([s.strip().split(" as ")[0] for s in named_imports.split(",") if s.strip()])
                if default_import:
                    symbols.append(default_import.strip())
                if alias_import:
                    symbols.append(alias_import.strip())

                edges.append(GraphEdge(
                    source=file_node_id,
                    target=f"module:{module_path}",
                    edge_type=EdgeType.IMPORTS,
                    metadata={"symbols": symbols, "line": i + 1}
                ))

        # 2. React Components & Function Declarations
        func_regex = re.compile(
            r'(?:export\s+(?:default\s+)?)?'
            r'(?:async\s+)?'
            r'(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[a-zA-Z_]\w*)\s*=>)'
        )

        class_regex = re.compile(r'(?:export\s+(?:default\s+)?)?class\s+(\w+)(?:\s+extends\s+(\w+))?')

        # React Component heuristic: PascalCase name and JSX or hooks in body
        is_react_file = any(kw in content for kw in ["useState", "useEffect", "useCallback", "useMemo", "useContext", "return (", "return <", "</"])

        for i, line in enumerate(lines):
            # Class match
            c_match = class_regex.search(line)
            if c_match and not line.strip().startswith("//"):
                c_name = c_match.group(1)
                c_extends = c_match.group(2)
                c_node_id = f"class:{rel_path}#{c_name}"
                primary_node_id = c_node_id
                nodes.append(GraphNode(
                    id=c_node_id,
                    label=c_name,
                    file_path=rel_path,
                    node_type=NodeType.CLASS,
                    layer=file_layer,
                    line_number=i + 1,
                    metrics={"loc": len(lines)},
                    details={"extends": c_extends}
                ))
                if c_extends:
                    edges.append(GraphEdge(
                        source=c_node_id,
                        target=f"ref:{c_extends}",
                        edge_type=EdgeType.EXTENDS
                    ))

            # Function match
            f_match = func_regex.search(line)
            if f_match and not line.strip().startswith("//"):
                func_name = f_match.group(1) or f_match.group(2)
                if not func_name:
                    continue

                is_component = func_name[0].isupper() and is_react_file
                is_test = file_layer == LayerType.TEST or func_name.startswith("test")

                node_type = NodeType.FRONTEND_COMPONENT if is_component else (NodeType.TEST_CASE if is_test else NodeType.FUNCTION)
                layer = LayerType.FRONTEND if is_component else file_layer

                f_node_id = f"func:{rel_path}#{func_name}"
                if not nodes:
                    primary_node_id = f_node_id

                nodes.append(GraphNode(
                    id=f_node_id,
                    label=f"<{func_name} />" if is_component else f"{func_name}()",
                    file_path=rel_path,
                    node_type=node_type,
                    layer=layer,
                    line_number=i + 1,
                    metrics={},
                    details={"is_component": is_component, "is_test": is_test}
                ))

        # 3. Detect API Calls (fetch, axios)
        api_call_regex = re.compile(r'(?:fetch|axios\.(?:get|post|put|delete|patch))\s*\(\s*[`\'"]([^\'"`]+)[`\'"]')
        for i, line in enumerate(lines):
            for endpoint in api_call_regex.findall(line):
                edges.append(GraphEdge(
                    source=primary_node_id,
                    target=f"api:{endpoint}",
                    edge_type=EdgeType.USES,
                    metadata={"line": i + 1, "endpoint": endpoint}
                ))

        # 4. Detect Test blocks (describe, it, test)
        test_block_regex = re.compile(r'(?:describe|it|test)\s*\(\s*[\'"]([^\'"]+)[\'"]')
        for i, line in enumerate(lines):
            t_match = test_block_regex.search(line)
            if t_match:
                test_title = t_match.group(1)
                t_node_id = f"test:{rel_path}#{test_title}"
                nodes.append(GraphNode(
                    id=t_node_id,
                    label=f"test: {test_title}",
                    file_path=rel_path,
                    node_type=NodeType.TEST_CASE,
                    layer=LayerType.TEST,
                    line_number=i + 1,
                    metrics={},
                    details={"title": test_title}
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
