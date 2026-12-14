// Entry point: builds the film behind the loading screen, then runs one loop that turns the scroll
// position into a film position F (0..5) and draws the frame and the page around it.
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/inter-tight/latin-400.css';
import '@fontsource/inter-tight/latin-500.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import './styles/index.css';
import { Stage } from './engine/stage.js';
import { Input } from './engine/input.js';
import { createAdaptiveQuality } from './engine/adaptiveQuality.js';
import { smooth } from './engine/math.js';
import { World } from './film/world.js';
import { loadRobot } from './film/robot.js';
import { LAND_T } from './film/constants.js';
import { PAL } from './film/palette.js';
import { $ } from './ui/dom.js';
import { createMotion } from './ui/motion.js';
import { createScroll } from './ui/scroll.js';
import { createCopy } from './ui/copy.js';
import { createTitleCard } from './ui/titleCard.js';
import { createChapters } from './ui/chapters.js';
import { createAgents } from './ui/agents.js';
import { createRings } from './ui/rings.js';
import { createTutorial } from './ui/tutorial.js';
import { createHud } from './ui/hud.js';
import { setupDownloads } from './ui/downloads.js';

const params = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer: coarse)').matches;
const mobile = matchMedia('(max-width: 760px)').matches || (coarse && Math.min(innerWidth, innerHeight) < 700);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

/** Shared state of the page. F is the film position; tIntro the seconds since the film started. */
const app = { F: 0, fOverride: null, clock: 0, tIntro: 0, full: true, ready: false, navUntil: 0, pulse: 0, paused: false };

const stage = new Stage($('#stage'));
const input = new Input();
const world = new World({ mobile });
const motion = createMotion(app);
const scroll = createScroll(app);
motion.onChange((full) => scroll.setSmooth(full));
const copy = createCopy(app, scroll);
world.free = copy.free; // the film keeps the grown tree inside this band while the Flow and Night copy show
const card = createTitleCard(app);
const chapters = createChapters(app, { scroll, copy, card });
const agents = createAgents(app, { world, copy, card });
const rings = createRings(app, { world, copy, card });
const tutorial = createTutorial(app, { world, scroll, input, motion });
const hud = createHud(app, { world, tutorial });
setupDownloads();

// a tap on the film: a crown in Flow, a ring in Grain
input.onTap(() => {
  if (!app.ready || tutorial.isOpen) return;
  if (app.F > 0.95 && app.F < 1.95) agents.tap(input.ndc);
  else if (app.F > 2.1 && app.F < 2.94) rings.tap(input.ndc);
});

// ── per frame ──
let landedFlash = false;
function updatePage(dt) {
  const copyShown = copy.update();
  const shot = chapters.update();
  card.update(copyShown);
  hud.update(shot);
  agents.update(dt);
  document.body.classList.toggle('is-pointing', world.hover >= 0 || world.ring.hover >= 0);
  rings.update(dt);
  tutorial.update();
}

function frame(dt) {
  app.clock += dt;
  app.tIntro += dt;
  app.F = app.fOverride ?? scroll.filmAt(scrollY);
  input.enabled = app.ready && (!app.full || app.tIntro > LAND_T) && !tutorial.isOpen;
  input.update(dt, world.camera);
  world.update(dt, app.F, { input, tIntro: app.tIntro, calm: !app.full });
  // calm mode, across a long camera move: the second pass holds the old view and the picture dissolves
  if (world.dissolve.on) {
    stage.setPasses(world, { scene: world.scene, camera: world.camB });
    stage.u.dissolve.value = world.dissolve.p;
  } else if (stage.bActive) {
    stage.setPasses(world);
    stage.u.dissolve.value = 0;
  }
  if (app.full && !landedFlash && app.tIntro > LAND_T) { landedFlash = true; app.pulse = 1; }
  app.pulse = Math.max(0, app.pulse - dt * 1.6);
  stage.u.pulse.value = app.pulse * app.pulse;
  const introFade = app.full ? 1 - smooth(0.1, 1.5, app.tIntro) : 1 - smooth(0, 0.8, app.tIntro);
  // the picture dims under a title card, as a film does between chapters
  stage.u.fade.value = Math.max(introFade, card.shown() * 0.42);
  if (app.full) stage.u.time.value += dt; // the film grain stands still in calm mode
  stage.render();
  updatePage(dt);
}

