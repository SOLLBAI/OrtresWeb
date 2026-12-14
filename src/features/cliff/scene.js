// The footer's cliff scene: a person on a cliff at sunset over a rough sea (real waves, breakers and spray, parallax
// with the mouse, ripples where you touch the water). The look is in cliff.glsl; this file fits the
// image into the footer, keeps the footer text off the person and the sun, and feeds the per-frame uniforms.
import { S, setSun } from '../../state.js';
import { clamp, sstep } from '../../utils/math.js';
import { rtNow } from '../../utils/time.js';
import { vFoot } from '../../services/webgl/views.js';
import { gl, makeTexture } from '../../services/webgl/context.js';
import fgUrl from '../../assets/images/hero_fg.jpg';
import m1Url from '../../assets/images/hero_m1.png';
import m2Url from '../../assets/images/hero_m2.png';
import m3Url from '../../assets/images/hero_m3.png';

/** Source image geometry (px of the 1344×756 image): horizon, focal length, centre, parallax depth and strength. */
export const IMG = { w: 1344, h: 756, hor: 381.5, foc: 1430, cx: 672, pd: 0.107, kp: 112 };

// The image fills the width (with a 24px image margin for parallax); narrow frames keep it at least FOOT_MIN tall and
// shift it toward the person. The text block sits low, folded into the scene: the © line crosses at the person's
// shoulder (FOOT_ROW), so head and hood rise through the rule above it, and the rule breaks where the person stands.
// No text may touch the person (boxes FOOT_MAN: head + hair, hood, body, flying coat, legs; FOOT_PAD apart) or the sun.
// When it would, the person moves down until clear, at most until the head is FOOT_GAP below the whole block.
const FOOT_MIN = 430, FOOT_HEAD = 284, FOOT_ROW = 345, FOOT_GAP = 24, FOOT_PAD = 14, FOOT_CUT = 4;
const FOOT_MAN = [[894, 276, 954, 322], [892, 318, 950, 346], [882, 344, 960, 422], [882, 420, 1004, 480], [894, 476, 952, 536]];

/** Footer layout from the last footSpace(): text bottom, text-to-head gap, text boxes, the rule above the ©. */
const foot = { top: 0, gap: FOOT_GAP, boxes: [], rule: -1e9 };

const footScale = (w) => Math.max(w / (IMG.w - 48), FOOT_MIN / (IMG.h - 48));
/** Left edge of the image in the frame (px): narrow frames lean toward the person. */
function footOX(w, s) {
  const MG = 24, vw = w / s, ax = 930 - 170 * sstep(0.7, 1.6, w / ((IMG.h - 2 * MG) * s));
  return w / 2 - clamp(ax, MG + vw / 2, IMG.w - MG - vw / 2) * s;
}

/** Measures the footer text, picks where the person stands, sizes .fspace and cuts the rule where the head rises. */
export function footSpace() {
  const sp = document.querySelector('.fspace'), fin = document.querySelector('.fin'), fm = fin?.querySelector('.fmeta');
  if (!sp || !fin || !fm) return;
  const V = vFoot.el.getBoundingClientRect(), F = fm.getBoundingClientRect();
  foot.top = fin.getBoundingClientRect().bottom - V.top;
  foot.rule = F.top - V.top;
  const w = Math.max(1, vFoot.el.clientWidth), s = footScale(w), ox = footOX(w, s);
  foot.boxes = [...fin.querySelectorAll('.fword, .ftag, .soc a, .fcol h4, .fcol a, .fmeta > span:not(.fact), .fact > *')]
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
    .map((r) => [r.left - V.left, r.top - V.top, r.right - V.left, r.bottom - V.top]);
  const c = fm.querySelector('span')?.getBoundingClientRect(), cy = c ? (c.top + c.bottom) / 2 - V.top : foot.top;
  const man = (oy) => FOOT_MAN.map(([x0, y0, x1, y1]) => [ox + x0 * s, oy + y0 * s, ox + x1 * s, oy + y1 * s]);
  const blocked = (g) => {                                // with gap g: does text touch the person, or has the sun no room?
    const oy = foot.top + g - FOOT_HEAD * s, P = FOOT_PAD;
    return sunPick(s, ox, oy, w)[1] ||
      man(oy).some(([L, T, R, B]) => foot.boxes.some((t) => L < t[2] + P && R > t[0] - P && T < t[3] + P && B > t[1] - P));
  };
  let g = Math.round(cy - (FOOT_ROW - FOOT_HEAD) * s - foot.top);
  while (g < FOOT_GAP && blocked(g)) g += 2;
  foot.gap = Math.min(g, FOOT_GAP);
  sp.style.height = Math.round(foot.gap + (IMG.h - 24 - FOOT_HEAD) * s) + 'px';   // down to the image bottom
  // The person is the parallax pivot, so the gap in the rule never moves.
  let a = 1e9, b = -1e9;
  man(foot.top + foot.gap - FOOT_HEAD * s).forEach(([L, T, R, B]) => {
    if (T < foot.rule + 1 && B > foot.rule) { a = Math.min(a, L); b = Math.max(b, R); }
  });
  const fl = F.left - V.left;
  if (a < b) {
    fm.style.setProperty('--cut0', Math.round(a - fl - FOOT_CUT) + 'px');
    fm.style.setProperty('--cut1', Math.round(b - fl + FOOT_CUT) + 'px');
  } else { fm.style.removeProperty('--cut0'); fm.style.removeProperty('--cut1'); }
}

