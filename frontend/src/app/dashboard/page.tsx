'use client';

import React from 'react';
import Link from 'next/link';
import { Database, GitPullRequest, PlugZap, Zap } from 'lucide-react';
import { HealthShield, scoreTone } from '@/components/HealthShield';
import { codeLink, impactLink, Page, Severity } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { nameOf, mostUsed } from '@/lib/graph';
import { useProject } from '@/lib/project';

const STARTS = [
  { href: '/dashboard/impact', icon: Zap, title: 'I want to edit some code', text: 'See what depends on it first' },
  { href: '/dashboard/review', icon: GitPullRequest, title: 'I have a pull request', text: 'Find out if it breaks anything' },
  { href: '/dashboard/api', icon: PlugZap, title: 'I have a new API version', text: 'Check the clients still work' },
  { href: '/dashboard/database', icon: Database, title: 'I have a SQL migration', text: 'Check it is safe to run' },
];

const TONE = { safe: 'text-safe', warn: 'text-warn', crack: 'text-crack' };
const ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export default function OverviewPage() {
  const { user, project, projects } = useProject();
  return (
    <Page
      title={project.name}
      lead={project.description || undefined}
      actions={
        <Link href="/dashboard/report" className="btn-quiet">
          Open report
        </Link>
      }
    >
      <section aria-labelledby="start">
        <h2 id="start" className="text-lg font-bold">
          What are you about to do?
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STARTS.map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="panel group p-5 transition-colors hover:border-accent hover:bg-sunken">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent/[0.12] text-accent transition-colors group-hover:bg-accent group-hover:text-on-accent">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="mt-4 block font-bold text-ink">{title}</span>
              <span className="mt-0.5 block text-sm">{text}</span>
            </Link>
          ))}
        </div>
      </section>

      {projects.length === 0 && (
        <p className="rounded-xl bg-accent/10 px-5 py-4 text-ink">
          You are looking at the demo shop.{' '}
          <Link href={user ? '/dashboard/projects' : '/signup'} className="link">
            {user ? 'Import your own code' : 'Create an account to import your own code'}
          </Link>
          .
        </p>
      )}

      <WithAnalysis>
        {(analysis, project) => {
          const { health } = analysis;
          const problems = [...analysis.findings].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity));
          const popular = mostUsed(analysis.nodes, analysis.edges, 6);
          const scores = [
            { name: 'Structure', value: health.architecture, hint: 'Parts that depend on each other in circles' },
            { name: 'Code quality', value: health.code_quality, hint: 'Very large files and deeply nested code' },
            { name: 'Security', value: health.security, hint: 'Leaked keys, unsafe SQL and open settings' },
            { name: 'Tests', value: health.testing, hint: 'Share of services and endpoints a test reaches' },
            { name: 'Performance', value: health.performance, hint: 'Database queries inside loops' },
          ];
          return (
            <div className="space-y-6">
              <section className="panel flex flex-col items-center gap-x-12 gap-y-6 p-5 sm:p-8 md:flex-row" aria-labelledby="health">
                <div className="shrink-0 text-center">
                  <h2 id="health" className="mb-3 text-lg font-bold">
                    Health
                  </h2>
                  <HealthShield scores={scores} overall={health.overall_score} />
                </div>
                <ul className="grid w-full gap-x-10 sm:grid-cols-2">
                  {scores.map((s) => (
                    <li key={s.name} className="flex items-baseline gap-3 border-b border-line py-3">
                      <span className={`w-10 shrink-0 font-display text-2xl font-bold tabular-nums ${TONE[scoreTone(s.value)]}`}>{s.value}</span>
                      <span>
                        <strong className="block text-ink">{s.name}</strong>
                        <span className="block text-sm text-faint">{s.hint}</span>
                      </span>
                    </li>
                  ))}
                  <li className="py-3 text-sm text-faint sm:self-center">
                    Read {analysis.total_files} files and found {analysis.total_components} components with {analysis.total_dependencies}{' '}
                    links between them. Mostly {analysis.primary_language}.
                  </li>
                </ul>
              </section>
              <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
                <section className="panel min-w-0 p-5 sm:p-6" aria-labelledby="problems">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 id="problems" className="text-lg font-bold">
                      {problems.length === 0 ? 'No problems found' : `${problems.length} problem${problems.length === 1 ? '' : 's'} to look at`}
                    </h2>
                    {problems.length > 0 && (
                      <Link href="/dashboard/code" className="link text-sm">
                        See all
                      </Link>
                    )}
                  </div>
                  <ul className="mt-3 divide-y divide-line">
                    {problems.slice(0, 6).map((f) => (
                      <li key={f.id}>
                        <Link href={codeLink(f.file_path, f.line_number)} className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-3 hover:bg-sunken">
                          <span className="w-16 shrink-0">
                            <Severity level={f.severity} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-ink">{f.title.replace(/`/g, '')}</span>
                            <span className="block truncate text-xs text-faint">
                              {f.file_path}, line {f.line_number}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="panel p-5 sm:p-6" aria-labelledby="popular">
                  <h2 id="popular" className="text-lg font-bold">
                    Change these with care
                  </h2>
                  <p className="mt-1 text-sm">Most of {project.name} depends on them.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {popular.map((n) => (
                      <Link key={n.id} href={impactLink(n.id)} title={n.file_path} className="rounded-lg bg-sunken px-3 py-1.5 text-sm font-semibold text-ink hover:bg-line">
                        {nameOf(n)}
                      </Link>
                    ))}
                    {popular.length === 0 && <p className="text-sm text-faint">No links between components were found.</p>}
                  </div>
                </section>
              </div>
            </div>
          );
        }}
      </WithAnalysis>
    </Page>
  );
}
