// The Download buttons: they point at the visitor's platform when a link for it exists (src/config.js),
// list the other platforms below, and stay hidden until at least one link is set.
import { DOWNLOADS } from '../config.js';
import { $, $$ } from './dom.js';

const NAMES = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };

function detectPlatform() {
  const p = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent).toLowerCase();
  if (/android|iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase())) return null;
  if (p.includes('win')) return 'windows';
  if (p.includes('mac')) return 'macos';
  if (p.includes('linux') || p.includes('x11')) return 'linux';
  return null;
}

export function setupDownloads() {
  const available = Object.keys(NAMES).filter((k) => DOWNLOADS[k]);
  if (!available.length) return;
  const mine = detectPlatform();
  const primary = available.includes(mine) ? mine : available[0];
  // always name the platform: on a phone or an unknown system the visitor still sees what they get
  const label = `Download for ${NAMES[primary]}`;

  for (const a of $$('[data-download]')) {
    a.href = DOWNLOADS[primary];
    a.hidden = false;
    // the header button stays short; the one in the last shot names the platform
    if (!a.closest('.hdr')) a.textContent = label;
  }
  const others = available.filter((k) => k !== primary);
  const othersEl = $('#download-others');
  if (others.length) {
    othersEl.append('Also for ');
    others.forEach((k, i) => {
      if (i) othersEl.append(' · ');
      const link = Object.assign(document.createElement('a'), { href: DOWNLOADS[k], textContent: NAMES[k] });
      othersEl.append(link);
    });
    othersEl.hidden = false;
  }
  $('#download-note').hidden = true;
}
