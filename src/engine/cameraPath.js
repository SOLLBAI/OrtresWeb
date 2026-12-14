// Keyframed camera on a Catmull-Rom spline.
// keys = [{ t, pos, tgt, fov?, ease?, hold? }]
//   ease: the curve used to reach the NEXT key ('io' stops on both keys, 'lin' flies straight through).
//   hold: keeps the neighbouring keys from pulling the spline past this one. Use it on both keys of a
//         short hold between two long moves, where Catmull-Rom would otherwise swing past the framing.
import * as THREE from 'three/webgpu';
import { ease, lerp } from './math.js';

const v3 = (a) => (a.isVector3 ? a : new THREE.Vector3(a[0], a[1], a[2]));

function catmullRom(p0, p1, p2, p3, t, out) {
  const t2 = t * t, t3 = t2 * t;
  const axis = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
  return out.set(axis('x'), axis('y'), axis('z'));
}

export class CameraPath {
  constructor(keys) {
    this.keys = keys.map((k) => ({ ...k, pos: v3(k.pos), tgt: v3(k.tgt), fov: k.fov ?? 40, ease: k.ease ?? 'io' }));
  }

  /** Writes the camera position and target at t; returns the field of view. */
  sample(t, outPos, outTgt) {
    const K = this.keys, n = K.length;
    if (t <= K[0].t) { outPos.copy(K[0].pos); outTgt.copy(K[0].tgt); return K[0].fov; }
    if (t >= K[n - 1].t) { outPos.copy(K[n - 1].pos); outTgt.copy(K[n - 1].tgt); return K[n - 1].fov; }
    let i = 0;
    while (i < n - 2 && t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1];
    const u = ease[a.ease]((t - a.t) / Math.max(1e-6, b.t - a.t));
    const p0 = a.hold ? a : K[Math.max(0, i - 1)];
    const p3 = b.hold ? b : K[Math.min(n - 1, i + 2)];
    catmullRom(p0.pos, a.pos, b.pos, p3.pos, u, outPos);
    catmullRom(p0.tgt, a.tgt, b.tgt, p3.tgt, u, outTgt);
    return lerp(a.fov, b.fov, u);
  }
}
