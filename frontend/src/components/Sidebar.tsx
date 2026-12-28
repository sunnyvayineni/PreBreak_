'use client';

import React, { useEffect, useState } from 'react';
import { activeProject } from '@/lib/useProject';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Network,
  Zap,
  ShieldAlert,
  Code2,
  BotMessageSquare,
  FileText,
  Settings,
  GitFork,
  ArrowUpRight,
  FolderGit2,
  Sparkles,
  Command,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, shortcut: '⌘1' },
  { href: '/dashboard/projects', label: 'Projects Hub', icon: FolderGit2, shortcut: '⌘2' },
  { href: '/dashboard/architecture', label: 'Architecture Map', icon: Network, shortcut: '⌘3' },
  { href: '/dashboard/impact', label: 'Change Impact', icon: Zap, badge: 'Flagship', glow: true, shortcut: '⌘4' },
  { href: '/dashboard/pr-inspector', label: 'PR Blast Inspector', icon: GitFork, badge: 'Git Diff', shortcut: '⌘5' },
  { href: '/dashboard/api-contract', label: 'API Compatibility', icon: Network, shortcut: '⌘6' },
  { href: '/dashboard/db-migration', label: 'DB Migration Risk', icon: ShieldAlert, shortcut: '⌘7' },
  { href: '/dashboard/findings', label: 'Findings & Smells', icon: ShieldAlert, shortcut: '⌘8' },
  { href: '/dashboard/code-viewer', label: 'Code Viewer', icon: Code2, shortcut: '⌘9' },
  { href: '/dashboard/assistant', label: 'AI Co-Pilot', icon: BotMessageSquare, badge: 'Grounded', shortcut: '⌘0' },
  { href: '/dashboard/billing', label: 'Billing & Plans (₹)', icon: Sparkles, badge: '₹49+', glow: true },
  { href: '/dashboard/reports', label: 'Executive Reports', icon: FileText },
  { href: '/dashboard/settings', label: 'Settings & Security', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const [workspace, setWorkspace] = useState('');

  useEffect(() => setWorkspace(activeProject().name), [pathname]);

  return (
    <aside className="w-64 bg-secondary/90 backdrop-blur-xl border-r border-border flex flex-col justify-between h-screen sticky top-0 z-30 select-none">
      <div>
        {/* Logo & Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-border/80 gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-accent to-info flex items-center justify-center text-white font-extrabold shadow-glow-accent text-sm tracking-tighter">
            PB
          </div>
          <div>
            <div className="font-extrabold text-sm tracking-tight text-primaryText flex items-center gap-1.5 font-display">
              PreBreak
              <span className="text-[9px] bg-accent/20 text-accent-light px-1.5 py-0.5 rounded-full font-mono font-bold border border-accent/30">
                PRO v1.0
              </span>
            </div>
            <div className="text-[10px] text-mutedText font-mono">Change Impact Intelligence</div>
          </div>
        </div>

        {/* Active Workspace Pill */}
        <div className="p-3 mx-3 my-3.5 bg-tertiary/60 border border-border/70 rounded-xl hover:border-accent/40 transition-colors cursor-pointer group">
          <div className="flex items-center justify-between text-[10px] uppercase font-mono tracking-wider text-mutedText">
            <span>Workspace</span>
            <span className="flex items-center gap-1 text-success text-[9px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              LIVE
            </span>
          </div>
          <div className="text-xs font-semibold text-primaryText truncate mt-1 flex items-center justify-between">
            <span className="font-display truncate">{workspace}</span>
            <GitFork className="w-3.5 h-3.5 text-accent group-hover:rotate-12 transition-transform" />
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group relative ${
                  isActive
                    ? 'bg-gradient-to-r from-accent to-accent-hover text-white font-semibold shadow-glow-accent'
                    : 'text-secondaryText hover:text-primaryText hover:bg-tertiary/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-white' : 'text-mutedText group-hover:text-accent-light'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {item.badge && (
                    <span
                      className={`text-[8px] uppercase px-1.5 py-0.5 rounded-full font-mono font-bold tracking-wider ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : item.glow
                          ? 'bg-accent/20 text-accent-light border border-accent/30'
                          : 'bg-info/20 text-info border border-info/30'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  <span className={`text-[9px] font-mono opacity-0 group-hover:opacity-60 transition-opacity ${isActive ? 'text-white/80' : 'text-mutedText'}`}>
                    {item.shortcut}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Engine Telemetry */}
      <div className="p-4 border-t border-border/80 space-y-3 bg-secondary/40">
        <div className="p-2.5 rounded-lg bg-tertiary/50 border border-border flex items-center justify-between text-[10px]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-success" />
            <span className="text-secondaryText font-medium">AST Engine</span>
          </div>
          <span className="font-mono text-mutedText">FastAPI 0.110</span>
        </div>

        <Link
          href="/"
          className="flex items-center justify-between text-xs text-secondaryText hover:text-primaryText px-3 py-2 rounded-xl bg-tertiary hover:bg-elevated border border-border/60 hover:border-accent/30 transition-all font-medium"
        >
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Product Showcase</span>
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-mutedText" />
        </Link>
      </div>
    </aside>
  );
};
