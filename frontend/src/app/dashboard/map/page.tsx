'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { codeLink, HowItWorks, impactLink, Page } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import type { GraphNode, ProjectAnalysis } from '@/lib/api';
import { byFile, Kind, kindOf, nameOf, placeColumns } from '@/lib/graph';

const GraphCanvas = dynamic(() => import('@/components/GraphCanvas').then((m) => m.GraphCanvas), { ssr: false });

const COLUMNS: Kind[] = ['Test', 'Screen', 'Code', 'Endpoint', 'Controller', 'Service', 'Data access', 'Data model'];
const PLURAL: Record<Kind, string> = {
  Test: 'Tests',
  Screen: 'Screens',
  Endpoint: 'Endpoints',
  Controller: 'Controllers',
  Service: 'Services',
  'Data access': 'Data access',
  'Data model': 'Data models',
  Code: 'Other code',
};
const PER_COLUMN = 40;

function Map({ analysis }: { analysis: ProjectAnalysis }) {
  const parts = useMemo(() => analysis.nodes.filter((n) => n.node_type !== 'METHOD'), [analysis]);
  const [level, setLevel] = useState<'parts' | 'files'>(parts.length > 120 ? 'files' : 'parts');
  const [hidden, setHidden] = useState<Kind[]>(['Test']);
  const [folder, setFolder] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const graph = useMemo(
    () => (level === 'files' ? byFile(analysis.nodes, analysis.edges) : { nodes: parts, edges: analysis.edges }),
    [level, analysis, parts]
  );
  const folders = useMemo(() => {
    const count = new globalThis.Map<string, number>();
    analysis.nodes.forEach((n) => {
      const steps = n.file_path.split('/').slice(0, -1);
      steps.forEach((_, i) => {
        const path = steps.slice(0, i + 1).join('/');
        count.set(path, (count.get(path) ?? 0) + 1);
      });
    });
    return [...count].filter(([, c]) => c < analysis.nodes.length).map(([f]) => f).sort().slice(0, 200);
  }, [analysis]);

  const { placed, kinds, cut } = useMemo(() => {
    const inFolder = graph.nodes.filter((n) => !folder || n.file_path.startsWith(`${folder}/`));
    const kinds = COLUMNS.filter((k) => inFolder.some((n) => kindOf(n) === k));
    const uses = new globalThis.Map<string, number>();
    graph.edges.forEach((e) => [e.source, e.target].forEach((id) => uses.set(id, (uses.get(id) ?? 0) + 1)));
    let cut = 0;
    const columns = kinds
      .filter((k) => !hidden.includes(k))
      .map((k) => {
        const all = inFolder.filter((n) => kindOf(n) === k).sort((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0));
        cut += Math.max(0, all.length - PER_COLUMN);
        return all.slice(0, PER_COLUMN);
      });
    return { placed: placeColumns(columns, graph.edges, 250, 66), kinds, cut };
  }, [graph, folder, hidden]);

  const node = graph.nodes.find((n) => n.id === selected);
  const linked = (from: 'source' | 'target') => {
    const other = from === 'source' ? 'target' : 'source';
    const ids = new Set(graph.edges.filter((e) => e[from] === selected).map((e) => e[other]));
    return graph.nodes.filter((n) => ids.has(n.id));
  };

  const Links: React.FC<{ title: string; nodes: GraphNode[]; empty: string }> = ({ title, nodes, empty }) => (
    <div>
      <h3 className="text-sm font-bold">
        {title} <span className="font-medium text-faint">{nodes.length}</span>
      </h3>
      <ul className="-mx-2 mt-1 max-h-48 overflow-y-auto">
        {nodes.map((n) => (
          <li key={n.id}>
            <button onClick={() => setSelected(n.id)} className="w-full truncate rounded-md px-2 py-1 text-left text-sm text-ink hover:bg-sunken">
              {nameOf(n)} <span className="text-xs text-faint">{kindOf(n)}</span>
            </button>
          </li>
        ))}
        {nodes.length === 0 && <li className="px-2 text-sm text-faint">{empty}</li>}
      </ul>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <fieldset className="flex rounded-lg border border-line bg-sheet p-0.5">
          <legend className="sr-only">Show</legend>
          {(['parts', 'files'] as const).map((l) => (
            <button
              key={l}
              onClick={() => {
                setLevel(l);
                setSelected(null);
              }}
              aria-pressed={level === l}
              className={`rounded-md px-3 py-1.5 font-semibold ${level === l ? 'bg-accent text-on-accent' : 'text-ink'}`}
            >
              {l === 'parts' ? 'Components' : 'Files'}
            </button>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="sr-only">Kinds to show</legend>
          {kinds.map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={!hidden.includes(k)}
                onChange={() => setHidden(hidden.includes(k) ? hidden.filter((h) => h !== k) : [...hidden, k])}
                className="h-4 w-4 accent-[rgb(var(--accent))]"
              />
              {PLURAL[k]}
            </label>
          ))}
        </fieldset>
        {folders.length > 1 && (
          <select value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Folder" className="input !w-auto max-w-[16rem]">
            <option value="">All folders</option>
            {folders.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        )}
      </div>

      <div className={`grid gap-4 ${node ? 'lg:grid-cols-[1fr_18rem]' : ''}`}>
        <div
          className="panel min-w-0 overflow-hidden"
          // Only as tall as the picture needs, so a small project does not float in empty space
          style={{ height: `clamp(340px, ${Math.max(0, ...placed.map((p) => p.y)) + 200}px, 65vh)` }}
        >
          {placed.length === 0 ? (
            <p className="p-6">Nothing to show with these filters.</p>
          ) : (
            <GraphCanvas
              placed={placed}
              edges={graph.edges}
              mode="map"
              selected={selected}
              onSelect={(id) => setSelected(id === selected ? null : id)}
              view={`${level}|${folder}|${hidden.join()}`}
              label="Map of the project"
            />
          )}
        </div>
        <aside aria-label="Selected card" className={node ? 'panel space-y-5 p-5' : 'px-1 text-sm'} aria-live="polite">
          {node ? (
            <>
              <div>
                <h2 className="break-words text-lg font-bold">{nameOf(node)}</h2>
                <p className="break-all text-sm text-faint">{node.file_path}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {level === 'parts' && (
                    <Link href={impactLink(node.id)} className="btn-main">
                      What breaks?
                    </Link>
                  )}
                  <Link href={codeLink(node.file_path, level === 'parts' ? node.line_number : undefined)} className="btn-quiet">
                    Open code
                  </Link>
                </div>
              </div>
              <Links title="Used by" nodes={linked('target')} empty="Nothing" />
              <Links title="Uses" nodes={linked('source')} empty="Nothing" />
            </>
          ) : (
            <p>Select a card to see what it uses and what uses it.</p>
          )}
          {cut > 0 && <p className="text-sm text-faint">{cut} less connected items are not drawn. Choose a folder to narrow the map.</p>}
        </aside>
      </div>
    </div>
  );
}

export default function MapPage() {
  return (
    <Page title="Map of your code" lead="Read it from left to right: what your users see, down to the data it all rests on.">
      <WithAnalysis>{(analysis) => <Map analysis={analysis} />}</WithAnalysis>
      <HowItWorks>
        <p>
          A line means that the left card uses the right one. Drag to move around, and use the buttons in the corner to zoom. Large projects
          start with one card per file.
        </p>
      </HowItWorks>
    </Page>
  );
}
