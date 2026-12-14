// The hero's jellyfish scene: the streamed clip, the school of fish and a pointer torch, drawn as halftone dots.
// The look is in ocean.glsl.
import { gl } from '../../services/webgl/context.js';
import { S } from '../../state.js';
import { rtNow } from '../../utils/time.js';
import { videoUniforms, vidScale, initVideo, initVideoTextures } from './video.js';
import { initFrameCache } from './frameCache.js';
import { schoolUniforms, torch, resetSchool } from './school.js';

export { vidSync, vidUnblock } from './video.js';
export { schPtr, torch } from './school.js';

// A diver's torch from the lens side follows the pointer with a little lag and fades in and out. Where it shines the
// water lifts, marine snow appears (shader) and fish in the beam light up (school.js).
function torchUniforms(u) {
  const now = performance.now(), dt = Math.min(0.1, Math.max(0, (now - (torch.t || now)) / 1000)); torch.t = now;
  if (torch.on && torch.a < 0.02) { torch.x = torch.tx; torch.y = torch.ty; }   // switch on right at the pointer
  const f = 1 - Math.exp(-dt / 0.08);
  torch.x += (torch.tx - torch.x) * f; torch.y += (torch.ty - torch.y) * f;
  torch.a += ((torch.on ? 1 : 0) - torch.a) * (1 - Math.exp(-dt / (torch.on ? 0.2 : 0.5)));
  torch.r = 190 * vidScale() / 1.5;
  gl.uniform4f(u.uTorch, torch.x, torch.y, torch.a > 0.01 ? torch.a : 0, torch.r);
}

/** Uniforms for the jellyfish frame; `st` is the school's clock (s). */
function oceanUniforms(u, st) {
  videoUniforms(u); torchUniforms(u);
  gl.uniform4f(u.uBub, 0, 0, 0, 0);
  schoolUniforms(u, st, 1);
  gl.uniform3f(u.uWhite, 0, S.W / 2, S.H / 2); gl.uniform1f(u.uFlat, 0);
  gl.uniform1f(u.uGap, 0.2); gl.uniform1f(u.uGrain, S.paused ? 0 : 0.05); gl.uniform1f(u.uInk, 0);
}

/**
 * The hero scene (scene shape: src/services/webgl/renderer.js). `t` is the school's clock (s). `o` (debug) can override it (st),
 * the seconds since reveal (ba), the draw style (sty) and the compare bar (split, 0..1 of the width).
 */
export const oceanScene = {
  mode: 2,
  t: 0,
  revealAt: -1e9,                                          // page clock at reveal: the foam tears open from then
  init() { initVideoTextures(); initFrameCache(); },
  /** Starts loading the clip (during the intro, so it is ready by the time the page shows). */
  start() { initVideo(); },
  update(dt, running) { if (running) this.t += dt; },
  /** The page shows at page-clock `at` (-1e9: no foam); the school starts over. */
  reveal(at) { this.revealAt = at; resetSchool(); this.t = 0; },
  uniforms(u, o) {
    oceanUniforms(u, o.st ?? this.t);
    // On reveal: white foam (continuing the intro's white) holds ~0.5 s, then tears open in patches.
    const ba = o.ba ?? rtNow() - this.revealAt;
    if (ba >= 0 && ba < 3) { const fw = ba < 0.55 ? 1 : Math.exp(-(ba - 0.55) / 0.3); gl.uniform4f(u.uBub, ba, 1, fw, fw); }
    gl.uniform1i(u.uSty, o.sty ?? 0);
    const k = o.split ?? 1; gl.uniform1f(u.uSplit, k > 0.999 ? 1e9 : k * S.W);
    return true;
  },
};
