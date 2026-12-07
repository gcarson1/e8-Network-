// Pure timing for the scene player, kept apart so tests can load it.

/** Seconds since the last frame. A first rAF timestamp can precede performance.now(), so never negative. */
export const frameSecs = (now, last) => Math.max(0, Math.min(0.1, (now - last) / 1000));

/** Step from box `from` toward `to` until just outside `from`, so a resting packet never hides a name. */
function clear(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const t = Math.min(0.45, dx ? (from.w / 2 + 8) / Math.abs(dx) : Infinity, dy ? (NODE_H / 2 + 8) / Math.abs(dy) : Infinity);
  return { x: from.x + dx * t, y: from.y + dy * t };
}

/** Where a packet is on `path` when `travel` (0..1) of the trip is done. `at` maps node id to {x, y, w}. */
export function pointOn(at, path, travel) {
  const pts = path.map((id) => at[id]);
  const n = pts.length - 1;
  pts[0] = clear(at[path[0]], at[path[1]]);
  pts[n] = clear(at[path[n]], at[path[n - 1]]);
  const d = Math.max(0, Math.min(1, travel)) * n;
  const seg = Math.min(n - 1, Math.floor(d));
  const a = pts[seg];
  const b = pts[seg + 1];
  return { x: a.x + (b.x - a.x) * (d - seg), y: a.y + (b.y - a.y) * (d - seg) };
}

/** A still spot for the packet's name: above the row for a level link, beside the line otherwise. */
export function labelSpot(a, b) {
  const x = (a.x + b.x) / 2;
  const y = (a.y + b.y) / 2;
  return Math.abs(a.y - b.y) < NODE_H ? { x, y: y - NODE_H / 2 - 7, anchor: 'middle' } : { x: x + 9, y: y + 4, anchor: 'start' };
}

/** Box width for a node, from its longest line (12.5px label, 9.5px mono sub-line). */
export const nodeWidth = (label, sub) => Math.max(72, label.length * 7.2 + 16, (sub?.length || 0) * 5.8 + 12);
export const NODE_H = 38;
