// Shot 03, the grain: the face of the cut, five rings of the harness from the core out, then the bark.
// Looked at long enough the rings wind into a galaxy (galK): wood grain and a spiral galaxy share a shape.
import * as THREE from 'three/webgpu';
import {
  instanceIndex, uniformArray, vec3, vec4, float, sin, cos, mix, smoothstep, max, exp, clamp, uv, varying,
  cameraViewMatrix, floor, fract, hash, step, log, sqrt,
} from 'three/tsl';
import { rng, TAU } from '../../engine/math.js';
import { PAL } from '../palette.js';
import { SLICE_Y, SLICE_R, SLICE_B, GAL_S, GAL_WIND } from '../constants.js';
import { sq, glowPoints, sprite, vec4Attribute } from './shared.js';

/** Per dot: A = (radius 0..1, angle, height, world size), C = (rgb, layer + 0.5 if it marks a band edge). */
function buildSlice(n, seed) {
  const R = rng(seed);
  const A = new Float32Array(n * 4), C = new Float32Array(n * 4);
  const RINGS = 46;
  for (let i = 0; i < n; i++) {
    // a fifth of the dots are the bark just under the cut (layer 6): the trunk is sparse there, and the
    // open face needs a wall to stand on. Densest at the rim, thinning down the trunk, which widens.
    if (R() < 0.2) {
      const h = 0.42 * Math.pow(R(), 1.7);
      const th = R() * TAU;
      const rn = (0.134 + 0.045 * h) / SLICE_R + R.gauss() * 0.012;
      const b = 0.55 + R() * 0.6;
      A.set([rn, th, -h, R.range(0.0012, 0.002)], i * 4);
      C.set([0.62 * b, 0.55 * b, 0.92 * b, 6], i * 4);
      continue;
    }
    let rn, layer, bnd = 0;
    if (R() < 0.17) { const k = 1 + Math.floor(R() * 5); rn = SLICE_B[k]; layer = k - 1; bnd = 1; }
    else {
      rn = (Math.floor(Math.sqrt(R()) * RINGS) + 0.5) / RINGS;
      layer = 0;
      while (layer < 5 && rn > SLICE_B[layer + 1]) layer++;
    }
    const th = R() * TAU;
    rn *= 1 + 0.02 * Math.sin(3 * th + rn * 9) + 0.012 * Math.sin(7 * th + rn * 23);
    rn = Math.min(1, Math.max(0.004, rn + R.gauss() * 0.003));
    const c = PAL.slice[layer], b = bnd ? 1.15 : 0.55 + R() * 0.55;
    A.set([rn, th, R.gauss() * 0.0012, bnd ? R.range(0.0016, 0.0024) : R.range(0.0011, 0.0019)], i * 4);
    C.set([c[0] * b, c[1] * b, c[2] * b, layer + bnd * 0.5], i * 4);
  }
  return { A, C };
}

