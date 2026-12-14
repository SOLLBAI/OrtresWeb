// ■ LIVE: pause or resume every motion on the page (jellyfish, fish, waves).
import { $ } from '../utils/dom.js';
import { S, setPaused as setPausedFlag } from '../state.js';

export const LiveButton = () => `<button class="live" id="live" type="button" aria-label="Pause motion"><i></i><span>LIVE</span></button>`;

let onChange = () => {};

export function setPaused(on) {
  setPausedFlag(on);
  const btn = $('live');
  btn.classList.toggle('off', on);
  btn.lastElementChild.textContent = on ? 'PAUSED' : 'LIVE';
  btn.setAttribute('aria-label', on ? 'Play motion' : 'Pause motion');
  onChange(on);
}

/** `change(on)` runs after every pause / resume. */
export function initLive(change) {
  onChange = change;
  $('live').addEventListener('click', () => setPaused(!S.paused));
}
