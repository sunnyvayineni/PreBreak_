from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field
from enum import Enum

class LayerType(str, Enum):
    FRONTEND = "FRONTEND"
    API = "API"
    SERVICE = "SERVICE"
    REPOSITORY = "REPOSITORY"
    MODEL = "MODEL"
    DATABASE = "DATABASE"
    TEST = "TEST"
    CONFIG = "CONFIG"
    UTIL = "UTIL"
    UNKNOWN = "UNKNOWN"

class NodeType(str, Enum):
    FILE = "FILE"
    CLASS = "CLASS"
    FUNCTION = "FUNCTION"
    METHOD = "METHOD"
    API_ENDPOINT = "API_ENDPOINT"
    DB_ENTITY = "DB_ENTITY"
    TEST_CASE = "TEST_CASE"
    FRONTEND_COMPONENT = "FRONTEND_COMPONENT"

class EdgeType(str, Enum):
    IMPORTS = "IMPORTS"
    CALLS = "CALLS"
    EXTENDS = "EXTENDS"
    IMPLEMENTS = "IMPLEMENTS"
    USES = "USES"
    DEPENDS_ON = "DEPENDS_ON"
    EXPOSES = "EXPOSES"
    QUERIES = "QUERIES"
    TESTS = "TESTS"
    REFERENCES = "REFERENCES"

class FindingSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class FindingCategory(str, Enum):
    SECURITY = "SECURITY"
    QUALITY = "QUALITY"
    PERFORMANCE = "PERFORMANCE"
    ARCHITECTURE = "ARCHITECTURE"
    TESTING = "TESTING"

class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class GraphNode(BaseModel):
    id: str
    label: str
    file_path: str
    node_type: NodeType
    layer: LayerType
    line_number: Optional[int] = 1
    end_line_number: Optional[int] = 1
    metrics: Dict[str, Any] = Field(default_factory=dict)
    details: Dict[str, Any] = Field(default_factory=dict)

class GraphEdge(BaseModel):
    source: str
    target: str
    edge_type: EdgeType
    weight: float = 1.0
    metadata: Dict[str, Any] = Field(default_factory=dict)

class Finding(BaseModel):
    id: str
    category: FindingCategory
    severity: FindingSeverity
    title: str
    file_path: str
    line_number: Optional[int] = 1
    evidence: str
    explanation: str
    remediation: str

class EngineeringHealth(BaseModel):
    overall_score: int
    architecture: int
    code_quality: int
    security: int
    testing: int
    performance: int
    maintainability: int
    findings_count: Dict[str, int]
    summary: str

class ImpactAnalysisRequest(BaseModel):
    project_id: str
    component_id: str
    component_name: Optional[str] = None
    file_path: Optional[str] = None

class ImpactAnalysisResult(BaseModel):
    target_component: GraphNode
    risk_level: RiskLevel
    risk_score: int = Field(ge=0, le=100)
    risk_evidence: List[str]
    direct_dependents: List[GraphNode]
    indirect_dependents: List[GraphNode]
    affected_files: List[str]
    affected_apis: List[GraphNode]
    affected_database_entities: List[GraphNode]
    affected_frontend_components: List[GraphNode]
    affected_tests: List[GraphNode]
    dependency_chain: List[List[str]]
    blast_radius_score: int
    ai_explanation: Optional[str] = None
    refactoring_recommendations: List[str] = Field(default_factory=list)

class ProjectAnalysisRequest(BaseModel):
    project_id: str
    project_path: str
    project_name: Optional[str] = None

class ProjectAnalysisResponse(BaseModel):
    project_id: str
    detected_technologies: List[str]
    primary_language: str
    frameworks: List[str]
    total_files: int
    total_components: int
    total_dependencies: int
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    findings: List[Finding]
    health: EngineeringHealth
    timestamp: str

class AIExplanationRequest(BaseModel):
    project_id: str
    prompt: str
    selected_component_id: Optional[str] = None
    impact_data: Optional[Dict[str, Any]] = None
    conversation_history: Optional[List[Dict[str, str]]] = Field(default_factory=list)

class AIExplanationResponse(BaseModel):
    response: str
    grounded_evidence: List[str]
    suggested_actions: List[str]