/** @param ringGlow number[7]: each layer's light, set every frame by the world (5 layers, bark rim, wall) */
export function createSlice({ U, ringGlow, mobile }) {
  const n = mobile ? 16000 : 30000;
  const { A: SA, C: SC } = buildSlice(n, 77);
  const a = vec4Attribute(n, SA), c = vec4Attribute(n, SC);
  const rn = a.x;
  const G = U.galK;
  const th = a.y.add(U.ringT.mul(0.1).div(rn.add(0.25)));
  const layer = floor(c.w);
  const bnd = fract(c.w).mul(2);
  const isBark = step(4.5, layer);
  const isSide = step(5.5, layer);
  const hA = hash(instanceIndex), hB = hash(instanceIndex.add(7919)), hC = hash(instanceIndex.add(104729));
  // the rings, as cut
  const ringP = vec3(cos(th).mul(rn).mul(SLICE_R), a.z.add(SLICE_Y), sin(th).mul(rn).mul(SLICE_R));
  // The galaxy. Every dot keeps its ring, so the five layers stay five bands to point at: it only slides
  // round the ring toward the nearer of two spiral arms. The squeeze is smooth (θ - k/2·sin 2θ), so a dot
  // never jumps as the rings turn; the core does not wind and puffs up into a bulge. Each dot also drifts
  // a little off its ring, or the wood's 46 fixed radii would stay as grooves.
  const rj = rn.add(hA.sub(0.5).mul(1 / 46).add(bnd.mul(hB.sub(0.5)).mul(0.2)).mul(G));
  const armC = log(rj.add(0.04)).mul(GAL_WIND).add(U.ringT.mul(0.015));
  const sw = th.add(float(1).sub(rj).mul(1.1));
  const pull = smoothstep(0.16, 0.36, rj).mul(0.9);
  const thG = sw.sub(pull.mul(0.5).mul(sin(sw.sub(armC).mul(2))));
  const onArm = cos(thG.sub(armC).mul(2)).mul(0.5).add(0.5);
  const S = mix(float(1), float(GAL_S), G);
  const thM = mix(th, thG, G);
  const rM = rj.mul(SLICE_R).mul(S);
  const bk = float(1).sub(smoothstep(0.08, 0.27, rn));
  const bulgeH = sqrt(max(float(1).sub(sq(rn.div(0.27))), 0)).mul(0.05);
  const yG = hB.mul(2).sub(1).mul(mix(float(0.005), bulgeH, bk));
  const faceP = vec3(cos(thM).mul(rM), mix(a.z, yG, G).add(SLICE_Y), sin(thM).mul(rM));
  // the bark thins into a faint halo round the disc; the wall under the rim scatters into stars
  const haloR = rn.mul(SLICE_R * GAL_S).mul(hA.mul(0.7).add(1));
  const haloT = th.add(hB.mul(0.6));
  const haloP = vec3(cos(haloT).mul(haloR), hC.mul(2).sub(1).mul(0.08).add(SLICE_Y), sin(haloT).mul(haloR));
  const fr = sqrt(hA).mul(2.4).add(0.35);
  const fieldP = vec3(cos(hB.mul(TAU)).mul(fr), mix(float(0.05), float(1.15), hC), sin(hB.mul(TAU)).mul(fr));
  const wp = mix(faceP, mix(ringP, mix(haloP, fieldP, isSide), G), isBark);
  const g = uniformArray(ringGlow, 'float').element(layer.toInt());
  // the pulse: a front of light running from the core out to the chosen ring
  const pulse = exp(sq(rn.sub(U.pulseR).div(0.045)).negate()).mul(U.pulseA).mul(float(1).sub(isBark));
  const tr = fract(a.y.div(TAU).mul(2).add(hash(floor(rn.mul(46)))));
  const trail = tr.mul(tr).mul(tr);
  const ringI = g.mul(trail.mul(0.9).add(0.4)).add(bnd.mul(g).mul(0.8));
  // in the galaxy: bright on the arms with a dark lane along one edge, a glowing bulge, a few hot knots
  const lane = float(1).sub(cos(thG.sub(armC).mul(2).add(0.55)).mul(0.5).add(0.5).pow(18).mul(0.6).mul(smoothstep(0.3, 0.5, rn)));
  const armI = mix(float(0.3), float(1.2), onArm.pow(3)).mul(lane);
  const knot = step(0.986, hC).mul(onArm.pow(6)).mul(2.4);
  const galI = g.mul(0.75).add(0.45).mul(armI).mul(bk.mul(2.2).add(1)).add(knot);
  const face = mix(ringI, galI, G).add(pulse.mul(1.6)).mul(U.sliceA);
  // the bark: a dim rim once the face is open; before that, a bright line round the trunk marks the cut
  const bark = mix(float(0.2), float(0.16), G).mul(U.sliceA).add(U.markK.mul(1.5));
  // the wall under the rim catches the light of the face; as stars, most are faint and a few bright
  const side = mix(exp(a.z.div(0.07)).mul(1.1).add(0.18), mix(float(0.14), float(1.1), hC.pow(5)), G).mul(U.sliceA);
  const I = mix(mix(face, bark, isBark), side, isSide);
  const vz = cameraViewMatrix.mul(vec4(wp, 1)).z.negate();
  const m = glowPoints();
  m.positionNode = wp;
  m.sizeNode = clamp(a.w.mul(mix(float(1), float(1.65), G)).mul(U.focal).div(max(vz, 0.02)), 1, 3.6).mul(step(0.001, max(U.sliceA, U.markK)));
  const d = uv().sub(0.5).length().mul(2);
  m.colorNode = vec4(varying(c.rgb.mul(I)), exp(d.mul(d).mul(-5)));
  const slice = sprite(m, n, 5);

  // The face is solid wood: a dark disc under its dots hides the trunk's far side and the rings behind it.
  // Drawn after the tree and before the face; fades in with the cut and out as the wood becomes a galaxy.
  const bm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  bm.colorNode = vec3(...PAL.faceBack);
  bm.opacityNode = U.sliceA.mul(0.93).mul(float(1).sub(G));
  const faceBack = new THREE.Mesh(new THREE.CircleGeometry(SLICE_R * 1.03, 96), bm);
  faceBack.rotation.x = -Math.PI / 2;
  faceBack.position.y = SLICE_Y - 0.002;
  faceBack.renderOrder = 4.5;
  return { slice, faceBack };
}
