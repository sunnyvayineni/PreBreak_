'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import { RiskMeter } from '@/components/RiskMeter';
import {
  SHOPSPHERE_NODES,
  GraphNode,
  ImpactResult,
} from '@/lib/api';
import {
  Zap,
  Layers,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  FileCode2,
  Network,
  Sparkles,
  Search,
  ExternalLink,
  ChevronRight,
  BotMessageSquare,
} from 'lucide-react';

export default function ChangeImpactPage() {
  const [nodes] = useState<GraphNode[]>(SHOPSPHERE_NODES);
  const [selectedId, setSelectedId] = useState<string>('service:OrderService');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Computed / simulated impact state
  const selectedNode = nodes.find((n) => n.id === selectedId) || nodes[0];

  // Default computed impact for OrderService demo
  const [impactData, setImpactData] = useState<ImpactResult>({
    target_component: selectedNode,
    risk_level: 'HIGH',
    risk_score: 50,
    blast_radius_score: 45,
    risk_evidence: [
      '3 components directly depend on this service in the graph.',
      'API Surface Exposure: Directly affects POST /api/v1/orders/checkout.',
      'Core business logic tier change may affect multi-layer transaction guarantees.',
      'Safeguarded by 2 automated test suites (OrderServiceTest, OrderControllerTest).',
    ],
    direct_dependents: [
      { id: 'api:OrderController', label: 'POST /api/v1/orders/checkout', file_path: 'src/main/java/com/shopsphere/controller/OrderController.java', node_type: 'API_ENDPOINT', layer: 'API' },
      { id: 'test:OrderServiceTest', label: 'OrderServiceTest', file_path: 'src/test/java/com/shopsphere/OrderServiceTest.java', node_type: 'TEST_CASE', layer: 'TEST' },
    ],
    indirect_dependents: [
      { id: 'fe:CheckoutButton', label: '<CheckoutButton />', file_path: 'frontend/src/components/CheckoutButton.tsx', node_type: 'FRONTEND_COMPONENT', layer: 'FRONTEND' },
      { id: 'fe:CheckoutPage', label: '<CheckoutPage />', file_path: 'frontend/src/pages/CheckoutPage.tsx', node_type: 'FRONTEND_COMPONENT', layer: 'FRONTEND' },
    ],
    affected_apis: [
      { id: 'api:OrderController', label: 'POST /api/v1/orders/checkout', file_path: 'src/main/java/com/shopsphere/controller/OrderController.java', node_type: 'API_ENDPOINT', layer: 'API' },
    ],
    affected_database_entities: [
      { id: 'model:Order', label: 'Order Entity', file_path: 'src/main/java/com/shopsphere/model/Order.java', node_type: 'DB_ENTITY', layer: 'MODEL' },
      { id: 'model:OrderItem', label: 'OrderItem Entity', file_path: 'src/main/java/com/shopsphere/model/OrderItem.java', node_type: 'DB_ENTITY', layer: 'MODEL' },
    ],
    affected_frontend_components: [
      { id: 'fe:CheckoutButton', label: '<CheckoutButton />', file_path: 'frontend/src/components/CheckoutButton.tsx', node_type: 'FRONTEND_COMPONENT', layer: 'FRONTEND' },
    ],
    affected_tests: [
      { id: 'test:OrderServiceTest', label: 'OrderServiceTest', file_path: 'src/test/java/com/shopsphere/OrderServiceTest.java', node_type: 'TEST_CASE', layer: 'TEST' },
      { id: 'test:OrderControllerTest', label: 'OrderControllerTest', file_path: 'src/test/java/com/shopsphere/OrderControllerTest.java', node_type: 'TEST_CASE', layer: 'TEST' },
    ],
    affected_files: [
      'src/main/java/com/shopsphere/service/OrderService.java',
      'src/main/java/com/shopsphere/controller/OrderController.java',
      'src/test/java/com/shopsphere/OrderServiceTest.java',
      'frontend/src/components/CheckoutButton.tsx',
    ],
    dependency_chain: [
      ['fe:CheckoutPage', 'fe:CheckoutButton', 'api:OrderController', 'service:OrderService'],
      ['test:OrderServiceTest', 'service:OrderService'],
    ],
    refactoring_recommendations: [
      'Ensure backward compatibility for the POST /api/v1/orders/checkout endpoint payload contract.',
      'Re-run OrderServiceTest and OrderControllerTest suites before committing modifications.',
      'Decouple the synchronous PaymentService and NotificationService calls using application events.',
    ],
  });

  const handleSelectComponent = async (node: GraphNode) => {
    setSelectedId(node.id);
    setIsSimulating(true);

    try {
      const res = await fetch('http://localhost:8000/impact-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: '1',
          component_id: node.id,
          component_name: node.label,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setImpactData(data);
      }
    } catch (e) {
      // Keep rich demo state if backend is busy
    } finally {
      setIsSimulating(false);
    }
  };

  const filteredNodes = nodes.filter(
    (n) =>
      n.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.file_path.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.layer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Change Impact Analysis Simulator"
        subtitle="Predict cascading blast radius, affected APIs, downstream UI, and broken tests before modifying code."
      />

      <div className="p-8 max-w-7xl mx-auto space-y-6">
        {/* Simple User Guidance Banner */}
        <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-accent text-white font-bold text-xs flex items-center justify-center font-mono shrink-0">💡</span>
            <p className="text-secondaryText leading-relaxed">
              <strong className="text-primaryText font-semibold">How to use this Simulator:</strong> Click any demo component below (or search a class name) to immediately see its <span className="text-primaryText font-semibold">Blast Radius Risk</span>, affected REST APIs, UI buttons, and tests that could break.
            </p>
          </div>
          <span className="text-[11px] font-mono text-mutedText whitespace-nowrap">Step 3 of 6 · Change Impact Intelligence</span>
        </div>

        {/* Top Target Selector & Quick Pick */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase text-accent font-bold flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                <span>Target Component Selection</span>
              </div>
              <h2 className="text-lg font-bold text-primaryText">
                What component do you want to modify?
              </h2>
            </div>

            {/* Quick Demo Pickers */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-mutedText">Demo Targets:</span>
              {['service:OrderService', 'service:PaymentService', 'api:OrderController', 'fe:CheckoutButton'].map((id) => {
                const targetNode = nodes.find((n) => n.id === id);
                if (!targetNode) return null;
                const isSelected = selectedId === id;
                return (
                  <button
                    key={id}
                    onClick={() => handleSelectComponent(targetNode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                      isSelected
                        ? 'bg-accent text-white font-bold shadow-md shadow-accent/20'
                        : 'bg-secondary text-secondaryText hover:text-primaryText border border-border'
                    }`}
                  >
                    {targetNode.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Dropdown Selector */}
          <div className="relative">
            <Search className="w-4 h-4 text-mutedText absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by class name, file path, or layer (e.g. OrderService, CheckoutButton, Controller)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
            />
          </div>

          {searchTerm && (
            <div className="max-h-48 overflow-y-auto rounded-xl bg-secondary border border-border divide-y divide-border/60">
              {filteredNodes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    handleSelectComponent(n);
                    setSearchTerm('');
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-tertiary flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primaryText">{n.label}</span>
                    <span className="text-[10px] font-mono text-mutedText">{n.file_path}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-tertiary text-accent">
                    {n.layer}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Simulator Results Header */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Target Component Card */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-mutedText">Selected Target</span>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-accent/20 text-accent uppercase">
                {selectedNode.layer}
              </span>
            </div>

            <div>
              <h3 className="text-xl font-mono font-extrabold text-primaryText">
                {selectedNode.label}
              </h3>
              <p className="text-xs font-mono text-mutedText mt-1 truncate">
                {selectedNode.file_path}
              </p>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-secondaryText">
              <span>AST Type:</span>
              <span className="font-mono text-primaryText">{selectedNode.node_type}</span>
            </div>
          </div>

          {/* Risk Meter Component */}
          <div className="lg:col-span-2">
            <RiskMeter score={impactData.risk_score} level={impactData.risk_level} />
          </div>
        </div>

        {/* Concrete Deterministic Evidence List */}
        <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-warning" />
              <h3 className="text-sm font-bold text-primaryText">Deterministic Risk Evidence</h3>
            </div>
            <span className="text-xs font-mono text-mutedText">Calculated via Graph Traversal</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {impactData.risk_evidence.map((ev, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-secondary border border-border/80 text-xs text-secondaryText flex items-start gap-2.5"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                <span className="leading-relaxed">{ev}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Cascading Impact Ripple Flow Diagram */}
        <div className="p-6 rounded-2xl bg-card border border-border space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h3 className="text-sm font-bold text-primaryText">Cascading Impact Ripple Propagation</h3>
              <p className="text-xs text-mutedText">Trace how modifications ripple through architectural tiers</p>
            </div>
            <span className="text-xs font-mono text-accent">Ripple Flow Path</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 py-2">
            {/* Step 1: Frontend */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-1 min-w-[160px]">
              <div className="text-[10px] font-mono uppercase text-mutedText">1. Frontend Trigger</div>
              <div className="text-xs font-bold text-primaryText">&lt;CheckoutButton /&gt;</div>
              <div className="text-[10px] text-mutedText">UI Click Action</div>
            </div>

            <ChevronRight className="w-5 h-5 text-accent animate-pulse shrink-0" />

            {/* Step 2: API Endpoint */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-1 min-w-[180px]">
              <div className="text-[10px] font-mono uppercase text-mutedText">2. Exposed REST API</div>
              <div className="text-xs font-bold text-info">POST /orders/checkout</div>
              <div className="text-[10px] text-mutedText">OrderController.java</div>
            </div>

            <ChevronRight className="w-5 h-5 text-accent animate-pulse shrink-0" />

            {/* Step 3: Target Service */}
            <div className="p-4 rounded-xl bg-accent/10 border border-accent/40 space-y-1 min-w-[170px] shadow-sm">
              <div className="text-[10px] font-mono uppercase text-accent font-bold">3. Target Component</div>
              <div className="text-xs font-bold text-primaryText font-mono">OrderService</div>
              <div className="text-[10px] text-secondaryText">Business Logic Core</div>
            </div>

            <ChevronRight className="w-5 h-5 text-accent animate-pulse shrink-0" />

            {/* Step 4: Repository & Model */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-1 min-w-[160px]">
              <div className="text-[10px] font-mono uppercase text-mutedText">4. Persistence</div>
              <div className="text-xs font-bold text-primaryText">OrderRepository</div>
              <div className="text-[10px] text-mutedText">orders Database Table</div>
            </div>

            <ChevronRight className="w-5 h-5 text-accent animate-pulse shrink-0" />

            {/* Step 5: Tests */}
            <div className="p-4 rounded-xl bg-secondary border border-success/40 space-y-1 min-w-[160px]">
              <div className="text-[10px] font-mono uppercase text-success font-bold">5. Mapped Tests</div>
              <div className="text-xs font-bold text-success font-mono">OrderServiceTest</div>
              <div className="text-[10px] text-mutedText">Must Re-Verify</div>
            </div>
          </div>
        </div>

        {/* Categorized Impact Breakdown Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Affected APIs & Endpoints */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-info" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-primaryText">
                  Affected APIs ({impactData.affected_apis.length})
                </h3>
              </div>
              <span className="text-[10px] font-mono text-mutedText">REST Surface</span>
            </div>

            <div className="space-y-2">
              {impactData.affected_apis.map((api) => (
                <div
                  key={api.id}
                  className="p-3 rounded-xl bg-secondary border border-border flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-info">{api.label}</div>
                    <div className="text-[10px] text-mutedText">{api.file_path}</div>
                  </div>
                  <span className="text-[10px] font-mono bg-info/10 text-info px-2 py-0.5 rounded">
                    HTTP 200/500
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Potentially Affected Tests */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-primaryText">
                  Mapped Test Suites ({impactData.affected_tests.length})
                </h3>
              </div>
              <span className="text-[10px] font-mono text-mutedText">Validation Matrix</span>
            </div>

            <div className="space-y-2">
              {impactData.affected_tests.map((test) => (
                <div
                  key={test.id}
                  className="p-3 rounded-xl bg-secondary border border-border flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-success">{test.label}</div>
                    <div className="text-[10px] text-mutedText">{test.file_path}</div>
                  </div>
                  <span className="text-[10px] font-mono bg-success/10 text-success px-2 py-0.5 rounded">
                    Test Ready
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI Refactoring & Pre-Commit Recommendations */}
        <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <h3 className="text-sm font-bold text-primaryText">Grounded Pre-Change Checklist & Guidance</h3>
            </div>
            <span className="text-xs font-mono text-accent">AI Architecture Assistant</span>
          </div>

          <div className="space-y-3">
            {impactData.refactoring_recommendations.map((rec, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-secondary border border-border flex items-start gap-3 text-xs text-primaryText"
              >
                <div className="w-5 h-5 rounded-full bg-accent/20 text-accent flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <div className="leading-relaxed">{rec}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
