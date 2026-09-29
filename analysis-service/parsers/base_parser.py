from abc import ABC, abstractmethod
from typing import List, Tuple
from models.schemas import GraphNode, GraphEdge

class BaseParser(ABC):
    """Abstract base class for static source code AST parsers."""

    @abstractmethod
    def can_parse(self, file_path: str) -> bool:
        """Check if parser handles this file."""
        pass

    @abstractmethod
    def parse_file(self, file_path: str, content: str, project_root: str) -> Tuple[List[GraphNode], List[GraphEdge]]:
        """Parse source file into AST nodes and direct intra-file edges."""
        pass
