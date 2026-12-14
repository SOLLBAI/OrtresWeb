// Native scroll ↔ film position F (0..5). Each shot owns a stretch of the page (SHOTS[i].length vh);
// F = shot index + progress through it. Lenis smooths the wheel in full motion.
import Lenis from 'lenis';
import { SHOTS } from '../content.js';
import { clamp, ease } from '../engine/math.js';
import { $ } from './dom.js';

const LAST = SHOTS.length - 1;
const TOTAL = SHOTS.reduce((sum, s) => sum + s.length, 0);

export function createScroll(app) {
  const track = $('#track');
  track.style.height = `${TOTAL}vh`;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const trackEnd = () => Math.max(1, track.offsetHeight - innerHeight);
  let lenis = null;

  /** Film position at scroll offset y. */
  function filmAt(y) {
    let w = clamp(y / trackEnd()) * TOTAL;
    for (let i = 0; i <= LAST; i++) {
      if (w < SHOTS[i].length || i === LAST) return Math.min(SHOTS.length, i + w / SHOTS[i].length);
      w -= SHOTS[i].length;
    }
    return SHOTS.length;
  }

  /** Scroll offset of film position f. */
  function scrollFor(f) {
    const ch = Math.min(LAST, Math.floor(f));
    let w = 0;
    for (let i = 0; i < ch; i++) w += SHOTS[i].length;
    w += (f - ch) * SHOTS[ch].length;
    return Math.min(maxScroll(), (w / TOTAL) * trackEnd());
  }

  /** Fly to film position f: a timed glide in full motion, a jump in calm mode. */
  function goTo(f) {
    const y = scrollFor(f);
    if (!lenis) { scrollTo(0, y); app.navUntil = app.clock + 0.3; return; }
    if (!app.full) { lenis.scrollTo(y, { immediate: true, force: true }); app.navUntil = app.clock + 0.3; return; }
    const duration = Math.min(1.1 + (Math.abs(y - lenis.scroll) / innerHeight) * 0.1, 3.2);
    app.navUntil = app.clock + duration + 0.25;
    lenis.scrollTo(y, { duration, easing: ease.io, force: true });
  }

  function setSmooth(on) {
    if (!lenis) return;
    lenis.options.smoothWheel = on;
    lenis.options.respectReducedMotion = !on;
  }

  return {
    filmAt,
    goTo,
    setSmooth,
    trackEnd,
    start() {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.4, smoothWheel: app.full, autoRaf: false });
      setSmooth(app.full);
    },
    raf: (now) => lenis?.raf(now),
    pause: () => lenis?.stop(),
    resume: () => lenis?.start(),
    resize: () => lenis?.resize(),
  };
}
