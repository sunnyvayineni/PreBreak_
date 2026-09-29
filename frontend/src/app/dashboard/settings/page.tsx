'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import {
  Settings,
  Key,
  Users,
  Sliders,
  Shield,
  Bell,
  Save,
  CheckCircle2,
  Cpu,
  Github,
} from 'lucide-react';

export default function SettingsPage() {
  const [geminiKey, setGeminiKey] = useState('••••••••••••••••••••••••••••••');
  const [githubToken, setGithubToken] = useState('••••••••••••••••••••••••••••••');
  const [maxDepth, setMaxDepth] = useState('5');
  const [complexityThreshold, setComplexityThreshold] = useState('15');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Settings & Workspace Configuration"
        subtitle="Manage AI API keys, graph traversal parameters, team permissions, and analysis preferences."
      />

      <div className="p-8 max-w-5xl mx-auto space-y-8">
        <form onSubmit={handleSave} className="space-y-8">
          {/* Section 1: AI & External Integrations */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-accent" />
                <div>
                  <h3 className="text-sm font-bold text-primaryText">AI & Engine Integrations</h3>
                  <p className="text-[11px] text-mutedText">Configure Google Gemini Pro & GitHub API credentials</p>
                </div>
              </div>
              <span className="text-xs font-mono text-accent">Grounded Core</span>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-mono uppercase text-mutedText mb-1.5 flex items-center justify-between">
                  <span>Google Gemini API Key</span>
                  <span className="text-[10px] text-accent font-normal">gemini-1.5-pro</span>
                </label>
                <div className="relative">
                  <Cpu className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText font-mono outline-none"
                    placeholder="AIzaSy..."
                  />
                </div>
                <p className="text-[10px] text-mutedText mt-1">
                  Used exclusively for grounded engineering explanations over deterministic static analysis evidence.
                </p>
              </div>

              <div>
                <label className="block font-mono uppercase text-mutedText mb-1.5 flex items-center justify-between">
                  <span>GitHub Personal Access Token (PAT)</span>
                  <span className="text-[10px] text-mutedText font-normal">Repo & PR Scope</span>
                </label>
                <div className="relative">
                  <Github className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText font-mono outline-none"
                    placeholder="ghp_..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Analysis & Graph Engine Parameters */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-warning" />
                <div>
                  <h3 className="text-sm font-bold text-primaryText">Graph Traversal & Static Rules</h3>
                  <p className="text-[11px] text-mutedText">Fine-tune change impact reachability bounds</p>
                </div>
              </div>
              <span className="text-xs font-mono text-mutedText">Deterministic Engine</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-mono uppercase text-mutedText mb-1.5">
                  Max Ripple Traversal Depth (BFS)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={maxDepth}
                  onChange={(e) => setMaxDepth(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText font-mono outline-none"
                />
                <p className="text-[10px] text-mutedText mt-1">
                  Prevents cycle explosion across deep dependency layers (default: 5).
                </p>
              </div>

              <div>
                <label className="block font-mono uppercase text-mutedText mb-1.5">
                  Cyclomatic Complexity Alert Threshold
                </label>
                <input
                  type="number"
                  min="5"
                  max="50"
                  value={complexityThreshold}
                  onChange={(e) => setComplexityThreshold(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText font-mono outline-none"
                />
                <p className="text-[10px] text-mutedText mt-1">
                  Flags methods and functions exceeding threshold (default: 15).
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Team Members & RBAC */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-accent" />
                <div>
                  <h3 className="text-sm font-bold text-primaryText">Team Members & Access Roles</h3>
                  <p className="text-[11px] text-mutedText">Role-based access controls across project workspaces</p>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              {[
                { name: 'Alex Turing (You)', email: 'alex@devpilot.io', role: 'TEAM_ADMIN', active: true },
                { name: 'Sarah Connor', email: 'sarah@devpilot.io', role: 'TEAM_MEMBER', active: true },
                { name: 'David Marcus', email: 'david@devpilot.io', role: 'USER', active: true },
              ].map((member, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-secondary border border-border flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-primaryText">{member.name}</div>
                    <div className="text-[10px] font-mono text-mutedText">{member.email}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-tertiary text-accent font-bold">
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Security, 2FA & Active Login Sessions */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-success" />
                <div>
                  <h3 className="text-sm font-bold text-primaryText">Security, 2FA & Active Login Activities</h3>
                  <p className="text-[11px] text-mutedText">Monitor authorized devices, IP addresses, and OAuth connections</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-success/10 text-success border border-success/30 font-mono text-[10px] font-bold">
                2FA ACTIVE
              </span>
            </div>

            {/* Login Activity Logs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primaryText uppercase font-mono">Recent Login Sessions</span>
                <span className="text-[11px] text-accent font-mono cursor-pointer hover:underline">Revoke Other Sessions</span>
              </div>

              <div className="rounded-xl border border-border overflow-hidden divide-y divide-border">
                {[
                  { device: 'MacBook Pro 16" (macOS 15.1 · Chrome 129)', ip: '103.212.144.12', location: 'Hyderabad, India', time: 'Active Now (Current Session)', status: 'ACTIVE' },
                  { device: 'Google Pixel 8 Pro (Android 15 · Google OAuth)', ip: '103.212.144.12', location: 'Hyderabad, India', time: '2 hours ago', status: 'VERIFIED' },
                  { device: 'Ubuntu CI Runner (GitHub Action Bot #489)', ip: '52.14.88.21', location: 'US-East (AWS)', time: 'Yesterday at 18:30', status: 'API TOKEN' },
                ].map((s, i) => (
                  <div key={i} className="p-3.5 bg-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-primaryText flex items-center gap-2">
                        <span>{s.device}</span>
                        {s.status === 'ACTIVE' && (
                          <span className="px-1.5 py-0.2 rounded bg-success/20 text-success font-mono text-[9px] font-bold">CURRENT</span>
                        )}
                      </div>
                      <div className="text-[11px] text-mutedText font-mono mt-0.5">
                        IP: {s.ip} · {s.location} · {s.time}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-card border border-border text-secondaryText">
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex items-center justify-between pt-4">
            {saved ? (
              <span className="flex items-center gap-1.5 text-xs text-success font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Configuration changes saved successfully!</span>
              </span>
            ) : <span />}

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Save Workspace Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
