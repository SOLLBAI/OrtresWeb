// The intro, ray-traced in the shader: a water drop falls (slow motion, ~37x), the camera tilts to follow it, it hits
// the surface, a jet rises and a droplet falls back, ripples spread, then everything floods white and the page shows.
// This file is the physics and camera per frame; the look is in intro.glsl. Units: cm.
import { gl } from '../../services/webgl/context.js';
import { S } from '../../state.js';
import { clamp, ease, sstep } from '../../utils/math.js';

/** Already falling at 1 cm/s from 9.6 cm, slowed ~37x; the camera stands 9 cm from the fall line. */
const DROP = { y0: 9.6, v0: 1, g: 0.7, r: 0.36, D: 9 };
/** Focal length = FK · screen height. */
const FK = 1.6;
const JET = { t0: 0.3, len: 0.85, h: 1.05, pinch: 0.7, vp: 0.35, rs: 0.13 };
const jetH = (a) => (a > JET.t0 && a < JET.t0 + JET.len ? JET.h * Math.sin(Math.PI * (a - JET.t0) / JET.len) : 0);
JET.yp = jetH(JET.pinch);

const HIT = (Math.sqrt(DROP.v0 * DROP.v0 + 2 * DROP.g * DROP.y0) - DROP.v0) / DROP.g;
/** Height of the bottom of the drop: free fall. */
const dropY = (t) => DROP.y0 - DROP.v0 * t - 0.5 * DROP.g * t * t;
const HIT2 = HIT + JET.pinch + (JET.vp + Math.sqrt(JET.vp * JET.vp + 2 * DROP.g * JET.yp)) / DROP.g;
/** Timeline (s): first and second impact, zoom into the ripples, full white, page reveal, end. */
export const T = { hit: HIT, hit2: HIT2, zoom: HIT2 + 0.35, white: HIT2 + 1.75, reveal: HIT2 + 1.95, end: HIT2 + 3.35 };

// ~0.9 s of black, then the drop enters from the top. The camera sinks from 5.6 to 3.4 cm (low, near the water) and
// tilts down after it at k(t) times the drop's angular speed (k ≤ .75), so the drop always drifts down the frame. The
// camera then eases to a stop .2 s before impact and the drop speeds into the pool (looking ~16° down).
const CAM = (() => {
  const N = 800, es = new Float32Array(N + 1), dt = HIT / N;
  const y = (t) => 3.4 + 2.2 * (1 - sstep(0.8, HIT - 0.2, t));
  let e = 0, prev = null;
  for (let i = 0; i <= N; i++) {
    const t = i * dt, th = Math.atan2(dropY(t) + DROP.r - y(t), DROP.D);
    if (prev !== null) e += 0.75 * sstep(1, 1.9, t) * (1 - sstep(HIT - 1, HIT - 0.2, t)) * (th - prev);
    prev = th; es[i] = e;
  }
  const el = (t) => { const f = clamp(t / dt, 0, N), i = Math.min(N - 1, f | 0); return es[i] + (es[i + 1] - es[i]) * (f - i); };
  return { y, el };
})();

