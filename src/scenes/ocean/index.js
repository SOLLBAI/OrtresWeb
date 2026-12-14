// The hero's jellyfish scene: the streamed clip, the school of fish and a pointer torch, drawn as halftone dots.
// The look is in src/shaders/ocean.glsl.
import { gl } from '../../gl/context.js';
import { S } from '../../state.js';
import { videoUniforms, vidScale } from './video.js';
import { schoolUniforms, torch } from './school.js';

export { initVideo, initVideoTextures, vidSync, vidUnblock } from './video.js';
export { initFrameCache } from './frameCache.js';
export { schPtr, torch, resetSchool } from './school.js';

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
export function oceanUniforms(u, st) {
  videoUniforms(u); torchUniforms(u);
  gl.uniform4f(u.uBub, 0, 0, 0, 0);
  schoolUniforms(u, st, 1);
  gl.uniform3f(u.uWhite, 0, S.W / 2, S.H / 2); gl.uniform1f(u.uFlat, 0);
  gl.uniform1f(u.uGap, 0.2); gl.uniform1f(u.uGrain, S.paused ? 0 : 0.05); gl.uniform1f(u.uInk, 0);
}
