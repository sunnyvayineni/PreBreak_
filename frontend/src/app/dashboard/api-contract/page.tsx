'use client';

import React, { useEffect, useState } from 'react';
import { Header } from '@/components/Header';
import { Badge, ErrorNote, NodeList } from '@/components/NodeList';
import { ProjectState } from '@/components/ProjectState';
import { EndpointContract, engine } from '@/lib/api';
import { useProject } from '@/lib/useProject';

const TONES: Record<EndpointContract['status'], string> = {
  CURRENT: 'info',
  REMOVED: 'danger',
  BREAKING: 'danger',
  CHANGED: 'warning',
  ADDED: 'success',
  UNCHANGED: 'info',
};

const keyOf = (c: EndpointContract) => `${c.method} ${c.path}`;

export default function APIContractPage() {
  const { project, analysis, error, reanalyze } = useProject();
  const [contracts, setContracts] = useState<EndpointContract[] | null>(null);
  const [comparedWith, setComparedWith] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<EndpointContract[]>, label: string | null) => {
    setBusy(true);
    setMessage(null);
    try {
      setContracts(await action());
      setComparedWith(label);
      setSelectedKey(null);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (project && analysis) run(() => engine.contracts(project.slug), null);
  }, [project, analysis]);

  const selected = contracts?.find((c) => keyOf(c) === selectedKey) ?? contracts?.[0];
  const breaking = contracts?.filter((c) => c.status === 'BREAKING' || c.status === 'REMOVED').length ?? 0;

  return (
    <div className="flex-1 pb-16">
      <Header title="API Compatibility" subtitle="Your endpoints, who calls them, and what a new version would break" />
      {!project || !analysis || error ? (
        <ProjectState error={error} onRetry={reanalyze} />
      ) : (
        <div className="p-8 max-w-7xl mx-auto space-y-6">
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-primaryText">
                {comparedWith
                  ? `${breaking} of ${contracts?.length} endpoints break in ${comparedWith}`
                  : `${contracts?.length ?? '…'} endpoints in ${project.name}`}
              </h2>
              <p className="text-xs text-secondaryText">
                {comparedWith
                  ? 'Compared with the version of the project you imported.'
                  : 'Upload a newer version of the code to see which clients it would break.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {comparedWith && (
                <button onClick={() => run(() => engine.contracts(project.slug), null)} className="text-xs font-semibold text-accent hover:underline">
                  Clear comparison
                </button>
              )}
              <label className={`px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
                {busy ? 'Working…' : 'Compare with a new version'}
                <input
                  type="file"
                  accept=".zip,.tar.gz,.tgz,.tar"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) run(() => engine.compareContracts(project.slug, file), file.name);
                  }}
                />
              </label>
            </div>
          </div>

          <ErrorNote message={message} />

          {contracts?.length === 0 && (
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm text-xs text-mutedText">
              No endpoints were found. PreBreak recognizes Spring, FastAPI, Flask, Express and Next.js route handlers.
            </div>
          )}

          {contracts && selected && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                {contracts.map((c) => (
                  <button
                    key={keyOf(c)}
                    onClick={() => setSelectedKey(keyOf(c))}
                    className={`w-full p-4 rounded-xl text-left border space-y-1.5 ${
                      c === selected ? 'border-accent bg-accent/5' : 'border-border bg-card hover:border-accent/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-accent">{c.method}</span>
                      {c.status !== 'CURRENT' && <Badge tone={TONES[c.status]}>{c.status}</Badge>}
                    </div>
                    <div className="text-xs font-mono font-bold text-primaryText break-all">{c.path}</div>
                    <div className="text-[11px] text-mutedText">
                      {c.callers.length} caller{c.callers.length === 1 ? '' : 's'} in this project
                    </div>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-2 space-y-4 min-w-0">
                <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
                  <div>
                    <h3 className="text-lg font-bold font-mono text-primaryText break-all">{keyOf(selected)}</h3>
                    <p className="text-xs font-mono text-mutedText break-all">{selected.location}</p>
                  </div>
                  {selected.changes.map((c) => (
                    <div
                      key={c.message}
                      className={`p-3 rounded-xl border text-xs text-primaryText ${c.breaking ? 'bg-danger/5 border-danger/20' : 'bg-secondary border-border'}`}
                    >
                      <strong>{c.breaking ? 'Breaking: ' : 'Compatible: '}</strong>
                      {c.message}
                    </div>
                  ))}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="text-mutedText">
                        <tr>
                          <th className="py-1 pr-4 font-medium">Input</th>
                          <th className="py-1 pr-4 font-medium">Type</th>
                          <th className="py-1 pr-4 font-medium">Sent in</th>
                          <th className="py-1 font-medium">Required</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono text-primaryText">
                        {selected.params.map((p) => (
                          <tr key={p.name} className="border-t border-border">
                            <td className="py-1.5 pr-4">{p.name}</td>
                            <td className="py-1.5 pr-4">{p.type || '–'}</td>
                            <td className="py-1.5 pr-4">{p.in ?? '–'}</td>
                            <td className="py-1.5">{p.required ? 'yes' : 'no'}</td>
                          </tr>
                        ))}
                        {selected.params.length === 0 && (
                          <tr className="border-t border-border">
                            <td colSpan={4} className="py-1.5 font-sans text-mutedText">No declared inputs</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-secondaryText">
                    Returns <code className="font-mono text-primaryText">{selected.return_type || 'an undeclared type'}</code>
                  </p>
                </div>
                <NodeList title="Callers in this project" nodes={selected.callers} empty="No code in this project calls it. Other apps still might." />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
