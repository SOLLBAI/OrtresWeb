// Install by command: OS tabs, the command for the chosen OS, a copy button, and the download button's label.
import { $ } from '../util.js';
import { DOWNLOADS } from '../config.js';

export function initDownload() {
  const cmd = $('dlcmd'), btn = $('dlbtn'), copy = $('dlcopy');
  const tabs = [...document.querySelectorAll('#dl .tab')];

  const setOS = (k) => {
    const d = DOWNLOADS[k];
    cmd.textContent = d.cmd; cmd.dataset.sh = d.sh;
    btn.lastElementChild.textContent = 'Download for ' + d.name; btn.href = d.url;
    tabs.forEach((b) => { const on = b.dataset.os === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  };

  tabs.forEach((b, i) => {
    b.onclick = () => setOS(b.dataset.os);
    b.onkeydown = (e) => {                                 // ← → move between tabs (standard tablist keys)
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); setOS(next.dataset.os);
    };
  });

  const pf = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  setOS(/mac|iphone|ipad/.test(pf) ? 'mac' : /linux|android|x11|cros/.test(pf) ? 'linux' : 'win');

  let reset = 0;
  copy.onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(cmd.textContent); ok = true; } catch {
      // No clipboard permission: select the command so the visitor can copy it themselves.
      const r = document.createRange(); r.selectNodeContents(cmd);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { ok = document.execCommand('copy'); } catch { ok = false; }
    }
    copy.textContent = ok ? 'Copied ✓' : /mac/i.test(navigator.platform) ? '⌘ + C' : 'Ctrl + C';
    clearTimeout(reset); reset = setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
  };
  btn.addEventListener('click', (e) => { if (btn.getAttribute('href') === '#') e.preventDefault(); });
}
