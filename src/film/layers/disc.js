// The disc of orbit trails on the ground (a long exposure): a pearl core through lavender to an indigo
// edge. It is born as a ripple from the seed's landing; every finished task adds a fresh trail.
import * as THREE from 'three/webgpu';
import {
  Fn, Loop, vec2, vec3, vec4, float, mix, smoothstep, length, max, exp, dot, clamp, cameraPosition, floor, fract,
  hash, atan, positionLocal, fwidth, step, int,
} from 'three/tsl';
import { TAU } from '../../engine/math.js';
import { PAL } from '../palette.js';
import { sq } from './shared.js';

export function createDisc({ U, trails, trailCount }) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const q = positionLocal.xy;
  const r = length(q);
  const th = atan(q.y, q.x);
  const w = float(0.42).div(r.pow(1.5).add(0.32));
  const ang = th.add(U.ringT.mul(w));
  // fewer, softer bands than a record's grooves: dark gaps between them read as night air
  const bc = r.mul(19);
  const bid = floor(bc);
  const h1 = hash(bid), h2 = hash(bid.add(37.1)), h3 = hash(bid.add(71.7)), h4 = hash(bid.add(13.3));
  const wid = mix(float(0.05), float(0.22), h2.mul(h2));
  const line = exp(sq(fract(bc).sub(0.5).div(wid)).negate());
  const lineAA = mix(line, wid.mul(1.77), smoothstep(0.25, 0.9, fwidth(bc)));
  // two trails per lane, each a comet: dim tail, bright head that fades out instead of cutting
  const trailOf = (n, off, k) => {
    const ac = ang.div(TAU).mul(n).add(off);
    const a01 = fract(ac);
    const tr = a01.pow(k).mul(smoothstep(1.0, 0.965, a01));
    return mix(tr, float(1).div(k.add(1)).mul(0.95), smoothstep(0.15, 0.6, fwidth(ac)));
  };
  const t1 = trailOf(floor(h3.mul(2.99)).add(1), h1.mul(7), mix(float(3), float(0.8), h2));
  const t2 = trailOf(floor(h4.mul(3.99)).add(2), h4.mul(5).add(0.37), mix(float(2), float(5), h1));
  const trailAA = t1.add(t2.mul(0.55));
  const fine = exp(sq(fract(r.mul(140)).sub(0.5).div(0.18)).negate());
  const fineAA = mix(fine, float(0.32), smoothstep(0.25, 0.8, fwidth(r.mul(140))));
  const DC = PAL.disc;
  let col = mix(vec3(...DC[0]), vec3(...DC[1]), smoothstep(0.62, 1.4, r));
  col = mix(col, vec3(...DC[2]), smoothstep(1.6, 3.2, r));
  col = mix(col, vec3(...DC[3]), smoothstep(3.4, 6.0, r));
  col = mix(col, vec3(...DC[4]), smoothstep(6.5, 11.0, r));
  const hole = smoothstep(0.3, 0.46, r);
  // the hot ring around the root; held back in the close-up (the camera sits just outside it) and gone
  // at the cut (the camera hangs right above it and it would sweep the frame as a bright arc)
  const inner = exp(sq(r.sub(0.56).div(0.07)).negate()).mul(1.3).mul(float(1).sub(U.closeK.mul(0.93))).mul(float(1).sub(U.dim));
  // a pool of light: bright around the root, falling away into the night
  const env = hole.mul(mix(float(0.2), float(1), exp(r.mul(-0.27)))).mul(float(1).sub(smoothstep(12.2, 14, r)));
  const amp = float(0.12).add(h1.mul(h1).mul(0.88));
  // the traveller's long shadow, thrown outward by the light at the root
  const wpL = vec2(U.walkPos.x, U.walkPos.y.negate());
  const wdL = vec2(U.walkDir.x, U.walkDir.y.negate());
  const rel = q.sub(wpL);
  const al = clamp(dot(rel, wdL), 0, 1.6);
  const dist = length(rel.sub(wdL.mul(al)));
  const sw = mix(float(0.022), float(0.05), al.div(1.6));
  const shadow = float(1).sub(float(1).sub(smoothstep(sw.mul(0.4), sw, dist)).mul(step(0.0, dot(rel, wdL))).mul(float(0.9).sub(al.mul(0.3))));
  const rev = float(1).sub(smoothstep(U.ringR.sub(0.9), U.ringR, r));
  const wave = exp(sq(r.sub(U.ringR).div(0.09)).negate()).mul(U.wave).mul(hole);
  // fresh trails: (radius, head angle, length, strength). Each draws itself from its birth point, then
  // rides the rotation of its ring, fading into the exposure. Only the live ones are walked.
  const fw = max(float(0.02), fwidth(r).mul(1.4));
  const fresh = Fn(() => {
    const acc = float(0).toVar();
    Loop({ start: int(0), end: trailCount, type: 'int', condition: '<' }, ({ i }) => {
      const tq = trails.element(i);
      const radial = exp(sq(r.sub(tq.x).div(fw)).negate()).mul(float(0.02).div(fw));
      const d = fract(th.sub(tq.y).div(TAU)).mul(TAU);
      const u = float(1).sub(d.div(max(tq.z, 0.001)));
      const on = step(d, tq.z);
      acc.addAssign(radial.mul(on).mul(u.mul(u).mul(0.85).add(0.15)).mul(tq.w));
    });
    return acc;
  })();
  // in the close-up the camera rests on the disc: the rings right under it fall away
  const camD = length(vec3(q.x, 0, q.y.negate()).sub(cameraPosition));
  const nearK = mix(float(1), smoothstep(0.25, 1.4, camD), U.closeK);
  const common = float(1).add(U.ringPulse.mul(0.5)).add(U.hold.mul(0.35)).mul(shadow).mul(rev).mul(U.bright).mul(U.discI).mul(float(1).sub(U.dim.mul(0.94)));
  const I = lineAA.mul(trailAA).mul(amp).mul(1.1).add(fineAA.mul(0.03)).mul(env).mul(common).add(inner.mul(hole).mul(common));
  const F2 = fresh.mul(hole).mul(rev).mul(U.discI).mul(float(1).sub(U.dim.mul(0.94))).mul(2.4);
  // the near rings stack into bright bands when the camera lies on the disc: ease them
  const inK = float(1).sub(U.closeK.mul(0.45));
  const W2 = wave.mul(2.4).mul(U.discI);
  m.colorNode = vec4(col.mul(I.add(W2).add(F2)).mul(nearK).mul(inK).mul(float(1).sub(U.galK)), 1);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(14, 512), m);
  disc.rotation.x = -Math.PI / 2;
  disc.renderOrder = 1;
  return disc;
}
