'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import {
  GitPullRequest,
  GitBranch,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  FileCode2,
  Layers,
  Sparkles,
  RefreshCw,
  GitCommit,
  Check,
} from 'lucide-react';

interface PRDiff {
  id: string;
  prNumber: number;
  title: string;
  author: string;
  branch: string;
  baseBranch: string;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  changedFiles: number;
  affectedApis: string[];
  affectedTests: string[];
  breakingChanges: string[];
  status: 'SAFE_TO_MERGE' | 'REQUIRES_REVIEW' | 'BLOCKING_BREAKAGES';
}

const DEMO_PRS: PRDiff[] = [
  {
    id: 'pr-142',
    prNumber: 142,
    title: 'feat(order): Add bulk checkout processing & discount codes',
    author: 'alex-turing',
    branch: 'feat/bulk-checkout',
    baseBranch: 'main',
    riskScore: 78,
    riskLevel: 'HIGH',
    changedFiles: 4,
    affectedApis: ['POST /api/v1/orders/checkout', 'GET /api/v1/orders/{id}'],
    affectedTests: ['OrderServiceTest.java', 'OrderControllerTest.java', 'PaymentClientTest.java'],
    breakingChanges: [
      'Field "discountCode" added without nullability check in OrderRequestDTO',
      'Synchronous PaymentGateway call duration increased by ~450ms',
    ],
    status: 'REQUIRES_REVIEW',
  },
  {
    id: 'pr-143',
    prNumber: 143,
    title: 'perf(inventory): Batch fetch inventory stock to fix N+1 query loop',
    author: 'sarah-dev',
    branch: 'perf/batch-inventory',
    baseBranch: 'main',
    riskScore: 18,
    riskLevel: 'LOW',
    changedFiles: 2,
    affectedApis: ['POST /api/v1/orders/checkout'],
    affectedTests: ['OrderServiceTest.java'],
    breakingChanges: [],
    status: 'SAFE_TO_MERGE',
  },
  {
    id: 'pr-144',
    prNumber: 144,
    title: 'refactor(auth): Migrate from legacy JWT secret to RSA256 keys',
    author: 'security-lead',
    branch: 'security/rsa-keys',
    baseBranch: 'main',
    riskScore: 92,
    riskLevel: 'CRITICAL',
    changedFiles: 6,
    affectedApis: ['ALL REST Endpoints (/api/v1/*)'],
    affectedTests: ['AuthFilterTest.java', 'SecurityConfigTest.java'],
    breakingChanges: [
      'Invalidates all active user refresh tokens upon deployment',
      'Requires environment variable JWT_PRIVATE_KEY_PEM in production Kubernetes cluster',
    ],
    status: 'BLOCKING_BREAKAGES',
  },
];

