// Static textures: the ASCII glyph atlas, the cliff images, and the placeholders the shader always expects.
import { gl, makeTexture } from './context.js';

/** Glyphs from dark to bright for the ASCII style (atlas on unit 5). */
export const GLYPHS = ' .:-=+*#%@';
const GLW = 40, GLH = 64;

/** The cliff scene: clean foreground, then three data masks (see tools/prep_hero.py). Unit = index. */
const CLIFF_IMAGES = ['hero_fg.jpg', 'hero_m1.png', 'hero_m2.png', 'hero_m3.png'];
/** Bump after replacing an image so browsers drop the cached copy. */
const CLIFF_VERSION = 5;

export const cliffTex = { list: null };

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

const loadImage = (name) => new Promise((resolve, reject) => {
  const im = new Image();
  im.onload = () => resolve(im);
  im.onerror = () => reject(name);
  im.src = `${import.meta.env.BASE_URL}assets/img/${name}?v=${CLIFF_VERSION}`;
});

export function initTextures() {
  makeTexture(6);                       // the low-res scene pass input: unused here, the shader still samples it
  glyTex = gl.createTexture();
  buildGlyphs();
  document.fonts?.load('500 50px "JetBrains Mono"').then(buildGlyphs, () => {});   // redraw once the real font is in
  Promise.all(CLIFF_IMAGES.map(loadImage)).then((ims) => {
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);   // the masks are data, not colour
    cliffTex.list = ims.map((im, i) => makeTexture(i, im));
  }).catch((e) => console.error('Could not load the footer images:', e));
}

export function bindCliffTextures() {
  cliffTex.list.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
}
