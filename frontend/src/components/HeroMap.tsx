'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import demo from '@/lib/demo.json';
import type { GraphEdge, GraphNode } from '@/lib/api';
import { nameOf, rippleFrom } from '@/lib/graph';

const ImpactMap = dynamic(() => import('@/components/ImpactMap').then((m) => m.ImpactMap), { ssr: false });

const NODES = demo.nodes as GraphNode[];
const EDGES = demo.edges as GraphEdge[];
const CHOICES = ['Order', 'OrderService', 'POST /api/v1/orders/checkout'].map((label) => NODES.find((n) => n.label === label)!);

/** The product itself, on the real analysis of the demo shop. */
export function HeroMap() {
  const [selected, setSelected] = useState(CHOICES[0].id);
  const reached = rippleFrom(selected, EDGES, 5).size - 1;
  const node = NODES.find((n) => n.id === selected)!;

  return (
    <div className="panel relative mt-12 overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-4 py-3 sm:px-6">
        <span className="text-sm font-semibold text-ink">If you change</span>
        <div className="flex flex-wrap gap-1.5">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              aria-pressed={c.id === selected}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                c.id === selected ? 'bg-crack text-white dark:text-night' : 'bg-sunken text-ink hover:bg-line'
              }`}
            >
              {nameOf(c)}
            </button>
          ))}
        </div>
        <span aria-live="polite" className="text-sm sm:ml-auto">
          <strong className="text-ink">{reached}</strong> other part{reached === 1 ? '' : 's'} of the shop can break
          <span className="sr-only"> when {nameOf(node)} changes</span>
        </span>
      </div>
      <div className="h-[340px] sm:h-[400px]">
        <ImpactMap nodes={NODES} edges={EDGES} selected={selected} onSelect={setSelected} interactive={false} />
      </div>
    </div>
  );
}
