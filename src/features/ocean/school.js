// A school of small fish (~2–3 cm, the size that shelters around jellyfish) swimming back and forth between the
// jellyfish and the lens. 3D boids: keep apart, align, stay together; the school follows one point that patrols
// back and forth (~30 s a pass), sometimes near the lens, sometimes close to the jellyfish. When that point turns,
// the whole school turns and the silver flanks flash in a wave, like real fish. They stay level, cannot turn harder
// than they can accelerate, never swim into the bell, and scatter from the pointer. Lighting: the lamp on the jelly-
// fish, its own glow (from the clip) and the pointer torch; against the bright jellyfish they turn into dark shapes
// with bright rims. Coordinates: x, y = screen px on the jellyfish's plane, origin at its centre; z = depth (px,
// negative = nearer).
import { gl } from '../../services/webgl/context.js';
import { S } from '../../state.js';
import { clamp, sstep } from '../../utils/math.js';
import { JELLY_VIDEO } from '../../config.js';
import { fit, trk, vidScale } from './video.js';

const N = 28;
const schA = new Float32Array(N * 4), schB = new Float32Array(N * 4), schC = new Float32Array(N * 4);

/** The pointer over the scene: the fish dodge it (k > 1 right after a tap: they flee further). */
export const schPtr = { on: false, x: 0, y: 0, k: 1 };
/** The pointer torch (shared with the shader): position, eased target, on, fade, radius. */
export const torch = { x: 0, y: 0, tx: 0, ty: 0, on: false, a: 0, r: 200, t: 0 };

let sch = null;
/** Forget the school: it is rebuilt (and pre-swum) the next time it is drawn. */
export const resetSchool = () => { sch = null; };

// Where the fish may swim (screen px): right of the copy column in landscape (the column is anchored to the centred
// 1180px .wrap), above the overlapping headline in portrait.
function region() {
  const { W, H } = S, m = Math.min(W, H) * 0.06;
  return S.ocSide ? [Math.max(W * 0.47, Math.max(0, W / 2 - 590) + 560), H * 0.05, W - m, H * 0.95] : [m, H * 0.12, W - m, H * 0.74];
}

/** The jellyfish on screen: centre and half width/height (from the tracker: the span holding its light). */
function jelly() {
  const { W, H } = S, v = fit.v;
  const ok = v[0] > 0, s = vidScale(), w = trk.ok ? trk.w : 0.3, h = trk.ok ? trk.h : 0.6;
  return {
    x: ok ? ((trk.ok ? trk.tx : JELLY_VIDEO.fx) - v[2]) / v[0] : W * (S.ocSide ? 0.64 : 0.5),
    y: ok ? ((trk.ok ? trk.ty : JELLY_VIDEO.fy) - v[3]) / v[1] : H * (S.ocSide ? 0.5 : 0.42),
    hw: ok ? w / 2 / v[0] : w / 2 * 960 * s, hh: ok ? h / 2 / v[1] : h / 2 * 540 * s,
  };
}

function init() {
  let sd = 23;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const k = vidScale() / 1.5, J = jelly(), f = [];         // k = 1 when the clip covers a 1440×810 screen
  for (let i = 0; i < N; i++) {
    const a = rnd() * 6.2832, r = Math.sqrt(rnd());
    f.push({
      x: J.hw * 0.3 + Math.cos(a) * r * 70 * k, y: J.hh * 0.2 + Math.sin(a) * r * 30 * k, z: -(J.hw + 140 * k) + (rnd() - 0.5) * 100 * k,
      vx: -50 * k, vy: 0, vz: 0, L: (32 + 10 * rnd()) * k, ox: (rnd() - 0.5) * 140 * k, oy: (rnd() - 0.5) * 56 * k, oz: (rnd() - 0.5) * 140 * k,
      ph: rnd() * 6.2832, wv: rnd() * 6.2832, gl: 0.4 + 0.5 * rnd(), rl: 0.25 + 0.35 * rnd(), fl: 0, fear: 0, ang: Math.PI, fs: 1, gd: 0,
    });
  }
  // zf: the camera backs off / closes in (vidScale changes as the jellyfish nears the lens): the school scales with it.
  sch = { t: -8, f, k, J, F: 2000 * k, zf: 1, R: region(), W: S.W, H: S.H, side: S.ocSide, w0: rnd() * 6.2832, w1: rnd() * 6.2832, w2: rnd() * 6.2832 };
  while (sch.t < 0) { step(1 / 30); sch.t += 1 / 30; }    // swim 8 s first, so it shows up as a natural school
  sch.t = 0;
}

