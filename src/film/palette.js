// Every colour of the film, one violet family from pearl to indigo.
// Shader colours are linear RGB multipliers: above 1 is light the bloom picks up.
// The page's own colours (text, buttons, lines) live in src/styles/tokens.css.
export const PAL = {
  rootLight: [1.0, 0.86, 0.94],       // the light at the root: pearl with a blush
  skyFill: [0.34, 0.28, 0.66],        // the night sky's violet fill
  rimLight: [0.58, 0.5, 1.0],         // lavender rim from the outer rings
  wood: [1.0, 0.94, 1.08],
  glint: [1.6, 1.5, 1.8],
  light: {
    pearl: [1.0, 0.96, 1.07],
    lilac: [0.86, 0.78, 1.12],
    violet: [0.44, 0.32, 1.06],
    blush: [1.0, 0.84, 0.94],
  },
  front: [1.6, 1.45, 1.95],           // the growing tip
  up: [1.15, 0.86, 2.3],              // a task climbing
  down: [1.8, 1.58, 1.4],             // its result coming home
  frameDim: [0.72, 0.62, 1.15],       // the tutorial screen's lattice
  frameLine: [1.2, 1.12, 1.5],        // and its border
  cutLit: [0.86, 0.76, 1.3],          // the bark lit by the open cut
  // the disc on the ground, from the root out: pearl, lilac, lavender, violet, indigo
  disc: [[1.55, 1.42, 1.55], [1.15, 0.98, 1.6], [0.8, 0.62, 1.6], [0.5, 0.36, 1.45], [0.26, 0.2, 0.95]],
  rootCore: [1.0, 0.93, 0.96],
  rootHalo: [0.62, 0.5, 1.0],
  haze: [0.034, 0.021, 0.095],
  seed: [1.35, 1.24, 1.62],
  // the cut: five layers of the harness from the core out, the bark, the wall under the rim
  slice: [[1.6, 1.52, 1.75], [1.3, 1.1, 1.8], [0.92, 0.72, 1.75], [0.64, 0.46, 1.7], [0.5, 0.44, 1.45], [0.4, 0.34, 0.52]],
  faceBack: [0.012, 0.009, 0.026],
  robotEdge: [1.0, 0.9, 1.1],
  robotCore: [0.012, 0.011, 0.02],
  robot: { lamp: [1.0, 0.93, 1.0], visor: [0.78, 0.68, 1.0], pack: [0.42, 0.39, 0.5], body: [0.7, 0.67, 0.76] },
  robotStandIn: { visor: [0.75, 0.66, 1.0], body: [0.68, 0.65, 0.74] },
  sky: { tint: [0.78, 0.74, 1.0], band: [0.86, 0.8, 1.0], warm: [0.95, 0.76, 1.0], cool: [0.56, 0.48, 1.0] },
  background: 0x05030c,
  // post
  clear: 0x030207,
  bloomTint: [0.88, 0.8, 1.0],
  lift: [0.006, 0.004, 0.017],        // the deepest shadows lift toward violet
  pulse: [0.62, 0.54, 1.0],
  // CSS, for the list of layers beside the cut (same order as `slice`)
  layerCss: ['#f3eeff', '#d9cbff', '#b9a7ff', '#9a86ff', '#7d73d9'],
};
