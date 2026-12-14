// The jellyfish clip: streaming it, uploading frames to the GPU, auto-levels, and a virtual camera that keeps the
// jellyfish framed. The clip plays only while its frame is actually drawn.
import { gl, makeTexture } from '../../services/webgl/context.js';
import { S } from '../../state.js';
import { clamp, sstep } from '../../utils/math.js';
import { JELLY_VIDEO as C } from '../../config.js';
import { vOcean } from '../../services/webgl/views.js';
import { CF, cch, cchInit, cchPut, cchTick, cchStep, cchMap, cchGrid, cchFilled } from './frameCache.js';

/** The clip element and its state: uploaded at least once, fade-in amount, last time its frame was drawn (ms). */
export const vid = { el: null, cur: false, a: 0, seen: -1e9 };

// Three textures: the frame on screen (unit 4), the one before it (unit 7: blending the two makes a 25 fps clip run
// smooth on a 60 Hz screen) and a frame frozen at the loop seam (unit 8: it fades into the restart).
export const tx = { cur: null, prev: null, frz: null };
/** When the newest frame arrived (ms) · no previous frame to blend from yet. */
const vfr = { t: -1e9, fresh: true };
/** The old-style loop seam: the frozen frame is fading out. */
const vxf = { on: false, wait: false, t0: 0, zF: [0, 0], zL: null };

/** Auto-levels from a 96×54 thumbnail 5 times a second: black and white points from percentiles, eased. */
export const lv = { B: 0, W: 1, T: -1e9, N: 0 };
const lvC = document.createElement('canvas'); lvC.width = 96; lvC.height = 54;
const lvX = lvC.getContext('2d', { willReadFrequently: true });
const lvG = new Float32Array(96 * 54);

/** How the clip maps onto the frame (like uVFit), and the same for the frozen seam frame. */
export const fit = { v: [0, 0, 0, 0], f: [0, 0, 0, 0] };

// Where the jellyfish is in the clip (0..1) and how big (w, h). The crop follows it. lp: just looped, so the first
// measurement of the new pass shifts the crop by exactly how far the jellyfish moved (lpx, lpy: centre just before),
// and the new jellyfish appears right where the old one was on screen.
export const trk = { ok: false, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, w: 0.3, h: 0.6, tw: 0.3, th: 0.6, t: 0, lp: false, lpx: 0, lpy: 0 };
const trkX = new Float32Array(96), trkY = new Float32Array(54);

export function initVideoTextures() {
  tx.cur = makeTexture(4); tx.prev = makeTexture(7); tx.frz = makeTexture(8);
}

/** Starts loading the clip (during the intro, so it is ready by the time the page shows). */
export function initVideo() {
  if (vid.el) return;
  const v = document.createElement('video');
  // Back-and-forth playback must never rewind to 0 by itself: if the clip ran past its end before the cache was full
  // (hidden tab…) the jump would show. Only the old-style loop turns `loop` back on.
  Object.assign(v, { crossOrigin: 'anonymous', muted: true, loop: !C.pp, playsInline: true, preload: 'auto' });
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  // Each new frame: flag it and keep its own media time (_mt) to file it in the right cache layer.
  if (v.requestVideoFrameCallback) {
    const cb = (_, m) => { v._nf = true; v._mt = m.mediaTime; v.requestVideoFrameCallback(cb); };
    v.requestVideoFrameCallback(cb);
  }
  v.addEventListener('seeked', () => {
    v._nf = true; if (v.requestVideoFrameCallback) v._mt = v.currentTime;
    const lp = v._lp; v._lp = false;
    if (C.pp && cch.st === 2) { if (cch.fill >= 0) cchFilled(v); return; }   // playing from cache: seeks only fill gaps
    if (!vid.cur) return;
    lv.T = -1e9; if (!lp) lv.N = 0;                       // a seam seek keeps the levels (smooth), only re-measures now
  });
  const s0 = (C.pp || C.loop)?.[0];
  if (s0) v.addEventListener('loadedmetadata', () => { v._lp = true; v.currentTime = s0; }, { once: true });
  v.addEventListener('error', () => console.warn('Could not play the jellyfish clip (check the network):', C.src));
  v.src = C.src;
  vid.el = v;
}

