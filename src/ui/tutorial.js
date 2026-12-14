// The tutorial: a muted preview on the screen the leaves build in shot 04, and a full player (a <dialog>)
// that every "Tutorial" button opens.
import { TUTORIAL_VIDEO } from '../config.js';
import { band } from '../engine/math.js';
import { $, $$ } from './dom.js';

// The setup hint and the local file preview are for the site owner: shown only while the page runs on
// this computer, never to visitors of the published site.
const OWNER_VIEW = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(location.hostname);

export function createTutorial(app, { world, scroll, input, motion }) {
  const tv = $('#tv'), tvVideo = $('#tv-video');
  const lb = $('#lb'), lbVideo = $('#lb-video'), lbFile = $('#lb-file'), lbBig = $('#lb-big');
  const metas = $$('[data-vid-meta]');
  const EMPTY_TEXT = lbBig.textContent;
  let src = '', objectUrl = null;

  const setMeta = (t) => metas.forEach((el) => { el.textContent = t; });
  function setSource(url) {
    src = url;
    tvVideo.src = url;
    lbVideo.src = url;
    document.body.classList.toggle('has-video', !!url);
    lbBig.textContent = EMPTY_TEXT;
    setMeta(url ? 'Loading the video' : 'Video not added yet');
  }
  lbVideo.addEventListener('loadedmetadata', () => {
    const d = lbVideo.duration;
    if (Number.isFinite(d)) setMeta(`Length ${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`);
  });
  lbVideo.addEventListener('error', () => {
    if (!src) return;
    src = '';
    document.body.classList.remove('has-video');
    lbBig.textContent = 'The video could not be loaded.';
    setMeta('The video could not be loaded');
  });
  if (TUTORIAL_VIDEO) setSource(TUTORIAL_VIDEO);

  $$('.lb__dev, .lb__file').forEach((el) => { el.hidden = !OWNER_VIEW; });
  lbFile.addEventListener('change', () => {
    const f = lbFile.files?.[0];
    if (!f) return;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(f);
    setSource(objectUrl);
    lbVideo.play().catch(() => {});
  });

  function open() {
    if (lb.open) return;
    input.cancel();
    scroll.pause();
    lb.showModal();
    if (src) {
      if (!tvVideo.paused) tvVideo.pause();
      // the screen in the leaves is a muted preview loop: the player starts from the beginning, or
      // resumes where the visitor left it last time
      if (lbVideo.ended) lbVideo.currentTime = 0;
      lbVideo.muted = false;
      lbVideo.play().catch(() => {});
    }
  }
  lb.addEventListener('close', () => { lbVideo.pause(); scroll.resume(); });
  $('#lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  $$('[data-tutorial]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); open(); }));
  tv.addEventListener('click', open);
  motion.onChange((full) => { if (!full && !tvVideo.paused) tvVideo.pause(); });

  /** The screen rides the frame of leaves; the preview plays only in full motion. */
  function update() {
    const o = band(app.F, 3.3, 3.9, 0.04);
    if (o > 0.003) {
      const r = world.frameRect();
      if (r.ok) {
        const inset = r.w * 0.014;
        tv.style.left = `${(r.x + inset).toFixed(1)}px`;
        tv.style.top = `${(r.y + inset).toFixed(1)}px`;
        tv.style.width = `${(r.w - inset * 2).toFixed(1)}px`;
        tv.style.height = `${(r.h - inset * 2).toFixed(1)}px`;
      }
      tv.style.opacity = (r.ok ? o : 0).toFixed(3);
      tv.style.visibility = 'visible';
    } else tv.style.visibility = 'hidden';
    tv.classList.toggle('is-on', o > 0.5);
    if (src) {
      const want = app.full && o > 0.3 && !lb.open;
      if (want && tvVideo.paused) tvVideo.play().catch(() => {});
      else if (!want && !tvVideo.paused) tvVideo.pause();
    }
  }

  return {
    open,
    setSource,
    update,
    get isOpen() { return lb.open; },
    /** For the HUD: 'none' | 'ready' | 'playing'. */
    get state() { return !src ? 'none' : lb.open || !tvVideo.paused ? 'playing' : 'ready'; },
  };
}
