// One fragment shader for everything, assembled from its parts in this order. It is compiled three times with
// uMode fixed (0 intro, 1 cliff, 2 ocean) so each program keeps only its own branch: compiling the whole thing
// at once can take over a minute and hang the GPU on some machines.
import header from './shaders/header.glsl?raw';
import intro from '../../features/intro/intro.glsl?raw';
import cliff from '../../features/cliff/cliff.glsl?raw';
import ocean from '../../features/ocean/ocean.glsl?raw';
import style from './shaders/style.glsl?raw';

export const FS = header + intro + cliff + ocean + style;

/** A full-screen triangle from gl_VertexID: no vertex buffer needed. */
export const VS = `#version 300 es
void main(){ vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0., 1.); }`;

/** Copies the luminance of the video frame on unit 4 into the frame-cache layer bound to the framebuffer. */
export const CAPTURE_FS = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform vec3 uK; out vec4 o;
void main(){ vec3 c = texture(uS, gl_FragCoord.xy * uK.xy).rgb; o = vec4(max(dot(c, vec3(.299, .587, .114)), uK.z * max(c.r, max(c.g, c.b)))); }`;
