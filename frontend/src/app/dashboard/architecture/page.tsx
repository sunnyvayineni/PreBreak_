'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { ProjectState } from '@/components/ProjectState';
import { useProject } from '@/lib/useProject';
import {
  GraphNode,
} from '@/lib/api';
import {
  Network,
  Search,
  Filter,
  Layers,
  Zap,
  ArrowRight,
  Info,
  Maximize2,
  ZoomIn,
  ZoomOut,
  ChevronRight,
} from 'lucide-react';

const LAYER_ORDER = ['FRONTEND', 'API', 'SERVICE', 'REPOSITORY', 'MODEL', 'TEST', 'CONFIG', 'UTIL', 'UNKNOWN'];

const LAYER_COLORS: Record<string, { bg: string; text: string; border: string; label: string }> = {
  FRONTEND: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', label: 'Frontend Layer' },
  API: { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/30', label: 'REST API Layer' },
  SERVICE: { bg: 'bg-accent/10', text: 'text-accent', border: 'border-accent/30', label: 'Business Service' },
  REPOSITORY: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', label: 'Persistence Repository' },
  MODEL: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30', label: 'Database Entity' },
  TEST: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30', label: 'Test Suite' },
  CONFIG: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/30', label: 'Configuration' },
  UTIL: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/30', label: 'Utilities' },
  UNKNOWN: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/30', label: 'Other' },
};

export default function ArchitectureMapPage() {
  const { analysis, error, isAnalyzing, reanalyze } = useProject();
  const nodes = analysis?.nodes ?? [];
  const edges = analysis?.edges ?? [];
  const labels = new Map(nodes.map((n) => [n.id, n.label]));
  const [selectedLayer, setSelectedLayer] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const inspectedNode: GraphNode | null = nodes.find((n) => n.id === inspectedId) ?? nodes[0] ?? null;

  const filteredNodes = nodes.filter((n) => {
    const matchesLayer = selectedLayer === 'ALL' || n.layer === selectedLayer;
    const matchesSearch =
      n.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.file_path.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesLayer && matchesSearch;
  });

  // Calculate incoming and outgoing connections for inspected node
  const incoming = inspectedNode
    ? edges.filter((e) => e.target === inspectedNode.id)
    : [];
  const outgoing = inspectedNode
    ? edges.filter((e) => e.source === inspectedNode.id)
    : [];

  return (
    <div className="flex-1 pb-16 flex flex-col min-h-screen">
      <Header
        title="Interactive Architecture Map"
        subtitle="Multi-Tier AST Dependency Topology & Cross-Layer Linkages"
        onReanalyze={reanalyze}
        isAnalyzing={isAnalyzing}
      />

      {(!analysis || error) && <ProjectState error={error} onRetry={reanalyze} />}

      <div className={`p-8 max-w-7xl mx-auto space-y-6 w-full flex-1 flex-col ${!analysis || error ? 'hidden' : 'flex'}`}>
        {/* Controls Toolbar */}
        <div className="p-4 rounded-2xl bg-card border border-border flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Layer Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            <button
              onClick={() => setSelectedLayer('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                selectedLayer === 'ALL'
                  ? 'bg-accent text-white font-bold'
                  : 'bg-secondary text-secondaryText hover:text-primaryText border border-border'
              }`}
            >
              ALL LAYERS ({nodes.length})
            </button>
            {LAYER_ORDER.filter((l) => nodes.some((n) => n.layer === l)).map((layer) => {
              const count = nodes.filter((n) => n.layer === layer).length;
              const isSelected = selectedLayer === layer;
              const style = LAYER_COLORS[layer];
              return (
                <button
                  key={layer}
                  onClick={() => setSelectedLayer(layer)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? `${style.bg} ${style.text} border ${style.border} font-bold`
                      : 'bg-secondary text-secondaryText hover:text-primaryText border border-border'
                  }`}
                >
                  <span>{layer}</span>
                  <span className="text-[10px] text-mutedText">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search components..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
            />
          </div>
        </div>

        {/* Main Canvas & Inspector Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
          {/* Multi-Layer Visual Canvas */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border min-h-[500px] flex flex-col justify-between relative overflow-hidden bg-grid-pattern">
            <div className="flex items-center justify-between text-xs font-mono text-mutedText border-b border-border pb-3 mb-4">
              <span className="flex items-center gap-1.5">
                <Network className="w-4 h-4 text-accent" />
                <span>Architecture Graph Canvas</span>
              </span>
              <span>Showing {filteredNodes.length} Nodes</span>
            </div>

            {/* Layered Columns Container */}
            <div className="space-y-6 overflow-y-auto max-h-[600px] pr-2">
              {LAYER_ORDER.filter((l) => selectedLayer === 'ALL' || selectedLayer === l).map((layer) => {
                const layerNodes = filteredNodes.filter((n) => n.layer === layer);
                if (layerNodes.length === 0) return null;
                const style = LAYER_COLORS[layer];

                return (
                  <div key={layer} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${style.bg} ${style.text} border ${style.border}`}>
                        {style.label}
                      </span>
                      <div className="h-px bg-border flex-1" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {layerNodes.map((n) => {
                        const isSelected = inspectedNode?.id === n.id;
                        return (
                          <div
                            key={n.id}
                            onClick={() => setInspectedId(n.id)}
                            className={`p-3.5 rounded-xl cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-accent/20 border-2 border-accent shadow-lg shadow-accent/20'
                                : 'bg-secondary border border-border hover:border-accent/40'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono text-mutedText mb-1">
                              <span>{n.node_type}</span>
                              {isSelected && <span className="text-accent font-bold">ACTIVE</span>}
                            </div>
                            <div className="font-mono font-bold text-xs text-primaryText truncate">
                              {n.label}
                            </div>
                            <div className="font-mono text-[9px] text-mutedText truncate mt-0.5">
                              {n.file_path}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Node Inspector Side Panel */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-sm font-bold text-primaryText">Component Inspector</h3>
                <p className="text-[11px] text-mutedText">AST Symbol & Dependency Connections</p>
              </div>
              {inspectedNode && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-accent/20 text-accent font-bold uppercase">
                  {inspectedNode.layer}
                </span>
              )}
            </div>

            {inspectedNode ? (
              <div className="space-y-6 text-xs">
                <div>
                  <div className="text-[10px] font-mono uppercase text-mutedText">Symbol Name</div>
                  <div className="text-base font-bold font-mono text-primaryText mt-0.5">
                    {inspectedNode.label}
                  </div>
                  <div className="text-xs font-mono text-secondaryText truncate mt-0.5">
                    {inspectedNode.file_path}
                  </div>
                </div>

                {/* Direct Action to Simulate Change Impact */}
                <Link
                  href={`/dashboard/impact?component=${encodeURIComponent(inspectedNode.id)}`}
                  className="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-md shadow-accent/20"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Analyze Change Impact</span>
                </Link>

                {/* Inbound Callers */}
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="text-[11px] font-mono uppercase text-mutedText flex items-center justify-between">
                    <span>Direct Callers / Importers</span>
                    <span className="font-bold text-primaryText">({incoming.length})</span>
                  </div>
                  {incoming.length === 0 ? (
                    <div className="text-[11px] text-mutedText italic">No incoming graph dependencies detected.</div>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {incoming.map((e, idx) => (
                        <div key={idx} className="p-2 rounded bg-secondary border border-border font-mono text-[11px] text-secondaryText truncate flex items-center justify-between">
                          <span className="truncate" title={e.source}>{labels.get(e.source) ?? e.source}</span>
                          <span className="text-[9px] text-accent uppercase">{e.edge_type}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Outbound Dependencies */}
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="text-[11px] font-mono uppercase text-mutedText flex items-center justify-between">
                    <span>Outgoing Dependencies</span>
                    <span className="font-bold text-primaryText">({outgoing.length})</span>
                  </div>
                  {outgoing.length === 0 ? (
                    <div className="text-[11px] text-mutedText italic">No outgoing dependencies.</div>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {outgoing.map((e, idx) => (
                        <div key={idx} className="p-2 rounded bg-secondary border border-border font-mono text-[11px] text-secondaryText truncate flex items-center justify-between">
                          <span className="truncate" title={e.target}>{labels.get(e.target) ?? e.target}</span>
                          <span className="text-[9px] text-info uppercase">{e.edge_type}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-mutedText">
                Click any node in the architecture graph canvas to inspect symbol properties and dependency flow.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