/** [scale, x, y] of the image in a w×h frame: the head where footSpace put it, else the image bottom on the frame's. */
export function fitCliff(w, h) {
  const s = footScale(w);
  return [s, footOX(w, s), Math.max(foot.top + foot.gap - FOOT_HEAD * s, h - (IMG.h - 24) * s)];
}

// The setting sun sits ~1/4 of its radius below the horizon. It takes the first free spot along the horizon (clear of
// the footer text), preferring the space in front of the person, who looks left into the light.
const SUN_R = 30, SUN_Y = IMG.hor - 0.5 * 0.88 * SUN_R, SUN_X = [760, 700, 640, 790, 820, 580, 1080];
setSun([SUN_X[0], SUN_Y]);

/** Image at (s, ox, oy) in a frame w wide → [sun x (image px), still blocked: on text, or above the © rule]. */
function sunPick(s, ox, oy, w) {
  const m = SUN_R * s + 16, y = oy + SUN_Y * s;
  const free = (ix) => { const x = ox + ix * s; return !foot.boxes.some((b) => x + m > b[0] && x - m < b[2] && y + m > b[1] && y - m < b[3]); };
  const ix = SUN_X.find((ix) => { const x = ox + ix * s; return x > m && x < w - m && free(ix); }) ?? SUN_X[0];
  return [ix, y - SUN_R * s < foot.rule + 6 || !free(ix)];
}
export function placeSun(v) { const [s, ox, oy] = v.fit; return [sunPick(s, ox, oy, v.w)[0], SUN_Y]; }

// ---- interaction: parallax target and ripples (fed by input.js)
/** Mouse parallax: target (tx, ty) in -1..1, eased toward in (x, y) every frame. */
export const par = { x: 0, y: 0, tx: 0, ty: 0 };
const rips = [], ripArr = new Float32Array(64);
let camNow = [0, 0];

/** A ripple at frame point (x, y): frame → image → sea layer (minus parallax) → sea plane. */
export function addRipple(x, y, strong) {
  const F = vFoot.fit;
  const qx = (x - F[1]) / F[0] - IMG.pd * IMG.kp * camNow[0];
  const qy = (y - F[2]) / F[0] - IMG.pd * IMG.kp * camNow[1];
  if (qy <= IMG.hor + 2) return;
  const z = IMG.foc / (qy - IMG.hor);
  rips.push([(qx - IMG.cx) * z / IMG.foc, z, rtNow(), strong ? 0.05 : 0.014]);
  if (rips.length > 16) rips.shift();
}

/** Uniforms for wave time `ht` and reveal `rv` (0 white → 1 clear; the camera eases back while it clears). */
function cliffUniforms(u, ht, rv) {
  const { W, H, FIT, SUN } = S;
  gl.uniform3f(u.uFit, FIT[0], FIT[1], FIT[2]);
  const z = 1 + 0.07 * Math.pow(1 - rv, 2);
  gl.uniform3f(u.uZoomH, z, 930 * (1 - 1 / z), 420 * (1 - 1 / z));
  gl.uniform3f(u.uSun, SUN[0], SUN[1], SUN_R);
  // Parallax: the mouse plus a slow hand-held drift.
  const dm = 1 / z, dd = 1 / Math.sqrt(z);
  camNow = [par.x * dm + (0.2 * Math.sin(ht * 0.19) + 0.08 * Math.sin(ht * 0.43 + 1)) * dd,
    par.y * 0.6 * dm + 0.1 * Math.sin(ht * 0.15 + 2) * dd];
  gl.uniform2f(u.uCam, camNow[0], camNow[1]);
  gl.uniform1f(u.uT, ht);
  const now = rtNow();
  let n = 0;
  for (const r of rips) if (now - r[2] < 5) { ripArr.set(r, n * 4); n++; }
  gl.uniform4fv(u.uRip, ripArr); gl.uniform1i(u.uRipN, n);
  gl.uniform3f(u.uWhite, 1 - rv, W / 2, H / 2);
  gl.uniform1f(u.uFlat, Math.pow(1 - rv, 4));
  gl.uniform1f(u.uGap, 0.2); gl.uniform1f(u.uGrain, S.paused ? 0 : 0.05); gl.uniform1f(u.uInk, 0);
}

/** The images: clean foreground, then three data masks (see tools/prep_hero.py). Texture unit = index. */
const IMAGES = [fgUrl, m1Url, m2Url, m3Url];

function loadImages() {
  const load = (src) => new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im); im.onerror = () => reject(src); im.src = src;
  });
  Promise.all(IMAGES.map(load)).then((ims) => {
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);   // the masks are data, not colour
    cliffScene.textures = ims.map((im, i) => makeTexture(i, im));
  }).catch((e) => console.error('Could not load the footer images:', e));
}

/** The footer scene (scene shape: src/services/webgl/renderer.js). `t` is the wave clock (s); `o.ht` overrides it. */
export const cliffScene = {
  mode: 1,
  t: 2,
  textures: null,                                          // the images on units 0-3, once loaded
  init() { loadImages(); },
  update(dt, running) {
    par.x += (par.tx - par.x) * 0.06; par.y += (par.ty - par.y) * 0.06;
    if (running) this.t += dt;
  },
  uniforms(u, o) {
    if (!this.textures) return false;                      // images still loading
    this.textures.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    cliffUniforms(u, o.ht ?? this.t, 1);
    return true;
  },
};
