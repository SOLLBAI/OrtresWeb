// The tree of light: one root, five agent limbs, a crown of dots per agent. Every segment carries a path
// coordinate s (distance from the base along the wood), which drives growth and the task packets.
import * as THREE from 'three/webgpu';
import { rng, TAU } from '../engine/math.js';
import { AGENTS } from '../content.js';
import { PAL } from './palette.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function growTree(seed) {
  const R = rng(seed);
  const segs = [], tips = [];
  const up = V(0, 1, 0);
  const T = [V(0, 0, 0), V(0.05, 0.4, 0.03), V(-0.04, 0.8, -0.01), V(0.03, 1.12, 0.02), V(0, 1.36, 0)];
  let s = 0;
  for (let i = 0; i < T.length - 1; i++) {
    const len = T[i].distanceTo(T[i + 1]);
    segs.push({ a: T[i], b: T[i + 1], r0: 0.18 - i * 0.022, r1: 0.18 - (i + 1) * 0.022, agent: -1, s0: s, s1: s + len, d: 0 });
    s += len;
  }
  const sTop = s;
  // roots run out along the disc from the flare
  for (let i = 0; i < 9; i++) {
    const az = (i / 9) * TAU + R.range(-0.2, 0.2);
    const len = R.range(0.6, 1.35);
    const dir = V(Math.cos(az), 0, Math.sin(az));
    let p = V(Math.cos(az) * 0.09, 0.14, Math.sin(az) * 0.09);
    let ss = 0;
    const n = 5;
    for (let j = 0; j < n; j++) {
      dir.x += R.range(-0.18, 0.18); dir.z += R.range(-0.18, 0.18); dir.normalize();
      const q = p.clone().addScaledVector(dir, len / n);
      q.y = Math.max(0.012, p.y * 0.45);
      segs.push({ a: p, b: q, r0: 0.07 * (1 - j / n) + 0.008, r1: 0.07 * (1 - (j + 1) / n) + 0.006, agent: -1, s0: -ss, s1: -(ss + len / n), d: 0 });
      ss += len / n; p = q;
    }
  }
  // the crown: five limbs, each a recursive spread of branches that stays inside a parasol envelope
  const env = (p) => (p.x * p.x + p.z * p.z) / 8.4 + ((p.y - 2.1) * (p.y - 2.1)) / 2.0;
  const perp = (d) => V().crossVectors(d, Math.abs(d.y) < 0.9 ? up : V(1, 0, 0)).normalize();
  const MAXD = 6;
  const grow = (p, dir, len, r, depth, agent, s0) => {
    const n = depth <= 1 ? 4 : 3;
    let q = p.clone(), sx = s0;
    const d = dir.clone();
    for (let j = 0; j < n; j++) {
      const out = V(q.x, 0, q.z);
      if (out.lengthSq() > 1e-4) out.normalize();
      d.addScaledVector(V(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)), 0.12)
        .addScaledVector(up, depth < 3 ? 0.05 : 0.015)
        .addScaledVector(out, 0.07).normalize();
      const stepL = len / n;
      if (env(q.clone().addScaledVector(d, stepL)) > 1) { d.y -= 0.3; d.addScaledVector(out, -0.1).normalize(); }
      const b = q.clone().addScaledVector(d, stepL);
      segs.push({ a: q.clone(), b, r0: r * (1 - (j / n) * 0.3), r1: r * (1 - ((j + 1) / n) * 0.3), agent, s0: sx, s1: sx + stepL, d: depth });
      sx += stepL; q = b;
    }
    if (depth >= MAXD) { tips.push({ p: q, agent, s: sx, d: depth }); return; }
    const kids = depth < 2 ? 3 : R() < 0.55 ? 2 : 3;
    const e1 = perp(d), e2 = V().crossVectors(d, e1);
    for (let c = 0; c < kids; c++) {
      const spread = R.range(0.38, 0.72) * (depth === 1 ? 1.1 : 1);
      const roll = (c / kids) * TAU + R() * 1.2;
      const nd = d.clone().multiplyScalar(Math.cos(spread))
        .addScaledVector(e1, Math.sin(spread) * Math.cos(roll))
        .addScaledVector(e2, Math.sin(spread) * Math.sin(roll)).normalize();
      if (nd.y > 0.72) { nd.y = 0.72; nd.normalize(); } // a parasol, not a poplar
      grow(q, nd, len * R.range(0.64, 0.8), r * 0.66, depth + 1, agent, sx);
    }
  };
  const top = T[T.length - 1];
  for (let k = 0; k < 5; k++) {
    const az = 0.35 + (k / 5) * TAU + R.range(-0.22, 0.22);
    const el = R.range(0.42, 0.66);
    const dir = V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const h = R.range(0.0, 0.26);
    grow(V(top.x, top.y - h, top.z), dir, R.range(1.0, 1.2), 0.085, 1, k, sTop - h);
  }
  return { segs, tips, sTop };
}

