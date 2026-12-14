// Full motion or calm. Calm by default when the system asks for reduced motion; the visitor's choice
// (the Motion switch) is remembered. ?full and ?calm force one for testing.
import { $ } from './dom.js';

const KEY = 'ortres:motion';

export function createMotion(app) {
  const params = new URLSearchParams(location.search);
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  app.full = params.has('full') || (!params.has('calm') && (saved ? saved === 'full' : !prefersReduced));

  const button = $('#motion');
  const listeners = [];

  function set(on, save) {
    app.full = on;
    button.setAttribute('aria-pressed', String(on));
    document.body.classList.toggle('is-calm', !on);
    listeners.forEach((fn) => fn(on));
    if (save) { try { localStorage.setItem(KEY, on ? 'full' : 'calm'); } catch { /* storage blocked */ } }
  }
  button.addEventListener('click', () => set(!app.full, true));

  return {
    set,
    /** fn(full) runs whenever the mode changes. */
    onChange: (fn) => listeners.push(fn),
  };
}
