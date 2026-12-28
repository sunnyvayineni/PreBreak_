'use client';

import React, { useMemo, useRef } from 'react';
import {
  Background,
  Controls,
  type Edge,
  type EdgeProps,
  Handle,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import type { GraphEdge, GraphNode } from '@/lib/api';
import { kindOf, nameOf, Placed } from '@/lib/graph';

type Look = 'source' | 'hit' | 'test' | 'normal' | 'dim';
type CardNode = Node<{ node: GraphNode; look: Look; flow: 'right' | 'left' }, 'card'>;
type CrackEdge = Edge<{ delay: number; tone: 'crack' | 'safe' | 'line'; faded: boolean }, 'crack'>;

const LOOKS: Record<Look, string> = {
  source: 'border-crack bg-crack text-white dark:text-night',
  hit: 'border-crack/60 bg-sheet text-ink',
  test: 'border-safe/70 border-dashed bg-sheet text-ink',
  normal: 'border-line bg-sheet text-ink hover:border-accent',
  dim: 'border-line bg-sheet text-ink opacity-35',
};

function Card({ data }: NodeProps<CardNode>) {
  return (
    <div className={`w-[196px] rounded-[10px] border-[1.5px] px-3 py-2 ${LOOKS[data.look]}`} title={data.node.file_path}>
      <Handle type="target" position={data.flow === 'right' ? Position.Left : Position.Right} />
      <div className="truncate text-[13px] font-semibold leading-snug">{nameOf(data.node)}</div>
      <div className={`text-[11px] leading-snug ${data.look === 'source' ? '' : 'text-faint'}`}>{kindOf(data.node)}</div>
      <Handle type="source" position={data.flow === 'right' ? Position.Right : Position.Left} />
    </div>
  );
}

/** An angular line, like a crack. The bends come from the id, so they never change between renders. */
function crackPath(id: string, x1: number, y1: number, x2: number, y2: number) {
  let seed = 7;
  for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  const bend = (n: number) => (((seed >> n) % 9) - 4) * 1.6;
  const at = (t: number, ease: number, j: number) => `${x1 + (x2 - x1) * t},${y1 + (y2 - y1) * ease + j}`;
  return `M${x1},${y1} L${at(0.22, 0.06, bend(1))} L${at(0.45, 0.42, bend(3))} L${at(0.6, 0.66, bend(5))} L${at(0.82, 0.95, bend(2))} L${x2},${y2}`;
}

function Crack({ id, sourceX, sourceY, targetX, targetY, data }: EdgeProps<CrackEdge>) {
  return (
    <path
      d={crackPath(id, sourceX, sourceY, targetX, targetY)}
      pathLength={1}
      className="crack-line"
      style={{
        stroke: `rgb(var(--${data!.tone === 'line' ? 'faint' : data!.tone}))`,
        strokeWidth: data!.tone === 'line' ? 1.2 : 2,
        opacity: data!.faded ? 0.12 : data!.tone === 'line' ? 0.7 : 0.9,
        animationDelay: `${data!.delay}ms`,
      }}
    />
  );
}

const CARD_WIDTH = 196;
const CARD_HEIGHT = 50;
const nodeTypes = { card: Card };
const edgeTypes = { crack: Crack };

interface Props {
  placed: Placed[];
  edges: GraphEdge[];
  /** 'right': cracks run from the dependency to what depends on it. 'left': arrows of use, as in the map. */
  mode: 'impact' | 'map';
  selected: string | null;
  onSelect: (id: string) => void;
  /** Remount key: replays the animation and refits when the picture changes. */
  view: string;
  label: string;
  interactive?: boolean;
}

export function GraphCanvas({ placed, edges, mode, selected, onSelect, view, label, interactive = true }: Props) {
  const { nodes, links } = useMemo(() => {
    const at = new Map(placed.map((p) => [p.node.id, p]));
    const near = new Set<string>();
    if (mode === 'map' && selected) {
      near.add(selected);
      edges.forEach((e) => {
        if (e.source === selected) near.add(e.target);
        if (e.target === selected) near.add(e.source);
      });
    }
    const look = (p: Placed): Look => {
      if (mode === 'impact') return p.column === 0 ? 'source' : p.node.layer === 'TEST' ? 'test' : 'hit';
      if (!selected || !at.has(selected)) return 'normal';
      return p.node.id === selected ? 'source' : near.has(p.node.id) ? 'hit' : 'dim';
    };
    const nodes: CardNode[] = placed.map((p) => ({
      id: p.node.id,
      type: 'card',
      position: { x: p.x, y: p.y },
      data: { node: p.node, look: look(p), flow: 'right' },
      ariaLabel: `${nameOf(p.node)}, ${kindOf(p.node)}`,
      draggable: false,
    }));
    const links = edges.flatMap((e): CrackEdge[] => {
      // Impact runs from the changed code to its users; the map reads from user to what it uses
      const [from, to] = mode === 'impact' ? [e.target, e.source] : [e.source, e.target];
      const a = at.get(from);
      const b = at.get(to);
      if (!a || !b || (mode === 'impact' && b.column <= a.column)) return [];
      const active = mode === 'map' && Boolean(selected) && (e.source === selected || e.target === selected);
      const tone = mode === 'impact' ? (b.node.layer === 'TEST' ? 'safe' : 'crack') : active ? 'crack' : 'line';
      return [
        {
          id: `${from}|${to}`,
          source: from,
          target: to,
          type: 'crack',
          data: { delay: mode === 'impact' ? a.column * 320 : 0, tone, faded: mode === 'map' && Boolean(selected) && !active },
          focusable: false,
        },
      ];
    });
    return { nodes, links };
  }, [placed, edges, mode, selected]);

  const box = useRef<HTMLDivElement>(null);

  /** Shows the whole picture, or its readable left part when the screen is too narrow for that. */
  const frame = (zoom: 'fit' | 'readable') => {
    const width = box.current?.clientWidth || 800;
    const height = box.current?.clientHeight || 400;
    const right = Math.max(...placed.map((p) => p.x)) + CARD_WIDTH;
    const bottom = Math.max(...placed.map((p) => p.y)) + CARD_HEIGHT;
    const fit = Math.min((width - 48) / right, (height - 48) / bottom, 1.25);
    const scale = zoom === 'readable' ? Math.max(fit, 0.5) : fit;
    const center = (room: number, size: number) => Math.max(24, (room - size * scale) / 2);
    return { x: center(width, right), y: center(height, bottom), zoom: scale };
  };

  return (
    <div ref={box} role="group" aria-label={label} className="h-full w-full">
      <ReactFlowProvider key={view}>
        <ReactFlow
          nodes={nodes}
          edges={links}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={(_, n) => onSelect(n.id)}
          onNodesChange={(changes) => {
            // Enter or Space on a focused card selects it, like a click
            for (const c of changes) if (c.type === 'select' && c.selected) onSelect(c.id);
          }}
          onInit={(flow) => flow.setViewport(frame(interactive ? 'readable' : 'fit'))}
          minZoom={0.1}
          maxZoom={1.6}
          nodesConnectable={false}
          panOnDrag={interactive}
          zoomOnScroll={false}
          zoomOnPinch={interactive}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: false }}
        >
          <Background gap={22} size={1.4} color="rgb(var(--line))" />
          {interactive && <Controls showInteractive={false} position="bottom-right" />}
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}
