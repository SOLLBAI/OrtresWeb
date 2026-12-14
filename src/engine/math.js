// Small math helpers shared by the film and the page.
import * as THREE from 'three/webgpu';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Frame-rate independent smoothing factor: `v += (target - v) * damp(k, dt)`. */
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
/** 1 between a and b, fading in/out over `fade` on each side. */
export const band = (x, a, b, fade = 0.04) => smooth(a - fade, a, x) * (1 - smooth(b, b + fade, x));
export const pad2 = (n) => String(n).padStart(2, '0');

export const ease = {
  lin: (t) => t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  i: (t) => t * t * t,
  o: (t) => 1 - Math.pow(1 - t, 3),
};

/** Seeded RNG, so every visit (and every screenshot) builds the same world. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.gauss = () => {
    let u = 0, v = 0;
    while (!u) u = next();
    while (!v) v = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  return next;
}

/** Projects a world point to CSS pixels; null when it is behind the camera. */
const _p = new THREE.Vector3();
export function toScreen(camera, point, w, h, out = {}) {
  _p.copy(point).project(camera);
  if (_p.z > 1 || _p.z < -1) return null;
  out.x = (_p.x * 0.5 + 0.5) * w;
  out.y = (-_p.y * 0.5 + 0.5) * h;
  out.z = _p.z;
  return out;
}
