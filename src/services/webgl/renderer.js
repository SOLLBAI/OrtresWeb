// The frame loop. Every frame advances the scenes, then draws the intro full screen or, on the page, each frame in
// view (views.js) with its scene.
//
// A scene (src/scenes) is { mode, update(dt, running), uniforms(u, o), init?() }:
//   mode      which of the three shader programs draws it (programs.js)
//   update    runs every frame; `running` is true on the page while motion is not paused
//   uniforms  sets up one draw, returns false while the scene is not ready (images loading)
//   init      optional GPU set-up, called once by App.js
// `o` overrides a scene's clocks so ?debug can render exact states.
import { gl, cv } from './context.js';
import { S } from '../../state.js';
import { rtNow } from '../../utils/time.js';
import { progReady, pollPrograms, useProg, prog } from './programs.js';
import { SCR, VIEWS, vOcean, glow, useView, present } from './views.js';
import { T, introScene } from '../../features/intro/scene.js';
import { cliffScene } from '../../features/cliff/scene.js';
import { oceanScene, vidSync } from '../../features/ocean/index.js';
import { introClock, showWaiting, endIntro } from '../../features/intro/flow.js';

export const SCENES = [introScene, oceanScene, cliffScene];
const sceneFor = (v) => (v === SCR ? introScene : v === vOcean ? oceanScene : cliffScene);

/** Sets up the program and uniforms for one draw of view `v`; false while it cannot be drawn yet. */
export function setupView(v, o = {}) {
  const scene = sceneFor(v);
  if (!useProg(scene.mode)) return false;                  // still compiling
  useView(v);
  const u = prog.u;
  gl.uniform1f(u.uRT, o.rt ?? rtNow());
  gl.uniform1i(u.uSty, 0); gl.uniform1f(u.uSplit, 1e9);    // only the ocean (debug) changes style and compare bar
  return scene.uniforms(u, o);
}

function drawIntro(ms) {
  const ready = progReady(introScene.mode);
  showWaiting(!ready);
  if (!ready) { introClock.start = ms; return; }           // the intro clock starts once its shader is ready
  const t = (ms - introClock.start) / 1000;
  if (!setupView(SCR, { t })) return;
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  glow.x.globalCompositeOperation = 'copy';
  glow.x.drawImage(cv, 0, 0, glow.c.width, glow.c.height);
  if (t >= T.white) endIntro();                            // fully white: on to the page
}

let last = performance.now();
function frame(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
  const running = !S.introOn && !S.paused;
  for (const scene of SCENES) scene.update(dt, running);
  pollPrograms();
  if (S.introOn) drawIntro(ms);
  else for (const v of VIEWS) if (v.vis && v.pw > 1 && setupView(v)) { gl.drawArrays(gl.TRIANGLES, 0, 3); present(v); }
  vidSync();
  requestAnimationFrame(frame);
}

export const startLoop = () => requestAnimationFrame(frame);
