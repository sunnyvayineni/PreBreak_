export interface GraphNode {
  id: string;
  label: string;
  file_path: string;
  node_type: string;
  layer: string;
  line_number?: number;
  metrics?: Record<string, any>;
  details?: Record<string, any>;
}

export interface GraphEdge {
  source: string;
  target: string;
  edge_type: string;
  weight?: number;
  metadata?: Record<string, any>;
}

export interface Finding {
  id: string;
  category: 'SECURITY' | 'QUALITY' | 'PERFORMANCE' | 'ARCHITECTURE' | 'TESTING';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  file_path: string;
  line_number: number;
  evidence: string;
  explanation: string;
  remediation: string;
}

export interface EngineeringHealth {
  overall_score: number;
  architecture: number;
  code_quality: number;
  security: number;
  testing: number;
  performance: number;
  maintainability: number;
  findings_count: Record<string, number>;
  summary: string;
}

export interface ImpactResult {
  target_component: GraphNode;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  risk_score: number;
  risk_evidence: string[];
  direct_dependents: GraphNode[];
  indirect_dependents: GraphNode[];
  affected_files: string[];
  affected_apis: GraphNode[];
  affected_database_entities: GraphNode[];
  affected_frontend_components: GraphNode[];
  affected_tests: GraphNode[];
  dependency_chain: string[][];
  blast_radius_score: number;
  refactoring_recommendations: string[];
}

export interface ProjectData {
  id: number;
  name: string;
  description: string;
  repositoryUrl: string;
  primaryLanguage: string;
  totalFiles: number;
  totalComponents: number;
  totalDependencies: number;
  healthScore: number;
  analysisStatus: string;
  lastAnalyzedAt: string;
}

// Initial Mock data for instant exploration & demo mode
export const SHOPSPHERE_PROJECT: ProjectData = {
  id: 1,
  name: 'ShopSphere E-Commerce',
  description: 'Multi-tier Spring Boot & React distributed e-commerce application.',
  repositoryUrl: 'https://github.com/devpilot-demo/shopsphere',
  primaryLanguage: 'Java / TypeScript',
  totalFiles: 28,
  totalComponents: 42,
  totalDependencies: 68,
  healthScore: 78,
  analysisStatus: 'COMPLETED',
  lastAnalyzedAt: 'Just now',
};

export const SHOPSPHERE_HEALTH: EngineeringHealth = {
  overall_score: 78,
  architecture: 82,
  code_quality: 74,
  security: 65,
  testing: 60,
  performance: 70,
  maintainability: 76,
  findings_count: {
    total: 6,
    critical: 1,
    high: 2,
    medium: 2,
    low: 1,
    security: 2,
    quality: 2,
    performance: 1,
    testing: 1,
  },
  summary:
    'Analysis of 42 components across 28 files. Identified 1 critical hardcoded API secret, 1 N+1 database loop, and missing test coverage on PaymentService.',
};

export const SHOPSPHERE_FINDINGS: Finding[] = [
  {
    id: 'SEC-0001',
    category: 'SECURITY',
    severity: 'CRITICAL',
    title: 'Exposed Hardcoded API Secret in application.properties',
    file_path: 'src/main/resources/application.properties',
    line_number: 6,
    evidence: 'app.payment.gateway.api_key=sk_live_99283719283719283712',
    explanation: 'Static credentials checked into version control risk unauthorized API compromise.',
    remediation: 'Store credentials in environment variables (e.g., PAYMENT_API_KEY) and access via Spring @Value.',
  },
  {
    id: 'PERF-0001',
    category: 'PERFORMANCE',
    severity: 'HIGH',
    title: 'N+1 Database Query in Order Processing Loop',
    file_path: 'src/main/java/com/shopsphere/service/OrderService.java',
    line_number: 35,
    evidence: 'inventoryRepository.findByProductId(item.getProductId()) invoked inside order item loop.',
    explanation: 'Individual queries inside loops incur severe database latency under multi-item checkout.',
    remediation: 'Batch query inventories via findAllByProductIdIn(productIds) before entering the loop.',
  },
  {
    id: 'TEST-0001',
    category: 'TESTING',
    severity: 'HIGH',
    title: 'Missing Unit/Integration Test Suite for PaymentService',
    file_path: 'src/main/java/com/shopsphere/service/PaymentService.java',
    line_number: 1,
    evidence: 'Service has 3 caller dependencies but 0 associated test classes in test source directory.',
    explanation: 'Uncovered transaction logic can lead to unhandled checkout payment exceptions.',
    remediation: 'Implement PaymentServiceTest with Mockito stubs for gateway responses.',
  },
  {
    id: 'QUAL-0001',
    category: 'QUALITY',
    severity: 'MEDIUM',
    title: 'High Coupling: OrderService coordinates 5 distinct dependencies',
    file_path: 'src/main/java/com/shopsphere/service/OrderService.java',
    line_number: 16,
    evidence: 'Depends on OrderRepository, PaymentService, InventoryService, NotificationService, InventoryRepository.',
    explanation: 'Violates Single Responsibility Principle; changes in notification or inventory cascade into order state.',
    remediation: 'Introduce domain events (OrderCreatedEvent) with Spring @EventListener decoupling.',
  },
  {
    id: 'SEC-0002',
    category: 'SECURITY',
    severity: 'MEDIUM',
    title: 'Permissive Wildcard CORS Configuration',
    file_path: 'src/main/java/com/shopsphere/config/SecurityConfig.java',
    line_number: 28,
    evidence: 'allowedOriginPatterns = List.of("*")',
    explanation: 'Wildcard cross-origin resource sharing permits cross-site requests from untrusted origins.',
    remediation: 'Restrict origins to authorized domain names in production configuration profiles.',
  },
];

