import type { GraphEdge, GraphNode } from '@/lib/api';

export type Kind = 'Screen' | 'Endpoint' | 'Controller' | 'Service' | 'Data access' | 'Data model' | 'Test' | 'Code';

/** Plain names for what the analyzer found. */
export function kindOf(n: GraphNode): Kind {
  if (n.node_type === 'API_ENDPOINT') return 'Endpoint';
  if (n.layer === 'TEST') return 'Test';
  if (n.layer === 'FRONTEND') return n.node_type === 'FRONTEND_COMPONENT' ? 'Screen' : 'Code';
  if (n.layer === 'API') return 'Controller';
  if (n.layer === 'SERVICE') return 'Service';
  if (n.layer === 'REPOSITORY') return 'Data access';
  if (n.layer === 'MODEL' || n.layer === 'DATABASE') return 'Data model';
  return 'Code';
}

export const nameOf = (n: GraphNode) => n.label.replace(/^<(.+) \/>$/, '$1');

/** Everything that depends on `start`, with its distance in steps. */
export function rippleFrom(start: string, edges: GraphEdge[], maxDepth: number) {
  const dependents = new Map<string, string[]>();
  edges.forEach((e) => dependents.set(e.target, [...(dependents.get(e.target) ?? []), e.source]));
  const depth = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const id = queue.shift()!;
    const next = depth.get(id)! + 1;
    if (next > maxDepth) continue;
    for (const d of dependents.get(id) ?? []) {
      if (!depth.has(d)) {
        depth.set(d, next);
        queue.push(d);
      }
    }
  }
  return depth;
}

/** Components worth offering first: the ones most others depend on. */
export function mostUsed(nodes: GraphNode[], edges: GraphEdge[], count: number) {
  const uses = new Map<string, number>();
  edges.forEach((e) => uses.set(e.target, (uses.get(e.target) ?? 0) + 1));
  return nodes
    .filter((n) => n.layer !== 'TEST' && n.node_type !== 'METHOD' && uses.has(n.id))
    .sort((a, b) => uses.get(b.id)! - uses.get(a.id)!)
    .slice(0, count);
}

/** The same graph with one node per file, for projects too large to show in full. */
export function byFile(nodes: GraphNode[], edges: GraphEdge[]) {
  const files = new Map<string, GraphNode>();
  const fileOf = new Map<string, string>();
  nodes.forEach((n) => {
    fileOf.set(n.id, n.file_path);
    const current = files.get(n.file_path);
    // The first class or component says best what the file is
    if (!current || (current.node_type === 'METHOD' && n.node_type !== 'METHOD')) {
      files.set(n.file_path, { ...n, id: n.file_path, label: n.file_path.split('/').pop()! });
    }
  });
  const seen = new Set<string>();
  const links = edges.flatMap((e) => {
    const source = fileOf.get(e.source);
    const target = fileOf.get(e.target);
    if (!source || !target || source === target || seen.has(`${source}|${target}`)) return [];
    seen.add(`${source}|${target}`);
    return [{ ...e, source, target }];
  });
  return { nodes: [...files.values()], edges: links };
}

export interface Placed {
  node: GraphNode;
  column: number;
  x: number;
  y: number;
}

/** Places columns left to right, ordering each one to keep its links short. */
export function placeColumns(columns: GraphNode[][], edges: GraphEdge[], gapX: number, gapY: number): Placed[] {
  const tallest = Math.max(1, ...columns.map((c) => c.length));
  const rank = new Map<string, number>();
  const placed: Placed[] = [];
  columns.forEach((column, i) => {
    const pull = (id: string) => {
      const near = edges
        .flatMap((e) => (e.source === id ? [e.target] : e.target === id ? [e.source] : []))
        .flatMap((o) => (rank.has(o) ? [rank.get(o)!] : []));
      return near.length ? near.reduce((a, b) => a + b, 0) / near.length : 0.5;
    };
    const ordered = i === 0 ? column : [...column].sort((a, b) => pull(a.id) - pull(b.id));
    const top = ((tallest - ordered.length) * gapY) / 2;
    ordered.forEach((node, row) => {
      rank.set(node.id, (row + 0.5) / ordered.length);
      placed.push({ node, column: i, x: i * gapX, y: top + row * gapY });
    });
  });
  return placed;
}
