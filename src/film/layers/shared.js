// Small builders the film's layers share.
import * as THREE from 'three/webgpu';
import { instancedArray } from 'three/tsl';

export const sq = (x) => x.mul(x);

/** Additive, unlit point sprites with a fixed pixel size (each layer sets sizeNode itself). */
export const glowPoints = () => new THREE.PointsNodeMaterial({
  transparent: true, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending,
});

/** One sprite drawn `count` times (one instance per dot). */
export function sprite(material, count, renderOrder) {
  const s = new THREE.Sprite(material);
  s.count = count;
  s.frustumCulled = false;
  s.renderOrder = renderOrder;
  return s;
}

/** A vec4-per-dot GPU buffer filled from a Float32Array, read back as a vertex attribute. */
export function vec4Attribute(count, data) {
  const buf = instancedArray(count, 'vec4');
  buf.value.array.set(data);
  return buf.toAttribute();
}
