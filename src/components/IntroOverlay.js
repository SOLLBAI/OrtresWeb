// The intro's layer over the page: the full-screen canvas, its glow, the white flash, SKIP and "Preparing". While the
// intro plays the page is hidden; after it the white flash fades into the page.
import { $ } from '../utils/dom.js';
import { setIntroOn } from '../state.js';
import { startTyping } from './Hero.js';

export const IntroOverlay = () => `<canvas id="c" aria-hidden="true"></canvas>
<canvas id="glow" aria-hidden="true"></canvas>
<div id="flash" aria-hidden="true"></div>
<button class="skip" id="skip" type="button">SKIP</button>
<div class="prep" role="status" aria-live="polite"><span class="prep-spin" aria-hidden="true"></span><span class="prep-txt">Preparing</span></div>`;

const root = () => document.documentElement;

/** Shows the intro (on) or the page. `instant` skips the white flash. */
export function introDom(on, instant = false) {
  const flash = $('flash');
  root().classList.toggle('intro', on);
  flash.classList.remove('on');
  if (on) { scrollTo({ top: 0, behavior: 'instant' }); return; }
  root().classList.remove('wait');
  if (!instant) { void flash.offsetWidth; flash.classList.add('on'); }   // restart the fade from the intro's white
  startTyping();
}

/** No WebGL2 (or it broke): show the static page. */
export function noGL() {
  root().classList.add('nogl');
  setIntroOn(false);
  introDom(false, true);
}

/** "Waiting for the intro shader" note. */
export const setWaiting = (on) => root().classList.toggle('wait', on);
