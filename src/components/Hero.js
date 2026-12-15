// First section: the jellyfish scene (features/ocean) behind the headline, the download block and three badges.
import { $ } from '../utils/dom.js';
import { LiveButton } from './LiveButton.js';
import { Download } from './Download.js';

export const Hero = () => `<section class="hero" id="top" aria-labelledby="hero-h">
    <div class="view" id="vOcean">
      <canvas class="vc" role="img" aria-label="A glowing jellyfish in dark water with a school of small silver fish around it, drawn in dots"></canvas>
      <canvas class="vg" aria-hidden="true"></canvas>
    </div>
    <div class="wrap sec hfr">
      <div class="hmeta">
        <p class="lbl"><span class="sq">■</span>A GUI for coding agents</p>
        ${LiveButton()}
      </div>
      <div class="hl">
        <h1 id="hero-h">One app for<br><span class="ac"><span id="tw" aria-hidden="true">every coding agent.</span><span class="sr">every coding agent.</span></span></h1>
        <p class="lead">Run Claude Code, Codex, Cursor and other coding agents in one app, on the subscriptions you already have.</p>
        <div class="row">
          <a class="btn" id="dlbtn" href="#get"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 2v9M4 7.5 8 11.5l4-4M3 14h10"/></svg><span>Download</span></a>
          <a class="btn ghost" href="./docs/">Read the docs <span aria-hidden="true">↗</span></a>
        </div>
        ${Download()}
      </div>
      <div class="badges"><span><i class="sq">■</i>MIT licensed</span><span><i class="sq">■</i>Windows · macOS · Linux</span><span><i class="sq">■</i>Desktop · Web · Mobile</span></div>
    </div>
  </section>`;

// The headline's second line types itself: hold a phrase, delete it, type the next, repeat.
const PHRASES = ['every coding agent.', 'Claude Code.', 'Codex.', 'Cursor.', 'OpenCode.'].map((s) => [...s.normalize('NFC')]);
let typing = false;
export function startTyping() {
  if (typing) return;
  typing = true;
  const el = $('tw');
  let i = 0, n = PHRASES[0].length, deleting = true;
  const step = () => {
    const s = PHRASES[i];
    if (deleting) {
      el.textContent = s.slice(0, --n).join('');
      if (n > 0) return setTimeout(step, 28);
      deleting = false; i = (i + 1) % PHRASES.length;
      return setTimeout(step, 380);
    }
    el.textContent = s.slice(0, ++n).join('');
    if (n < s.length) return setTimeout(step, 55 + 45 * Math.random());
    deleting = true; setTimeout(step, 2800);
  };
  setTimeout(step, 3400);
}
