'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from '@/components/Header';
import { ProjectState } from '@/components/ProjectState';
import { useProject } from '@/lib/useProject';
import { RiskMeter } from '@/components/RiskMeter';
import {
  engine,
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
  const { project, analysis, error, isAnalyzing, reanalyze } = useProject();
  const [impactData, setImpactData] = useState<ImpactResult | null>(null);
  const [impactError, setImpactError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const latestRequest = useRef('');

  const nodes = analysis?.nodes ?? [];
  const selectedNode = impactData?.target_component;

  // The components most others rely on are the riskiest ones to change
  const suggestions = useMemo(() => {
    const dependents = new Map<string, number>();
    analysis?.edges.forEach((e) => dependents.set(e.target, (dependents.get(e.target) ?? 0) + 1));
    return (analysis?.nodes ?? [])
      .filter((n) => n.layer !== 'TEST' && n.node_type !== 'METHOD')
      .sort((a, b) => (dependents.get(b.id) ?? 0) - (dependents.get(a.id) ?? 0))
      .slice(0, 4);
  }, [analysis]);

  const simulate = useCallback(
    async (componentId: string) => {
      if (!project) return;
      latestRequest.current = componentId;
      setImpactError(null);
      try {
        const result = await engine.impact(project.slug, componentId);
        // Ignore a slow answer for a component that is no longer selected
        if (latestRequest.current === componentId) setImpactData(result);
      } catch (e) {
        if (latestRequest.current === componentId) {
          setImpactData(null);
          setImpactError((e as Error).message);
        }
      }
    },
    [project]
  );

  useEffect(() => {
    if (!analysis) return;
    const requested = new URLSearchParams(window.location.search).get('component');
    const initial = analysis.nodes.find((n) => n.id === requested) ?? suggestions[0] ?? analysis.nodes[0];
    if (initial) simulate(initial.id);
  }, [analysis, suggestions, simulate]);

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
        onReanalyze={reanalyze}
        isAnalyzing={isAnalyzing}
      />

      {(!analysis || error) && <ProjectState error={error} onRetry={reanalyze} />}

      <div className={`p-8 max-w-7xl mx-auto space-y-6 ${!analysis || error ? 'hidden' : ''}`}>
        {/* Simple User Guidance Banner */}
        <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-accent text-white font-bold text-xs flex items-center justify-center font-mono shrink-0">💡</span>
            <p className="text-secondaryText leading-relaxed">
              <strong className="text-primaryText font-semibold">How to use this Simulator:</strong> Click a component below (or search a class name) to immediately see its <span className="text-primaryText font-semibold">Blast Radius Risk</span>, affected REST APIs, UI buttons, and tests that could break.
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
              <span className="text-[11px] font-mono text-mutedText">Most depended on:</span>
              {suggestions.map((targetNode) => {
                const id = targetNode.id;
                const isSelected = selectedNode?.id === id;
                return (
                  <button
                    key={id}
                    onClick={() => simulate(id)}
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
              placeholder="Search by class name, file path, or layer ..."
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
                    simulate(n.id);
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

        {impactError && (
          <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs">{impactError}</div>
        )}

        {impactData && selectedNode && (
        <>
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

          <div className="flex flex-wrap items-stretch gap-3 py-2">
            {[
              { title: 'Changed Component', items: [impactData.target_component], target: true },
              { title: 'Direct Dependents', items: impactData.direct_dependents.filter((n) => n.layer !== 'TEST') },
              { title: 'Indirect Dependents', items: impactData.indirect_dependents.filter((n) => n.layer !== 'TEST') },
              { title: 'Tests To Re-Run', items: impactData.affected_tests },
            ].map((step, i) => (
              <React.Fragment key={step.title}>
                {i > 0 && <ChevronRight className="w-5 h-5 text-accent shrink-0 self-center" />}
                <div
                  className={`p-4 rounded-xl border space-y-1 min-w-[180px] max-w-[260px] ${
                    step.target ? 'bg-accent/10 border-accent/40' : 'bg-secondary border-border'
                  }`}
                >
                  <div className="text-[10px] font-mono uppercase text-mutedText">
                    {i + 1}. {step.title}
                    {!step.target && ` (${step.items.length})`}
                  </div>
                  {step.items.length === 0 && <div className="text-xs text-mutedText">None detected</div>}
                  {step.items.slice(0, 4).map((n) => (
                    <div key={n.id} className="text-xs font-bold font-mono text-primaryText truncate" title={n.file_path}>
                      {n.label}
                    </div>
                  ))}
                  {step.items.length > 4 && (
                    <div className="text-[10px] text-mutedText">and {step.items.length - 4} more</div>
                  )}
                </div>
              </React.Fragment>
            ))}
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
              {impactData.affected_apis.length === 0 && <p className="text-xs text-mutedText">No API endpoints affected.</p>}
              {impactData.affected_apis.map((api) => (
                <div
                  key={api.id}
                  className="p-3 rounded-xl bg-secondary border border-border flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-info">{api.label}</div>
                    <div className="text-[10px] text-mutedText">{api.file_path}</div>
                  </div>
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
              {impactData.affected_tests.length === 0 && <p className="text-xs text-mutedText">No test reaches this component.</p>}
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
                    Re-run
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
        </>
        )}
      </div>
    </div>
  );
}
