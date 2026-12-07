// Every scene reference must point at a real node, or the picture crashes at runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, MODULES } from '../src/labs/scenes.js';

test('the map lists every module once', () => {
  const onMap = BANDS.flatMap((b) => b.modules);
  assert.deepEqual([...onMap].sort(), Object.keys(MODULES).filter((id) => id !== 'journey').sort());
});

test('scene ids, links, flows and highlights resolve', () => {
  for (const [id, mod] of Object.entries(MODULES)) {
    for (const scene of mod.scenes) {
      const where = `${id}/${scene.id}`;
      const nodes = new Set(scene.nodes.map((n) => n[0]));
      assert.equal(nodes.size, scene.nodes.length, `${where}: duplicate node`);
      const links = new Set(scene.links.flatMap(([a, b]) => [`${a}-${b}`, `${b}-${a}`]));
      for (const [a, b] of scene.links) assert.ok(nodes.has(a) && nodes.has(b), `${where}: link ${a}-${b}`);
      assert.equal(new Set(scene.steps.map((s) => s.k)).size, scene.steps.length, `${where}: duplicate step heading`);
      for (const step of scene.steps) {
        const at = `${where} "${step.k}"`;
        for (const n of [...(step.hot || []), ...(step.good || []), ...(step.bad || []), ...Object.keys(step.tag || {})]) assert.ok(nodes.has(n), `${at}: node ${n}`);
        for (const [a, b] of step.cut || []) assert.ok(links.has(`${a}-${b}`), `${at}: cut ${a}-${b} is not a link`);
        for (const path of step.flow || []) {
          assert.ok(path.length > 1, `${at}: short path`);
          path.slice(1).forEach((b, i) => {
            assert.ok(links.has(`${path[i]}-${b}`), `${at}: ${path[i]}→${b} is not a link`);
            assert.ok(!(step.cut || []).some(([x, y]) => (x === path[i] && y === b) || (y === path[i] && x === b)), `${at}: flows over a cut link`);
          });
        }
      }
    }
  }
});

test('playback never goes negative or off the path', async () => {
  const { frameSecs, pointOn } = await import('../src/labs/playback.js');
  assert.equal(frameSecs(995, 1000), 0);
  assert.equal(frameSecs(9000, 1000), 0.1);
  const at = { a: { x: 100, y: 100, w: 80 }, b: { x: 300, y: 100, w: 80 }, c: { x: 300, y: 300, w: 80 } };
  // Ends stop outside the boxes; the middle node is passed through.
  assert.deepEqual(pointOn(at, ['a', 'b', 'c'], -0.01), { x: 148, y: 100 });
  assert.deepEqual(pointOn(at, ['a', 'b', 'c'], 0.5), { x: 300, y: 100 });
  assert.deepEqual(pointOn(at, ['a', 'b', 'c'], 1), { x: 300, y: 273 });
});

test('boxes stay inside the picture and keep a gap the packet can be seen in', async () => {
  const { NODE_H, nodeWidth } = await import('../src/labs/playback.js');
  const bad = [];
  for (const [id, mod] of Object.entries(MODULES)) {
    for (const scene of mod.scenes) {
      const boxes = scene.nodes.map(([n, x, y, label, sub]) => ({ n, x, y, w: nodeWidth(label, sub) }));
      for (const [i, a] of boxes.entries()) {
        if (a.x - a.w / 2 < 2 || a.x + a.w / 2 > 638 || a.y - NODE_H / 2 < 2 || a.y + NODE_H / 2 > 338) bad.push(`${id}/${scene.id}: ${a.n} leaves the picture`);
        for (const b of boxes.slice(i + 1)) {
          const gx = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
          const gy = Math.abs(a.y - b.y) - NODE_H;
          if (gx < 14 && gy < 14) bad.push(`${id}/${scene.id}: ${a.n} and ${b.n} are ${Math.round(Math.max(gx, gy))} apart`);
        }
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('no link runs through a box it does not join', async () => {
  const { NODE_H, nodeWidth } = await import('../src/labs/playback.js');
  const bad = [];
  for (const [id, mod] of Object.entries(MODULES)) {
    for (const scene of mod.scenes) {
      const at = Object.fromEntries(scene.nodes.map(([n, x, y, label, sub]) => [n, { x, y, w: nodeWidth(label, sub) }]));
      for (const [a, b] of scene.links) {
        for (const [n, box] of Object.entries(at)) {
          if (n === a || n === b) continue;
          const crosses = Array.from({ length: 199 }, (_, i) => (i + 1) / 200).some((f) =>
            Math.abs(at[a].x + (at[b].x - at[a].x) * f - box.x) < box.w / 2 - 2 && Math.abs(at[a].y + (at[b].y - at[a].y) * f - box.y) < NODE_H / 2 - 2);
          if (crosses) bad.push(`${id}/${scene.id}: ${a}-${b} crosses ${n}`);
        }
      }
    }
  }
  assert.deepEqual(bad, []);
});
