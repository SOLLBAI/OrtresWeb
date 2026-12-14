// Ortres landing page. One WebGL2 context draws three things as halftone dots:
//   intro   a water drop falls, splashes and floods the screen white, then the page shows (scenes/intro.js)
//   hero    a glowing jellyfish (streamed clip) with a school of fish and a pointer torch (scenes/ocean/)
//   footer  a person on a cliff at sunset over a rough sea (scenes/cliff.js)
// The DOM page (copy, download, links) sits on top; see docs/structure.md.
import '@fontsource/inter-tight/300.css';
import '@fontsource/inter-tight/400.css';
import '@fontsource/inter-tight/500.css';
import '@fontsource/inter-tight/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/index.css';

import { $, rtNow } from './util.js';
import { S } from './state.js';
import { gl, cv } from './gl/context.js';
import { startPrograms, progReady, pollPrograms, useProg, prog } from './gl/programs.js';
import { initTextures, cliffTex, bindCliffTextures } from './gl/textures.js';
import { SCR, VIEWS, vOcean, glow, resize, sizeCv, watchViews, useView, present } from './views.js';
import { T, introUniforms } from './scenes/intro.js';
import { par, cliffUniforms } from './scenes/cliff.js';
import { initVideo, initVideoTextures, initFrameCache, vidSync, resetSchool, oceanUniforms } from './scenes/ocean/index.js';
import { introDom, noGL, setWaiting } from './ui/intro.js';
import { initDownload } from './ui/download.js';
import { initInput } from './input.js';
import { initDebug } from './debug.js';

const liveB = $('live');

/** ■ LIVE: pause or resume every motion on the page (jellyfish, fish, waves). */
function setPaused(v) {
  S.paused = v;
  liveB.classList.toggle('off', v);
  liveB.lastElementChild.textContent = v ? 'PAUSED' : 'LIVE';
  liveB.setAttribute('aria-label', v ? 'Phát chuyển động' : 'Tạm dừng chuyển động');
  if (S.glReady) vidSync();
}

// Clocks (s): the school, the waves, and when the page was revealed (drives the foam that tears open over the hero).
const clock = { start: performance.now(), last: performance.now(), school: 0, waves: 2, reveal: -1e9 };

/**
 * Sets up the program and uniforms for one draw of view `v`. `o` overrides the clocks for debugging:
 * t intro · ht waves · st school · rt page clock · ba seconds since reveal · sty / split draw style and compare bar.
 */
function setupView(v, o = {}) {
  if (!useProg(v === SCR ? 0 : v === vOcean ? 2 : 1)) return false;   // still compiling
  useView(v);
  const u = prog.u;
  gl.uniform1f(u.uRT, o.rt ?? rtNow());
  let sty = 0, split = 1e9;
  if (v === SCR) introUniforms(u, o.t ?? 0);
  else if (v === vOcean) {
    oceanUniforms(u, o.st ?? clock.school);
    // On reveal: white foam (continuing the intro's white) holds ~0.5 s, then tears open in patches.
    const ba = o.ba ?? rtNow() - clock.reveal;
    if (ba >= 0 && ba < 3) { const fw = ba < 0.55 ? 1 : Math.exp(-(ba - 0.55) / 0.3); gl.uniform4f(u.uBub, ba, 1, fw, fw); }
    sty = o.sty ?? 0;                                        // other draw styles and the compare bar: debug only
    const k = o.split ?? 1; split = k > 0.999 ? 1e9 : k * S.W;
  } else {
    if (!cliffTex.list) return false;
    bindCliffTextures();
    cliffUniforms(u, o.ht ?? clock.waves, 1);
  }
  gl.uniform1i(u.uSty, sty); gl.uniform1f(u.uSplit, split);
  return true;
}

let waiting = false;
function frame(ms) {
  const dt = Math.min(0.05, (ms - clock.last) / 1000); clock.last = ms;
  par.x += (par.tx - par.x) * 0.06; par.y += (par.ty - par.y) * 0.06;
  pollPrograms();
  if (S.introOn) {
    const ready = progReady(0);
    if (waiting === ready) { waiting = !ready; setWaiting(waiting); }   // "Đang chuẩn bị" while the shader compiles
    if (!ready) clock.start = ms;                          // the intro clock starts once its shader is ready
    const t = (ms - clock.start) / 1000;
    if (ready && setupView(SCR, { t })) {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      glow.x.globalCompositeOperation = 'copy';
      glow.x.drawImage(cv, 0, 0, glow.c.width, glow.c.height);
      if (t >= T.white) endIntro();                        // fully white: on to the page
    }
  } else {
    if (!S.paused) { clock.school += dt; clock.waves += dt; }
    for (const v of VIEWS) if (v.vis && v.pw > 1 && setupView(v)) { gl.drawArrays(gl.TRIANGLES, 0, 3); present(v); }
  }
  vidSync();
  requestAnimationFrame(frame);
}

/** Intro over (or SKIP / Esc): the white fades off the page, foam continues it over the hero, the school restarts. */
function endIntro(instant = false) {
  if (!S.introOn) return;
  S.introOn = false; waiting = false; setWaiting(false);
  introDom(false, instant);
  sizeCv();
  clock.reveal = instant ? -1e9 : rtNow();
  resetSchool(); clock.school = 0;
}

/** ↺ Watch the intro again (footer). */
function playIntro() {
  if (S.introOn) return;
  S.introOn = true; introDom(true); sizeCv();
  clock.start = clock.last = performance.now(); setPaused(false);
}

function boot() {
  initDownload();
  liveB.addEventListener('click', () => setPaused(!S.paused));
  $('skip').addEventListener('click', () => (S.glReady ? endIntro() : introDom(false)));
  $('replay').addEventListener('click', () => { if (S.glReady) playIntro(); });
  if (!gl) { noGL(); return; }

  // GPU reset: keep the last frame (or go straight to the static page mid-intro). When the context comes back,
  // reload to rebuild shaders and textures, at most once a minute in case the GPU keeps resetting.
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (S.introOn) noGL(); });
  cv.addEventListener('webglcontextrestored', () => {
    const t = +sessionStorage.getItem('ortres-gl') || 0;
    if (Date.now() - t > 6e4) { sessionStorage.setItem('ortres-gl', Date.now()); location.reload(); }
  });

  startPrograms(S.introOn);
  initVideoTextures();
  initTextures();
  initFrameCache();
  watchViews();
  initInput();
  addEventListener('keydown', (e) => { if (S.introOn && e.key === 'Escape') endIntro(); });
  if (new URLSearchParams(location.search).has('debug')) initDebug({ setupView, endIntro, playIntro, clock });

  S.glReady = true;
  resize();
  initVideo();                                             // load the clip while the intro plays
  setPaused(false);
  if (!S.introOn) introDom(false, true);
  requestAnimationFrame(frame);
}

boot();