function step(dt) {
  const F = sch.f, k = sch.k, t = sch.t, J = sch.J, R = sch.R, Rp = 120 * k, Rs = 32 * k, rz = J.hw * 0.75;   // rz: bell depth
  // The point the school follows: in front of the jellyfish (nearest ~40 px from the bell), patrolling the region.
  const tz = -(rz * 1.2 + 40 * k + 160 * k * (0.5 + 0.5 * Math.sin(6.2832 / 47 * t + sch.w1))), Pt = sch.F / (sch.F + tz) * sch.zf;
  let xL = Math.max((R[0] + 70 * k - J.x) / Pt, -1.2 * J.hw), xR = Math.min((R[2] - 70 * k - J.x) / Pt, 1.5 * J.hw);
  if (xR - xL < 160 * k) { const c = (xL + xR) / 2; xL = c - 80 * k; xR = c + 80 * k; }
  const tx = (xL + xR) / 2 + (xR - xL) / 2 * Math.sin(6.2832 / 30 * t + sch.w0);
  const ty = clamp(J.hh * (0.12 + 0.28 * Math.sin(6.2832 / 23 * t + sch.w2)) + 12 * k * Math.sin(0.7 * t),
    (R[1] + 60 * k - J.y) / Pt, (R[3] - 60 * k - J.y) / Pt);
  for (const a of F) {
    let cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0, c = 0, sx = 0, sy = 0, sz = 0;
    for (const b of F) {
      if (b === a) continue;
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > Rp * Rp) continue;
      cx += dx; cy += dy; cz += dz; vx += b.vx; vy += b.vy; vz += b.vz; c++;
      if (d2 < Rs * Rs) { const d = Math.sqrt(d2) + 0.01, w = (Rs - d) / (Rs * d); sx -= dx * w; sy -= dy * w; sz -= dz * w; }
    }
    // Head for its own spot in the school (each fish offset around the shared point, so the school has depth).
    const gx = tx + a.ox - a.x, gy = ty + a.oy - a.y, gz = tz + a.oz - a.z, gd = Math.hypot(gx, gy, gz) + 1e-3;
    const sk = 50 * k * Math.min(1, gd / (100 * k));
    a.gd = gd;
    let ax = sk * gx / gd, ay = sk * gy / gd, az = sk * gz / gd;
    if (c) { ax += 0.6 * cx / c + 2.2 * (vx / c - a.vx); ay += 0.6 * cy / c + 2.2 * (vy / c - a.vy); az += 0.6 * cz / c + 2.2 * (vz / c - a.vz); }
    ax += 600 * k * sx; ay += 600 * k * sy; az += 600 * k * sz;
    ay -= 1.6 * a.vy; az -= 0.7 * a.vz;                   // stay level; rarely swim straight at or away from the lens
    const am = Math.hypot(ax, ay, az), amx = (240 + 1000 * a.fear) * k;   // limited turning force (much more when startled)
    if (am > amx) { ax *= amx / am; ay *= amx / am; az *= amx / am; }
    // Keep out of the bell (an ellipsoid around the centre).
    const ex = a.x / J.hw, ey = a.y / (J.hh * 0.95), ez = a.z / rz, e = Math.hypot(ex, ey, ez);
    if (e < 1.2) { const st = 900 * k * (1.2 - e) / Math.max(e, 0.05); ax += st * ex; ay += 0.6 * st * ey; az += st * ez; }
    // Stay inside the region (soft edges, in screen coordinates).
    const P = sch.F / (sch.F + a.z) * sch.zf, px = J.x + a.x * P, py = J.y + a.y * P, m = 30 * k;
    if (px < R[0] + m) ax += 6 * (R[0] + m - px); else if (px > R[2] - m) ax -= 6 * (px - R[2] + m);
    if (py < R[1] + m) ay += 6 * (R[1] + m - py); else if (py > R[3] - m) ay -= 6 * (py - R[3] + m);
    if (schPtr.on) {                                      // the pointer comes close: dart away and dive off
      const qx = px - schPtr.x, qy = py - schPtr.y, d = Math.hypot(qx, qy) + 0.01, Rf = 130 * k * schPtr.k;
      if (d < Rf) { const w = 1 - d / Rf; ax += 2600 * k * w * qx / d; ay += 1800 * k * w * qy / d; az += 900 * k * w; a.fear = Math.max(a.fear, w); }
    }
    a.ax = ax; a.ay = ay; a.az = az;
  }
  for (const a of F) {
    let nx = a.vx + a.ax * dt, ny = a.vy + a.ay * dt, nz = a.vz + a.az * dt;
    const hz = Math.hypot(nx, nz);
    ny = clamp(ny, -0.4 * hz, 0.4 * hz);                  // no more than ~22° up or down: turning is turning sideways
    let sp = Math.hypot(nx, ny, nz);
    // Cruise ~50 px/s, faster when left behind its spot, a burst when startled.
    const cr = Math.min(130 * k, 46 * k + 0.3 * a.gd) * (1 + 1.8 * a.fear);
    const s2 = clamp(sp + (cr - sp) * Math.min(1, dt / 1.2), 26 * k, (110 + 220 * a.fear) * k), sc = s2 / Math.max(sp, 1e-3);
    nx *= sc; ny *= sc; nz *= sc; sp = s2;
    a.vx = nx; a.vy = ny; a.vz = nz;
    a.x += nx * dt; a.y += ny * dt; a.z += nz * dt;
    // On screen the fish is always seen from the side. Swimming toward or away from the lens shortens the body; on a
    // turn (head-on) it is shortest, then flips to the new heading, and the flank flashes right then, like real fish.
    const h2 = Math.hypot(nx, nz), sx = nx >= 0 ? 1 : -1;
    let da = Math.atan2(ny, sx * Math.max(Math.abs(nx), 0.6 * h2)) - a.ang; da -= Math.round(da / 6.2832) * 6.2832;
    a.ang += da;
    a.fs += (clamp(Math.hypot(nx, ny) / Math.max(sp, 1e-3), 0.35, 1) - a.fs) * Math.min(1, dt / 0.12);
    a.fl = Math.max(a.fl * Math.exp(-dt / 0.2), Math.min(1, Math.abs(da / dt) / 2.5));   // turn → roll → flank flash
    a.ph = (a.ph + dt * 6.2832 * (1.2 + sp / (30 * k))) % 6283.185307;                 // faster swim, faster tail
    a.fear *= Math.exp(-dt / 0.8);
  }
  schPtr.k = 1 + (schPtr.k - 1) * Math.exp(-dt / 0.5);
}

