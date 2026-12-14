// State shared across modules. Everything else is owned by the module that uses it.
export const S = {
  introOn: document.documentElement.classList.contains('intro'),
  paused: false,
  glReady: false,
  // The view being drawn right now (set by useView in views.js): CSS size, device pixel ratio, dot cell size,
  // how the footer image fits the frame [scale, x, y] and where its sun sits.
  W: innerWidth, H: innerHeight, DPR: 1, CELL: 5, FIT: [1, 0, 0], SUN: [0, 0],
  // Hero layout: true when the jellyfish fills the section under the copy (landscape), false when it sits above it.
  ocSide: true,
};