export const SHOPSPHERE_NODES: GraphNode[] = [
  // Frontend
  { id: 'fe:CheckoutPage', label: '<CheckoutPage />', file_path: 'frontend/src/pages/CheckoutPage.tsx', node_type: 'FRONTEND_COMPONENT', layer: 'FRONTEND', line_number: 12 },
  { id: 'fe:CheckoutButton', label: '<CheckoutButton />', file_path: 'frontend/src/components/CheckoutButton.tsx', node_type: 'FRONTEND_COMPONENT', layer: 'FRONTEND', line_number: 5 },
  { id: 'fe:OrderSummary', label: '<OrderSummary />', file_path: 'frontend/src/components/OrderSummary.tsx', node_type: 'FRONTEND_COMPONENT', layer: 'FRONTEND', line_number: 8 },

  // API Layer
  { id: 'api:OrderController', label: 'POST /api/v1/orders/checkout', file_path: 'src/main/java/com/shopsphere/controller/OrderController.java', node_type: 'API_ENDPOINT', layer: 'API', line_number: 22 },
  { id: 'api:PaymentController', label: 'POST /api/v1/payments/verify', file_path: 'src/main/java/com/shopsphere/controller/PaymentController.java', node_type: 'API_ENDPOINT', layer: 'API', line_number: 18 },

  // Service Layer
  { id: 'service:OrderService', label: 'OrderService', file_path: 'src/main/java/com/shopsphere/service/OrderService.java', node_type: 'CLASS', layer: 'SERVICE', line_number: 15 },
  { id: 'service:PaymentService', label: 'PaymentService', file_path: 'src/main/java/com/shopsphere/service/PaymentService.java', node_type: 'CLASS', layer: 'SERVICE', line_number: 12 },
  { id: 'service:InventoryService', label: 'InventoryService', file_path: 'src/main/java/com/shopsphere/service/InventoryService.java', node_type: 'CLASS', layer: 'SERVICE', line_number: 10 },
  { id: 'service:NotificationService', label: 'NotificationService', file_path: 'src/main/java/com/shopsphere/service/NotificationService.java', node_type: 'CLASS', layer: 'SERVICE', line_number: 8 },

  // Repository Layer
  { id: 'repo:OrderRepository', label: 'OrderRepository', file_path: 'src/main/java/com/shopsphere/repository/OrderRepository.java', node_type: 'CLASS', layer: 'REPOSITORY', line_number: 10 },
  { id: 'repo:InventoryRepository', label: 'InventoryRepository', file_path: 'src/main/java/com/shopsphere/repository/InventoryRepository.java', node_type: 'CLASS', layer: 'REPOSITORY', line_number: 9 },

  // Models
  { id: 'model:Order', label: 'Order Entity', file_path: 'src/main/java/com/shopsphere/model/Order.java', node_type: 'DB_ENTITY', layer: 'MODEL', line_number: 8 },
  { id: 'model:OrderItem', label: 'OrderItem Entity', file_path: 'src/main/java/com/shopsphere/model/OrderItem.java', node_type: 'DB_ENTITY', layer: 'MODEL', line_number: 7 },
  { id: 'model:Inventory', label: 'Inventory Entity', file_path: 'src/main/java/com/shopsphere/model/Inventory.java', node_type: 'DB_ENTITY', layer: 'MODEL', line_number: 6 },

  // Tests
  { id: 'test:OrderServiceTest', label: 'OrderServiceTest', file_path: 'src/test/java/com/shopsphere/OrderServiceTest.java', node_type: 'TEST_CASE', layer: 'TEST', line_number: 14 },
  { id: 'test:OrderControllerTest', label: 'OrderControllerTest', file_path: 'src/test/java/com/shopsphere/OrderControllerTest.java', node_type: 'TEST_CASE', layer: 'TEST', line_number: 12 },
];

export const SHOPSPHERE_EDGES: GraphEdge[] = [
  { source: 'fe:CheckoutPage', target: 'fe:CheckoutButton', edge_type: 'IMPORTS' },
  { source: 'fe:CheckoutButton', target: 'api:OrderController', edge_type: 'INVOKES_API' },
  { source: 'api:OrderController', target: 'service:OrderService', edge_type: 'DEPENDS_ON' },
  { source: 'service:OrderService', target: 'service:PaymentService', edge_type: 'CALLS' },
  { source: 'service:OrderService', target: 'service:InventoryService', edge_type: 'CALLS' },
  { source: 'service:OrderService', target: 'service:NotificationService', edge_type: 'CALLS' },
  { source: 'service:OrderService', target: 'repo:OrderRepository', edge_type: 'DEPENDS_ON' },
  { source: 'service:OrderService', target: 'repo:InventoryRepository', edge_type: 'DEPENDS_ON' },
  { source: 'repo:OrderRepository', target: 'model:Order', edge_type: 'USES' },
  { source: 'repo:InventoryRepository', target: 'model:Inventory', edge_type: 'USES' },
  { source: 'test:OrderServiceTest', target: 'service:OrderService', edge_type: 'TESTS' },
  { source: 'test:OrderControllerTest', target: 'api:OrderController', edge_type: 'TESTS' },
];