/** The school at time t (s since it appeared; going back in time rebuilds it) → shader uniforms. */
export function schoolUniforms(u, t, vis) {
  if (vis <= 0) { gl.uniform4f(u.uSchB, 0, 0, -1, -1); return; }
  if (!sch || t < sch.t - 1e-6 || sch.W !== S.W || sch.H !== S.H || sch.side !== S.ocSide) init();
  // The jellyfish's centre and size ease (re-measured 5/s, noisy); the school follows. Size is converted into the
  // school's units (px at the clip scale when the school was born).
  const J = jelly(), a0 = 1 - Math.exp(-Math.max(0, t - sch.t) / 1.2), zf = sch.zf = vidScale() / (1.5 * sch.k);
  J.hw /= zf; J.hh /= zf;
  ['x', 'y', 'hw', 'hh'].forEach((q) => { sch.J[q] += (J[q] - sch.J[q]) * a0; });
  for (let g = 0; sch.t < t - 1e-6 && g < 600; g++) { const h = Math.min(1 / 60, t - sch.t); step(h); sch.t += h; }
  sch.t = Math.max(sch.t, t);                             // far behind (long-hidden tab): jump instead of catching up
  const k = sch.k, Jc = sch.J, tr = torch, rz = Jc.hw * 0.75;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  sch.f.forEach((a, i) => {
    const P = sch.F / (sch.F + a.z) * zf, px = Jc.x + a.x * P, py = Jc.y + a.y * P, len = a.L * P * a.fs;
    // Light on the lens-facing side: the general lamp (a bit stronger near the jellyfish) plus the torch; farther
    // from the lens the water takes some. The jellyfish's own glow behind the fish only rims it (shader).
    const dj = Math.hypot(a.x / Jc.hw, a.y / Jc.hh, a.z / rz);
    const at = Math.exp(-Math.max(a.z, 0) / (700 * k));
    let lt = (0.55 + 0.25 * Math.exp(-dj * dj / 6)) * at, tl = 0;
    // The torch (separate, C.y) brightens only the silver flank and belly; the back stays dark.
    if (tr.a > 0.01) { const qx = (px - tr.x) / tr.r, qy = (py - tr.y) / tr.r; tl = tr.a * Math.exp(-(qx * qx + qy * qy)) * at; }
    const gli = Math.pow(Math.max(0, Math.sin(t * a.gl + a.wv * 3.1)), 60);              // an occasional self-roll glint
    const rl = 0.5 + 0.5 * Math.sin(t * a.rl + a.wv);                                     // slow roll: flank brightens / darkens
    const blur = a.z < 0 ? Math.min(3, 1.8 * -a.z / (400 * k)) : 1.2 * a.z / (320 * k); // defocus (px): sharp at the jellyfish
    schA.set([px, py, a.ang, len], i * 4);
    schB.set([Math.min(1, Math.max(a.fl, 0.6 * gli)), a.ph, lt, vis * (1 - 0.3 * sstep(0, 400 * k, a.z))], i * 4);
    schC.set([rl, tl, a.z > 30 * k ? -(blur + 0.01) : blur, a.fs], i * 4);             // negative: behind the jellyfish
    const r = Math.max(0.6 * len, 0.14 * len / a.fs) + blur + 2;
    x0 = Math.min(x0, px - r); x1 = Math.max(x1, px + r); y0 = Math.min(y0, py - r); y1 = Math.max(y1, py + r);
  });
  gl.uniform4fv(u.uSch, schA); gl.uniform4fv(u.uSch2, schB); gl.uniform4fv(u.uSch3, schC); gl.uniform4f(u.uSchB, x0, y0, x1, y1);
}

