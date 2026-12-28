'use client';

import React, { useEffect, useState } from 'react';
import { Marked, Page, Severity } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { engine, ImpactResult, ProjectAnalysis } from '@/lib/api';
import { mostUsed, nameOf } from '@/lib/graph';

const ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

function Report({ analysis, slug, name }: { analysis: ProjectAnalysis; slug: string; name: string }) {
  const { health } = analysis;
  const [risky, setRisky] = useState<ImpactResult[]>([]);
  useEffect(() => {
    Promise.all(mostUsed(analysis.nodes, analysis.edges, 5).map((n) => engine.impact(slug, n.id)))
      .then((r) => setRisky(r.sort((a, b) => b.risk_score - a.risk_score)))
      .catch(() => setRisky([]));
  }, [analysis, slug]);
  const problems = [...analysis.findings].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity));

  return (
    <article className="panel max-w-3xl space-y-8 p-6 sm:p-10 print:border-0 print:p-0">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h2 className="text-2xl font-bold">{name}</h2>
          <p className="text-sm">
            {new Date(analysis.timestamp).toLocaleDateString(undefined, { dateStyle: 'long' })}. {analysis.total_files} files,{' '}
            {analysis.total_components} components.
          </p>
        </div>
        <p className="text-3xl font-bold tabular-nums text-ink">
          {health.overall_score}
          <span className="text-base font-medium text-faint"> of 100</span>
        </p>
      </header>
      <section>
        <h3 className="text-lg font-bold">Scores</h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
          {Object.entries({
            Structure: health.architecture,
            'Code quality': health.code_quality,
            Security: health.security,
            Tests: health.testing,
            Performance: health.performance,
            Maintainability: health.maintainability,
          }).map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-line py-1.5">
              <dt>{k}</dt>
              <dd className="font-bold tabular-nums text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      {risky.length > 0 && (
        <section>
          <h3 className="text-lg font-bold">Riskiest components to change</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {risky.map((r) => (
              <li key={r.target_component.id}>
                <strong className="text-ink">{nameOf(r.target_component)}</strong>, risk {r.risk_score} of 100. Reaches {r.affected_apis.length} endpoint
                {r.affected_apis.length === 1 ? '' : 's'}, {r.affected_frontend_components.length} screen{r.affected_frontend_components.length === 1 ? '' : 's'} and{' '}
                {r.affected_tests.length} test{r.affected_tests.length === 1 ? '' : 's'}.
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3 className="text-lg font-bold">Problems ({problems.length})</h3>
        <ul className="mt-3 divide-y divide-line text-sm">
          {problems.map((f) => (
            <li key={f.id} className="break-inside-avoid space-y-1 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Severity level={f.severity} />
                <strong className="text-ink">{f.title.replace(/`/g, '')}</strong>
              </div>
              <p className="break-all text-faint">
                {f.file_path}, line {f.line_number}
              </p>
              <p>
                <Marked>{f.remediation}</Marked>
              </p>
            </li>
          ))}
          {problems.length === 0 && <li>None found.</li>}
        </ul>
      </section>
    </article>
  );
}

export default function ReportPage() {
  return (
    <Page
      title="Report"
      lead={<span className="no-print">A summary to share with your team.</span>}
      actions={
        <button onClick={() => window.print()} className="btn-main">
          Print or save as PDF
        </button>
      }
    >
      <WithAnalysis>{(analysis, project) => <Report analysis={analysis} slug={project.slug} name={project.name} />}</WithAnalysis>
    </Page>
  );
}
