// Chapter navigation: links with data-f fly to that film position; the rail marks the current shot and a
// title card plays on each new shot. From the keyboard, a link lands where that shot's text shows and
// moves focus to its heading once the camera arrives, so the next Tab continues inside the shot.
import { SHOTS } from '../content.js';
import { LAND_T } from '../film/constants.js';
import { $$ } from './dom.js';

export function createChapters(app, { scroll, copy, card }) {
  const railButtons = $$('.rail button');
  let shot = 0;
  let pendingFocus = null;
  railButtons[0].setAttribute('aria-current', 'true');

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-f]');
    if (!link) return;
    e.preventDefault();
    let f = +link.dataset.f;
    if (e.detail === 0) { // keyboard
      const c = copy.byShot(Math.min(SHOTS.length - 1, Math.floor(f)));
      if (c && (f < c.ch + c.a || f > c.ch + c.b)) f = c.ch + Math.min(c.b, c.a + 0.08);
      if (c) pendingFocus = { c, el: c.el.querySelector('.title'), until: app.clock + 6 };
    }
    scroll.goTo(f);
  });

  /** Returns the current shot index. */
  function update() {
    if (pendingFocus) {
      if (app.clock > app.navUntil && pendingFocus.c.o > 0.5) { pendingFocus.el.focus({ preventScroll: true }); pendingFocus = null; }
      else if (app.clock > pendingFocus.until) pendingFocus = null;
    }
    let s = 0;
    for (let i = 0; i < SHOTS.length; i++) if (app.F >= SHOTS[i].cardAt) s = i;
    if (s !== shot) {
      shot = s;
      railButtons.forEach((b, i) => (i === s ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      // not during the opening, and not while the rail is flying the camera across several shots
      if (app.tIntro > LAND_T + 1 && s > 0 && app.clock > app.navUntil) card.play(s);
    }
    return shot;
  }

  return { update };
}
