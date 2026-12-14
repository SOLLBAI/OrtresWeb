// Pointer input for both scenes: footer parallax and ripples, and the hero's torch and startled fish.
import { clamp } from '../utils/math.js';
import { S } from '../state.js';
import { vOcean, vFoot } from './webgl/views.js';
import { par, addRipple } from '../features/cliff/scene.js';
import { schPtr, torch, vidUnblock } from '../features/ocean/index.js';

/** Pointer position relative to frame v, and whether it is inside. */
function inView(v, e) {
  const r = v.el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  return [x, y, x >= 0 && y >= 0 && x < r.width && y < r.height];
}

let lastPtr = null;                                        // last pointer (window coords): re-applied on scroll
function pointOcean(e) {
  lastPtr = { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType };
  const [x, y, inside] = inView(vOcean, e);
  schPtr.on = inside; schPtr.x = x; schPtr.y = y;
  torch.on = inside; if (inside) { torch.tx = x; torch.ty = y; }
}
const release = () => { schPtr.on = torch.on = false; };

export function initInput() {
  let lastRipple = 0;
  addEventListener('pointermove', (e) => {
    if (S.introOn) return;
    const [fx, fy, inF] = inView(vFoot, e), now = performance.now();
    if (vFoot.vis) { par.tx = clamp(fx / vFoot.w * 2 - 1, -1, 1); par.ty = clamp(fy / vFoot.h * 2 - 1, -1, 1); }
    if (inF && now - lastRipple > 120 && !e.target.closest?.('.fin')) { lastRipple = now; addRipple(fx, fy, false); }
    pointOcean(e);
  }, { passive: true });
  addEventListener('scroll', () => { if (lastPtr && lastPtr.pointerType === 'mouse' && !S.introOn) pointOcean(lastPtr); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', release);
  addEventListener('pointerdown', (e) => {
    vidUnblock();
    if (S.introOn || e.target.closest?.('a,button,.dl,.fin')) return;
    const [fx, fy, inF] = inView(vFoot, e);
    if (inF) addRipple(fx, fy, true);
    const [ox, oy, inO] = inView(vOcean, e);
    if (inO) { Object.assign(schPtr, { on: true, x: ox, y: oy, k: 1.8 }); Object.assign(torch, { on: true, tx: ox, ty: oy }); }
  });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') release(); });
  addEventListener('pointercancel', release);
}
