// The traveller: a tiny robot that walks in from the rim, watches, and at the end sits at the root.
// The one solid thing in the film: its dots are opaque and depth-tested, so it stands in front of the
// light as a small figure with a lit edge instead of dissolving into the glow.
import * as THREE from 'three/webgpu';
import { vec3, vec4, float, sin, cos, mix, length, max, dot, clamp, uv, varying, cameraViewMatrix, cameraPosition, normalize, abs, exp, step, mod } from 'three/tsl';
import { PAL } from '../palette.js';
import { sprite, vec4Attribute } from './shared.js';

const solidPoints = () => {
  const m = new THREE.PointsNodeMaterial({ transparent: false, depthWrite: true, depthTest: true, sizeAttenuation: false });
  m.alphaTest = 0.5;
  return m;
};

/** @returns {THREE.Sprite[]} the lit shell and the dark core behind it */
export function createTraveller({ U, robot }) {
  U.hipY.value = robot.hip; U.shoulderY.value = robot.shoulder; U.sitDrop.value = robot.drop;
  const n = robot.n;
  const a = vec4Attribute(n, robot.D), nn = vec4Attribute(n, robot.N), c = vec4Attribute(n, robot.C);
  const bone = a.w;
  const leg = step(0.5, bone).mul(step(bone, 2.5));
  const arm = step(2.5, bone);
  const sideB = float(1).sub(mod(bone.add(1), 2).mul(2));
  const swing = leg.mul(0.5).sub(arm.mul(0.35)).mul(sideB).mul(sin(U.walkPhase)).mul(U.walkAmp);
  const ang = mix(swing, leg.mul(-1.5).add(arm.mul(-0.6)), U.sit);
  const py = mix(U.hipY, U.shoulderY, arm);
  const ry = a.y.sub(py), rz = a.z;
  const ca = cos(ang), sa = sin(ang);
  const lp = vec3(a.x, ry.mul(ca).sub(rz.mul(sa)).add(py), ry.mul(sa).add(rz.mul(ca)));
  const ln = vec3(nn.x, nn.y.mul(ca).sub(nn.z.mul(sa)), nn.y.mul(sa).add(nn.z.mul(ca)));
  const cy = cos(U.walkYaw), sy = sin(U.walkYaw);
  const bob = abs(sin(U.walkPhase)).mul(0.006).mul(float(1).sub(U.sit));
  const wp = vec3(
    lp.x.mul(cy).add(lp.z.mul(sy)).add(U.walkPos.x),
    lp.y.add(bob).sub(U.sit.mul(U.sitDrop)),
    lp.z.mul(cy).sub(lp.x.mul(sy)).add(U.walkPos.y),
  );
  const nW = vec3(ln.x.mul(cy).add(ln.z.mul(sy)), ln.y, ln.z.mul(cy).sub(ln.x.mul(sy)));
  // lit by the root: warm on the side that faces the trunk, a cool rim from the sky
  const toRoot = vec3(0, 0.16, 0).sub(wp);
  const dr = length(toRoot);
  const diff = max(dot(nW, toRoot.div(dr)), 0);
  const warm = vec3(...PAL.rootLight).mul(diff).mul(float(1.75).div(dr.mul(dr).add(0.35))).mul(U.rootI.mul(0.6).add(0.4));
  const Vd = normalize(cameraPosition.sub(wp));
  const rim = float(1).sub(abs(dot(nW, Vd))).pow(3);
  // a violet fill from the night sky, so the side away from the root still reads as a form
  const sky = vec3(...PAL.skyFill).mul(max(nW.y, 0).mul(0.55).add(max(dot(nW, Vd), 0).mul(0.45)).add(0.05));
  // seen against the light, the edge of the figure catches it: a pearl outline when backlit
  const back = max(dot(Vd.negate(), toRoot.div(dr)), 0);
  const edge = vec3(...PAL.robotEdge).mul(rim.mul(back).mul(1.7)).mul(U.rootI.mul(0.6).add(0.4));
  const col = mix(c.rgb.mul(warm.add(sky)).add(vec3(...PAL.rimLight).mul(rim).mul(0.34)).add(edge), c.rgb.mul(1.6), nn.w);
  const vz = cameraViewMatrix.mul(vec4(wp, 1)).z.negate();
  const px = c.w.mul(U.focal).div(max(vz, 0.05));
  const d = uv().sub(0.5).length().mul(2);

  const shell = solidPoints();
  shell.positionNode = wp;
  shell.sizeNode = clamp(px.mul(2.2), 1.0, 11.0);
  shell.colorNode = vec4(varying(col), exp(d.mul(d).mul(-4)));
  // a dark core just under the shell fills the gaps between the dots, so the far side does not show through
  const core = solidPoints();
  core.positionNode = wp.sub(nW.mul(0.004));
  core.sizeNode = clamp(px.mul(3.2), 1.0, 15.0);
  core.colorNode = vec4(vec3(...PAL.robotCore), exp(d.mul(d).mul(-4)));
  return [sprite(shell, n, 5), sprite(core, n, 4)];
}
