'use client';

import React, { useEffect, useState } from 'react';
import { Header } from '@/components/Header';
import { ProjectState } from '@/components/ProjectState';
import { engine, ImpactResult } from '@/lib/api';
import { useProject } from '@/lib/useProject';
import { FileText, Download, Printer, CheckCircle2, ShieldAlert, Zap, Layers } from 'lucide-react';

export default function ReportsPage() {
  const { project, analysis, error, isAnalyzing, reanalyze } = useProject();
  const [impact, setImpact] = useState<ImpactResult | null>(null);

  useEffect(() => {
    if (!project || !analysis) return;
    const dependents = (id: string) => analysis.edges.filter((e) => e.target === id).length;
    const top = analysis.nodes
      .filter((n) => n.layer !== 'TEST' && n.node_type !== 'METHOD')
      .reduce<{ id: string; count: number } | null>((best, n) => {
        const count = dependents(n.id);
        return !best || count > best.count ? { id: n.id, count } : best;
      }, null);
    if (top) engine.impact(project.slug, top.id).then(setImpact).catch(() => setImpact(null));
  }, [project, analysis]);

  const handlePrint = () => {
    window.print();
  };

  const header = (
    <Header
      title="Executive Engineering Report"
      subtitle="Comprehensive Architectural Audit, Change Impact Assessment & Health Summary"
      onReanalyze={reanalyze}
      isAnalyzing={isAnalyzing}
    />
  );

  if (!project || !analysis || error) {
    return (
      <div className="flex-1 pb-16">
        {header}
        <ProjectState error={error} onRetry={reanalyze} />
      </div>
    );
  }

  const { health, findings } = analysis;

  return (
    <div className="flex-1 pb-16">
      {header}

      <div className="p-8 max-w-5xl mx-auto space-y-6">
        {/* Export Toolbar */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-accent" />
            <div>
              <div className="text-xs font-bold text-primaryText">{project.name} Engineering Audit Report</div>
              <div className="text-[10px] text-mutedText font-mono">Generated: {new Date(analysis.timestamp).toLocaleString()}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-secondary hover:bg-tertiary border border-border text-xs font-medium text-secondaryText hover:text-primaryText flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Printable Document Paper */}
        <div className="p-10 rounded-2xl bg-card border border-border space-y-8 shadow-2xl text-xs text-secondaryText">
          {/* Header */}
          <div className="border-b border-border pb-6 flex items-start justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase text-accent font-bold">PreBreak Report</div>
              <h1 className="text-2xl font-extrabold text-primaryText mt-1">{project.name}</h1>
              <p className="text-xs text-mutedText mt-0.5">{project.description}</p>
            </div>
            <div className="text-right font-mono text-[11px] text-mutedText">
              <div>Overall Score: <strong className="text-primaryText text-base">{health.overall_score}/100</strong></div>
              <div>Status: COMPLETED</div>
            </div>
          </div>

          {/* Section 1: Executive Summary */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-primaryText uppercase tracking-wider font-mono">
              1. Executive Summary
            </h2>
            <p className="leading-relaxed bg-secondary p-4 rounded-xl border border-border text-primaryText">
              {health.summary}
            </p>
          </div>

          {/* Section 2: Health Dimensions */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-primaryText uppercase tracking-wider font-mono">
              2. Engineering Health Dimensions
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono">
              <div className="p-3 bg-secondary rounded-xl border border-border">
                <div className="text-[10px] text-mutedText">Architecture</div>
                <div className="text-base font-bold text-primaryText">{health.architecture}/100</div>
              </div>
              <div className="p-3 bg-secondary rounded-xl border border-border">
                <div className="text-[10px] text-mutedText">Code Quality</div>
                <div className="text-base font-bold text-primaryText">{health.code_quality}/100</div>
              </div>
              <div className="p-3 bg-secondary rounded-xl border border-border">
                <div className="text-[10px] text-mutedText">Static Security</div>
                <div className="text-base font-bold text-primaryText">{health.security}/100</div>
              </div>
              <div className="p-3 bg-secondary rounded-xl border border-border">
                <div className="text-[10px] text-mutedText">Test Intelligence</div>
                <div className="text-base font-bold text-primaryText">{health.testing}/100</div>
              </div>
              <div className="p-3 bg-secondary rounded-xl border border-border">
                <div className="text-[10px] text-mutedText">Performance</div>
                <div className="text-base font-bold text-primaryText">{health.performance}/100</div>
              </div>
              <div className="p-3 bg-secondary rounded-xl border border-border">
                <div className="text-[10px] text-mutedText">Maintainability</div>
                <div className="text-base font-bold text-primaryText">{health.maintainability}/100</div>
              </div>
            </div>
          </div>

          {/* Section 3: Critical Findings */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-primaryText uppercase tracking-wider font-mono">
              3. Key Findings & Vulnerability Matrix
            </h2>
            <div className="space-y-3">
              {findings.map((f) => (
                <div key={f.id} className="p-4 bg-secondary rounded-xl border border-border space-y-1.5">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-primaryText">[{f.severity}] {f.title}</span>
                    <span className="text-mutedText">{f.file_path}:{f.line_number}</span>
                  </div>
                  <div className="text-mutedText font-mono">{f.evidence}</div>
                  <div className="text-primaryText font-medium">Remediation: {f.remediation}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Change Impact Assessment */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-primaryText uppercase tracking-wider font-mono">
              4. Change Impact Assessment
            </h2>
            {impact ? (
              <div className="p-4 bg-secondary rounded-xl border border-border space-y-2">
                <div className="font-bold text-primaryText">
                  {impact.target_component.label}: {impact.risk_score}/100 ({impact.risk_level} RISK)
                </div>
                <p>The component most of this codebase depends on.</p>
                <ul className="list-disc list-inside space-y-1 text-secondaryText">
                  {[...impact.risk_evidence, ...impact.refactoring_recommendations].map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p>No impact assessment available.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