// ── loop ──
const adapt = createAdaptiveQuality(stage);
let rafId = 0, last = performance.now(), started = false;
function loop(now) {
  rafId = requestAnimationFrame(loop);
  const raw = (now - last) / 1000;
  last = now;
  scroll.raf(now);
  if (app.paused) return;
  adapt(raw);
  frame(Math.min(raw, 1 / 20));
}
function start() {
  started = true;
  cancelAnimationFrame(rafId);
  last = performance.now();
  rafId = requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelAnimationFrame(rafId);
  else if (started) start();
});

// a resize while the film is still loading waits until everything exists
let resizeTimer, needResize = false;
function onResize() {
  rings.resize();
  if (!app.ready) { needResize = true; return; }
  needResize = false;
  stage.resize(innerWidth, innerHeight);
  world.resize(innerWidth, innerHeight);
  scroll.resize();
  copy.measure();
}
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(onResize, 120); });

// Test hook: drive the film from the console or a browser test (setF, step, skipIntro…).
window.__ortres = {
  app, stage, input, world,
  setF(v) { app.fOverride = v; },
  goTo: scroll.goTo,
  setMotion: motion.set,
  send: agents.send,
  open: tutorial.open,
  setSource: tutorial.setSource,
  skipIntro() { app.tIntro = Math.max(app.tIntro, LAND_T + 4); },
  step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) frame(dt); return { F: app.F, tIntro: app.tIntro }; },
};

// ── boot: build everything behind the veil, compile every pipeline, then let the seed fall ──
const veil = $('#veil'), veilBar = $('#veil-bar'), veilMsg = $('#veil-msg');
const breathe = () => new Promise((r) => setTimeout(r, 0));
function progress(p, msg) { veilBar.style.width = `${Math.round(p * 100)}%`; if (msg) veilMsg.textContent = msg; }

async function boot() {
  motion.set(app.full, false);
  try {
    progress(0.08, 'Starting the renderer');
    await stage.init({ mobile, forceWebGL: params.has('webgl'), colors: PAL });
    progress(0.24, 'Waking the traveller');
    const robot = await loadRobot({ mobile }).catch((err) => { console.warn('[ortres] traveller model not loaded, using the stand-in', err); return null; });
    progress(0.36, 'Growing the tree');
    await breathe();
    await world.init({ robot });
    stage.onPass = (i) => world.beforePass(i);
    $('#cr-made').textContent = `${world.count.toLocaleString('en-US')} points of light, drawn live in your browser with ${stage.backend}`;
    $('#cr-robot').textContent = world.robotFromForma ? 'Modelled in Forma, then turned into points of light' : 'A small robot made of points of light';
    stage.setPasses(world);
    // compile every pipeline now, so the first scroll through each shot does not stutter
    const shots = [0, 1.3, 2.5, 3.5, 4.66, 4.95];
    for (let i = 0; i < shots.length; i++) {
      progress(0.5 + (i / shots.length) * 0.46, `Lighting shot ${Math.min(5, i + 1)} of 5`);
      world.update(1 / 60, shots[i], { input, tIntro: shots[i] === 0 ? 1.5 : 9, calm: !app.full });
      stage.render();
      await breathe();
    }
    // and the calm dissolve: the second pass draws the same scene from the camera holding the old view
    world.update(1 / 60, 2.0, { input, tIntro: 9, calm: true });
    stage.setPasses(world, { scene: world.scene, camera: world.camB });
    stage.u.dissolve.value = 0.5;
    stage.render();
    stage.setPasses(world);
    stage.u.dissolve.value = 0;
    await breathe();
    world.packets.length = 0;
    world.returned = 0;
    scroll.start();
    progress(1, 'Ready');
    stage.u.fade.value = 1;
    app.ready = true;
    if (needResize) onResize();
    veil.classList.add('is-gone');
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    app.tIntro = 0;
    start();
  } catch (err) {
    console.error('[ortres] failed to start', err);
    veilMsg.textContent = 'This film needs a browser with WebGPU or WebGL2. Try a current version of Chrome, Edge, Safari or Firefox.';
    veil.classList.add('is-error');
  }
}
boot();
