// The renderer and its post chain: two scene passes, a dissolve between them, bloom and a display grade.
// Pass B renders only while a dissolve is on (calm mode crossing a long camera move).
import * as THREE from 'three/webgpu';
import { pass, uniform, uv, vec2, vec3, vec4, float, Fn, mix, smoothstep, floor, hash, dot, renderOutput, convertToTexture, screenSize } from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.quality = 1;
    this.bActive = false;
    /** onPass(0 | 1) runs right before a pass renders, so one scene can look different in each pass. */
    this.onPass = null;
  }

  /** @param {{ mobile?: boolean, forceWebGL?: boolean, colors: { clear: number, bloomTint: number[], lift: number[], pulse: number[] } }} opts */
  async init({ mobile = false, forceWebGL = false, colors }) {
    const renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance', forceWebGL });
    await renderer.init();
    this.backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.setClearColor(colors.clear, 1);
    this.renderer = renderer;

    this.empty = new THREE.Scene();
    this.emptyCam = new THREE.PerspectiveCamera();
    // No MSAA: the film is soft points with no hard edges, and 4x samples doubled the GPU time of the
    // 200k additive dots on integrated graphics.
    this.passA = pass(this.empty, this.emptyCam, { samples: 0 });
    this.passB = pass(this.empty, this.emptyCam, { samples: 0 });
    // A pass marked 'none' is never registered in the graph, so B stays 'frame' and skips at call time.
    const renderA = this.passA.updateBefore.bind(this.passA);
    const renderB = this.passB.updateBefore.bind(this.passB);
    this.passA.updateBefore = (frame) => { this.onPass?.(0); return renderA(frame); };
    this.passB.updateBefore = (frame) => {
      if (!this.bActive) return undefined;
      this.onPass?.(1);
      return renderB(frame);
    };

    const U = (this.u = {
      dissolve: uniform(0), time: uniform(0), aspect: uniform(innerWidth / innerHeight),
      exposure: uniform(1.1), vignette: uniform(0.38), grain: uniform(0.026), fade: uniform(1), pulse: uniform(0),
      lift: uniform(new THREE.Vector3(...colors.lift)), pulseCol: uniform(new THREE.Vector3(...colors.pulse)),
      bloomTint: uniform(new THREE.Vector3(...colors.bloomTint)),
    });

    const A = this.passA.getTextureNode(), B = this.passB.getTextureNode();
    const comp = convertToTexture(Fn(() => mix(A.sample(uv()), B.sample(uv()), U.dissolve))());
    // The glow carries a lavender cast (a white bloom greys the dark around it). AgX keeps saturated
    // violet from sliding to blue or burning to flat white the way ACES does.
    this.bloom = bloom(comp, 0.8, 0.58, 0.74);
    const hdr = comp.add(this.bloom.mul(vec4(U.bloomTint, 1))).mul(U.exposure);
    const out = this.grade(renderOutput(hdr, THREE.AgXToneMapping, THREE.SRGBColorSpace), U);
    this.post = new THREE.PostProcessing(renderer, out);
    this.post.outputColorTransform = false;
  }

  grade(col, U) {
    return Fn(() => {
      const st = uv();
      const c = col.rgb.toVar();
      const d = st.sub(0.5).mul(vec2(U.aspect, 1)).length();
      c.mulAssign(mix(float(1), float(1).sub(smoothstep(0.32, 1.25, d)), U.vignette));
      // the deepest shadows lift toward violet instead of grey
      const luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c.addAssign(U.lift.mul(float(1).sub(smoothstep(0.0, 0.22, luma))));
      // grain lives in the mids and the light, so the black sky stays clean instead of fizzing
      const px = st.mul(screenSize);
      const g = hash(px.x.add(px.y.mul(1931)).add(floor(U.time.mul(48)).mul(7919)));
      c.addAssign(g.sub(0.5).mul(U.grain).mul(smoothstep(0.015, 0.3, luma).mul(0.85).add(0.15)));
      c.addAssign(U.pulseCol.mul(U.pulse.mul(0.12)));
      c.mulAssign(float(1).sub(U.fade));
      return vec4(c, 1);
    })();
  }

  /** What the two passes draw this frame: a/b are { scene, camera }; b = null turns pass B off. */
  setPasses(a, b = null) {
    this.passA.scene = a ? a.scene : this.empty;
    this.passA.camera = a ? a.camera : this.emptyCam;
    this.bActive = !!b;
    if (b) { this.passB.scene = b.scene; this.passB.camera = b.camera; }
  }

  setQuality(q) {
    this.quality = q;
    this.passA.setResolution(q);
    this.passB.setResolution(q);
  }

  resize(w, h) {
    if (!this.renderer) return;
    this.renderer.setSize(w, h, false);
    this.u.aspect.value = w / h;
  }

  render() { this.post.render(); }
}
