// Deep-space backdrop: a static star shell plus the Milky Way seen from inside: a soft band of
// unresolved light with a darker lane.
import * as THREE from 'three/webgpu';
import { instancedArray, uniform, vec4, uv, exp } from 'three/tsl';
import { rng } from './math.js';

export function makeSky({ seed = 3, stars = 4200, band = true, radius = 240, tint = [0.78, 0.74, 1.0],
  bandTint = [0.86, 0.8, 1.0], warmTint = [0.95, 0.76, 1.0], coolTint = [0.56, 0.48, 1.0] } = {}) {
  const group = new THREE.Group();
  const U = { opacity: uniform(1) };
  const R = rng(seed);
  const tiltQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0.3, 0.9));

  const mk = (count, fill, sizePx, alphaK, additive = true) => {
    const data = new Float32Array(count * 4);
    const col = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) fill(i, data, col);
    const bp = instancedArray(count, 'vec4'); bp.value.array.set(data);
    const bc = instancedArray(count, 'vec4'); bc.value.array.set(col);
    const a = bp.toAttribute(), c = bc.toAttribute();
    const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.positionNode = a.xyz;
    m.sizeNode = a.w.mul(sizePx);
    const d = uv().sub(0.5).length().mul(2);
    m.colorNode = vec4(c.rgb, exp(d.mul(d).mul(alphaK)).mul(c.a).mul(U.opacity));
    const s = new THREE.Sprite(m);
    s.count = count; s.frustumCulled = false; s.renderOrder = -10;
    group.add(s);
    return s;
  };

  const v = new THREE.Vector3();
  // isotropic stars
  mk(stars, (i, d, c) => {
    const z = R() * 2 - 1, t = R() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    const b = Math.pow(R(), 3);
    d.set([Math.cos(t) * r * radius, z * radius, Math.sin(t) * r * radius, 0.7 + b * 1.4], i * 4);
    const w = R();
    // most stars sit back as a faint dust; a few are bright (an even field reads as noise)
    c.set([tint[0] * (0.7 + w * 0.3), tint[1] * (0.7 + w * 0.3), tint[2], 0.12 + b * 0.78], i * 4);
  }, 1.7, -6);

  if (band) {
    const bandPoint = (spread) => {
      const t = R() * Math.PI * 2;
      const lat = R.gauss() * spread;
      v.set(Math.cos(t) * Math.cos(lat), Math.sin(lat), Math.sin(t) * Math.cos(lat)).applyQuaternion(tiltQ);
      return { t, lat };
    };
    // resolved band stars
    mk(stars * 2, (i, d, c) => {
      const { t } = bandPoint(0.09);
      const b = Math.pow(R(), 4);
      d.set([v.x * radius, v.y * radius, v.z * radius, 0.6 + b * 1.2], i * 4);
      const core = 0.6 + 0.4 * Math.pow(Math.max(0, Math.cos(t - 0.8)), 3);
      c.set([bandTint[0], bandTint[1], bandTint[2], (0.07 + b * 0.55) * core], i * 4);
    }, 1.6, -6);
    // unresolved glow: many faint soft puffs blend into a smooth band (a few strong ones read as smudges)
    mk(2600, (i, d, c) => {
      const { t, lat } = bandPoint(0.07);
      const core = Math.pow(Math.max(0, Math.cos(t - 0.8)), 2);
      d.set([v.x * radius, v.y * radius, v.z * radius, 0.5 + R() * 0.8], i * 4);
      const lane = Math.abs(lat) < 0.012 ? 0.35 : 1;
      const a = (0.008 + core * 0.02) * lane;
      // the band's bright core leans rose-lilac, its edges violet, like the rest of the night
      const warm = R() < core * 0.6;
      const k = warm ? warmTint : coolTint;
      c.set([k[0] * a, k[1] * a, k[2] * a, 1], i * 4);
    }, 64, -3.5);
  }
  group.u = U;
  return group;
}
