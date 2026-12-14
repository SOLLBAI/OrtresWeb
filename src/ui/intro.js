// The page side of the intro: hide the page while it plays, then fade the white flash into the page.
import { $ } from '../util.js';
import { S } from '../state.js';

const root = document.documentElement;
const flash = $('flash');

let typing = false;
/** Shows the intro (on) or the page. `instant` skips the white flash. */
export function introDom(on, instant = false) {
  root.classList.toggle('intro', on);
  flash.classList.remove('on');
  if (on) { scrollTo({ top: 0, behavior: 'instant' }); return; }
  if (!instant) { void flash.offsetWidth; flash.classList.add('on'); }   // restart the fade from the intro's white
  if (!typing) { typing = true; typeHeadline(); }
}

/** No WebGL2 (or it broke): show the static page. */
export function noGL() {
  root.classList.add('nogl');
  S.introOn = false;
  introDom(false, true);
}

/** "Waiting for the intro shader" note. */
export const setWaiting = (on) => root.classList.toggle('wait', on);

// The headline's second line types itself: hold a phrase, delete it, type the next, repeat.
const PHRASES = ['every coding agent.', 'Claude Code.', 'Codex.', 'Cursor.', 'OpenCode.'].map((s) => [...s.normalize('NFC')]);
function typeHeadline() {
  const el = $('tw');
  let i = 0, n = PHRASES[0].length, deleting = true;
  const step = () => {
    const s = PHRASES[i];
    if (deleting) {
      el.textContent = s.slice(0, --n).join('');
      if (n > 0) return setTimeout(step, 28);
      deleting = false; i = (i + 1) % PHRASES.length;
      return setTimeout(step, 380);
    }
    el.textContent = s.slice(0, ++n).join('');
    if (n < s.length) return setTimeout(step, 55 + 45 * Math.random());
    deleting = true; setTimeout(step, 2800);
  };
  setTimeout(step, 3400);
}
