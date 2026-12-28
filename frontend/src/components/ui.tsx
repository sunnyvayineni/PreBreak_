'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, Loader2 } from 'lucide-react';
import type { GraphNode } from '@/lib/api';
import { kindOf, nameOf } from '@/lib/graph';

/** Page frame: a heading that says what you can do here, and one line on how. */
export const Page: React.FC<{ title: string; lead?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  lead,
  actions,
  children,
}) => (
  <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        {lead && <p className="mt-2 text-base">{lead}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
    {children}
  </div>
);

export type Tone = 'crack' | 'warn' | 'safe' | 'current' | 'plain';

const TONES: Record<Tone, string> = {
  crack: 'bg-crack/10 text-crack',
  warn: 'bg-warn/10 text-warn',
  safe: 'bg-safe/10 text-safe',
  current: 'bg-current/10 text-current',
  plain: 'bg-sunken text-body',
};

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode }> = ({ tone = 'plain', children }) => (
  <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
);

export const SEVERITY: Record<string, { tone: Tone; label: string }> = {
  CRITICAL: { tone: 'crack', label: 'Critical' },
  HIGH: { tone: 'warn', label: 'High' },
  MEDIUM: { tone: 'current', label: 'Medium' },
  LOW: { tone: 'safe', label: 'Low' },
};

export const Severity: React.FC<{ level: string }> = ({ level }) => (
  <Badge tone={SEVERITY[level]?.tone}>{SEVERITY[level]?.label ?? level}</Badge>
);

export const ErrorNote: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-crack/10 px-3 py-2.5 text-sm text-ink">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crack" aria-hidden />
      <span>{message}</span>
    </div>
  ) : null;

export const Loading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p role="status" className="flex items-center gap-2 text-sm text-faint">
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
    {children}
  </p>
);

export const Busy: React.FC<{ on: boolean; children: React.ReactNode; label: string }> = ({ on, children, label }) =>
  on ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      {label}
    </>
  ) : (
    <>{children}</>
  );

export const Field: React.FC<{ label: string; htmlFor: string; hint?: React.ReactNode; children: React.ReactNode }> = ({
  label,
  htmlFor,
  hint,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {label}
    </label>
    {children}
    {hint && <p className="mt-1.5 text-[13px] text-faint">{hint}</p>}
  </div>
);

/** Engine messages mark names with backticks. */
export const Marked: React.FC<{ children: string }> = ({ children }) => (
  <>
    {children.split('`').map((part, i) =>
      i % 2 ? (
        <code key={i} className="break-words text-ink">
          {part}
        </code>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )}
  </>
);

export const codeLink = (path: string, line?: number) =>
  `/dashboard/code?file=${encodeURIComponent(path)}${line ? `&line=${line}` : ''}`;
export const impactLink = (id: string) => `/dashboard/impact?component=${encodeURIComponent(id)}`;

/** A titled list of components. Each one opens its own impact. */
export const ComponentList: React.FC<{ title: string; nodes: GraphNode[]; empty: string }> = ({ title, nodes, empty }) => (
  <section className="panel min-w-0 p-4">
    <h3 className="flex items-baseline justify-between text-[15px] font-bold">
      {title}
      <span className="tabular-nums text-faint">{nodes.length}</span>
    </h3>
    {nodes.length === 0 ? (
      <p className="mt-2 text-sm text-faint">{empty}</p>
    ) : (
      <ul className="-mx-2 mt-2 max-h-72 overflow-y-auto">
        {nodes.map((n) => (
          <li key={n.id}>
            <Link href={impactLink(n.id)} className="block rounded-md px-2 py-1.5 hover:bg-sunken">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-semibold text-ink">{nameOf(n)}</span>
                <span className="shrink-0 text-xs text-faint">{kindOf(n)}</span>
              </span>
              <span className="block truncate text-xs text-faint">{n.file_path}</span>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </section>
);

/** Short help that stays out of the way until it is wanted. */
export const HowItWorks: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <details className="no-print text-sm">
    <summary className="link w-fit cursor-pointer">How this works</summary>
    <div className="mt-2 max-w-2xl space-y-2">{children}</div>
  </details>
);
