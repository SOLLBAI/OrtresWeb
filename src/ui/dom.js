// DOM helpers the page modules share.
export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];

const status = () => $('#status');
/** Say something to screen readers through the page's live region. */
export function announce(text) {
  status().textContent = '';
  requestAnimationFrame(() => { status().textContent = text; });
}

/** Show an overlay at opacity o, hiding it entirely (visibility) once it is gone. Skips tiny changes. */
export function setOpacity(el, o, last) {
  if (last !== undefined && Math.abs(o - last) <= 0.002) return last;
  el.style.opacity = o.toFixed(3);
  el.style.visibility = o > 0.004 ? 'visible' : 'hidden';
  return o;
}
