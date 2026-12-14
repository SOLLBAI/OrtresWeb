// One world, one camera, one subject: a tree of light standing in a disc of long-exposure trails.
// The film position F (0..5) drives every shot (seed, flow, grain, tutorial, night), so scrolling back
// plays the film in reverse. In calm mode nothing moves by itself: only scrolling and the visitor's own
// clicks move the picture, and the two long camera moves become dissolves from the old view to the new.
import * as THREE from 'three/webgpu';
import { uniform, uniformArray, int } from 'three/tsl';
import { rng, damp, ease, smooth, band, clamp, toScreen, TAU } from '../engine/math.js';
import { CameraPath } from '../engine/cameraPath.js';
import { makeSky } from '../engine/sky.js';
import { AGENTS } from '../content.js';
import { PAL } from './palette.js';
import { growTree, buildDots } from './tree.js';
import { proceduralRobot } from './robot.js';
import { CAMERA_KEYS } from './cameraKeys.js';
import {
  MAX_PACKETS, TRAILS, TRAIL_LEN, ROOT_S, SEED_T0, LAND_T, SLICE_Y, SLICE_R, SLICE_B, RING_MID, GAL_S,
  FW, FH, FRAME_C, WALK_AZ, WATCH_R, SIT_R,
} from './constants.js';
import { createTreeDots } from './layers/treeDots.js';
import { createDisc } from './layers/disc.js';
import { createRootLight, createHaze, createSeed } from './layers/glows.js';
import { createSlice } from './layers/slice.js';
import { createTraveller } from './layers/traveller.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BASE_FOV = 36;

// calm mode: these camera moves are long, so the picture dissolves from the view at a to the view at b
const CALM_DISSOLVE = [{ a: 1.86, b: 2.16 }, { a: 2.8, b: 3.2 }];

// How far the cut is open at film position f: the line round the trunk (markK), the phantom crown (cutK),
// the face (sliceA), the floor stepping back (dim), the aura stepping back (hazeOff), and how far the
// rings have wound into the galaxy (galK).
const cutState = (f) => ({
  galK: smooth(2.32, 2.58, f) * (1 - smooth(2.8, 2.9, f)),
  markK: smooth(1.82, 1.9, f) * (1 - smooth(2.04, 2.14, f)),
  cutK: smooth(1.88, 2.02, f) * (1 - smooth(2.84, 3.0, f)),
  sliceA: smooth(1.96, 2.12, f) * (1 - smooth(2.84, 2.98, f)),
  dim: smooth(1.8, 1.98, f) * (1 - smooth(2.92, 3.1, f)),
  hazeOff: Math.max(band(f, 2.0, 2.96, 0.1), 0.75 * band(f, 2.96, 3.92, 0.1)),
});

export class World {
  constructor({ mobile = false } = {}) {
    this.mobile = mobile;
    this.time = 0;        // ambient clock: stands still in calm mode
    this.ringT = 0;       // rotation of the disc; speeds up while the visitor holds
    this.speed = -1;      // set on the first frame
    this.packets = [];    // tasks in flight: { k: agent, s: path coordinate, dir: ±1, user, a: fade-in }
    this.spawnAcc = 0;
    this.returned = 0;    // tasks that came home
    this.hover = -1;      // agent crown under the pointer
    this.ringPulse = 0;
    // shot 03: which ring of the cut is lit. Scrolling walks the rings from the core out; a pick (in the
    // wood or on the list) holds one for the rest of the shot. Each change sends a pulse from the core out.
    this.ring = { hover: -1, active: -1, user: -1, r: 0, a: 0, to: 0, t: 9, dur: 1, arrived: true };
    this.ringGlow = [0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0];
    this.dissolve = { on: false, p: 0 };
    // the cut as each pass shows it (see beforePass): now, and the old view kept during the calm exit
    this.lookNow = { markK: 0, cutK: 0, sliceA: 0, dim: 0, haze: 0, galK: 0 };
    this.lookOld = { markK: 0, cutK: 0, sliceA: 0, dim: 0, haze: 0, galK: 0 };
    this.keepOld = false;
    this.ray = new THREE.Raycaster();
    this.R = rng(42);
    this.P = V(); this.T = V(); this.tmp = V(); this._s = {};
    this.focus = V(0, 1.6, 0);
    this.anchors = AGENTS.map(() => V()); // where each agent's label hangs over its crown
    this.radius = AGENTS.map(() => 1);
    this.sMax = AGENTS.map(() => 4);       // path coordinate where a task turns back
    this.walk = { r: 6.4, phase: 0, amp: 0 };
    this.trails = Array.from({ length: TRAILS }, () => ({ v: new THREE.Vector4(), age: 1e3, r: 1, th0: 0, phi: 0, w: 0, amp: 0 }));
    /** onEvent('top' | 'return', packet): a task reached its crown / came home. */
    this.onEvent = null;
    this.portrait = false;
    /** { l, r }: the screen band right of the copy column (CSS px), kept current by the page. */
    this.free = null;
    this.shift = { x: -1, y: -1 };
    this.shiftB = { x: -1, y: -1 };
    this.rect = { x: 0, y: 0, w: 0, h: 0, ok: false };
  }

