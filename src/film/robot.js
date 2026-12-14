// The traveller as dots. The Forma model (public/assets/models/traveller.glb) is sampled into points;
// if it cannot load, a procedural stand-in takes its place.
// Each mesh's name says which bone moves it: body/head/pack/visor ride the body, leg_l/leg_r, arm_l/arm_r swing.
//
// Output, per dot (vec4 each): D = (xyz, bone: 0 body, 1/2 legs, 3/4 arms), N = (normal, glow), C = (rgb, world size)
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { rng } from '../engine/math.js';
import { PAL } from './palette.js';

const ROBOT_URL = './assets/models/traveller.glb';
const HEIGHT = 0.22; // metres, next to a 3.3 m tree

const boneOf = (label) => {
  if (label.includes('leg_l')) return 1;
  if (label.includes('leg_r')) return 2;
  if (label.includes('arm_l')) return 3;
  if (label.includes('arm_r')) return 4;
  return 0;
};

function areaOf(g) {
  const pos = g.attributes.position, idx = g.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = (idx ? idx.count : pos.count) / 3;
  const at = (k) => (idx ? idx.getX(k) : k);
  let area = 0;
  for (let t = 0; t < tri; t++) {
    a.fromBufferAttribute(pos, at(t * 3)); b.fromBufferAttribute(pos, at(t * 3 + 1)); c.fromBufferAttribute(pos, at(t * 3 + 2));
    area += b.sub(a).cross(c.sub(a)).length() * 0.5;
  }
  return area;
}

export async function loadRobot({ mobile = false } = {}) {
  const gltf = await new GLTFLoader().loadAsync(ROBOT_URL);
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    const label = `${o.name} ${o.parent ? o.parent.name : ''} ${o.material?.name || ''}`.toLowerCase();
    parts.push({
      g, bone: boneOf(label), glow: /visor|lamp/.test(label), pack: /pack/.test(label), lamp: /lamp/.test(label),
      area: areaOf(g), sampler: new MeshSurfaceSampler(new THREE.Mesh(g)).build(),
    });
  });
  if (!parts.length) return null;

  // fit: feet on the ground, HEIGHT tall. x and z stay as modelled: the hips and shoulders sit on z = 0,
  // the axis the legs and arms swing around.
  const box = new THREE.Box3();
  for (const p of parts) { p.g.computeBoundingBox(); box.union(p.g.boundingBox); }
  const k = HEIGHT / Math.max(1e-6, box.max.y - box.min.y);

  // dots by surface area; the glowing parts get a denser share so the visor and the lamp read
  const budget = mobile ? 6000 : 12000;
  const weight = (p) => p.area * (p.glow ? 2.5 : 1);
  const total = parts.reduce((s, p) => s + weight(p), 0);
  for (const p of parts) p.count = Math.max(p.lamp ? 60 : 24, Math.round((budget * weight(p)) / total));
  const n = parts.reduce((s, p) => s + p.count, 0);

  const D = new Float32Array(n * 4), N = new Float32Array(n * 4), C = new Float32Array(n * 4);
  const R = rng(17);
  const P = new THREE.Vector3(), Nn = new THREE.Vector3();
  const pc = PAL.robot;
  let i = 0, hip = 0, shoulder = 0;
  for (const p of parts) {
    for (let j = 0; j < p.count; j++, i++) {
      p.sampler.sample(P, Nn);
      const x = P.x * k, y = (P.y - box.min.y) * k, z = P.z * k;
      D.set([x, y, z, p.bone], i * 4);
      N.set([Nn.x, Nn.y, Nn.z, p.glow ? 1 : 0], i * 4);
      const v = 0.86 + R() * 0.14;
      // a pale shell, a darker pack, a lavender visor and a pearl lamp
      if (p.lamp) C.set([...pc.lamp, 0.0016], i * 4);
      else if (p.glow) C.set([...pc.visor, 0.0017], i * 4);
      else if (p.pack) C.set([pc.pack[0] * v, pc.pack[1] * v, pc.pack[2] * v, 0.0019], i * 4);
      else C.set([pc.body[0] * v, pc.body[1] * v, pc.body[2] * v, 0.0019], i * 4);
      if (p.bone === 1 || p.bone === 2) hip = Math.max(hip, y);
      if (p.bone === 3 || p.bone === 4) shoulder = Math.max(shoulder, y);
    }
  }
  hip = hip || HEIGHT * 0.3;
  shoulder = shoulder || HEIGHT * 0.6;
  return { n, D, N, C, hip, shoulder, drop: hip * 0.92 };
}

/** The stand-in: capsules for a head, a body, two legs and two arms. */
export function proceduralRobot(n = 2400) {
  const R = rng(91), S = 1.4;
  const parts = [
    { bone: 0, a: [0, 0.145, 0], b: [0, 0.145, 0], r: 0.016, w: 0.16, head: true },
    { bone: 0, a: [0, 0.082, 0], b: [0, 0.124, 0], r: 0.016, w: 0.33 },
    { bone: 1, a: [0.0075, 0.076, 0], b: [0.0075, 0.004, 0], r: 0.0058, w: 0.15 },
    { bone: 2, a: [-0.0075, 0.076, 0], b: [-0.0075, 0.004, 0], r: 0.0058, w: 0.15 },
    { bone: 3, a: [0.021, 0.122, 0], b: [0.025, 0.07, 0], r: 0.0045, w: 0.11 },
    { bone: 4, a: [-0.021, 0.122, 0], b: [-0.025, 0.07, 0], r: 0.0045, w: 0.11 },
  ];
  const D = new Float32Array(n * 4), N = new Float32Array(n * 4), C = new Float32Array(n * 4);
  const cum = []; let acc = 0;
  for (const q of parts) { acc += q.w; cum.push(acc); }
  const d = new THREE.Vector3();
  const { visor: vc, body: bc } = PAL.robotStandIn;
  for (let i = 0; i < n; i++) {
    const u = R() * acc;
    const q = parts[cum.findIndex((c) => u <= c)];
    const t = R();
    d.set(R.gauss(), R.gauss(), R.gauss()).normalize();
    const x = q.a[0] + (q.b[0] - q.a[0]) * t + d.x * q.r;
    const y = q.a[1] + (q.b[1] - q.a[1]) * t + d.y * q.r;
    const z = q.a[2] + (q.b[2] - q.a[2]) * t + d.z * q.r;
    const visor = q.head && d.z > 0.55 && Math.abs(d.y) < 0.32;
    D.set([x * S, y * S, z * S, q.bone], i * 4);
    N.set([d.x, d.y, d.z, visor ? 1 : 0], i * 4);
    C.set(visor ? [...vc, 0.0022] : [...bc, 0.0024], i * 4);
  }
  return { n, D, N, C, hip: 0.076 * S, shoulder: 0.122 * S, drop: 0.098 };
}
