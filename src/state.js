// State shared across modules. Read `S` anywhere; change it only through the setters below, so every write is easy to
// find. Dev builds throw on a direct write. Everything else is owned by the module that uses it.
// No DOM access here: vite.config.js imports the components, and they import this file.
const s = {
  introOn: false,                                          // App.js reads it from <html class="intro"> at start-up
  paused: false,
  glReady: false,
  // The view being drawn right now (set by useView in views.js): CSS size, device pixel ratio, dot cell size,
  // how the footer image fits the frame [scale, x, y] and where its sun sits.
  W: 1, H: 1, DPR: 1, CELL: 5, FIT: [1, 0, 0], SUN: [0, 0],
  // Hero layout: true when the jellyfish fills the section under the copy (landscape), false when it sits above it.
  ocSide: true,
};

export const S = import.meta.env?.DEV
  ? new Proxy(s, { set(_, k) { throw new Error(`S.${String(k)} is read-only here: use a setter from state.js`); } })
  : s;

export const setIntroOn = (on) => { s.introOn = on; };
export const setPaused = (on) => { s.paused = on; };
export const setGlReady = () => { s.glReady = true; };
export const setOceanSide = (side) => { s.ocSide = side; };
export const setSun = (sun) => { s.SUN = sun; };

/** The frame `v` (from views.js) is the one being drawn. */
export function setView(v) {
  s.W = v.w; s.H = v.h; s.DPR = v.dpr; s.CELL = v.cell; s.FIT = v.fit;
  if (v.sun) s.SUN = v.sun;
}
