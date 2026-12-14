// Adaptive resolution: integrated GPUs drop the render scale (down to 60%) before they drop frames,
// and climb back when there is headroom.
const MIN = 0.6;
const SLOW = 1 / 42, FAST = 1 / 57; // average frame time thresholds, in seconds

export function createAdaptiveQuality(stage) {
  const s = { acc: 0, n: 0, t: 0, q: 1, cool: 2 };
  /** Feed the raw frame time (seconds) once a frame. */
  return function sample(raw) {
    if (raw > 0.1 || document.hidden) return;
    s.acc += raw; s.n++; s.t += raw; s.cool -= raw;
    if (s.t < 1.5) return;
    const avg = s.acc / s.n;
    s.acc = s.n = s.t = 0;
    if (s.cool > 0) return;
    let q = s.q;
    if (avg > SLOW && q > MIN) q = Math.max(MIN, +(q - 0.15).toFixed(2));
    else if (avg < FAST && q < 1) q = Math.min(1, +(q + 0.1).toFixed(2));
    if (q !== s.q) { s.q = q; stage.setQuality(q); s.cool = 3; }
  };
}
