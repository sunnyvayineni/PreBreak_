'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FileCode2, Search } from 'lucide-react';
import { Header } from '@/components/Header';
import { Badge, ErrorNote, severityTone } from '@/components/NodeList';
import { ProjectState } from '@/components/ProjectState';
import { engine, SourceFile } from '@/lib/api';
import { useProject } from '@/lib/useProject';

export default function CodeViewerPage() {
  const { project, analysis, error, reanalyze } = useProject();
  const [files, setFiles] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const [path, setPath] = useState<string | null>(null);
  const [line, setLine] = useState<number | null>(null);
  const [file, setFile] = useState<SourceFile | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const target = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!project || !analysis) return;
    engine
      .files(project.slug)
      .then((list) => {
        setFiles(list);
        const query = new URLSearchParams(window.location.search);
        const wanted = query.get('file');
        const start = wanted && list.includes(wanted) ? wanted : analysis.findings[0]?.file_path;
        setPath(start && list.includes(start) ? start : list[0] ?? null);
        if (wanted) setLine(Number(query.get('line')) || null);
      })
      .catch((e) => setMessage(e.message));
  }, [project, analysis]);

  useEffect(() => {
    if (!project || !path) return;
    let current = true;
    setMessage(null);
    engine
      .file(project.slug, path)
      .then((f) => current && setFile(f))
      .catch((e) => current && setMessage(e.message));
    return () => {
      current = false;
    };
  }, [project, path]);

  useEffect(() => target.current?.scrollIntoView({ block: 'center' }), [file, line]);

  const findingCount = (p: string) => analysis?.findings.filter((f) => f.file_path === p).length ?? 0;
  const shown = files.filter((f) => f.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="flex-1 pb-16">
      <Header title="Code Viewer" subtitle="Your source with findings on the lines they refer to" />
      {!analysis || error ? (
        <ProjectState error={error} onRetry={reanalyze} />
      ) : (
        <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="p-4 rounded-2xl bg-card border border-border space-y-3 min-w-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-mutedText absolute left-3 top-2.5" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Find a file"
                aria-label="Find a file"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
              />
            </div>
            <div className="max-h-[70vh] overflow-y-auto space-y-0.5">
              {shown.map((f) => {
                const name = f.split('/').pop();
                const count = findingCount(f);
                return (
                  <button
                    key={f}
                    title={f}
                    onClick={() => {
                      setLine(null);
                      setPath(f);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg ${f === path ? 'bg-accent/10' : 'hover:bg-secondary'}`}
                  >
                    <span className="flex items-center gap-2 text-xs font-mono font-bold text-primaryText">
                      <span className="truncate">{name}</span>
                      {count > 0 && <span className="ml-auto text-[10px] text-warning">{count}</span>}
                    </span>
                    <span className="block text-[10px] font-mono text-mutedText truncate">{f.slice(0, -(name?.length ?? 0)) || './'}</span>
                  </button>
                );
              })}
              {shown.length === 0 && <p className="text-xs text-mutedText p-2">No matching files.</p>}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4 min-w-0">
            <ErrorNote message={message} />
            {file && !message && (
              <>
                {file.components.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-mutedText">See impact of:</span>
                    {file.components.slice(0, 12).map((c) => (
                      <Link
                        key={c.id}
                        href={`/dashboard/impact?component=${encodeURIComponent(c.id)}`}
                        className="px-2 py-1 rounded-lg bg-card border border-border hover:border-accent/40 font-mono text-primaryText"
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
                <div className="rounded-2xl bg-card border border-border overflow-hidden">
                  <div className="p-3 bg-secondary border-b border-border text-[11px] font-mono text-secondaryText flex items-center gap-2">
                    <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{file.path}</span>
                  </div>
                  <div className="py-3 overflow-auto max-h-[75vh] font-mono text-xs">
                    <div className="min-w-max">
                      {file.source.split('\n').map((text, i) => {
                        const findings = file.findings.filter((f) => f.line_number === i + 1);
                        const isTarget = line === i + 1;
                        return (
                          <div key={i} ref={isTarget ? target : undefined}>
                            <div className={`flex px-3 ${isTarget ? 'bg-accent/10' : findings.length ? 'bg-warning/10' : ''}`}>
                              <span className="w-12 pr-4 text-right text-mutedText select-none shrink-0">{i + 1}</span>
                              <span className="whitespace-pre text-primaryText">{text || ' '}</span>
                            </div>
                            {findings.map((f) => (
                              <div key={f.id} className="ml-14 my-1 p-2 rounded-lg bg-warning/5 border border-warning/30 font-sans max-w-2xl whitespace-normal space-y-1">
                                <div className="flex items-center gap-2">
                                  <Badge tone={severityTone(f.severity)}>{f.severity}</Badge>
                                  <strong className="text-primaryText">{f.title}</strong>
                                </div>
                                <p className="text-secondaryText">{f.remediation}</p>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
