// Three single-sprite lights: the light at the root, the violet aura around the crown, the falling seed.
import { instanceIndex, vec3, vec4, float, mix, smoothstep, max, exp, clamp, uv, cameraViewMatrix } from 'three/tsl';
import { PAL } from '../palette.js';
import { glowPoints, sprite } from './shared.js';

/** A small pearl core inside a wide lavender halo (a flat white disc reads as a lamp, not a light). */
export function createRootLight({ U }) {
  const m = glowPoints();
  const vz = cameraViewMatrix.mul(vec4(0, 0.12, 0, 1)).z.negate();
  m.positionNode = vec3(0, 0.12, 0);
  m.sizeNode = clamp(float(1.1).mul(U.focal).div(max(vz, 0.2)), 8, 3000).mul(float(1).sub(U.closeK.mul(0.5)));
  const d = uv().sub(0.5).length().mul(2);
  const core = exp(d.mul(d).mul(-24)).mul(0.95);
  const halo = exp(d.mul(-4.4)).mul(0.2);
  const g = vec3(...PAL.rootCore).mul(core).add(vec3(...PAL.rootHalo).mul(halo));
  const closeDim = float(1).sub(U.closeK.mul(0.35));
  m.colorNode = vec4(g.mul(float(1).add(U.ringPulse.mul(0.6))).mul(U.rootI).mul(float(1).sub(U.dim)).mul(closeDim), float(1).sub(smoothstep(0.85, 1, d)));
  return sprite(m, 1, 3);
}

/** The tree's light scattering in the night: a faint violet aura that gives the picture depth. */
export function createHaze({ U }) {
  const m = glowPoints();
  const P0 = vec3(-0.25, 2.1, -0.8);
  const vz = cameraViewMatrix.mul(vec4(P0, 1)).z.negate();
  m.positionNode = P0;
  m.sizeNode = clamp(float(8.5).mul(U.focal).div(max(vz, 1.5)), 64, 5000);
  const d = uv().sub(0.5).length().mul(2);
  const g = max(exp(d.mul(d).mul(-3.2)).sub(0.0408), 0);
  // close to the crown the sprite outgrows the frame and turns into a flat wash: it thins out there
  m.colorNode = vec4(vec3(...PAL.haze).mul(g).mul(U.haze).mul(smoothstep(5.5, 9.5, vz)), 1);
  return sprite(m, 1, -5);
}

/** The seed: a falling light with a short trail. */
export function createSeed({ U }) {
  const n = 40;
  const m = glowPoints();
  const k = instanceIndex.toFloat().div(n - 1);
  const pos = vec3(0, U.seedY.add(k.mul(U.seedTrail)), 0);
  const vz = cameraViewMatrix.mul(vec4(pos, 1)).z.negate();
  m.positionNode = pos;
  m.sizeNode = clamp(mix(float(0.11), float(0.025), k.sqrt()).mul(U.focal).div(max(vz, 0.2)), 1.5, 160);
  const d = uv().sub(0.5).length().mul(2);
  const fall = float(1).sub(k);
  m.colorNode = vec4(vec3(...PAL.seed).mul(mix(float(2.4), float(0.5), k.sqrt())), exp(d.mul(d).mul(-5.5)).mul(fall.mul(fall)).mul(U.seedA));
  return sprite(m, n, 6);
}