/** A tap lets play() retry after the browser blocked autoplay. */
export const vidUnblock = () => { if (vid.el) vid.el._blk = false; };

// Play only while the frame is on screen (intro over, not paused, tab visible) and drawn recently. Hold while the
// cache is not set up yet (to capture from the first frame), while filling a gap, and once the cache is complete.
export function vidSync() {
  const v = vid.el;
  if (!v) return;
  const on = !S.introOn && !S.paused && !!vOcean?.vis && !document.hidden && performance.now() - vid.seen < 250;
  const hold = v._done || cch.fill >= 0 || (!!C.pp && !cch.st);
  if (on && !hold) { if (v.paused && !v._blk) v.play().catch(() => { v._blk = true; }); }
  else if (!v.paused) v.pause();
}
// A hidden tab stops requestAnimationFrame (so vidSync) but not the video: pause it right away.
document.addEventListener('visibilitychange', () => { if (document.hidden && vid.el && !vid.el.paused) vid.el.pause(); });

/** On narrow portrait screens shrink the clip a little so the whole jellyfish fits. */
const vidZoom = () => (S.ocSide ? 1 : clamp(S.W / S.H / 0.8, 0.88, 1));
// Clip scale in the frame (screen px per clip px): cover × vidZoom, but never taller than 1.25 frames, and the whole
// jellyfish (as measured) must fit: at most 95% of the height, 92% of the width in portrait. When it swims toward
// the lens the camera backs off, like an operator keeping it in frame.
export function vidScale(vw = 960, vh = 540) {
  const { W, H } = S;
  const c = Math.max(W / vw, H / vh);
  let s = Math.min(c * vidZoom(), 1.25 * H / vh);
  if (trk.ok) s = Math.min(s, 0.95 * H / (trk.h * vh), S.ocSide ? 1e9 : 0.92 * W / (trk.w * vw));
  return Math.max(s, 0.55 * c);
}

/** Video frame → 96×54 brightness grid (0..255). */
export function grabGrid(v) {
  lvX.drawImage(v, 0, 0, 96, 54);
  const d = lvX.getImageData(0, 0, 96, 54).data, g = new Uint8Array(96 * 54);
  for (let i = 0; i < d.length; i += 4)
    g[i >> 2] = Math.min(255, Math.max(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114, C.mx * Math.max(d[i], d[i + 1], d[i + 2])));
  return g;
}
function levels(v) {
  try { const g = grabGrid(v); levelsFrom(g); return g; } catch { return null; /* frame not readable: keep levels */ }
}

/** From a brightness grid (from the clip or the cache): black/white points and where the jellyfish is. */
export function levelsFrom(gr) {
  const h = new Uint32Array(256), n = 96 * 54;
  for (let i = 0; i < n; i++) { h[gr[i]]++; lvG[i] = gr[i] / 255; }
  let c = 0, lo = -1, hi = 255;
  for (let k = 0; k < 256; k++) { c += h[k]; if (lo < 0 && c >= n * 0.01) lo = k; if (c >= n * 0.97) { hi = k; break; } }
  const b = Math.min(lo / 255, 0.3), w = Math.max(hi / 255, b + 0.35), a = lv.N++ ? 0.3 : 1;
  lv.B += (b - lv.B) * a; lv.W += (w - lv.W) * a;
  // Track whatever is brighter than the water (bell and tentacles); the centre is the middle of the span holding
  // 3–97% of that light on each axis, so the whole animal is centred (the centroid leans to the bright mouth arms).
  const th = lv.B + 0.2 * (lv.W - lv.B);
  trkX.fill(0); trkY.fill(0);
  let sw = 0;
  for (let j = 0; j < 54; j++) for (let x = 0; x < 96; x++) {
    const e = lvG[j * 96 + x] - th;
    if (e > 0) { trkX[x] += e; trkY[j] += e; sw += e; }
  }
  if (sw > 0.5) {
    const span = (A, n) => {
      let c = 0, lo = -1, hi = n - 1;
      for (let k = 0; k < n; k++) { c += A[k]; if (lo < 0 && c >= sw * 0.03) lo = k; if (c >= sw * 0.97) { hi = k; break; } }
      return [Math.max(lo, 0) / n, (hi + 1) / n];
    };
    const [x0, x1] = span(trkX, 96), [y0, y1] = span(trkY, 54);
    trk.tx = (x0 + x1) / 2; trk.ty = (y0 + y1) / 2; trk.tw = x1 - x0; trk.th = y1 - y0;
    if (!trk.ok) { trk.x = trk.tx; trk.y = trk.ty; trk.w = trk.tw; trk.h = trk.th; trk.ok = true; }
    if (trk.lp) { trk.x += trk.tx - trk.lpx; trk.y += trk.ty - trk.lpy; trk.lp = false; }
  }
}

