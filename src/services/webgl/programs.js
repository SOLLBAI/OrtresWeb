// The three builds of the page shader (0 intro, 1 cliff, 2 ocean) and the one in use.
import { gl, PCX } from './context.js';
import { VS, FS } from './shader.js';
import { GLYPHS } from './textures.js';
import { noGL } from '../../components/IntroOverlay.js';

/** Texture units the shader samplers read from. */
const UNITS = { uFg: 0, uM1: 1, uM2: 2, uM3: 3, uVid: 4, uGly: 5, uVidP: 7, uVidF: 8, uVidA: 9 };

const PROGS = [];
/** The program in use and its uniform locations (by name, without a trailing [0]). */
export const prog = { P: null, u: {} };

function startProg(mode) {
  const p = gl.createProgram();
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    return s;
  };
  const P = { p, mode, u: null, ok: false, bad: false, t0: performance.now(), ms: 0 };
  P.vs = compile(gl.VERTEX_SHADER, VS);
  P.fs = compile(gl.FRAGMENT_SHADER, FS.replace('uniform int uMode, uSty;', 'const int uMode = ' + mode + '; uniform int uSty;'));
  gl.linkProgram(p);
  return P;
}

/** Starts every compile, in the order they are first needed: (intro) → ocean → cliff. */
export function startPrograms(introFirst) {
  (introFirst ? [0, 2, 1] : [2, 1, 0]).forEach((m) => { PROGS[m] = startProg(m); });
  prog.P = PROGS[0];
}

/** Whether program `m` finished linking. Never blocks when parallel compile is available. */
export function progReady(m) {
  const P = PROGS[m];
  if (P.ok || P.bad) return P.ok;
  if (PCX && !gl.getProgramParameter(P.p, PCX.COMPLETION_STATUS_KHR)) return false;
  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
    P.bad = true;
    if (!gl.isContextLost()) {
      console.error('Shader failed (uMode ' + P.mode + '):', gl.getShaderInfoLog(P.fs) || gl.getProgramInfoLog(P.p));
      noGL();
    }
    return false;
  }
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const info = gl.getActiveUniform(P.p, i);
    u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(P.p, info.name);
  }
  gl.useProgram(P.p);
  for (const [k, unit] of Object.entries(UNITS)) if (u[k]) gl.uniform1i(u[k], unit);
  if (u.uGlyN) gl.uniform1f(u.uGlyN, GLYPHS.length);
  P.u = u; P.ok = true; P.ms = Math.round(performance.now() - P.t0);
  return true;
}

/** Polls every unfinished compile (cheap with parallel compile). */
export function pollPrograms() {
  if (PCX) PROGS.forEach((P, m) => { if (!P.ok && !P.bad) progReady(m); });
}

/** Switches to program `m` for the next draw; false while it is still compiling. */
export function useProg(m) {
  if (!progReady(m)) return false;
  const P = PROGS[m];
  prog.P = P; prog.u = P.u; gl.useProgram(P.p);
  return true;
}

export const programStatus = () => PROGS.map((P) => (P.ok ? 'ok ' + P.ms + 'ms' : P.bad ? 'failed' : 'compiling'));
