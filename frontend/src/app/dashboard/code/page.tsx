'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { codeLink, ErrorNote, impactLink, Loading, Marked, Page, SEVERITY, Severity } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { engine, ProjectAnalysis, SourceFile } from '@/lib/api';
import { nameOf } from '@/lib/graph';

const CATEGORIES: Record<string, string> = {
  SECURITY: 'Security',
  PERFORMANCE: 'Performance',
  QUALITY: 'Code quality',
  TESTING: 'Tests',
  ARCHITECTURE: 'Structure',
};
const ORDER = Object.keys(SEVERITY);

function Code({ analysis, slug }: { analysis: ProjectAnalysis; slug: string }) {
  const router = useRouter();
  const query = useSearchParams();
  const wanted = query.get('file');
  const line = Number(query.get('line')) || null;
  const [tab, setTab] = useState<'problems' | 'files'>(analysis.findings.length ? 'problems' : 'files');
  const [files, setFiles] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState('');
  const [file, setFile] = useState<SourceFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const target = useRef<HTMLDivElement>(null);

  const problems = [...analysis.findings].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity));
  const path = wanted ?? problems[0]?.file_path ?? files[0] ?? null;
  const focus = wanted ? line : line ?? problems[0]?.line_number ?? null;

  useEffect(() => {
    engine.files(slug).then(setFiles).catch((e) => setError(e.message));
  }, [slug]);

  useEffect(() => {
    if (!path) return;
    let current = true;
    setError(null);
    engine
      .file(slug, path)
      .then((f) => current && setFile(f))
      .catch((e) => {
        if (!current) return;
        setFile(null);
        setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [slug, path]);

  useEffect(() => {
    // Scroll only the code box, not the page
    const row = target.current;
    const box = row?.closest('[data-code]');
    if (row && box) box.scrollTop = row.offsetTop - box.clientHeight / 3;
  }, [file, focus]);

  const q = filter.trim().toLowerCase();
  const shownProblems = problems.filter(
    (f) => (!category || f.category === category) && (!q || f.title.toLowerCase().includes(q) || f.file_path.toLowerCase().includes(q))
  );
  const shownFiles = files.filter((f) => f.toLowerCase().includes(q));
  const show = (p: string, l?: number) => router.replace(codeLink(p, l), { scroll: false });

  return (
    <div className="grid gap-4 lg:grid-cols-[21rem_1fr]">
      <div className="panel flex max-h-[45vh] min-w-0 flex-col lg:max-h-[78vh]">
        <div className="space-y-3 border-b border-line p-3">
          <div className="grid grid-cols-2 rounded-lg bg-sunken p-0.5 text-sm font-semibold">
            {(['problems', 'files'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`rounded-md py-1.5 ${tab === t ? 'bg-sheet text-ink shadow-sm' : 'text-body'}`}>
                {t === 'problems' ? `Problems ${problems.length}` : `Files ${files.length}`}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter" aria-label={`Filter ${tab}`} className="input min-w-0" />
            {tab === 'problems' && (
              <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Type of problem" className="input !w-auto">
                <option value="">All types</option>
                {Object.entries(CATEGORIES)
                  .filter(([id]) => problems.some((p) => p.category === id))
                  .map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
              </select>
            )}
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto p-1.5">
          {tab === 'problems'
            ? shownProblems.map((f) => (
                <li key={f.id}>
                  <button
                    onClick={() => show(f.file_path, f.line_number)}
                    aria-current={f.file_path === path && f.line_number === focus}
                    className={`w-full rounded-lg px-3 py-2.5 text-left ${f.file_path === path && f.line_number === focus ? 'ring-2 ring-inset ring-violet' : 'hover:bg-sunken'}`}
                  >
                    <Severity level={f.severity} />
                    <span className="mt-1 block text-sm font-semibold leading-snug text-ink">{f.title.replace(/`/g, '')}</span>
                    <span className="block truncate text-xs text-faint">
                      {f.file_path.split('/').pop()}, line {f.line_number}
                    </span>
                  </button>
                </li>
              ))
            : shownFiles.map((f) => (
                <li key={f}>
                  <button onClick={() => show(f)} aria-current={f === path} title={f} className={`w-full rounded-lg px-3 py-1.5 text-left ${f === path ? 'ring-2 ring-inset ring-violet' : 'hover:bg-sunken'}`}>
                    <span className="block truncate text-sm font-semibold text-ink">{f.split('/').pop()}</span>
                    <span className="block truncate text-xs text-faint">{f.split('/').slice(0, -1).join('/') || 'project root'}</span>
                  </button>
                </li>
              ))}
          {(tab === 'problems' ? shownProblems : shownFiles).length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-faint">{problems.length === 0 && tab === 'problems' ? 'No problems found.' : 'Nothing matches.'}</li>
          )}
        </ul>
      </div>

      <div className="min-w-0 space-y-3">
        <ErrorNote message={error} />
        {!file && !error && <Loading>Opening file…</Loading>}
        {file && (
          <>
            {file.components.some((c) => c.node_type !== 'METHOD') && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-faint">What breaks if I change</span>
                {file.components
                  .filter((c) => c.node_type !== 'METHOD')
                  .slice(0, 8)
                  .map((c) => (
                    <Link key={c.id} href={impactLink(c.id)} className="rounded-lg bg-sunken px-2.5 py-1 font-semibold text-ink hover:bg-line">
                      {nameOf(c)}
                    </Link>
                  ))}
              </div>
            )}
            <section className="panel overflow-hidden" aria-label={file.path}>
              <h2 className="truncate border-b border-line px-4 py-3 text-sm font-semibold [font-stretch:100%]" title={file.path}>
                {file.path}
              </h2>
              <div data-code className="relative max-h-[70vh] overflow-auto py-3 font-mono text-[13px] leading-6" tabIndex={0} role="region" aria-label="Source code">
                <div className="min-w-max">
                  {file.source.split('\n').map((text, i) => {
                    const here = file.findings.filter((f) => f.line_number === i + 1);
                    return (
                      <div key={i} ref={focus === i + 1 ? target : undefined}>
                        <div className={`flex pr-6 ${here.length ? 'bg-crack/10' : focus === i + 1 ? 'bg-violet/10' : ''}`}>
                          <span className="w-14 shrink-0 select-none pr-4 text-right text-faint">{i + 1}</span>
                          <span className="whitespace-pre text-ink">{text || ' '}</span>
                        </div>
                        {here.map((f) => (
                          <div key={f.id} className="sticky left-14 my-2 ml-14 w-[min(36rem,calc(100vw-7rem))] space-y-1.5 whitespace-normal rounded-lg border border-line bg-sheet p-4 font-sans text-sm leading-normal">
                            <div className="flex flex-wrap items-center gap-2">
                              <Severity level={f.severity} />
                              <strong className="text-ink">{f.title.replace(/`/g, '')}</strong>
                            </div>
                            <p>{f.explanation}</p>
                            <p>
                              <strong className="text-ink">Fix: </strong>
                              <Marked>{f.remediation}</Marked>
                            </p>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default function CodePage() {
  return (
    <Page title="Code and problems" lead="Every problem PreBreak found, on the line where it is, with a way to fix it.">
      <WithAnalysis>{(analysis, project) => <Code analysis={analysis} slug={project.slug} />}</WithAnalysis>
    </Page>
  );
}
