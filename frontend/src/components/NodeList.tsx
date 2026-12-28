import React from 'react';
import Link from 'next/link';
import { GraphNode } from '@/lib/api';

/** A titled list of components, each linking to its change impact. */
export const NodeList: React.FC<{ title: string; nodes: GraphNode[]; empty: string }> = ({ title, nodes, empty }) => (
  <div className="p-5 rounded-2xl bg-card border border-border space-y-3 shadow-sm min-w-0">
    <div className="text-xs font-bold text-primaryText">
      {title} ({nodes.length})
    </div>
    {nodes.length === 0 && <p className="text-xs text-mutedText">{empty}</p>}
    <div className="space-y-1.5 max-h-72 overflow-y-auto">
      {nodes.map((n) => (
        <Link
          key={n.id}
          href={`/dashboard/impact?component=${encodeURIComponent(n.id)}`}
          className="block px-3 py-2 rounded-lg bg-secondary border border-border hover:border-accent/40 min-w-0"
        >
          <div className="text-xs font-mono font-bold text-primaryText truncate">{n.label}</div>
          <div className="text-[10px] font-mono text-mutedText truncate">{n.file_path}</div>
        </Link>
      ))}
    </div>
  </div>
);

const TONES: Record<string, string> = {
  danger: 'bg-danger/10 text-danger border-danger/30',
  warning: 'bg-warning/10 text-warning border-warning/30',
  success: 'bg-success/10 text-success border-success/30',
  info: 'bg-info/10 text-info border-info/30',
};

export const severityTone = (level: string) =>
  ({ CRITICAL: 'danger', HIGH: 'warning', MEDIUM: 'info', LOW: 'success' })[level] ?? 'info';

export const Badge: React.FC<{ tone: string; children: React.ReactNode }> = ({ tone, children }) => (
  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border whitespace-nowrap ${TONES[tone]}`}>{children}</span>
);

export const ErrorNote: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <div role="alert" className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs">
      {message}
    </div>
  ) : null;