  /** @param robot dots from loadRobot(), or null for the procedural stand-in */
  async init({ robot = null } = {}) {
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(PAL.background);
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 0.01, 600);
    this.camB = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 0.01, 600); // calm dissolve: the old view
    const U = (this.u = {
      time: uniform(0), ringT: uniform(0), focal: uniform(800), hold: uniform(0), ringPulse: uniform(0),
      rayO: uniform(V(0, 50, 0)), rayD: uniform(V(0, -1, 0)), lens: uniform(0), bright: uniform(1),
      G: uniform(0), GR: uniform(0), front: uniform(1),
      ringR: uniform(0), wave: uniform(0), rootI: uniform(0),
      seedY: uniform(6), seedA: uniform(0), seedTrail: uniform(0.05),
      frameM: uniform(0), starM: uniform(0), fK: uniform(1),
      fC: uniform(FRAME_C.clone()), fR: uniform(V(FW, 0, 0)), fU: uniform(V(0, FH, 0)),
      hover: uniform(-9), night: uniform(0), treeI: uniform(1.35), discI: uniform(1), dim: uniform(0),
      sliceA: uniform(0), cutK: uniform(0), markK: uniform(0), pulseR: uniform(0), pulseA: uniform(0), galK: uniform(0),
      closeK: uniform(0), haze: uniform(0),
      walkPos: uniform(new THREE.Vector2(0, 6)), walkDir: uniform(new THREE.Vector2(0, 1)),
      walkPhase: uniform(0), walkAmp: uniform(0), walkYaw: uniform(0), sit: uniform(0),
      hipY: uniform(0.1), shoulderY: uniform(0.17), sitDrop: uniform(0.098),
    });
    this.pk = Array.from({ length: MAX_PACKETS }, () => new THREE.Vector4(0, -99, 0, 1));
    // the shader walks only the live trails, packed at the front (none at all for most of the film)
    this.trailU = this.trails.map(() => new THREE.Vector4());
    this.nTrail = uniform(int(0));

    const tree = growTree(23);
    this.measureCrowns(tree);
    const nWood = this.mobile ? 30000 : 64000, nLeaf = this.mobile ? 60000 : 136000;
    U.fK.value = 136000 / nLeaf; // fewer leaves on phones: the screen lattice brightens to match
    const dots = buildDots(tree, nWood, nLeaf, 5);
    this.count = dots.N;
    const { slice, faceBack } = createSlice({ U, ringGlow: this.ringGlow, mobile: this.mobile });
    this.slice = slice;
    this.faceBack = faceBack;
    this.robotFromForma = !!robot;

    scene.add(
      makeSky({ seed: 9, stars: 3000, tint: PAL.sky.tint, bandTint: PAL.sky.band, warmTint: PAL.sky.warm, coolTint: PAL.sky.cool }),
      createTreeDots({ U, packets: uniformArray(this.pk, 'vec4'), dots }),
      createDisc({ U, trails: uniformArray(this.trailU, 'vec4'), trailCount: this.nTrail }),
      createRootLight({ U }),
      createHaze({ U }),
      createSeed({ U }),
      slice,
      faceBack,
      ...createTraveller({ U, robot: robot || proceduralRobot(this.mobile ? 1600 : 2400) }),
    );
    this.resize(innerWidth, innerHeight);
  }

  /** Label anchors, pick radii and turn-back points per agent crown, plus outlines used to frame the copy. */
  measureCrowns(tree) {
    let sTip = 0;
    for (let k = 0; k < AGENTS.length; k++) {
      const tk = tree.tips.filter((t) => t.agent === k);
      const c = V();
      for (const t of tk) c.add(t.p);
      c.multiplyScalar(1 / tk.length);
      let rad = 0, sm = 0;
      for (const t of tk) { rad = Math.max(rad, t.p.distanceTo(c)); sm = Math.max(sm, t.s); }
      this.anchors[k].copy(c).add(V(0, 0.32, 0));
      this.radius[k] = rad * 0.8;
      this.sMax[k] = sm + 0.15;
      sTip = Math.max(sTip, sm);
    }
    this.gFull = sTip + 0.75;
    // the crown's outline (its twig tips), used to keep the grown tree clear of the copy column
    this.hull = new Float32Array(tree.tips.length * 3);
    tree.tips.forEach((t, i) => this.hull.set([t.p.x, t.p.y + 0.05, t.p.z], i * 3));
    // and the glow at the root, which the Seed copy sits beside
    this.rootHull = new Float32Array(16 * 3);
    for (let i = 0; i < 16; i++) this.rootHull.set([Math.cos((i / 16) * TAU) * 0.6, 0.05, Math.sin((i / 16) * TAU) * 0.6], i * 3);
  }

  // ── viewport ──────────────────────────────────────────────────────────────────────────────────────

  /** The camera keys adapted to this viewport (see cameraKeys.js for what each kind does). */
  buildPath() {
    const asp = this.camera.aspect;
    const tanH = Math.tan((BASE_FOV * Math.PI) / 360);
    const keys = CAMERA_KEYS.map((k) => {
      const pos = [...k.pos], tgt = [...k.tgt];
      if (this.portrait && k.port) {
        pos.splice(0, 3, ...k.port.pos);
        tgt.splice(0, 3, ...k.port.tgt);
      } else if ((k.kind === 'in' || k.kind === 'gal') && this.portrait) {
        // straight back along the line of sight until the face (or the galaxy) spans most of the width
        const rFit = k.kind === 'gal' ? SLICE_R * GAL_S * 1.1 : SLICE_R * 1.16;
        const D = Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]);
        const kk = Math.max(1, rFit / (tanH * asp) / D);
        for (let i = 0; i < 3; i++) pos[i] = tgt[i] + (pos[i] - tgt[i]) * kk;
      } else if (k.kind === 'fit') {
        if (this.portrait) {
          const D = Math.max(7.6, (FW * 1.14) / (tanH * asp));
          pos.splice(0, 3, 0, 4.15, D * (k.pos[2] / 7.6));
          tgt.splice(0, 3, 0, 4.15, 0);
        } else {
          const D = Math.max(7.6, ((FW - k.pos[0]) * 1.06) / (tanH * asp));
          pos[2] = D * (k.pos[2] / 7.6);
        }
      } else if (this.portrait && (k.kind === 'ext' || k.kind === 'close')) {
        const kk = k.kind === 'close' ? 1.4 : 1.55;
        const tx = k.kind === 'close' ? tgt[0] : tgt[0] * 0.15;
        for (let i = 0; i < 3; i++) pos[i] = (i === 0 ? tx : tgt[i]) + (pos[i] - tgt[i]) * kk;
        tgt[0] = tx;
      }
      return { ...k, pos, tgt, fov: k.fov ?? BASE_FOV };
    });
    this.path = new CameraPath(keys);
  }

  resize(w, h) {
    this.w = w; this.h = h;
    this.camera.aspect = this.camB.aspect = w / h;
    this.portrait = w / h < 0.9;
    this.shift.x = this.shift.y = this.shiftB.x = this.shiftB.y = -1;
    this.buildPath();
    this.applyShift(0, this.portrait ? 0.12 : 0);
    this.updateFocal();
  }

  updateFocal() {
    if (this.u) this.u.focal.value = (this.h * 0.5) / Math.tan((this.camera.fov * Math.PI) / 360);
  }

  /** Shift the image without changing perspective: right (x) to clear the copy, up (y) on portrait. */
  applyShift(sx, sy, cam = this.camera, sh = this.shift) {
    if (Math.abs(sx - sh.x) < 1e-4 && Math.abs(sy - sh.y) < 1e-4) return;
    sh.x = sx; sh.y = sy;
    if (sx || sy) cam.setViewOffset(this.w, this.h, -sx * this.w, sy * this.h, this.w, this.h);
    else { cam.clearViewOffset(); cam.updateProjectionMatrix(); }
  }

  /** Where the outline H spans on screen (CSS px) from the rest pose P → T, pulled back by k. */
  crownSpan(fov, k, H = this.hull) {
    const P = this.P, T = this.T;
    const fx = T.x - P.x, fy = T.y - P.y, fz = T.z - P.z;
    const dT = Math.hypot(fx, fy, fz) || 1;
    const ux = fx / dT, uy = fy / dT, uz = fz / dT;
    const rl = Math.hypot(ux, uz) || 1;
    const rx = -uz / rl, rz = ux / rl;   // the camera's right, level with the ground
    const f = (this.h * 0.5) / Math.tan((fov * Math.PI) / 360);
    const pad = 0.16;                    // leaves cluster around the tips
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < H.length; i += 3) {
      const dx = H[i] - P.x, dy = H[i + 1] - P.y, dz = H[i + 2] - P.z;
      const z = dx * ux + dy * uy + dz * uz + (k - 1) * dT;
      if (z < 0.2) continue;
      const x = dx * rx + dz * rz;
      lo = Math.min(lo, (f * (x - pad)) / z);
      hi = Math.max(hi, (f * (x + pad)) / z);
    }
    return [this.w * 0.5 + lo, this.w * 0.5 + hi];
  }

  /**
   * The shots are framed for 16:9. On narrower landscape screens the tree would run under the copy column:
   * pull back if the crown is wider than the free band, then slide the picture right until it clears the
   * text. Returns { k: pull-back factor, s: slide in px }.
   */
  clearCopy(fov, H = this.hull, pull = true) {
    const l = this.free.l, r = this.w - 20;
    const room = Math.max(120, r - l);
    let k = 1;
    let [lo, hi] = this.crownSpan(fov, 1, H);
    for (let it = 0; pull && it < 3 && hi - lo > room + 1 && k < 1.7; it++) {
      k = Math.min(1.7, k * ((hi - lo) / room));
      [lo, hi] = this.crownSpan(fov, k, H);
    }
    return { k, s: Math.max(0, l - lo) };
  }

  // ── interaction ───────────────────────────────────────────────────────────────────────────────────

  /** Send a task up the tree to agent k (-1: a random agent). */
  dispatch(k = -1, burst = 1, user = k >= 0) {
    for (let i = 0; i < burst; i++) {
      const kk = k >= 0 ? k : Math.floor(this.R() * AGENTS.length);
      this.packets.push({ k: kk, s: ROOT_S - i * 0.5, dir: 1, user, a: 0 });
    }
  }

  /** A finished task leaves a fresh trail on the disc, more of them close to the root. */
  addTrail(user) {
    let slot = this.trails[0];
    for (const t of this.trails) if (t.age > slot.age) slot = t;
    slot.age = 0;
    slot.r = 0.72 + Math.pow(this.R(), 1.7) * 5.4;
    slot.th0 = this.R() * TAU;
    slot.phi = 0;
    slot.w = 0.42 / (Math.pow(slot.r, 1.5) + 0.32);
    slot.amp = user ? 1.5 : 0.85;
  }

  /** The agent crown nearest the pointer (screen space), or -1. */
  pick(ndc) {
    const cam = this.camera;
    const hw = this.w / 2, hh = this.h / 2;
    let best = -1, bd = 1;
    const p = this.tmp;
    for (let k = 0; k < AGENTS.length; k++) {
      p.copy(this.anchors[k]).add(V(0, -0.3, 0)).project(cam);
      if (p.z > 1) continue;
      const dx = (p.x - ndc.x) * hw, dy = (p.y - ndc.y) * hh;
      const depth = cam.position.distanceTo(this.anchors[k]);
      const rad = (this.radius[k] * this.u.focal.value) / depth;
      const d = Math.hypot(dx, dy) / Math.max(rad, 40);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  /** The ring of the cut under the pointer (0..4, the bark counts as the outer ring), or -1. */
  pickRing(ndc) {
    if (this.lookNow.sliceA < 0.6 || this.dissolve.on) return -1;
    this.ray.setFromCamera(ndc, this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    if (Math.abs(d.y) < 1e-4) return -1;
    const t = (SLICE_Y - o.y) / d.y;
    if (t <= 0) return -1;
    const r = Math.hypot(o.x + d.x * t, o.z + d.z * t) / (SLICE_R * this.ringScale());
    if (r > 1.08) return -1;
    for (let k = 0; k < 5; k++) if (r < SLICE_B[k + 1]) return k;
    return 4;
  }

  /** The visitor picks a ring: it stays lit for the rest of the shot. Picking it again replays the pulse. */
  selectRing(k) {
    if (k < 0 || k > 4) return;
    this.ring.user = k;
    this.lightRing(k);
  }

  lightRing(k) {
    const R = this.ring;
    R.active = k;
    if (k < 0) return;
    R.to = RING_MID[k];
    R.t = 0;
    R.dur = 0.22 + 0.6 * R.to;
    R.arrived = false;
  }

  /** How much wider than the cut face the rings are now (they grow as they wind into the galaxy). */
  ringScale() { return 1 + (GAL_S - 1) * this.lookNow.galK; }

  // ── screen positions for the page's overlays ──────────────────────────────────────────────────────

  /** The tutorial screen's rectangle in CSS px (the video overlay sits inside it). */
  frameRect() {
    const r = this.rect;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    r.ok = true;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      this.tmp.set(FRAME_C.x + sx * FW, FRAME_C.y + sy * FH, FRAME_C.z);
      const p = toScreen(this.camera, this.tmp, this.w, this.h, this._s);
      if (!p) { r.ok = false; return r; }
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    r.x = x0; r.y = y0; r.w = x1 - x0; r.h = y1 - y0;
    return r;
  }

  /** Where ring k's label pins into it (CSS px): its highest point on screen, plus the face's top and centre. */
  ringAnchor(k, out) {
    const rim = SLICE_R * this.ringScale();
    const r = RING_MID[k] * rim;
    out.ok = false;
    let y0 = 1e9, x0 = 0, top = 1e9, fl = 1e9, fr = -1e9;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU, c = Math.cos(a), s = Math.sin(a);
      const p = toScreen(this.camera, this.tmp.set(c * r, SLICE_Y, s * r), this.w, this.h, this._s);
      if (!p) return out;
      if (p.y < y0) { y0 = p.y; x0 = p.x; }
      const q = toScreen(this.camera, this.tmp.set(c * rim, SLICE_Y, s * rim), this.w, this.h, this._s);
      if (!q) return out;
      top = Math.min(top, q.y); fl = Math.min(fl, q.x); fr = Math.max(fr, q.x);
    }
    out.x = x0; out.y = y0; out.top = top; out.cx = (fl + fr) / 2; out.ok = true;
    return out;
  }

  /**
   * The stage calls this right before each pass. During the calm exit from the cut, the old view (pass A)
   * keeps the cut open while it fades out and the new view (pass B) has already closed it.
   */
  beforePass(i) {
    const L = i === 0 && this.keepOld ? this.lookOld : this.lookNow;
    const U = this.u;
    U.markK.value = L.markK; U.cutK.value = L.cutK; U.sliceA.value = L.sliceA; U.dim.value = L.dim; U.haze.value = L.haze;
    U.galK.value = L.galK;
  }

  // ── per frame ─────────────────────────────────────────────────────────────────────────────────────

  update(dt, F, { input = null, tIntro = 10, calm = false } = {}) {
    if (!calm) this.time += dt;
    const hold = input ? input.hold : 0;
    const night = smooth(3.9, 4.25, F);
    // the rings turn on their own in full motion; in calm mode only while the visitor holds
    const base = calm ? 0 : 1 - night * 0.45;
    if (this.speed < 0) this.speed = base;
    this.speed += (base + hold * 5 - this.speed) * damp(3, dt);
    const sdt = dt * this.speed;
    this.ringT += sdt;

    const since = this.updateIntro(calm ? Math.max(tIntro, LAND_T + 3.4) : tIntro);
    const g = this.updateGrowth(F, since);
    this.updatePackets(dt, F, calm, hold, input);
    this.updateTrails(dt, sdt);
    this.updateCut(dt, F, calm, input, night, g);
    this.updateTraveller(dt, F);
    this.updateCamera(F, calm, input);

    const U = this.u;
    // the pointer parts the leaves while the tree is the subject
    U.lens.value = input && !calm ? input.active * 0.9 * band(F, 0.95, 1.95, 0.05) : 0;
    if (input) { U.rayO.value.copy(input.rayOrigin); U.rayD.value.copy(input.rayDir); }
    U.time.value = this.time;
    U.ringT.value = this.ringT;
    U.hold.value = hold;
    U.ringPulse.value = this.ringPulse;
  }

  /** Seed → landing → ripple, on the clock. Calm mode opens on the landed seed. Returns time since landing. */
  updateIntro(tI) {
    const U = this.u;
    const fall = clamp((tI - SEED_T0) / (LAND_T - SEED_T0));
    U.seedY.value = 5.4 - 5.28 * fall * fall;
    U.seedTrail.value = 0.04 + fall * fall * 1.1;
    U.seedA.value = tI < LAND_T ? smooth(SEED_T0, SEED_T0 + 0.3, tI) : 0;
    const since = tI - LAND_T;
    const rip = clamp(since / 3.2);
    U.ringR.value = since > 0 ? 0.3 + 15 * ease.o(rip) : 0;
    U.wave.value = since > 0 ? 1 - smooth(0.55, 1, rip) : 0;
    return since;
  }

  /** Growth follows the scroll (reversible), gated by the landing. Returns growth 0..1. */
  updateGrowth(F, since) {
    const U = this.u;
    const g = F >= 1 ? 1 : smooth(0.05, 0.94, F);
    const gate = smooth(0.2, 0.9, since);
    U.GR.value = 1.45 * smooth(0, 0.32, g) * gate;
    U.G.value = this.gFull * ease.sine(smooth(0.08, 1, g)) * gate;
    U.front.value = 1 - smooth(0.9, 1, g);
    U.rootI.value = smooth(0, 0.5, since) * (0.55 + 0.45 * g) + (since > 0 ? Math.exp(-since * 2.5) * 1.4 : 0);
    return g;
  }

  /** Tasks climb to a crown and come home. Full motion sends a quiet task now and then during Flow. */
  updatePackets(dt, F, calm, hold, input) {
    if (!calm && F > 0.9 && F < 2.05) {
      this.spawnAcc += dt * 1.1 * (1 + hold * 3);
      while (this.spawnAcc > 1) { this.spawnAcc -= 1; this.dispatch(-1, 1, false); }
    }
    const pdt = dt * Math.max(this.speed, 1); // a task always travels, even in calm mode
    for (const pk of this.packets) {
      pk.s += pk.dir * pdt * 2.6;
      pk.a = Math.min(1, pk.a + dt * 4);
      if (pk.dir > 0 && pk.s >= this.sMax[pk.k]) { pk.dir = -1; this.onEvent?.('top', pk); }
      else if (pk.dir < 0 && pk.s <= ROOT_S) {
        pk.done = true;
        this.returned++;
        this.ringPulse = Math.min(1.5, this.ringPulse + (pk.user ? 0.9 : 0.35));
        this.addTrail(pk.user);
        this.onEvent?.('return', pk);
      }
    }
    this.packets = this.packets.filter((p) => !p.done).slice(-60);
    // the visitor's tasks are always drawn; the quiet ones fill the remaining slots
    const draw = this.packets.filter((p) => p.user).concat(this.packets.filter((p) => !p.user).reverse()).slice(0, MAX_PACKETS);
    for (let i = 0; i < MAX_PACKETS; i++) {
      const p = draw[i];
      if (p) this.pk[i].set(p.k, p.s, p.a * (p.user ? 1.6 : 1), p.dir);
      else this.pk[i].set(0, -99, 0, 1);
    }
    this.ringPulse = Math.max(0, this.ringPulse - dt * 1.2);
    this.hover = input && input.present && F > 0.95 && F < 1.95 ? this.pick(input.smooth) : -1;
    this.u.hover.value = this.hover >= 0 ? this.hover : -9;
  }

  /** Fresh trails draw out from their birth point, then ride their ring and fade into the exposure. */
  updateTrails(dt, sdt) {
    for (const t of this.trails) {
      t.age += dt;
      t.phi += Math.max(sdt * t.w, t.age < 3 ? dt * 1.25 : 0);
      const L = Math.min(t.phi, TRAIL_LEN);
      const head = t.th0 - t.phi;
      t.v.set(t.r, head - Math.floor(head / TAU) * TAU, L, t.amp * Math.exp(-t.age / 24) * smooth(0, 0.25, t.age));
    }
    let n = 0;
    for (const t of this.trails) if (t.v.w > 0.002) this.trailU[n++].copy(t.v);
    this.nTrail.value = n;
  }

  /**
   * Shot 03: a line round the trunk marks the place, the tree above thins to a phantom and the face opens.
   * Scrolling lights its rings from the core out until the visitor picks one. Also sets the light levels
   * that follow the story (screen, stars, night, disc, aura).
   */
  updateCut(dt, F, calm, input, night, g) {
    const U = this.u;
    const cs = cutState(F);
    // calm: on the way out the old view keeps the cut open while it dissolves (see beforePass)
    const exit = CALM_DISSOLVE[1];
    const keep = calm && F > exit.a && F < exit.b ? cutState(exit.a) : null;
    U.markK.value = cs.markK;
    U.cutK.value = cs.cutK;
    U.galK.value = cs.galK;
    U.sliceA.value = cs.sliceA;
    const faceOn = Math.max(cs.sliceA, keep ? keep.sliceA : 0);
    this.slice.visible = faceOn > 0.002 || cs.markK > 0.002;
    this.faceBack.visible = faceOn > 0.002;

    const R = this.ring;
    const inGrain = F > 2.1 && F < 2.94;
    if (!inGrain) R.user = -1;
    const scrollL = inGrain ? Math.min(4, Math.floor(clamp((F - 2.24) / 0.5) * 5)) : -1;
    const want = R.user >= 0 ? R.user : scrollL;
    if (want !== R.active) this.lightRing(want);
    R.hover = input && input.present && inGrain ? this.pickRing(input.ndc) : -1;
    R.t += dt;
    const pu = clamp(R.t / R.dur);
    R.r = R.to * ease.o(pu);
    R.arrived = pu >= 1;
    R.a = R.active >= 0 ? (pu < 1 ? 1 : Math.max(0, 1 - (R.t - R.dur) / 0.5)) : 0;
    // inner rings stay softly lit once the pulse has passed them; the chosen ring lights when it arrives
    for (let k = 0; k < 5; k++) {
      let gl = 0.2;
      if (R.active >= 0) {
        if (k < R.active) gl = R.r >= RING_MID[k] ? 0.55 : 0.2;
        else if (k === R.active) gl = R.arrived ? 1.5 : 0.2;
        else gl = 0.15;
      }
      if (k === R.hover) gl += 0.4;
      this.ringGlow[k] += (gl - this.ringGlow[k]) * damp(12, dt);
    }
    U.pulseR.value = R.r;
    U.pulseA.value = R.a;

    // shot 04: a third of the leaves lift into a screen and come back; at night they become stars
    U.frameM.value = clamp((F - 2.9) / 0.42) * (1 - clamp((F - 3.9) / 0.26));
    U.starM.value = clamp((F - 4.74) / 0.26);
    U.night.value = night;
    // the ripple is the subject of the opening; after that the tree is, and the disc steps back
    U.discI.value = 1 - smooth(0.12, 0.7, F) * 0.48 + night * 0.12;
    U.dim.value = cs.dim;
    const closeK = band(F, 4.4, 4.78, 0.12);
    U.closeK.value = closeK;
    // the aura grows with the tree and deepens at night; it steps back at the cut and at the screen
    const hazeBase = smooth(0.12, 0.85, g) * (1 + night * 0.35) * (1 - 0.5 * closeK);
    U.haze.value = hazeBase * (1 - cs.hazeOff);
    const now = this.lookNow, old = this.lookOld;
    now.markK = cs.markK; now.cutK = cs.cutK; now.sliceA = cs.sliceA; now.dim = cs.dim; now.haze = U.haze.value; now.galK = cs.galK;
    this.keepOld = !!keep;
    if (keep) {
      old.markK = keep.markK; old.cutK = keep.cutK; old.sliceA = keep.sliceA; old.dim = keep.dim; old.galK = keep.galK;
      old.haze = hazeBase * (1 - keep.hazeOff);
    }
  }

  /**
   * The traveller: rim → watching → the root, where it sits. The stride follows the distance covered
   * (scroll back and it walks back), capped so a fast scroll glides instead of blurring the legs.
   */
  updateTraveller(dt, F) {
    const U = this.u;
    const wr = 6.4 - smooth(0.12, 0.95, F) * (6.4 - WATCH_R) - smooth(4.16, 4.6, F) * (WATCH_R - SIT_R);
    const dr = Math.abs(this.walk.r - wr);
    this.walk.phase += Math.min(dr * 34, dt * 15);
    this.walk.amp += (Math.min(1, dr / Math.max(dt, 1e-3) / 0.25) - this.walk.amp) * damp(dr > 1e-5 ? 10 : 4, dt);
    this.walk.r = wr;
    U.sit.value = smooth(4.58, 4.7, F);
    U.walkAmp.value = this.walk.amp * (1 - U.sit.value);
    U.walkPos.value.set(Math.cos(WALK_AZ) * wr, Math.sin(WALK_AZ) * wr);
    U.walkDir.value.set(Math.cos(WALK_AZ), Math.sin(WALK_AZ));
    U.walkYaw.value = Math.atan2(-Math.cos(WALK_AZ), -Math.sin(WALK_AZ));
    U.walkPhase.value = this.walk.phase;
  }

  /** Calm mode does not fly the two long moves: the second camera holds where the move starts. */
  updateCamera(F, calm, input) {
    let dis = null;
    if (calm) for (const d of CALM_DISSOLVE) if (F > d.a && F < d.b) dis = d;
    this.dissolve.on = !!dis;
    this.dissolve.p = dis ? smooth(dis.a, dis.b, F) : 0;
    if (dis) this.place(this.camB, this.shiftB, dis.a, calm, null);
    this.place(this.camera, this.shift, dis ? dis.b : F, calm, input);
  }

  /** Put a camera where the film has it at position f: the path, room for the copy, the idle drift. */
  place(cam, sh, f, calm, input) {
    const fov = this.path.sample(f, this.P, this.T);
    // make room for the copy: the root's glow beside the Seed copy, the grown crown beside the Flow and
    // Night copy. The changes ride on camera moves already under way.
    const guarded = !this.portrait && this.free && this.hull;
    const gw0 = guarded ? 1 - smooth(0.5, 0.72, f) : 0;
    const gw = guarded ? Math.max(smooth(0.72, 0.96, f) * (1 - smooth(1.86, 2.0, f)), smooth(4.76, 4.96, f)) : 0;
    let guardX = 0;
    if (gw > 0.001) {
      const g = this.clearCopy(fov);
      if (g.k > 1.001) this.P.sub(this.T).multiplyScalar(1 + (g.k - 1) * gw).add(this.T);
      guardX = (g.s * gw) / this.w;
    }
    if (gw0 > 0.001) guardX = Math.max(guardX, (this.clearCopy(fov, this.rootHull, false).s * gw0) / this.w);
    const cutV = band(f, 2.1, 2.88, 0.1);
    const fit = band(f, 3.3, 3.88, 0.05);
    const closeK = band(f, 4.4, 4.78, 0.12);
    // the idle drift and the pointer's pull: full motion, exterior shots only (never at the cut, where the
    // visitor is aiming at a ring)
    const look = input && !calm ? input.look : { x: 0, y: 0 };
    const k = (1 - cutV) * (1 - closeK) * (1 - fit * 0.6) * (calm ? 0 : 1);
    const dx = (Math.sin(this.time * 0.11) * 0.12 + look.x * 0.35) * k;
    const dy = (Math.cos(this.time * 0.09) * 0.05 + look.y * 0.16) * k;
    this.P.x += dx; this.P.y += dy;
    this.T.x += dx * fit; this.T.y += dy * fit;
    cam.position.copy(this.P);
    cam.lookAt(this.T);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; sh.x = -1; if (cam === this.camera) this.updateFocal(); }
    this.applyShift(this.portrait ? 0 : Math.max(0.105 * cutV, guardX), this.portrait ? 0.12 : 0, cam, sh);
    cam.updateMatrixWorld();
    return fov;
  }
}