/**
 * The tree as dots. Per dot (vec4 each):
 *   A = (xyz, world size), B = (normal, s), C = (rgb, kind * 10 + agent + 1 + phase * 0.9)
 * kind: 0 wood, 1 leaf. agent: -1 for the trunk and roots, 0..4 for a limb.
 */
export function buildDots(tree, nWood, nLeaf, seed) {
  const R = rng(seed);
  const N = nWood + nLeaf;
  const A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4);
  const { segs, tips } = tree;
  const w = segs.map((g) => Math.pow(TAU * (g.r0 + g.r1) * 0.5 * g.a.distanceTo(g.b), 0.86));
  const W = w.reduce((a, b) => a + b, 0);
  const ax = V(), e1 = V(), e2 = V(), p = V(), n = V();
  let i = 0;
  const put = (pos, nrm, size, s, rgb, kind, agent) => {
    A.set([pos.x, pos.y, pos.z, size], i * 4);
    B.set([nrm.x, nrm.y, nrm.z, s], i * 4);
    C.set([rgb[0], rgb[1], rgb[2], kind * 10 + agent + 1 + R() * 0.9], i * 4);
    i++;
  };
  // wood
  for (let k = 0; k < segs.length && i < nWood; k++) {
    const g = segs[k];
    const cnt = Math.max(2, Math.round((nWood * w[k]) / W));
    ax.subVectors(g.b, g.a).normalize();
    e1.crossVectors(ax, Math.abs(ax.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).normalize();
    e2.crossVectors(ax, e1);
    for (let j = 0; j < cnt && i < nWood; j++) {
      const u = R();
      p.lerpVectors(g.a, g.b, u);
      let r = g.r0 + (g.r1 - g.r0) * u;
      if (g.agent === -1 && g.s0 >= 0 && p.y < 0.32) r *= 1 + (0.32 - p.y) * 2.6; // root flare
      const t = R() * TAU;
      n.copy(e1).multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
      p.addScaledVector(n, r * (0.9 + R() * 0.1));
      const glint = R() < 0.025;
      const b = R.range(0.6, 1);
      const rgb = glint ? PAL.glint : [PAL.wood[0] * b, PAL.wood[1] * b, PAL.wood[2] * b];
      put(p, n, glint ? R.range(0.014, 0.02) : R.range(0.008, 0.013), g.s0 + (g.s1 - g.s0) * u, rgb, 0, g.agent);
    }
  }
  while (i < nWood) put(V(0, 0.5, 0), V(1, 0, 0), 0.0001, 0, [0, 0, 0], 0, -1);
  // leaves: clusters on the tips and a sprinkle along the fine twigs; mostly pearl and lavender light,
  // violet for depth, a little of the limb's own agent tint
  const L = PAL.light;
  const colour = (agent) => {
    const u = R();
    const c = u < 0.16 ? AGENTS[agent].hue : u < 0.58 ? L.pearl : u < 0.82 ? L.lilac : u < 0.95 ? L.violet : L.blush;
    const b = 0.42 + Math.pow(R(), 3) * 1.25;
    return [c[0] * b, c[1] * b, c[2] * b];
  };
  const fine = segs.filter((g) => g.d >= 4);
  while (i < N) {
    if (R() < 0.7) {
      const t = tips[Math.floor(R() * tips.length)];
      const rad = 0.065 + R() * 0.05;
      p.set(t.p.x + R.gauss() * rad, t.p.y + 0.05 + R.gauss() * rad * 0.6, t.p.z + R.gauss() * rad);
      n.set(R.gauss(), R.gauss(), R.gauss()).normalize();
      put(p, n, R() < 0.04 ? R.range(0.016, 0.024) : R.range(0.005, 0.012), t.s + R() * 0.1, colour(t.agent), 1, t.agent);
    } else {
      const g = fine[Math.floor(R() * fine.length)];
      const u = R();
      p.lerpVectors(g.a, g.b, u).add(V(R.gauss() * 0.04, R.gauss() * 0.03, R.gauss() * 0.04));
      n.set(R.gauss(), R.gauss(), R.gauss()).normalize();
      put(p, n, R.range(0.004, 0.01), g.s0 + (g.s1 - g.s0) * u, colour(g.agent), 1, g.agent);
    }
  }
  return { A, B, C, N };
}
