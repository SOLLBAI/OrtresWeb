// Shot 03, Grain: pick a ring of the cut, from the list or in the wood. It lights up and a label pinned
// into it says what that layer does with the example goal.
import { LAYERS } from '../content.js';
import { PAL } from '../film/palette.js';
import { band, damp, pad2 } from '../engine/math.js';
import { $, $$, announce } from './dom.js';

const PHONE = 760;

export function createRings(app, { world, copy, card }) {
  const buttons = $$('.rings button');
  buttons.forEach((b, l) => b.style.setProperty('--c', PAL.layerCss[l]));
  const tag = $('#ringtag'), line = $('#ringtag-line'), box = $('#ringtag-box');
  const name = $('#ringtag-name'), text = $('#ringtag-text');
  const header = $('.hdr');
  let headerH = header.offsetHeight;
  let shownK = -1, o = 0, size = null;
  const anchor = {};

  function pick(l) {
    world.selectRing(l);
    announce(`${LAYERS[l]}. ${buttons[l].dataset.ex}`);
  }
  buttons.forEach((b, l) => b.addEventListener('click', () => pick(l)));

  /** A tap on the film during Grain picks the ring under it. */
  function tap(ndc) {
    const k = world.pickRing(ndc);
    if (k >= 0) pick(k);
  }

  function update(dt) {
    const w = innerWidth;
    const ring = world.ring;
    // the list follows the cut: the lit ring, the rings the pulse has passed, the one under the pointer
    for (let i = 0; i < buttons.length; i++) {
      const on = ring.active === i;
      buttons[i].classList.toggle('is-lit', ring.active > i);
      buttons[i].classList.toggle('is-hover', ring.hover === i);
      buttons[i].classList.toggle('is-on', on);
      buttons[i].setAttribute('aria-pressed', String(on));
    }
    // the label waits for the pulse to arrive, then fades in above the cut
    if (ring.active !== shownK) {
      shownK = ring.active;
      o = 0;
      if (shownK >= 0) {
        name.textContent = `${pad2(shownK + 1)} · ${LAYERS[shownK]}`;
        text.textContent = buttons[shownK].dataset.ex;
        size = null;
      }
    }
    const want = shownK >= 0 && ring.arrived ? band(app.F, 2.2, 2.84, 0.05) * (1 - card.shown()) : 0;
    o += (want - o) * damp(9, dt);
    const ra = o > 0.004 ? world.ringAnchor(shownK, anchor) : null;
    if (ra && ra.ok) {
      if (!size) size = [box.offsetWidth, box.offsetHeight];
      // above the face, but never up under the header (when the face fills the height the label sits over
      // its top edge, on its own dark backing, and the line still runs down to the ring)
      const by = Math.max(headerH + 10, ra.top - 26 - size[1]);
      const top = by + size[1] + 8;
      const lo = w > PHONE ? copy.free.l : 12, hi = w > PHONE ? copy.free.r : w - 12;
      const bx = Math.max(lo, Math.min(ra.x - size[0] / 2, hi - size[0]));
      line.style.transform = `translate3d(${ra.x.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      line.style.height = `${Math.max(0, ra.y - top).toFixed(1)}px`;
      box.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
      tag.style.opacity = o.toFixed(3);
      tag.style.visibility = 'visible';
    } else if (tag.style.visibility !== 'hidden') tag.style.visibility = 'hidden';
  }

  return {
    tap,
    update,
    resize() { headerH = header.offsetHeight; },
  };
}
