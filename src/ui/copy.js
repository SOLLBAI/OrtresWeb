// The copy layer: one block of text per shot, faded in and out along the film, a scrim behind it, the
// "Scroll to grow" hint, and the free band beside the copy where the film keeps its subject.
import { LAND_T } from '../film/constants.js';
import { band, clamp, smooth } from '../engine/math.js';
import { $, $$ } from './dom.js';

const PHONE = 760; // px: below this the copy docks at the bottom of the screen

export function createCopy(app, scroll) {
  const blocks = $$('.copy').map((el) => ({ el, ch: +el.dataset.ch, a: +el.dataset.a, b: +el.dataset.b, o: -1 }));
  const byShot = (ch) => blocks.find((c) => c.ch === ch);
  const scrim = $('#scrim');
  const hint = $('#hint');
  let scrimO = -1;
  /** The screen band right of the Flow copy and left of the chapter rail (CSS px). */
  const free = { l: 0, r: innerWidth };

  function measure() {
    const wide = innerWidth > PHONE;
    const flow = byShot(1).el.getBoundingClientRect();
    const rail = $('.rail').getBoundingClientRect();
    free.l = wide ? flow.right + 18 : 12;
    free.r = wide ? rail.left - 14 : innerWidth - 12;
    // on phones the copy docks at the bottom: the scroll hint sits just above the Seed copy
    const seed = byShot(0).el.getBoundingClientRect();
    hint.style.bottom = wide ? '' : `${Math.round(innerHeight - seed.top + 12)}px`;
  }
  measure();
  document.fonts?.ready.then(measure);

  /** Returns how much copy is showing (0..1), which the title card and the scrim follow. */
  function update() {
    const intro = app.full ? smooth(LAND_T + 0.25, LAND_T + 1.3, app.tIntro) : smooth(0.2, 0.9, app.tIntro);
    // on phones the last block docks at the bottom: let it give way to the credits
    const pastEnd = innerWidth <= PHONE ? clamp((scrollY - scroll.trackEnd()) / (innerHeight * 0.25)) : 0;
    let shown = 0;
    for (const c of blocks) {
      let o = band(app.F, c.ch + c.a, c.ch + c.b, 0.05);
      if (c.ch === 0) o *= intro;
      if (c.ch === 4) o *= 1 - pastEnd;
      shown = Math.max(shown, o);
      if (Math.abs(o - c.o) < 0.002) continue;
      c.o = o;
      c.el.style.opacity = o.toFixed(3);
      c.el.style.setProperty('--dy', `${((1 - o) * (app.full ? 18 : 0)).toFixed(1)}px`);
      c.el.style.visibility = o > 0.004 ? 'visible' : 'hidden';
      c.el.classList.toggle('is-on', o > 0.5);
    }
    if (Math.abs(shown - scrimO) > 0.002) { scrimO = shown; scrim.style.opacity = shown.toFixed(3); }
    hint.classList.toggle('is-on', app.F < 0.04 && app.tIntro > (app.full ? LAND_T + 1.6 : 1.2));
    return shown;
  }

  return { blocks, byShot, free, measure, update };
}
