'use client';

import React from 'react';
import Link from 'next/link';
import { codeLink, impactLink, Page, Severity } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { nameOf, mostUsed } from '@/lib/graph';
import { useProject } from '@/lib/project';

const STARTS = [
  { href: '/dashboard/impact', title: 'I want to edit some code', text: 'See what depends on it first' },
  { href: '/dashboard/review', title: 'I have a pull request', text: 'Find out if it breaks anything' },
  { href: '/dashboard/api', title: 'I have a new API version', text: 'Check the clients still work' },
  { href: '/dashboard/database', title: 'I have a SQL migration', text: 'Check it is safe to run' },
];

const tone = (score: number) => (score >= 80 ? 'text-ink' : score >= 50 ? 'text-warn' : 'text-crack');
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
        <ul className="mt-3 grid gap-x-10 border-t border-ink sm:grid-cols-2">
          {STARTS.map(({ href, title, text }) => (
            <li key={href} className="border-b border-line">
              <Link href={href} className="group flex flex-wrap items-baseline gap-x-3 py-3">
                <span className="font-semibold text-ink underline decoration-faint underline-offset-4 group-hover:decoration-ink group-hover:decoration-2">
                  {title}
                </span>
                <span className="text-sm text-faint">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {projects.length === 0 && (
        <p className="text-ink">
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
            <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-10">
                <section className="min-w-0" aria-labelledby="problems">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 id="problems" className="text-lg font-bold">
                      {problems.length === 0
                        ? 'No problems found'
                        : `${problems.length} problem${problems.length === 1 ? '' : 's'} to look at`}
                    </h2>
                    {problems.length > 0 && (
                      <Link href="/dashboard/code" className="link text-sm">
                        See all
                      </Link>
                    )}
                  </div>
                  <ul className="mt-3 divide-y divide-line border-y border-line">
                    {problems.slice(0, 6).map((f) => (
                      <li key={f.id}>
                        <Link
                          href={codeLink(f.file_path, f.line_number)}
                          className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-3 hover:bg-sunken"
                        >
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
                <section aria-labelledby="popular">
                  <h2 id="popular" className="text-lg font-bold">
                    Change these with care
                  </h2>
                  <p className="mt-1 text-sm">Most of {project.name} depends on them.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {popular.map((n) => (
                      <Link
                        key={n.id}
                        href={impactLink(n.id)}
                        title={n.file_path}
                        className="rounded-lg bg-sunken px-3 py-1.5 text-sm font-semibold text-ink hover:bg-line"
                      >
                        {nameOf(n)}
                      </Link>
                    ))}
                    {popular.length === 0 && <p className="text-sm text-faint">No links between components were found.</p>}
                  </div>
                </section>
              </div>
              <section aria-labelledby="health">
                <h2 id="health" className="flex items-baseline justify-between text-lg font-bold">
                  Health
                  <span className="tabular-nums">{health.overall_score} of 100</span>
                </h2>
                <ul className="mt-3 divide-y divide-line border-y border-line">
                  {scores.map((s) => (
                    <li key={s.name} className="flex justify-between gap-4 py-2.5">
                      <span>
                        <span className="block font-semibold text-ink">{s.name}</span>
                        <span className="block text-sm text-faint">{s.hint}</span>
                      </span>
                      <span className={`font-semibold tabular-nums ${tone(s.value)}`}>{s.value}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-faint">
                  {analysis.total_files} files, {analysis.total_components} components and {analysis.total_dependencies} links between them.
                  Mostly {analysis.primary_language}.
                </p>
              </section>
            </div>
          );
        }}
      </WithAnalysis>
    </Page>
  );
}
