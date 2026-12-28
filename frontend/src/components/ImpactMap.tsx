'use client';

import React, { useMemo } from 'react';
import { GraphCanvas } from '@/components/GraphCanvas';
import type { GraphEdge, GraphNode } from '@/lib/api';
import { nameOf, placeColumns, rippleFrom } from '@/lib/graph';

const PER_COLUMN = 10;

interface Props {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selected: string;
  onSelect: (id: string) => void;
  maxDepth?: number;
  interactive?: boolean;
}

/** The changed component on the left, and everything that depends on it, step by step, to the right. */
export function ImpactMap({ nodes, edges, selected, onSelect, maxDepth = 5, interactive }: Props) {
  const { placed, hidden } = useMemo(() => {
    const depth = rippleFrom(selected, edges, maxDepth);
    const columns: GraphNode[][] = [];
    nodes.forEach((n) => {
      const d = depth.get(n.id);
      if (d !== undefined) (columns[d] ??= []).push(n);
    });
    let hidden = 0;
    const shown = columns.map((c) => {
      // Endpoints and screens first: those are what people outside the code notice
      const order = (n: GraphNode) => (n.node_type === 'API_ENDPOINT' ? 0 : n.node_type === 'FRONTEND_COMPONENT' ? 1 : 2);
      hidden += Math.max(0, c.length - PER_COLUMN);
      return [...c].sort((a, b) => order(a) - order(b)).slice(0, PER_COLUMN);
    });
    return { placed: placeColumns(shown, edges, 262, 74), hidden };
  }, [nodes, edges, selected, maxDepth]);

  const target = nodes.find((n) => n.id === selected);
  return (
    <div className="relative h-full">
      <GraphCanvas
        placed={placed}
        edges={edges}
        mode="impact"
        selected={selected}
        onSelect={onSelect}
        view={selected}
        interactive={interactive}
        label={`What depends on ${target ? nameOf(target) : 'this component'}`}
      />
      {hidden > 0 && (
        <p className="absolute bottom-3 left-4 rounded bg-sheet/90 px-2 py-1 text-xs text-faint">
          {hidden} more not drawn. The lists below show all of them.
        </p>
      )}
    </div>
  );
}