export default function PRInspectorPage() {
  const [selectedPR, setSelectedPR] = useState<PRDiff>(DEMO_PRS[0]);
  const [isScanning, setIsScanning] = useState(false);

  const handleRescan = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
    }, 1200);
  };

  const getStatusBadge = (status: PRDiff['status']) => {
    switch (status) {
      case 'SAFE_TO_MERGE':
        return {
          bg: 'bg-success/10 text-success border-success/30',
          label: '✓ Safe to Merge',
        };
      case 'REQUIRES_REVIEW':
        return {
          bg: 'bg-warning/10 text-warning border-warning/30',
          label: '⚠ Warning: Needs Lead Review',
        };
      case 'BLOCKING_BREAKAGES':
      default:
        return {
          bg: 'bg-danger/10 text-danger border-danger/30',
          label: '✕ Blocking Breaking Changes',
        };
    }
  };

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Pull Request & Git Blast Radius Inspector"
        subtitle="Deterministic AST Diff Analysis: Automatically detect breaking changes before approving PRs"
      />

      <div className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Top PR Selector */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase text-accent font-bold flex items-center gap-1.5">
                <GitPullRequest className="w-4 h-4" />
                <span>Active Pull Requests (GitHub Integration)</span>
              </div>
              <h2 className="text-lg font-bold text-primaryText mt-0.5">Select a Pull Request to Inspect Blast Radius</h2>
            </div>

            <button
              onClick={handleRescan}
              disabled={isScanning}
              className="px-4 py-2 rounded-xl bg-secondary hover:bg-tertiary border border-border text-xs font-semibold text-primaryText transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-accent' : 'text-accent'}`} />
              <span>{isScanning ? 'Comparing AST Tree...' : 'Re-Scan PR Diffs'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            {DEMO_PRS.map((pr) => {
              const isSelected = selectedPR.id === pr.id;
              const status = getStatusBadge(pr.status);
              return (
                <button
                  key={pr.id}
                  onClick={() => setSelectedPR(pr)}
                  className={`p-4 rounded-xl text-left border transition-all space-y-2 ${
                    isSelected
                      ? 'border-accent bg-accent/5 shadow-sm'
                      : 'border-border bg-secondary hover:border-accent/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-accent">#{pr.prNumber}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${status.bg}`}>
                      {status.label}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-primaryText line-clamp-1">{pr.title}</h4>
                  <div className="flex items-center gap-2 text-[11px] text-mutedText font-mono">
                    <span className="flex items-center gap-1">
                      <GitBranch className="w-3 h-3" /> {pr.branch}
                    </span>
                    <span>·</span>
                    <span>{pr.changedFiles} files changed</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected PR Detail View */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Summary Card */}
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-mutedText">Pull Request Detail</span>
              <h3 className="text-base font-bold text-primaryText">#{selectedPR.prNumber} · {selectedPR.title}</h3>
              <p className="text-xs font-mono text-secondaryText">Author: @{selectedPR.author} ➔ base: {selectedPR.baseBranch}</p>
            </div>

            {/* Risk Gauge */}
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-mono uppercase text-mutedText">PR Blast Radius Risk</span>
                <span className="text-2xl font-bold font-mono text-primaryText">{selectedPR.riskScore}/100</span>
              </div>
              <div className="w-full h-2 bg-tertiary rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    selectedPR.riskScore > 70
                      ? 'bg-danger'
                      : selectedPR.riskScore > 30
                      ? 'bg-warning'
                      : 'bg-success'
                  }`}
                  style={{ width: `${selectedPR.riskScore}%` }}
                />
              </div>
            </div>

            {/* Merge Verdict */}
            <div className={`p-4 rounded-xl border ${getStatusBadge(selectedPR.status).bg} space-y-1`}>
              <div className="font-bold text-xs uppercase font-mono">CI/CD Gate Verdict</div>
              <p className="text-[12px] leading-relaxed">
                {selectedPR.status === 'SAFE_TO_MERGE' && 'All public API contracts intact and automated test suites fully cover the diff.'}
                {selectedPR.status === 'REQUIRES_REVIEW' && 'Detected interface contract modifications. Requires approval from Team Lead.'}
                {selectedPR.status === 'BLOCKING_BREAKAGES' && 'Critical breaking change detected. Deployment will break dependent clients.'}
              </p>
            </div>
          </div>

          {/* Right Breakage & Impact Breakdown */}
          <div className="lg:col-span-2 space-y-6">
            {/* Breaking Changes */}
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <ShieldAlert className="w-4 h-4 text-warning" />
                <h3 className="text-sm font-bold text-primaryText">Predicted Breaking Changes & Regressions</h3>
              </div>

              {selectedPR.breakingChanges.length > 0 ? (
                <div className="space-y-2">
                  {selectedPR.breakingChanges.map((b, i) => (
                    <div key={i} className="p-3 rounded-xl bg-secondary border border-border flex items-start gap-2.5 text-xs text-secondaryText">
                      <span className="w-1.5 h-1.5 rounded-full bg-danger mt-1.5 shrink-0" />
                      <span className="leading-relaxed">{b}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-success/5 border border-success/20 text-success text-xs flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>No breaking contract changes detected in this pull request.</span>
                </div>
              )}
            </div>

            {/* Affected APIs & Tests */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-card border border-border space-y-3 shadow-sm">
                <div className="text-xs font-bold text-primaryText uppercase font-mono">
                  Affected API Routes ({selectedPR.affectedApis.length})
                </div>
                <div className="space-y-1.5">
                  {selectedPR.affectedApis.map((api, i) => (
                    <div key={i} className="px-3 py-2 rounded-lg bg-secondary border border-border text-xs font-mono text-primaryText">
                      {api}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border space-y-3 shadow-sm">
                <div className="text-xs font-bold text-primaryText uppercase font-mono">
                  Required Test Runs ({selectedPR.affectedTests.length})
                </div>
                <div className="space-y-1.5">
                  {selectedPR.affectedTests.map((test, i) => (
                    <div key={i} className="px-3 py-2 rounded-lg bg-secondary border border-border text-xs font-mono text-success flex items-center justify-between">
                      <span>{test}</span>
                      <span className="text-[10px] bg-success/10 px-1.5 py-0.5 rounded font-bold">MUST PASS</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
