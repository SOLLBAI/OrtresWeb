// The tree of light as dots (~200k on desktop): wood, leaves, task packets, and the third of the leaves
// that lift into the tutorial screen in shot 04 and become stars in shot 05.
import {
  Fn, Loop, instanceIndex, vec2, vec3, vec4, float, sin, cos, mix, smoothstep, length, max, exp, dot, clamp, uv,
  varying, cameraViewMatrix, cameraPosition, normalize, abs, floor, fract, hash, step,
} from 'three/tsl';
import { PAL } from '../palette.js';
import { MAX_PACKETS, SLICE_Y, FW, FH } from '../constants.js';
import { sq, glowPoints, sprite, vec4Attribute } from './shared.js';

export function createTreeDots({ U, packets, dots }) {
  const { A, B, C, N } = dots;
  const a = vec4Attribute(N, A), b = vec4Attribute(N, B), c = vec4Attribute(N, C);
  const leaf = step(9.5, c.w);
  const rest = c.w.sub(leaf.mul(10));
  const aid = floor(rest).sub(1);
  const ph = fract(rest);
  const s = b.w;
  const h0 = hash(instanceIndex), h1 = hash(instanceIndex.add(7919)), h2 = hash(instanceIndex.add(104729));

  // growth: the wood shows up to the front G (the roots up to GR); leaves open just behind it
  const isRoot = step(s, -0.001).mul(float(1).sub(leaf));
  const visW = mix(smoothstep(U.G, U.G.sub(0.07), s), smoothstep(U.GR, U.GR.sub(0.07), s.negate()), isRoot);
  const lf = U.G.sub(0.22);
  const visL = smoothstep(lf, lf.sub(0.3), s);
  const vis = mix(visW, visL, leaf);
  const frontW = mix(exp(sq(s.sub(U.G).div(0.07)).negate()), exp(sq(s.negate().sub(U.GR).div(0.07)).negate()), isRoot);
  const frontL = exp(sq(s.sub(lf.sub(0.1)).div(0.12)).negate());
  const front = mix(frontW, frontL.mul(0.7), leaf).mul(U.front);

  // wind in the crown; the pointer parts the leaves like a hand through branches
  const hy = max(a.y.sub(1.1), 0);
  const sway = vec3(
    sin(U.time.mul(0.9).add(a.x.mul(1.7)).add(ph.mul(6.28))),
    sin(U.time.mul(1.3).add(a.z.mul(2.1))).mul(0.45),
    cos(U.time.mul(0.8).add(a.z.mul(1.5)).add(ph.mul(3.1))),
  ).mul(hy.mul(0.012).add(leaf.mul(0.012)));
  const p0 = a.xyz.add(sway);
  const rel = p0.sub(U.rayO);
  const tp = max(dot(rel, U.rayD), 0);
  const dv = p0.sub(U.rayO.add(U.rayD.mul(tp)));
  const dl = length(dv).add(0.0001);
  const f = float(1).sub(smoothstep(0, 0.55, dl));
  const wpL = p0.add(dv.div(dl).mul(f.mul(f).mul(0.16).mul(U.lens).mul(leaf.mul(0.8).add(0.2))));

  // a third of the leaves lift into a screen frame (border + a soft lattice), later into the sky
  const sel = leaf.mul(step(h0, 0.36));
  const st = h0.div(0.36);
  const e1 = smoothstep(0, 1, clamp(U.frameM.mul(1.7).sub(st.mul(0.7)), 0, 1));
  const e2 = smoothstep(0, 1, clamp(U.starM.mul(1.7).sub(h1.mul(0.7)), 0, 1));
  const isB = step(h1, 0.62);
  const horiz = step(h2, 0.64);
  const along = fract(h2.mul(53.7)).mul(2).sub(1);
  const side = step(fract(h2.mul(17.3)), 0.5).mul(2).sub(1);
  const gx = floor(fract(h2.mul(7.77)).mul(64)).add(0.5).div(32).sub(1);
  const gy = floor(fract(h2.mul(3.33)).mul(36)).add(0.5).div(18).sub(1);
  const lx = mix(gx.mul(0.95), mix(side, along, horiz), isB);
  const ly = mix(gy.mul(0.92), mix(along, side, horiz), isB);
  const jit = vec3(fract(h1.mul(31.3)), fract(h1.mul(47.9)), fract(h1.mul(13.1))).sub(0.5).mul(mix(float(0.02), float(0.012), isB));
  const target = U.fC.add(U.fR.mul(lx)).add(U.fU.mul(ly)).add(jit);
  const arc1 = sin(e1.mul(Math.PI));
  const swirl = vec3(sin(h1.mul(40).add(e1.mul(3))).mul(0.45), float(0.9), cos(h2.mul(40).add(e1.mul(2.6))).mul(0.45)).mul(arc1);
  const pF = mix(wpL, target, e1).add(swirl);
  const az = float(-Math.PI / 2).add(h2.sub(0.5).mul(3.2));
  const el = mix(float(0.1), float(1.1), h1.pow(0.8));
  const rad = mix(float(22), float(34), fract(h0.mul(27.1)));
  const star = vec3(cos(el).mul(cos(az)), sin(el), cos(el).mul(sin(az))).mul(rad);
  const pS = mix(pF, star, e2.mul(e2)).add(vec3(0, sin(e2.mul(Math.PI)).mul(1.5), 0));
  const wp = mix(wpL, pS, sel);
  // the lattice shows a play mark before the real video fades in over it
  const X = lx.mul(FW), Y = ly.mul(FH);
  const inTri = step(-0.22, X).mul(step(abs(Y), max(float(0.36).sub(X), 0).mul(0.3 / 0.58)));

  const vz = cameraViewMatrix.mul(vec4(wp, 1)).z.negate();
  const px = a.w.mul(mix(float(1.45), float(1.25), leaf)).mul(U.focal).div(max(vz, 0.05));
  const inF = sel.mul(e1).mul(float(1).sub(e2));
  const inS = sel.mul(e2);
  const near = smoothstep(0.03, 0.2, vz);
  const size0 = clamp(px, 1.0, mix(leaf.mul(2.2).add(3.2), float(2.2), inF));
  // (the tree steps out entirely while the galaxy is up)
  const size = mix(size0, mix(float(1.2), float(2.6), h2.mul(h2)), inS).mul(vis).mul(near).mul(step(U.galK, 0.998));
  const m = glowPoints();
  m.positionNode = wp;
  m.sizeNode = size;

  // light: pearl from the root and the rings below, a lavender rim from the outer rings, and the violet of
  // the night on the far side, so the wood has a lit side and a shadow side
  const nn = b.xyz;
  const Vd = normalize(cameraPosition.sub(wp));
  const below = max(nn.y.negate(), 0).mul(0.75).add(0.25).mul(smoothstep(3.6, 0.0, a.y).mul(0.7).add(0.3));
  const rim = float(1).sub(abs(dot(nn, Vd))).pow(2.4);
  const wood = vec3(...PAL.rootLight).mul(below).mul(0.78).add(vec3(...PAL.rimLight).mul(rim).mul(0.95))
    .add(vec3(...PAL.skyFill).mul(0.16)).mul(c.rgb).mul(1.85);
  const tw = sin(U.time.mul(ph.mul(2.5).add(1.2)).add(ph.mul(40))).mul(0.5).add(0.5);
  const leafCol = c.rgb.mul(tw.mul(tw).mul(0.75).add(0.45));
  // packets: a bright band at each packet's front, on its agent's wood (the trunk carries all).
  // The Loop must run inside Fn: outside one, three silently drops it and the packets never draw.
  const ud = Fn(() => {
    const up = float(0).toVar(), down = float(0).toVar();
    Loop(MAX_PACKETS, ({ i }) => {
      const q = packets.element(i);
      const match = max(step(abs(aid.sub(q.x)), 0.5), step(aid, -0.5));
      const d = b.w.sub(q.y);
      const g = exp(d.mul(d).mul(mix(float(34), float(7), leaf)).negate()).mul(q.z).mul(match);
      up.addAssign(g.mul(step(0, q.w)));
      down.addAssign(g.mul(step(q.w, 0)));
    });
    return vec2(up, down);
  })();
  const up = ud.x, down = ud.y;
  const hov = float(1).sub(step(0.5, abs(aid.sub(U.hover)))).mul(0.6);
  const woodLit = mix(wood, leafCol, leaf).mul(hov.add(1)).mul(U.bright).mul(float(1).sub(U.night.mul(0.18)));
  // the growing tip glows pearl; a task climbs as violet light, its result comes home warm white
  const base = woodLit
    .add(vec3(...PAL.front).mul(front).mul(mix(float(1.5), float(0.9), leaf)))
    .add(vec3(...PAL.up).mul(up.mul(leaf.mul(1.6).add(1))))
    .add(vec3(...PAL.down).mul(down.mul(leaf.mul(1.2).add(1))));
  const pix = mix(float(0.12), float(0.85), inTri);
  const fcol = mix(vec3(...PAL.frameDim).mul(pix).mul(0.3), vec3(...PAL.frameLine).mul(0.24), isB).mul(U.fK);
  const tw2 = sin(U.time.mul(h1.mul(3).add(0.6)).add(h2.mul(50))).mul(0.5).add(0.5);
  const scol = leafCol.mul(1.3).mul(tw2.mul(0.8).add(0.35));
  // the cut (shot 03): above it the tree thins to a phantom, as in a cutaway drawing
  const above = step(SLICE_Y + 0.004, a.y);
  // (close to the camera the phantom clears completely, or a limb would rise out of the face like a spike)
  const phantom = mix(smoothstep(SLICE_Y + 0.04, SLICE_Y + 0.62, a.y).mul(0.2), float(0.26), leaf).mul(smoothstep(1.2, 3.2, vz));
  const cutF = mix(float(1), phantom, above.mul(U.cutK));
  // below the cut the bark catches the light of the open face, brightest at the rim
  const trunk = step(aid, -0.5).mul(float(1).sub(above)).mul(step(0.3, a.y)).mul(U.sliceA);
  const rimLight = exp(sq(a.y.sub(SLICE_Y).div(0.07)).negate()).mul(1.5).add(smoothstep(0.3, SLICE_Y, a.y).mul(0.45));
  const cutLit = vec3(...PAL.cutLit).mul(rimLight).mul(trunk);
  // in the close-up the trunk sits right behind the traveller: hold the wood back so it stays a glow
  const closeW = float(1).sub(U.closeK.mul(0.2).mul(float(1).sub(leaf)));
  const lit = base.mul(U.treeI).mul(cutF).add(cutLit);
  const col = mix(lit.mul(closeW), mix(mix(lit, fcol, e1), scol, e2), sel).mul(float(1).sub(U.galK));
  const vk = varying(max(clamp(px, 0.15, 1), sel.mul(max(e1, e2))).mul(near));
  const dd = uv().sub(0.5).length().mul(2);
  m.colorNode = vec4(varying(col), exp(dd.mul(dd).mul(-5.5)).mul(vk));
  return sprite(m, N, 4);
}
