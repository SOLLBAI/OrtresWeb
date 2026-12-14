// Between the intro and the page: the end of the intro, SKIP or Esc reveal the page; "Replay intro" plays it again.
import { S, setIntroOn } from '../../state.js';
import { rtNow } from '../../utils/time.js';
import { sizeCv } from '../../services/webgl/views.js';
import { oceanScene } from '../ocean/index.js';
import { introDom, setWaiting } from '../../components/IntroOverlay.js';
import { setPaused } from '../../components/LiveButton.js';

/** When the intro started (ms, rAF clock). The loop holds it at "now" until the intro shader is ready. */
export const introClock = { start: performance.now() };

let waiting = false;
/** "Preparing" while the intro shader compiles. */
export function showWaiting(on) {
  if (on !== waiting) { waiting = on; setWaiting(on); }
}

/** The white fades off the page, foam continues it over the hero, the school restarts. `instant`: no flash, no foam. */
export function endIntro(instant = false) {
  if (!S.introOn) return;
  setIntroOn(false); showWaiting(false);
  introDom(false, instant);
  sizeCv();
  oceanScene.reveal(instant ? -1e9 : rtNow());
}

/** ↺ Watch the intro again (footer). */
export function playIntro() {
  if (S.introOn) return;
  setIntroOn(true); introDom(true); sizeCv();
  introClock.start = performance.now();
  setPaused(false);
}
