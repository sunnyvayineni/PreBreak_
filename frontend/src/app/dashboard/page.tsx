'use client';

import React from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { ProjectState } from '@/components/ProjectState';
import { useProject } from '@/lib/useProject';
import {
  Layers,
  FileCode2,
  Share2,
  ShieldAlert,
  Zap,
  ArrowRight,
  CheckCircle2,
  Flame,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

export default function DashboardOverviewPage() {
  const { project, analysis, error, isAnalyzing, reanalyze } = useProject();

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-success border-success/30 bg-success/10';
    if (score >= 60) return 'text-warning border-warning/30 bg-warning/10';
    return 'text-danger border-danger/30 bg-danger/10';
  };

  const grade = (score: number) => (score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F');

  const header = (
    <Header
      title={`Project Workspace: ${project?.name ?? ''}`}
      subtitle="AI-Powered Codebase Overview & Engineering Health Assessment"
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

  const { health } = analysis;
  const severityOrder = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const findings = [...analysis.findings].sort(
    (a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity)
  );

  return (
    <div className="flex-1 pb-16">
      {header}

      <div className="p-8 space-y-8 max-w-7xl mx-auto">
        {/* Project Header Banner */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-2 z-10">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-accent/10 text-accent font-mono text-[10px] font-bold uppercase border border-accent/20">
                Active Repository
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-primaryText tracking-tight">
              {project.name}
            </h2>
            <p className="text-xs text-secondaryText max-w-xl">
              {project.description}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {analysis.detected_technologies.map((tech) => (
                <span
                  key={tech}
                  className="px-2 py-0.5 rounded bg-tertiary border border-border text-[10px] font-mono text-secondaryText"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 z-10">
            <div className="text-right">
              <div className="text-[11px] font-mono uppercase text-mutedText">Engineering Health</div>
              <div className="text-4xl font-mono font-extrabold text-primaryText">
                {health.overall_score}
                <span className="text-sm font-normal text-mutedText">/100</span>
              </div>
            </div>
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center font-mono font-bold text-xl ${getHealthColor(health.overall_score)}`}>
              {grade(health.overall_score)}
            </div>
          </div>
        </div>

        {/* 🌟 3-Step Visual Quick Start Guide: "How PreBreak Works" */}
        <div className="p-6 rounded-2xl bg-card border border-accent/25 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <div className="text-xs font-mono uppercase font-bold text-accent flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>How to Use PreBreak in 3 Simple Steps</span>
              </div>
              <h3 className="text-base font-bold text-primaryText mt-0.5">
                Protect Your Codebase from Breaking Changes Before Merging Code
              </h3>
            </div>
            <Link
              href="/dashboard/impact"
              className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Launch Simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1 */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
              <div className="w-7 h-7 rounded-lg bg-accent text-white font-bold text-xs flex items-center justify-center font-mono">
                1
              </div>
              <h4 className="text-xs font-bold text-primaryText">Pick What You Want to Change</h4>
              <p className="text-[12px] text-secondaryText leading-relaxed">
                Choose any Java class, REST API endpoint, or React component you plan to modify (e.g. <code className="px-1 py-0.5 bg-tertiary rounded text-[11px] font-mono">OrderService</code>).
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
              <div className="w-7 h-7 rounded-lg bg-accent text-white font-bold text-xs flex items-center justify-center font-mono">
                2
              </div>
              <h4 className="text-xs font-bold text-primaryText">See What Could Break (Blast Radius)</h4>
              <p className="text-[12px] text-secondaryText leading-relaxed">
                PreBreak calculates upstream callers, downstream database tables, affected UI buttons, and broken unit tests in real time.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
              <div className="w-7 h-7 rounded-lg bg-accent text-white font-bold text-xs flex items-center justify-center font-mono">
                3
              </div>
              <h4 className="text-xs font-bold text-primaryText">Fix & Ship with 100% Confidence</h4>
              <p className="text-[12px] text-secondaryText leading-relaxed">
                Follow the pre-change safety checklist, verify API backward compatibility, run test suites, and merge without breaking production!
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center justify-between text-mutedText">
              <span className="text-xs font-mono uppercase">Scanned Files</span>
              <FileCode2 className="w-4 h-4 text-accent" />
            </div>
            <div className="text-2xl font-mono font-bold text-primaryText">{analysis.total_files}</div>
            <div className="text-[11px] text-secondaryText">Primary language: {analysis.primary_language}</div>
          </div>

          <div className="p-5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center justify-between text-mutedText">
              <span className="text-xs font-mono uppercase">Extracted Symbols</span>
              <Layers className="w-4 h-4 text-info" />
            </div>
            <div className="text-2xl font-mono font-bold text-primaryText">{analysis.total_components}</div>
            <div className="text-[11px] text-secondaryText">Classes, APIs, Entities & Tests</div>
          </div>

          <div className="p-5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center justify-between text-mutedText">
              <span className="text-xs font-mono uppercase">Mapped Dependencies</span>
              <Share2 className="w-4 h-4 text-warning" />
            </div>
            <div className="text-2xl font-mono font-bold text-primaryText">{analysis.total_dependencies}</div>
            <div className="text-[11px] text-secondaryText">Multi-Tier Graph Edges</div>
          </div>

          <div className="p-5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center justify-between text-mutedText">
              <span className="text-xs font-mono uppercase">Static Findings</span>
              <ShieldAlert className="w-4 h-4 text-danger" />
            </div>
            <div className="text-2xl font-mono font-bold text-primaryText">{findings.length}</div>
            <div className="text-[11px] text-danger font-medium">
              {health.findings_count.critical} critical · {health.findings_count.high} high
            </div>
          </div>
        </div>

        {/* Change Impact Callout Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-accent/15 via-tertiary to-secondary border border-accent/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-accent text-xs font-bold font-mono uppercase">
              <Zap className="w-4 h-4" />
              <span>Flagship Capability</span>
            </div>
            <h3 className="text-lg font-bold text-primaryText">
              Simulate a change before you make it
            </h3>
            <p className="text-xs text-secondaryText max-w-xl">
              Pick any component in {project.name} to see the callers, endpoints, screens and tests that depend on it.
            </p>
          </div>

          <Link
            href="/dashboard/impact"
            className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-xs shadow-lg shadow-accent/25 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <span>Launch Impact Simulator</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Engineering Health Breakdown Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-sm font-bold text-primaryText">Engineering Health Breakdown</h3>
                <p className="text-[11px] text-mutedText">Deterministic metric scores derived from AST analysis</p>
              </div>
              <span className="text-xs font-mono text-accent">Rule-Based Metrics</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { name: 'Architecture & Modularity', score: health.architecture, desc: 'Layer isolation & circularity' },
                { name: 'Code Quality & Smells', score: health.code_quality, desc: 'Complexity & coupling factors' },
                { name: 'Static Security', score: health.security, desc: 'Credential leakage & injection safety' },
                { name: 'Test Intelligence', score: health.testing, desc: 'Automated test mapping coverage' },
                { name: 'Performance Profile', score: health.performance, desc: 'N+1 query & collection efficiency' },
                { name: 'Maintainability Index', score: health.maintainability, desc: 'Composite refactoring readiness' },
              ].map((item) => (
                <div key={item.name} className="p-4 rounded-xl bg-secondary border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-primaryText">{item.name}</span>
                    <span className="text-xs font-mono font-bold text-primaryText">{item.score}/100</span>
                  </div>
                  <div className="w-full h-1.5 bg-tertiary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-500"
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-mutedText">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Priority Findings Preview */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-sm font-bold text-primaryText">Priority Findings</h3>
                <p className="text-[11px] text-mutedText">Immediate attention required</p>
              </div>
              <Link href="/dashboard/findings" className="text-xs text-accent hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {findings.length === 0 && <p className="text-xs text-mutedText">No findings in this project.</p>}
              {findings.slice(0, 3).map((f) => (
                <div
                  key={f.id}
                  className="p-3.5 rounded-xl bg-secondary border border-border hover:border-border/80 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                        f.severity === 'CRITICAL'
                          ? 'bg-danger/20 text-danger'
                          : f.severity === 'HIGH'
                          ? 'bg-warning/20 text-warning'
                          : 'bg-info/20 text-info'
                      }`}
                    >
                      {f.severity}
                    </span>
                    <span className="font-mono text-[10px] text-mutedText">{f.category}</span>
                  </div>
                  <div className="font-semibold text-primaryText leading-snug">{f.title}</div>
                  <div className="font-mono text-[10px] text-mutedText truncate">{f.file_path}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
