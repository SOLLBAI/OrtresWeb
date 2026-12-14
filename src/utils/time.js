const T0 = performance.now();
/** Seconds since the page loaded: the clock for ripples, grain and the reveal. */
export const rtNow = () => (performance.now() - T0) / 1000;
