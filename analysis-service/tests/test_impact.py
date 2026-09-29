import pytest
import networkx as nx
from models.schemas import GraphNode, NodeType, LayerType, RiskLevel
from impact.impact_engine import ImpactEngine

def test_change_impact_traversal():
    g = nx.DiGraph()

    # Create multi-tier architecture nodes
    # DB Model -> Repository -> Service -> Controller -> Frontend
    # Plus a Test testing the Service
    node_model = GraphNode(id="model:Order", label="Order", file_path="Order.java", node_type=NodeType.DB_ENTITY, layer=LayerType.MODEL)
    node_repo = GraphNode(id="repo:OrderRepository", label="OrderRepository", file_path="OrderRepository.java", node_type=NodeType.CLASS, layer=LayerType.REPOSITORY)
    node_service = GraphNode(id="service:OrderService", label="OrderService", file_path="OrderService.java", node_type=NodeType.CLASS, layer=LayerType.SERVICE)
    node_controller = GraphNode(id="api:OrderController", label="OrderController", file_path="OrderController.java", node_type=NodeType.API_ENDPOINT, layer=LayerType.API)
    node_frontend = GraphNode(id="fe:CheckoutPage", label="<CheckoutPage />", file_path="CheckoutPage.tsx", node_type=NodeType.FRONTEND_COMPONENT, layer=LayerType.FRONTEND)
    node_test = GraphNode(id="test:OrderServiceTest", label="OrderServiceTest", file_path="OrderServiceTest.java", node_type=NodeType.TEST_CASE, layer=LayerType.TEST)

    nodes = {
        node_model.id: node_model,
        node_repo.id: node_repo,
        node_service.id: node_service,
        node_controller.id: node_controller,
        node_frontend.id: node_frontend,
        node_test.id: node_test
    }

    for n in nodes.values():
        g.add_node(n.id)

    # Dependencies: Controller depends on Service, Frontend calls Controller, Repo depends on Model, Service depends on Repo, Test tests Service
    g.add_edge(node_controller.id, node_service.id)
    g.add_edge(node_frontend.id, node_controller.id)
    g.add_edge(node_service.id, node_repo.id)
    g.add_edge(node_repo.id, node_model.id)
    g.add_edge(node_test.id, node_service.id)

    # Test change impact when modifying OrderService
    impact = ImpactEngine.analyze_impact(g, nodes, "service:OrderService")

    # OrderController and OrderServiceTest directly depend on OrderService
    direct_ids = [d.id for d in impact.direct_dependents]
    assert node_controller.id in direct_ids
    assert node_test.id in direct_ids

    # CheckoutPage indirectly depends on OrderService (via OrderController)
    indirect_ids = [ind.id for ind in impact.indirect_dependents]
    assert node_frontend.id in indirect_ids

    # Check affected APIs and Tests
    assert any(a.id == node_controller.id for a in impact.affected_apis)
    assert any(t.id == node_test.id for t in impact.affected_tests)
    assert impact.risk_score > 30
    assert len(impact.risk_evidence) > 0
