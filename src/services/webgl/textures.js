// Shared textures: the ASCII glyph atlas, and the placeholder the shader always expects. Scene images live with
// their scene (features/cliff).
import { gl, makeTexture } from './context.js';

/** Glyphs from dark to bright for the ASCII style (atlas on unit 5). */
export const GLYPHS = ' .:-=+*#%@';
const GLW = 40, GLH = 64;


let glyTex = null;
function buildGlyphs() {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = GLW * GLYPHS.length; c.height = GLH;
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff'; x.font = '500 50px "JetBrains Mono", Consolas, monospace';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  [...GLYPHS].forEach((ch, i) => x.fillText(ch, (i + 0.5) * GLW, GLH * 0.54));
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, glyTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.activeTexture(gl.TEXTURE0);
}

export function initTextures() {
  makeTexture(6);                       // the low-res scene pass input: unused here, the shader still samples it
  glyTex = gl.createTexture();
  buildGlyphs();
  document.fonts?.load('500 50px "JetBrains Mono"').then(buildGlyphs, () => {});   // redraw once the real font is in
}