/** Camera and physics uniforms for intro time `t` (s). */
function introUniforms(u, t) {
  const { W, H } = S;
  const falling = t < T.hit, tf = Math.min(t, T.hit);
  // After impact the drop keeps going ~0.2 s until fully under (the surface hides the part below it).
  const vHit = DROP.v0 + DROP.g * T.hit, sinking = t < T.hit + 2.4 * DROP.r / vHit;
  const yd = falling ? dropY(tf) : -(t - T.hit) * vHit;
  const yc = CAM.y(tf), e0 = CAM.el(tf);
  const zp = t > T.zoom ? ease(clamp((t - T.zoom) / (T.white - T.zoom), 0, 1)) : 0;
  const e = e0 + (Math.atan2(-yc, DROP.D) - e0) * zp;       // the zoom turns straight to the ripple centre
  const se = Math.sin(e), ce = Math.cos(e), foc = H * FK * (1 + zp * zp * 10);
  gl.uniform3f(u.uCP, 0, yc, -DROP.D); gl.uniform3f(u.uCF, 0, se, ce);
  gl.uniform3f(u.uCR, 1, 0, 0); gl.uniform3f(u.uCU, 0, ce, -se); gl.uniform1f(u.uFoc, foc);
  // Round when it enters; the faster it falls the longer it gets: heavy round bottom, thinning top (≈ same volume).
  const el = sstep(1, T.hit, tf), r1 = DROP.r * (1 - 0.08 * el);
  gl.uniform4f(u.uDrop, 0, yd + r1, 0, r1);
  gl.uniform3f(u.uDef, DROP.r * (1 - 0.55 * el), DROP.r * 0.95 * el, sinking ? 1 : 0);
  // Impact: crater, crown, jet, and a droplet that flies up and falls back.
  const a = t - T.hit, a2 = t - T.hit2;
  let crD = 0, crR = 0.3, cwH = 0, cwR = 0.3, sdy = -1;
  if (a > 0) {
    if (a < 0.55) { crD = 0.3 * Math.sin(Math.PI * a / 0.55); crR = 0.3 + 0.45 * a; }
    if (a < 0.32) { cwH = 0.12 * Math.sin(Math.PI * a / 0.32); cwR = 0.3 + 1.3 * a; }
    if (a > JET.pinch && a2 < 0) { const s = a - JET.pinch; sdy = Math.max(0, JET.yp + JET.vp * s - 0.5 * DROP.g * s * s); }
  }
  gl.uniform4f(u.uJet, a > 0 ? jetH(a) : 0, 0.12, sdy, JET.rs);
  gl.uniform4f(u.uCrat, crD, crR, cwH, cwR);
  // At ~37x the whole ripple phase is ~0.1 s of real time: waves barely decay, they only flatten as they spread.
  gl.uniform4f(u.uAge, a, a2, a > 0.3 ? 0.1 * Math.exp(-(a - 0.3) / 8) : 0, 0);
  const ap = Math.max(a, 0), ap2 = Math.max(a2, 0);
  gl.uniform3f(u.uAmp, 0.1 * Math.exp(-ap / 6), 0.055 * Math.exp(-ap / 5), a2 > 0 ? 0.05 * Math.exp(-ap2 / 4) : 0);
  const focus = Math.hypot(DROP.D, yc - (falling ? yd + DROP.r : 0));
  gl.uniform3f(u.uDof, 0.045, focus, 1.3);
  gl.uniform1f(u.uWB, 0.12 * H * FK);                        // surface blur (px·cm), constant through the zoom
  gl.uniform1f(u.uMoteA, 0.09 * sstep(0.9, 1.8, t) * (1 - sstep(T.hit - 1.2, T.hit - 0.2, t)));
  // The white floods out from the ripple centre.
  const vy = -yc * ce - DROP.D * se, vz = -yc * se + DROP.D * ce;
  const wp = Math.pow(clamp((t - T.zoom - 0.5) / (T.white - T.zoom - 0.5), 0, 1), 1.3);
  gl.uniform3f(u.uWhite, t >= T.white ? 1 : wp, W / 2, H / 2 - foc * vy / vz);
  gl.uniform1f(u.uFlat, t >= T.white ? 1 : Math.pow(wp, 5));
  gl.uniform1f(u.uGap, 0.1); gl.uniform1f(u.uGrain, 0); gl.uniform1f(u.uInk, 1); gl.uniform1f(u.uT, t);
}

/** The intro scene (scene shape: src/services/webgl/renderer.js). `o.t` is the intro time (s). */
export const introScene = {
  mode: 0,
  update() {},
  uniforms(u, o) { introUniforms(u, o.t ?? 0); return true; },
};