/** Debug: the school over time, as rows of [t, centre x, centre y, depth, spread, in region, speed]. */
export function schoolTrace(u, t1, dt) {
  const rows = []; sch = null;
  for (let t = 0; t <= t1 + 1e-6; t += dt) {
    schoolUniforms(u, t, 1);
    const F = sch.f, R = sch.R;
    const P = F.map((a) => { const p = sch.F / (sch.F + a.z) * sch.zf; return [sch.J.x + a.x * p, sch.J.y + a.y * p, a.z]; });
    const avg = (k) => P.reduce((s, a) => s + a[k], 0) / P.length, mx = avg(0), my = avg(1);
    const sd = Math.sqrt(P.reduce((s, a) => s + (a[0] - mx) ** 2 + (a[1] - my) ** 2, 0) / P.length);
    const inR = P.filter((a) => a[0] > R[0] && a[0] < R[2] && a[1] > R[1] && a[1] < R[3]).length;
    rows.push([+t.toFixed(2), Math.round(mx), Math.round(my), Math.round(avg(2)), Math.round(sd), inR,
      Math.round(F.reduce((s, a) => s + Math.hypot(a.vx, a.vy, a.vz), 0) / F.length)].join(' '));
  }
  const r = { R: sch.R.map(Math.round), k: +sch.k.toFixed(3), rows };
  sch = null; return r;
}