/** Uploads a new frame, steps the cache and the tracker, and sets the clip uniforms for this draw. */
export function videoUniforms(u) {
  const v = vid.el, ok = !!v && v.readyState >= 2 && v.videoWidth > 0, now = performance.now(), lp = C.loop;
  vid.seen = now;
  if (C.pp && !cch.st && ok) cchInit(v);                   // build the frame cache (once its capture shader is ready)
  const pp = !!C.pp && cch.st >= 0;                       // back-and-forth from cache (else the old-style loop)
  // Old-style loop at the end of the stretch: keep the frame on screen as the frozen layer (swap roles), seek back
  // (plus the overshoot). The first new frame shifts the crop by how far the jellyfish moved, so the new one appears
  // where the old one was; the frozen layer then fades over ~0.8 s.
  if (!pp && ok && lp && vid.cur && !vxf.wait && !v.seeking && v.currentTime >= lp[1]) {
    [tx.frz, tx.cur] = [tx.cur, tx.frz];
    Object.assign(vxf, { on: true, wait: true, t0: now, zF: [fit.v[2], fit.v[3]], zL: null });
    if (trk.ok) Object.assign(trk, { lp: true, lpx: trk.tx, lpy: trk.ty });
    v._lp = true; v.currentTime = lp[0] + Math.min(v.currentTime - lp[1], 1); vfr.fresh = true;
  }
  if (ok && !v.seeking && (!vid.cur || v._nf !== false)) {
    const rv = !!v.requestVideoFrameCallback;
    // New frame: the frame on screen becomes the previous one and the new one goes into the other texture. Without
    // requestVideoFrameCallback (no idea when frames arrive) or right after a seek: no blending.
    if (rv && !vfr.fresh && vid.cur) { [tx.prev, tx.cur] = [tx.cur, tx.prev]; vfr.t = now; } else vfr.t = -1e9;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.cur);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
    gl.activeTexture(gl.TEXTURE0);
    if (rv) v._nf = false;
    vfr.fresh = false; v._shown = true;
    if (!vid.cur) { vid.cur = true; lv.N = 0; lv.T = -1e9; trk.ok = false; vxf.on = vxf.wait = false; }
    if (vxf.wait) { vxf.wait = false; vxf.t0 = now; vxf.zL = null; }
    if (pp && cch.st > 0) cchPut(v, v._mt ?? v.currentTime, false);   // first pass: file this frame in its layer
  }
  if (pp && cch.st > 0 && ok) cchTick(v);
  if (vxf.wait && now - vxf.t0 > 3000) { vxf.wait = false; vxf.t0 = now; vxf.zL = null; trk.lp = false; }   // slow seek (network)
  // From cache: time runs while the scene is visible · the two layers around it and the blend · levels and tracking
  // from the stored grid of the nearest layer.
  let va = [0, 0, 0, 0];
  if (cch.st === 2) {
    const dt = Math.min(0.1, Math.max(0, (now - cch.t) / 1000)); cch.t = now;
    if (!S.introOn && !S.paused && vOcean?.vis) cchStep(dt);
    if (cch.dirty) cchMap();
    const f = clamp((cch.tau - cch.A) * CF, 0, cch.n - 1), l0 = Math.floor(f);
    va = [cch.map[l0], cch.map[Math.min(cch.n - 1, l0 + 1)], f - l0, 1];
    if (now - lv.T > 200) { lv.T = now; const g = cchGrid(cch.map[Math.round(f)]); if (g) levelsFrom(g); }
  } else if (ok && !v.seeking && vid.cur && now - lv.T > 200) {
    lv.T = now;
    const g = levels(v);
    // First pass: this grid also belongs to this frame's layer (levels and tracking when playing from cache).
    if (g && pp && cch.st === 1) { const j = Math.round(((v._mt ?? v.currentTime) - cch.A) * CF); if (j >= 0 && j < cch.n) cch.grid[j] = g; }
  }
  // While seeking (readyState drops) keep the frame already on the texture: never blank the clip mid-way.
  vid.a = vid.cur && (ok || v?._shown) ? Math.min(1, vid.a + (ok ? 0.1 : 0)) : 0;
  const vw = v?.videoWidth || 960, vh = v?.videoHeight || 540, s = vidScale(vw, vh);
  // The crop eases toward the measured centre (~2.5 s), like an operator panning; before any measurement: fx, fy.
  const dt = Math.min(0.25, Math.max(0, (now - trk.t) / 1000)); trk.t = now;
  if (trk.ok) {
    const a = 1 - Math.exp(-dt / 2.5);
    trk.x += (trk.tx - trk.x) * a; trk.y += (trk.ty - trk.y) * a; trk.w += (trk.tw - trk.w) * a; trk.h += (trk.th - trk.h) * a;
  }
  const { W, H } = S;
  // Copy over the left (landscape): the jellyfish at ~2/3 of the width, further right (up to 70%) on narrow landscape
  // screens where the copy takes more room. Scene above the copy (portrait): centred.
  const ax = S.ocSide ? clamp(0.64 + (1400 - W) / 1400 * 0.2, 0.64, 0.7) : 0.5, ay = S.ocSide ? 0.5 : 0.42;
  const fx = trk.ok ? trk.x : C.fx ?? 0.5, fy = trk.ok ? trk.y : C.fy ?? 0.5;
  const ex = vw * s - W, ey = vh * s - H, my = 0.1 * vh * s;
  let ox = fx * vw * s - ax * W, oy = fy * vh * s - ay * H;
  // The clip's edges fade into the dark water, so the crop may overshoot: in landscape a gap on the left (under the
  // copy's shade) or a little on the right (≤ 20%); vertically up to 10%. Portrait keeps both sides covered.
  ox = S.ocSide ? clamp(ox, -0.35 * W, Math.max(ex + 0.2 * W, -0.35 * W)) : clamp(ox, Math.min(0, ex), Math.max(0, ex));
  oy = clamp(oy, Math.min(0, ey) - my, Math.max(0, ey) + my);
  fit.v = [1 / (vw * s), 1 / (vh * s), ox / (vw * s), oy / (vh * s)];
  // The frozen seam frame stays put while waiting for the new frame, then follows the camera.
  let xw = 0;
  if (vxf.on) {
    if (!vxf.zL && !vxf.wait) vxf.zL = [fit.v[2], fit.v[3]];
    fit.f = !vxf.zL ? [fit.v[0], fit.v[1], vxf.zF[0], vxf.zF[1]]
      : [fit.v[0], fit.v[1], vxf.zF[0] + fit.v[2] - vxf.zL[0], vxf.zF[1] + fit.v[3] - vxf.zL[1]];
    xw = vxf.wait ? 1 : 1 - sstep(0, 0.8, (now - vxf.t0) / 1000);
    if (!vxf.wait && xw <= 0) vxf.on = false;
  }
  const bl = vfr.t > 0 ? clamp((now - vfr.t) / 40, 0, 1) : 1;      // 40 ms = one frame at 25 fps
  [[4, tx.cur], [7, tx.prev], [8, tx.frz]].forEach(([k, t]) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform4f(u.uVFit, ...fit.v);
  gl.uniform4f(u.uVFitF, ...fit.f);
  gl.uniform4f(u.uVLv, lv.B, lv.W, C.mx, vid.a);
  gl.uniform4f(u.uVMix, bl, xw, 0, 0);
  gl.uniform4f(u.uVA, va[0], va[1], va[2], va[3]);
}
