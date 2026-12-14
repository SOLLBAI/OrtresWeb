// The single WebGL2 context. The intro draws into #c full screen; on the page every visible frame is drawn into a
// corner of the (hidden) #c and copied into its own 2D canvas (see views.js).
import { $ } from '../../utils/dom.js';

export const cv = $('c');
export const gl = cv.getContext('webgl2', {
  antialias: false, alpha: false, depth: false, stencil: false,
  premultipliedAlpha: false, powerPreference: 'high-performance',
});
/** Compiles shaders in the background when present, so the page never blocks on a compile. */
export const PCX = gl?.getExtension('KHR_parallel_shader_compile') ?? null;

/** A 2D texture with linear filtering and clamped edges, bound to `unit`. Defaults to one black pixel. */
export function makeTexture(unit, src = null) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  gl.activeTexture(gl.TEXTURE0);
  return t;
}

/** Binds `tex` to texture unit `unit` and leaves unit 0 active. */
export function bindUnit(unit, tex, target = gl.TEXTURE_2D) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(target, tex);
  gl.activeTexture(gl.TEXTURE0);
}
