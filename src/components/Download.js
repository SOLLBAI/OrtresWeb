// Install by command: one tab per method (curl, PowerShell, npx), the OS it suits on the right, the command lines
// in a box with a Copy column. The download button's label follows the visitor's OS. Both come from src/config.js.
import { $ } from '../utils/dom.js';
import { DOWNLOADS, INSTALL } from '../config.js';

const tab = (k) => `<button class="tab" role="tab" data-tab="${k}" type="button">${k}</button>`;

export const Download = () => `<div class="dl" id="dl">
          <div class="dlh">
            <div class="tabs" role="tablist" aria-label="Install method">${Object.keys(INSTALL).map(tab).join('')}</div>
            <span class="dlos" id="dlos"></span>
          </div>
          <div class="cmd" role="tabpanel"><code id="dlcmd"></code><button class="copy" id="dlcopy" type="button" aria-label="Copy install command">Copy</button></div>
        </div>`;

export function initDownload() {
  const cmd = $('dlcmd'), btn = $('dlbtn'), copy = $('dlcopy'), os = $('dlos');
  const tabs = [...document.querySelectorAll('#dl .tab')];
  let lines = [];

  const setTab = (k) => {
    const m = INSTALL[k];
    lines = m.lines;
    cmd.replaceChildren(...m.lines.map((l) => {
      const row = document.createElement('span');
      row.dataset.sh = m.sh; row.textContent = l;
      return row;
    }));
    os.textContent = m.os;
    tabs.forEach((b) => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  };

  tabs.forEach((b, i) => {
    b.onclick = () => setTab(b.dataset.tab);
    b.onkeydown = (e) => {                                 // ← → move between tabs (standard tablist keys)
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); setTab(next.dataset.tab);
    };
  });

  const pf = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  const d = DOWNLOADS[/mac|iphone|ipad/.test(pf) ? 'mac' : /linux|android|x11|cros/.test(pf) ? 'linux' : 'win'];
  btn.lastElementChild.textContent = 'Download for ' + d.name; btn.href = d.url;
  setTab(d.tab);

  let reset = 0;
  copy.onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(lines.join('\n')); ok = true; } catch {
      // No clipboard permission: select the command so the visitor can copy it themselves.
      const r = document.createRange(); r.selectNodeContents(cmd);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { ok = document.execCommand('copy'); } catch { ok = false; }
    }
    copy.textContent = ok ? 'Copied' : /mac/i.test(navigator.platform) ? '⌘ + C' : 'Ctrl + C';
    clearTimeout(reset); reset = setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
  };
  btn.addEventListener('click', (e) => { if (btn.getAttribute('href') === '#') e.preventDefault(); });
}
