// The frames WebGL draws into: the whole screen during the intro (SCR), and on the page the jellyfish hero (vOcean)
// and the cliff footer (vFoot). Page frames are drawn into the bottom-left of the hidden #c and copied at once into
// their own 2D canvas, so they scroll with the page without lagging a frame. Frames out of view are not drawn.
import { $, clamp } from './util.js';
import { S } from './state.js';
import { gl, cv } from './gl/context.js';
import { prog } from './gl/programs.js';
import { footSpace, fitCliff, placeSun } from './scenes/cliff.js';

export const SCR = { w: 1, h: 1, pw: 1, ph: 1, dpr: 1, cell: 5, fit: [1, 0, 0], sun: null };

function makeView(id, kind) {
  const el = $(id), c = el.querySelector('.vc'), g = el.querySelector('.vg');
  return {
    id, el, kind, c, x: c.getContext('2d', { alpha: false }), g, gx: g ? g.getContext('2d') : null,
    w: 0, h: 0, pw: 0, ph: 0, dpr: 1, cell: 5, fit: [1, 0, 0], sun: null, vis: false, shown: false,
  };
}
export const vOcean = makeView('vOcean', 'ocean');
export const vFoot = makeView('vFoot', 'cliff');
export const VIEWS = [vOcean, vFoot];

/** The blurred copy of the intro that glows over it (screen blend). Quarter resolution. */
export const glow = { c: $('glow') };
glow.x = glow.c.getContext('2d');

/** Dot cell size follows the screen width; every frame uses the same one. */
const cellFor = () => clamp(innerWidth / 340, 4, 6);
/** Device pixel ratio capped at 1.5 and at `cap` pixels in total (the shader is heavy). */
function dprFor(w, h, cap) {
  let d = Math.min(devicePixelRatio || 1, 1.5);
  if (w * h * d * d > cap) d = Math.sqrt(cap / (w * h));
  return d;
}

function sizeView(v) {
  const w = Math.max(1, v.el.clientWidth), h = Math.max(1, v.el.clientHeight);
  v.w = w; v.h = h; v.dpr = dprFor(w, h, v === vFoot ? 1.7e6 : 2.2e6);    // the footer is tall and heavy: fewer pixels
  v.pw = Math.round(w * v.dpr); v.ph = Math.round(h * v.dpr);
  if (v.c.width !== v.pw || v.c.height !== v.ph) { v.c.width = v.pw; v.c.height = v.ph; }
  if (v.g) { v.g.width = Math.ceil(w / 4); v.g.height = Math.ceil(h / 4); }
  v.cell = cellFor();
  if (v === vOcean) S.ocSide = getComputedStyle(v.el).position === 'absolute';
  if (v.kind === 'cliff') { v.fit = fitCliff(w, h); v.sun = placeSun(v); }
}

/** #c is the whole screen during the intro (visible); on the page, just big enough for the largest frame (hidden). */
export function sizeCv() {
  const w = S.introOn ? SCR.pw : Math.max(1, ...VIEWS.map((v) => v.pw));
  const h = S.introOn ? SCR.ph : Math.max(1, ...VIEWS.map((v) => v.ph));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}

export function resize() {
  SCR.w = innerWidth; SCR.h = innerHeight; SCR.dpr = dprFor(SCR.w, SCR.h, 2.6e6); SCR.cell = cellFor();
  SCR.pw = Math.round(SCR.w * SCR.dpr); SCR.ph = Math.round(SCR.h * SCR.dpr);
  glow.c.width = Math.ceil(SCR.w / 4); glow.c.height = Math.ceil(SCR.h / 4);
  footSpace();
  VIEWS.forEach(sizeView);
  sizeCv();
}

export function watchViews() {
  let queued = 0;
  const queueResize = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(resize); };
  addEventListener('resize', queueResize);
  const ro = new ResizeObserver(queueResize);
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = VIEWS.find((v) => v.el === e.target);
    if (v) v.vis = e.isIntersecting;
  }), { rootMargin: '60px 0px' });
  VIEWS.forEach((v) => { ro.observe(v.el); io.observe(v.el); });
}

/** Makes `v` the frame of the next draw: shared size state, viewport and the size uniforms. */
export function useView(v) {
  S.W = v.w; S.H = v.h; S.DPR = v.dpr; S.CELL = v.cell; S.FIT = v.fit;
  if (v.sun) S.SUN = v.sun;
  gl.viewport(0, 0, v.pw, v.ph);
  const u = prog.u;
  gl.uniform2f(u.uRes, S.W, S.H); gl.uniform1f(u.uDpr, S.DPR); gl.uniform1f(u.uCell, S.CELL);
}

/** Copies what was just drawn for `v` into its canvases; the frame fades in after its first draw. */
export function present(v) {
  const y = cv.height - v.ph;
  v.x.drawImage(cv, 0, y, v.pw, v.ph, 0, 0, v.pw, v.ph);
  if (v.gx) { v.gx.globalCompositeOperation = 'copy'; v.gx.drawImage(cv, 0, y, v.pw, v.ph, 0, 0, v.g.width, v.g.height); }
  if (!v.shown) { v.shown = true; v.el.classList.add('on'); }
}
