'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { ProjectState } from '@/components/ProjectState';
import { useProject } from '@/lib/useProject';
import {
  ShieldAlert,
  Search,
  Filter,
  Flame,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  FileCode2,
  CheckCircle2,
} from 'lucide-react';

export default function FindingsPage() {
  const { analysis, error, isAnalyzing, reanalyze } = useProject();
  const findings = analysis?.findings ?? [];
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredFindings = findings.filter((f) => {
    const matchesCat = selectedCategory === 'ALL' || f.category === selectedCategory;
    const matchesSev = selectedSeverity === 'ALL' || f.severity === selectedSeverity;
    const matchesSearch =
      f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.file_path.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.evidence.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSev && matchesSearch;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-danger/20 text-danger border-danger/30';
      case 'HIGH':
        return 'bg-warning/20 text-warning border-warning/30';
      case 'MEDIUM':
        return 'bg-info/20 text-info border-info/30';
      case 'LOW':
      default:
        return 'bg-success/20 text-success border-success/30';
    }
  };

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Findings & Security Explorer"
        subtitle="Static AST Vulnerabilities, Code Smells, N+1 Queries & Missing Tests"
        onReanalyze={reanalyze}
        isAnalyzing={isAnalyzing}
      />

      {(!analysis || error) && <ProjectState error={error} onRetry={reanalyze} />}

      <div className={`p-8 max-w-7xl mx-auto space-y-6 ${!analysis || error ? 'hidden' : ''}`}>
        {/* Filters and Search Toolbar */}
        <div className="p-4 rounded-2xl bg-card border border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'SECURITY', 'PERFORMANCE', 'QUALITY', 'TESTING'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                  selectedCategory === cat
                    ? 'bg-accent text-white font-bold'
                    : 'bg-secondary text-secondaryText hover:text-primaryText border border-border'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-xs text-primaryText font-mono outline-none"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search findings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
              />
            </div>
          </div>
        </div>

        {/* Findings List */}
        <div className="space-y-4">
          {filteredFindings.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-card border border-border text-mutedText text-xs">
              No static findings matched your filter criteria.
            </div>
          ) : (
            filteredFindings.map((f) => {
              const isExpanded = expandedId === f.id;
              return (
                <div
                  key={f.id}
                  className="rounded-2xl bg-card border border-border overflow-hidden transition-all shadow-md"
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : f.id)}
                    className="p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-tertiary/40 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getSeverityBadge(f.severity)}`}>
                          {f.severity}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-tertiary text-mutedText">
                          {f.category}
                        </span>
                        <span className="text-[10px] font-mono text-mutedText">ID: {f.id}</span>
                      </div>
                      <h3 className="text-sm font-bold text-primaryText">{f.title}</h3>
                      <div className="flex items-center gap-1.5 text-xs font-mono text-secondaryText">
                        <FileCode2 className="w-3.5 h-3.5 text-mutedText" />
                        <Link
                          href={`/dashboard/code-viewer?file=${encodeURIComponent(f.file_path)}&line=${f.line_number}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-accent hover:underline"
                        >
                          {f.file_path}:{f.line_number}
                        </Link>
                      </div>
                    </div>

                    <button className="p-2 rounded-lg bg-secondary text-secondaryText hover:text-primaryText">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="p-5 bg-secondary border-t border-border space-y-4 text-xs">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-mutedText mb-1">Codebase Evidence</div>
                        <div className="p-3 rounded-lg bg-background border border-border font-mono text-xs text-primaryText overflow-x-auto">
                          {f.evidence}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-card border border-border space-y-1">
                          <div className="text-[10px] font-mono uppercase text-warning font-bold">Why is this an issue?</div>
                          <p className="text-secondaryText leading-relaxed">{f.explanation}</p>
                        </div>

                        <div className="p-4 rounded-xl bg-card border border-border space-y-1">
                          <div className="text-[10px] font-mono uppercase text-success font-bold">Recommended Remediation</div>
                          <p className="text-secondaryText leading-relaxed">{f.remediation}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
