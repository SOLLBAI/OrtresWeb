// Frame cache: the jellyfish swims seamlessly, with no visible loop.
//
// First pass: the clip plays forward through the stretch `pp` and every other frame (12.5/s) goes, as luminance,
// into one layer of a texture array on unit 9 (~1.9 screen px per stored pixel: ~736×414 ≈ 57 MB on a desktop,
// ~448×252 ≈ 21 MB on a phone), plus its 96×54 grid for levels, tracking and the school. Near the end of the first
// pass the scene always switches to playing from the cache and the clip stops at the end of the stretch; any layer
// still missing is filled by seeking the clip to exactly that time, unseen because the scene already plays from the
// cache. The first pass itself never seeks.
//
// From then on the scene runs back and forth: toward either end it slows evenly (~0.7 s) to a stop and speeds up the
// other way (~0.7 s), like a jellyfish drifting between strokes. No seek, no fade, no jump: the eye finds no loop.
// Neighbouring layers are blended by time, so it stays smooth at any speed. If the GPU cannot hold the cache at any
// size, the clip falls back to the old-style loop.
import { gl, PCX } from '../../services/webgl/context.js';
import { clamp } from '../../utils/math.js';
import { prog } from '../../services/webgl/programs.js';
import { VS, CAPTURE_FS } from '../../services/webgl/shader.js';
import { JELLY_VIDEO as C } from '../../config.js';
import { tx, vidScale, grabGrid } from './video.js';

/** Layers per second of clip, and the time (s) to slow to a stop at each end. */
export const CF = 12.5;
const TURN = 0.7;

// st: 0 not built · 1 capturing (scene still from the clip) · 2 playing from cache · -1 failed (old-style loop).
// fill: the missing layer being seeked to (-1: none).
export const cch = {
  st: 0, tex: null, fb: null, w: 0, h: 0, n: 0, A: 0, B: 0, left: 0, have: null, err: null, grid: null, map: null,
  dirty: false, tau: 0, vel: 1, acc: 0, t: 0, fill: -1,
};

let placeholder = null;
const cap = { p: null, k: null };

/** A 1×1 placeholder array on unit 9 (the shader always samples one) and the capture program, compiled at load. */
export function initFrameCache() {
  placeholder = gl.createTexture();
  gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D_ARRAY, placeholder);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, 1, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.activeTexture(gl.TEXTURE0);
  cap.p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, CAPTURE_FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(cap.p, s);
  }
  gl.linkProgram(cap.p);
}

/** Allocates the cache, trying smaller sizes if the GPU is short on memory; on failure falls back to looping. */
export function cchInit(v) {
  if (PCX && !gl.getProgramParameter(cap.p, PCX.COMPLETION_STATUS_KHR)) return;   // capture shader not ready: next frame
  cch.st = -1; v.loop = true;
  if (!gl.getProgramParameter(cap.p, gl.LINK_STATUS)) return;
  const [A, B] = C.pp, n = Math.round((B - A) * CF) + 1;
  if (n > gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)) return;
  const w0 = clamp(Math.round(960 * vidScale() / 1.9 / 16) * 16, 384, 768);
  for (const w of [w0, 576, 448, 384].filter((w, k) => !k || w < w0)) {
    const h = Math.round(w * 9 / 16);
    for (let k = 0; k < 8 && gl.getError(); k++);
    const t = gl.createTexture(), fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, w, h, n);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, x);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, 0);
    const good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError();   // out of GPU memory…
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!good) { gl.deleteFramebuffer(fb); gl.deleteTexture(t); gl.bindTexture(gl.TEXTURE_2D_ARRAY, placeholder); }
    gl.activeTexture(gl.TEXTURE0);
    if (!good) continue;
    gl.useProgram(cap.p); gl.uniform1i(gl.getUniformLocation(cap.p, 'uS'), 4); cap.k = gl.getUniformLocation(cap.p, 'uK');
    gl.useProgram(prog.P.p);
    Object.assign(cch, {
      st: 1, tex: t, fb, w, h, n, A, B, left: n, have: new Uint8Array(n), err: new Float32Array(n).fill(1),
      grid: new Array(n), map: new Int16Array(n), fill: -1,
    });
    v.loop = false; v._nf = true;                          // capture the frame already there (start of the stretch) now
    return;
  }
}

/** Draws the frame on unit 4 into layer j, then restores framebuffer, viewport and program. */
function cchDraw(j) {
  const vp = gl.getParameter(gl.VIEWPORT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, cch.fb);
  gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, cch.tex, 0, j);
  gl.viewport(0, 0, cch.w, cch.h);
  gl.useProgram(cap.p); gl.uniform3f(cap.k, 1 / cch.w, 1 / cch.h, C.mx);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(vp[0], vp[1], vp[2], vp[3]); gl.useProgram(prog.P.p);
}

