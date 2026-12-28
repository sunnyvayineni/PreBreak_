'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { codeLink, ComponentList, ErrorNote, HowItWorks, impactLink, Loading, Page, SEVERITY } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { engine, ImpactResult, ProjectAnalysis } from '@/lib/api';
import { kindOf, mostUsed, nameOf } from '@/lib/graph';
import { loadSettings } from '@/lib/settings';

const ImpactMap = dynamic(() => import('@/components/ImpactMap').then((m) => m.ImpactMap), { ssr: false });

function Impact({ analysis, slug }: { analysis: ProjectAnalysis; slug: string }) {
  const router = useRouter();
  const wanted = useSearchParams().get('component');
  const { nodes, edges } = analysis;
  const popular = useMemo(() => mostUsed(nodes, edges, 5), [nodes, edges]);
  const node = nodes.find((n) => n.id === wanted) ?? popular[0] ?? nodes[0];
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<ImpactResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [maxDepth] = useState(() => loadSettings().maxDepth);
  const id = node?.id;

  useEffect(() => {
    if (!id) return;
    let current = true;
    setError(null);
    engine
      .impact(slug, id)
      .then((r) => current && setResult(r))
      .catch((e) => {
        if (!current) return;
        setResult(null);
        setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [slug, id]);

  if (!node) return <p>No components were found in this project.</p>;

  const select = (next: string) => {
    setQuery('');
    router.replace(impactLink(next), { scroll: false });
  };
  const q = query.trim().toLowerCase();
  const matches = q ? nodes.filter((n) => nameOf(n).toLowerCase().includes(q) || n.file_path.toLowerCase().includes(q)).slice(0, 30) : [];
  const fresh = result?.target_component.id === node.id ? result : null;
  const all = fresh ? [...fresh.direct_dependents, ...fresh.indirect_dependents] : [];
  const missing = wanted && !nodes.some((n) => n.id === wanted);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="relative max-w-xl">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find the component you want to change"
            placeholder="Find the class, function or endpoint you want to change"
            className="input !py-2.5"
          />
          {q && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-lg border border-line bg-sheet p-1 shadow-xl">
              {matches.map((n) => (
                <li key={n.id}>
                  <button onClick={() => select(n.id)} className="flex w-full items-baseline justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-sunken">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{nameOf(n)}</span>
                      <span className="block truncate text-xs text-faint">{n.file_path}</span>
                    </span>
                    <span className="shrink-0 text-xs text-faint">{kindOf(n)}</span>
                  </button>
                </li>
              ))}
              {matches.length === 0 && <li className="px-3 py-4 text-sm text-faint">Nothing in this project matches.</li>}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-faint">Most used:</span>
          {popular.map((n) => (
            <button
              key={n.id}
              onClick={() => select(n.id)}
              aria-pressed={n.id === node.id}
              className={`rounded-lg px-2.5 py-1 font-semibold ${n.id === node.id ? 'bg-marker text-on-marker' : 'bg-sunken text-ink hover:bg-line'}`}
            >
              {nameOf(n)}
            </button>
          ))}
        </div>
      </div>

      {missing && <ErrorNote message="That component is not in this project, so here is the most used one instead." />}
      <ErrorNote message={error} />

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">{nameOf(node)}</h2>
            <Link href={codeLink(node.file_path, node.line_number)} className="block truncate text-sm text-faint hover:text-accent hover:underline">
              {node.file_path}
            </Link>
          </div>
          {fresh && (
            <div className="sm:ml-auto sm:text-right">
              <div className="font-bold text-ink">
                {SEVERITY[fresh.risk_level].label} risk, {fresh.risk_score} of 100
              </div>
              <div className="text-sm">
                {all.length === 0 ? 'Nothing else depends on it' : `${all.length} part${all.length === 1 ? '' : 's'} of the code can break`}
              </div>
            </div>
          )}
        </div>
        <div className="h-[380px]">
          <ImpactMap nodes={nodes} edges={edges} selected={node.id} onSelect={select} maxDepth={maxDepth} />
        </div>
      </section>

      {!fresh && !error && <Loading>Following the dependencies…</Loading>}
      {fresh && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ComponentList title="Endpoints" nodes={fresh.affected_apis} empty="No endpoint uses it." />
            <ComponentList title="Screens" nodes={fresh.affected_frontend_components} empty="No screen uses it." />
            <ComponentList title="Tests to run" nodes={fresh.affected_tests} empty="No test reaches it. Consider writing one first." />
            <ComponentList title="Uses it directly" nodes={fresh.direct_dependents.filter((n) => n.layer !== 'TEST')} empty="Nothing calls it directly." />
          </div>
          <section className="panel grid gap-6 p-5 sm:p-6 md:grid-cols-2">
            <div>
              <h3 className="font-bold">Before you change it</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                {fresh.refactoring_recommendations.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Why this score</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                {fresh.risk_evidence.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function ImpactPage() {
  return (
    <Page title="What breaks if I change this?" lead="Choose a component. The red lines lead to everything that depends on it. Select any card to follow it from there.">
      <WithAnalysis>{(analysis, project) => <Impact analysis={analysis} slug={project.slug} />}</WithAnalysis>
      <HowItWorks>
        <p>
          FixBefore reads which part of your code uses which other part. Starting from the component you choose, it follows those links
          backwards: first to the code that uses it directly, then to the code that uses that code, and so on.
        </p>
        <p>
          The risk score goes up with the number of dependents and endpoints reached, and down when tests cover them. You can change how
          many steps it follows in Settings.
        </p>
      </HowItWorks>
    </Page>
  );
}
