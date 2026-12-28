'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Badge, Busy, codeLink, ComponentList, ErrorNote, HowItWorks, Loading, Marked, Page, Tone } from '@/components/ui';
import { EndpointContract, engine } from '@/lib/api';
import { useProject } from '@/lib/project';
import { WithAnalysis } from '@/components/WithAnalysis';
import Link from 'next/link';

const STATUS: Record<EndpointContract['status'], { tone: Tone; label: string }> = {
  CURRENT: { tone: 'plain', label: '' },
  REMOVED: { tone: 'crack', label: 'Removed' },
  BREAKING: { tone: 'crack', label: 'Breaks clients' },
  CHANGED: { tone: 'warn', label: 'Changed' },
  ADDED: { tone: 'safe', label: 'New' },
  UNCHANGED: { tone: 'plain', label: 'Same' },
};
const keyOf = (c: EndpointContract) => `${c.method} ${c.path}`;

function Contracts({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const [contracts, setContracts] = useState<EndpointContract[] | null>(null);
  const [compared, setCompared] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (action: () => Promise<EndpointContract[]>, name: string | null) => {
    setBusy(true);
    setError(null);
    try {
      setContracts(await action());
      setCompared(name);
      setChosen(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    run(() => engine.contracts(slug), null);
  }, [run, slug]);

  if (!contracts) return error ? <ErrorNote message={error} /> : <Loading>Finding endpoints…</Loading>;
  const selected = contracts.find((c) => keyOf(c) === chosen) ?? contracts[0];
  const broken = contracts.filter((c) => c.status === 'BREAKING' || c.status === 'REMOVED').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold">
          {!compared
            ? `${contracts.length} endpoint${contracts.length === 1 ? '' : 's'} today`
            : broken === 0
            ? `${compared} breaks no endpoint`
            : `${compared} breaks ${broken} of ${contracts.length} endpoints`}
        </h2>
        <div className="flex items-center gap-2">
          {compared && (
            <button onClick={() => run(() => engine.contracts(slug), null)} className="btn-quiet">
              Clear
            </button>
          )}
          {signedIn ? (
            <label className={`btn-main cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${busy ? 'pointer-events-none opacity-50' : ''}`}>
              <Busy on={busy} label="Comparing">
                Compare with a new version
              </Busy>
              <input
                type="file"
                accept=".zip,.tar.gz,.tgz,.tar"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) run(() => engine.compareContracts(slug, file), file.name);
                }}
              />
            </label>
          ) : (
            <Link href="/login" className="btn-main">
              Sign in to compare versions
            </Link>
          )}
        </div>
      </div>
      <ErrorNote message={error} />

      {contracts.length === 0 && (
        <p className="panel p-6">No endpoints were found. FixBefore recognizes Spring, FastAPI, Flask, Express and Next.js routes.</p>
      )}

      {selected && (
        <div className="grid items-start gap-6 lg:grid-cols-[20rem_1fr]">
          <ul className="panel max-h-[70vh] divide-y divide-line overflow-y-auto">
            {contracts.map((c) => (
              <li key={keyOf(c)}>
                <button onClick={() => setChosen(keyOf(c))} aria-pressed={c === selected} className={`w-full px-4 py-3 text-left ${c === selected ? 'ring-2 ring-inset ring-accent' : 'hover:bg-sunken'}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-accent">{c.method}</span>
                    {STATUS[c.status].label && <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>}
                  </span>
                  <span className="block break-all text-sm font-semibold text-ink">{c.path}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="min-w-0 space-y-4">
            <section className="panel space-y-4 p-5 sm:p-6">
              <div>
                <h3 className="break-all text-lg font-bold">{keyOf(selected)}</h3>
                <Link href={codeLink(selected.location.replace(/:\d+$/, ''), Number(selected.location.match(/:(\d+)$/)?.[1]))} className="break-all text-sm text-faint hover:text-accent hover:underline">
                  {selected.location.replace(/:(\d+)$/, ', line $1')}
                </Link>
              </div>
              {selected.changes.length > 0 && (
                <ul className="space-y-2 text-sm">
                  {selected.changes.map((c) => (
                    <li key={c.message} className={`rounded-lg px-3 py-2.5 text-ink ${c.breaking ? 'bg-crack/10' : 'bg-safe/10'}`}>
                      <strong>{c.breaking ? 'Breaks clients. ' : 'Safe. '}</strong>
                      <Marked>{c.message}</Marked>
                    </li>
                  ))}
                </ul>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-faint">
                    <tr>
                      {['Input', 'Type', 'Sent in', 'Required'].map((h) => (
                        <th key={h} className="py-1.5 pr-4 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selected.params.map((p) => (
                      <tr key={p.name} className="border-t border-line">
                        <td className="py-2 pr-4 font-semibold text-ink">{p.name}</td>
                        <td className="py-2 pr-4">
                          <code>{p.type || 'not declared'}</code>
                        </td>
                        <td className="py-2 pr-4">{p.in ?? 'not declared'}</td>
                        <td className="py-2">{p.required ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}
                    {selected.params.length === 0 && (
                      <tr className="border-t border-line">
                        <td colSpan={4} className="py-2 text-faint">
                          No declared inputs
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="text-sm">
                Returns <code className="text-ink">{selected.return_type || 'something it does not declare'}</code>
              </p>
            </section>
            <ComponentList title="Called from" nodes={selected.callers} empty="Nothing in this project calls it. Other apps still might." />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApiPage() {
  const { user } = useProject();
  return (
    <Page title="Will a new version break our clients?" lead="These are your endpoints and the code that calls them. Upload newer code as a ZIP to see what would stop working.">
      <WithAnalysis>{(_, project) => <Contracts slug={project.slug} signedIn={Boolean(user)} />}</WithAnalysis>
      <HowItWorks>
        <p>
          Both versions are compared endpoint by endpoint: the path, each input and its type, and every field of the data sent and
          returned. Adding something optional is safe. Removing, renaming or requiring something breaks clients that do not know about it.
        </p>
      </HowItWorks>
    </Page>
  );
}
