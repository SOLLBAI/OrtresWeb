// The app: the page's HTML is already there (components, rendered into index.html). boot() wires its controls, then
// (with WebGL2) starts the shader compiles, creates textures, loads the clip, sizes the frames and starts the frame
// loop. Without WebGL2 the page stays static.
import { $ } from './utils/dom.js';
import { S, setGlReady, setIntroOn } from './state.js';
import { gl, cv } from './services/webgl/context.js';
import { startPrograms } from './services/webgl/programs.js';
import { initTextures } from './services/webgl/textures.js';
import { resize, watchViews } from './services/webgl/views.js';
import { oceanScene, vidSync } from './features/ocean/index.js';
import { introDom, noGL } from './components/IntroOverlay.js';
import { initDownload } from './components/Download.js';
import { initReleases } from './components/Releases.js';
import { initNav } from './components/Header.js';
import { initLive, setPaused } from './components/LiveButton.js';
import { initInput } from './services/pointer.js';
import { initDebug } from './services/debug.js';
import { SCENES, setupView, startLoop } from './services/webgl/renderer.js';
import { endIntro, playIntro } from './features/intro/flow.js';

export function boot() {
  setIntroOn(document.documentElement.classList.contains('intro'));
  initDownload();
  initReleases();
  initNav();
  initLive(() => { if (S.glReady) vidSync(); });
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
  initTextures();
  for (const scene of SCENES) scene.init?.();
  watchViews();
  initInput();
  addEventListener('keydown', (e) => { if (S.introOn && e.key === 'Escape') endIntro(); });
  if (new URLSearchParams(location.search).has('debug')) initDebug({ setupView, endIntro, playIntro });

  setGlReady();
  resize();
  oceanScene.start();
  setPaused(false);
  if (!S.introOn) introDom(false, true);
  startLoop();
}