/** Files the frame on unit 4 (media time mt) into the nearest layer, if it is closer in time than what is there. */
export function cchPut(v, mt, withGrid) {
  const f = (mt - cch.A) * CF, j = Math.round(f), e = Math.abs(f - j) / CF;
  if (j < 0 || j >= cch.n || e >= cch.err[j] - 1e-4) return;
  if (withGrid) try { cch.grid[j] = grabGrid(v); } catch { /* frame not readable: this layer has no grid */ }
  cchDraw(j);
  cch.err[j] = e; cch.dirty = true;
  if (e < 0.045 && !cch.have[j]) { cch.have[j] = 1; cch.left--; }
}

// Every draw (new frame or not): near the end of the first pass switch to the cache even if layers are missing
// (a slow machine drops frames): a missing layer borrows its neighbour until filled. The clip runs to the end of the
// stretch, stops, and seeks to fill the gaps.
export function cchTick(v) {
  const mt = Math.max(v._mt ?? 0, v.currentTime);
  if (cch.st === 1 && mt >= cch.B - TURN / 2) {
    // Speed that brings it to rest exactly at B (usually ≈ 1: the switch happens just past B − TURN/2).
    const tau = clamp(mt, cch.A, cch.B), vel = Math.min(1, Math.sqrt(2 * (cch.B - tau) / TURN));
    Object.assign(cch, { st: 2, tau, vel, acc: 0, t: performance.now() });
  }
  if (cch.st === 2 && cch.fill < 0 && !v._done && !v.seeking && mt > cch.B + 0.1) cchNext(v);
}

// Next missing layer: seek straight to its time and capture when the seek lands (no waiting for a draw, even in a
// hidden tab). Layers on the side the scene is heading to come first. None left → the clip rests for good.
function cchNext(v) {
  const n = cch.n, at = clamp(Math.round((cch.tau - cch.A) * CF), 0, n - 1), d = cch.vel < 0 ? -1 : 1;
  let j = -1;
  for (let k = at; j < 0 && k >= 0 && k < n; k += d) if (!cch.have[k]) j = k;
  for (let k = at; j < 0 && k >= 0 && k < n; k -= d) if (!cch.have[k]) j = k;
  cch.fill = j;
  if (!v.paused) v.pause();
  if (j < 0) v._done = true; else v.currentTime = cch.A + j / CF + 0.004;
}

/** The fill seek landed: capture that frame. */
export function cchFilled(v) {
  const j = cch.fill;
  if (v.readyState >= 2) try {
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.cur);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
    gl.activeTexture(gl.TEXTURE0);
    cchPut(v, v.currentTime, true); v._nf = false;
  } catch { gl.activeTexture(gl.TEXTURE0); }
  if (!cch.have[j]) { cch.have[j] = 1; cch.left--; }      // could not capture (rare): the neighbour stands in
  cchNext(v);
}

/** The 96×54 grid of layer j, or of the nearest layer that has one (grids come 5/s: about one per 2.5 layers). */
export function cchGrid(j) {
  for (let k = 0; k < cch.n; k++) { const g = cch.grid[j + k] || cch.grid[j - k]; if (g) return g; }
  return null;
}

/** Layers without a frame point at the nearest layer that has one. */
export function cchMap() {
  cch.dirty = false;
  const n = cch.n, m = cch.map;
  let a = -1;
  for (let j = 0; j < n; j++) { if (cch.err[j] < 1) a = j; m[j] = a; }
  let b = -1;
  for (let j = n - 1; j >= 0; j--) { if (cch.err[j] < 1) b = j; m[j] = m[j] < 0 ? Math.max(b, 0) : b < 0 || j - m[j] <= b - j ? m[j] : b; }
}

/** Advances time in the stretch: speed ±1, turning evenly over 2 × TURN s, at rest exactly at either end. */
export function cchStep(dt) {
  const h = TURN / 2;
  if (!cch.acc && cch.vel >= 0 && cch.tau >= cch.B - h) cch.acc = -1;
  if (!cch.acc && cch.vel <= 0 && cch.tau <= cch.A + h) cch.acc = 1;
  const v0 = cch.vel;
  if (cch.acc) { cch.vel = clamp(v0 + cch.acc * dt / TURN, -1, 1); if (cch.vel === cch.acc) cch.acc = 0; }
  cch.tau = clamp(cch.tau + (v0 + cch.vel) / 2 * dt, cch.A, cch.B);
}
