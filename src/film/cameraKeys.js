// The camera over the whole film, keyed on film position F (0..5). See engine/cameraPath.js for ease/hold.
// kind tells World.buildPath how to adapt a key to the viewport:
//   'ext'   outside; portrait pulls back
//   'in'    inside the trunk looking down at the rings; portrait backs away until the face fits the width
//   'gal'   the galaxy the rings wind into; same, until the galaxy fits
//   'fit'   facing the tutorial screen, distance fitted to the viewport
//   'close' near the traveller; `port` gives a separate pose for portrait screens
import { SLICE_Y } from './constants.js';

export const CAMERA_KEYS = [
  // 01 Seed: down from the sky as the seed lands, then the tree grows and the camera pulls back
  { t: 0.0, pos: [0.4, 6.2, 10.4], tgt: [0, 0.5, 0], kind: 'ext', ease: 'i' },
  { t: 0.3, pos: [1.7, 2.5, 7.2], tgt: [-0.25, 0.95, 0], kind: 'ext', ease: 'lin' },
  { t: 0.62, pos: [2.7, 1.9, 9.2], tgt: [-1.35, 1.65, 0], kind: 'ext', ease: 'o' },
  // 02 Flow: the grown tree, slowly circling
  { t: 0.96, pos: [3.3, 1.35, 9.9], tgt: [-1.75, 1.95, 0], kind: 'ext' },
  { t: 1.12, pos: [3.4, 1.35, 9.7], tgt: [-1.75, 1.97, 0], kind: 'ext', ease: 'sine' },
  { t: 1.78, pos: [4.7, 1.6, 8.4], tgt: [-1.8, 2.0, 0], kind: 'ext', ease: 'i' },
  // 03 Grain: into the trunk, looking straight down at its rings; then the rings wind into a galaxy and
  // the camera backs away to see it at a slant, and on the way out the galaxy winds back into the wood
  { t: 2.0, pos: [1.25, 1.55, 2.35], tgt: [0, 1.0, 0], kind: 'ext', ease: 'o' },
  { t: 2.2, pos: [0, 1.4, 0.09], tgt: [0, SLICE_Y, 0], kind: 'in', ease: 'sine', hold: true },
  { t: 2.32, pos: [0, 1.375, 0.088], tgt: [0, SLICE_Y, 0], kind: 'in', ease: 'io', hold: true },
  { t: 2.6, pos: [0, 1.52, 0.8], tgt: [0, SLICE_Y, 0], kind: 'gal', ease: 'sine', hold: true },
  { t: 2.8, pos: [0, 1.5, 0.78], tgt: [0, SLICE_Y, 0], kind: 'gal', ease: 'i', hold: true },
  // 04 Tutorial: up the trunk to the screen the leaves build
  { t: 2.98, pos: [1.3, 1.85, 2.6], tgt: [-0.25, 1.6, 0], kind: 'ext', ease: 'lin' },
  { t: 3.16, pos: [-0.6, 3.9, 3.7], tgt: [-0.9, 3.5, 0], kind: 'ext', ease: 'o' },
  { t: 3.34, pos: [-1.1, 4.7, 7.6], tgt: [-1.1, 4.7, 0], kind: 'fit', ease: 'sine' },
  { t: 3.86, pos: [-1.1, 4.7, 7.3], tgt: [-1.1, 4.7, 0], kind: 'fit' },
  // 05 Night: wide, then low over the traveller's shoulder as it sits and faces the light at the root
  { t: 4.18, pos: [0.6, 1.0, 11.8], tgt: [-1.0, 2.2, 0], kind: 'ext', fov: 38, ease: 'sine' },
  { t: 4.44, pos: [-0.3, 0.45, 3.4], tgt: [-0.3, 0.25, 1.0], kind: 'close', fov: 38, ease: 'sine' },
  { t: 4.66, pos: [-0.01, 0.1, 1.254], tgt: [-0.126, 0.12, 0.369], kind: 'close', fov: 36, hold: true,
    port: { pos: [-0.514, 0.08, 1.504], tgt: [-0.191, 0.28, 0.558] } },
  { t: 4.74, pos: [-0.005, 0.104, 1.27], tgt: [-0.126, 0.124, 0.369], kind: 'close', fov: 36, ease: 'io', hold: true,
    port: { pos: [-0.504, 0.082, 1.476], tgt: [-0.181, 0.282, 0.53] } },
  { t: 5.0, pos: [0.2, 0.82, 11.4], tgt: [-1.15, 2.55, 0], kind: 'ext', fov: 38 },
];
