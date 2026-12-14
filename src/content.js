// The story the page tells: the five shots, the example agents and the layers of the harness.
// Visible copy lives in index.html (so it reads without JavaScript); this is what the code needs.

/** Shots in film order. `length`: vh of scroll. `cardAt`: film position of the title card. */
export const SHOTS = [
  { name: 'Seed', length: 300, cardAt: 0 },
  { name: 'Flow', length: 260, cardAt: 1.0 },
  { name: 'Grain', length: 300, cardAt: 2.04 },
  { name: 'Tutorial', length: 240, cardAt: 3.06 },
  { name: 'Night', length: 330, cardAt: 4.1 },
];

/**
 * Example agents. The task labels illustrate the kind of work; they are not live data.
 * `hue` is a linear RGB tint used by the film and the page (one pastel family at the same lightness).
 */
export const AGENTS = [
  { name: 'Research', hue: [0.64, 0.72, 1.0], tasks: ['reading papers', 'citing sources', 'drafting a brief'] },
  { name: 'Code', hue: [1.0, 0.64, 0.8], tasks: ['running the tests', 'fixing a bug', 'opening a pull request'] },
  { name: 'Browser', hue: [0.6, 0.84, 0.98], tasks: ['comparing vendors', 'filling a form', 'reading a dashboard'] },
  { name: 'Data', hue: [0.97, 0.82, 0.64], tasks: ['joining tables', 'building a forecast', 'cleaning a dataset'] },
  { name: 'Ops', hue: [0.82, 0.66, 1.0], tasks: ['rolling out a release', 'scaling workers', 'rotating keys'] },
];

export const agentCss = (k) => `rgb(${AGENTS[k].hue.map((v) => Math.round(Math.min(1, v) * 255)).join(',')})`;

/** The five layers of the harness, from the core out (the rings of the cut in shot 03). */
export const LAYERS = ['Intent', 'Routing', 'Memory', 'Guardrails', 'Observability'];
