// Download section (#get): channel switcher (Stable / Beta), version metadata, and platform installer cards for
// Windows, macOS, and Linux. Pre-rendered from FALLBACK_RELEASES at build time, then refreshed from GitHub Releases.
import { $ } from '../utils/dom.js';
import { FALLBACK_RELEASES, GITHUB_REPO, GITHUB_URL } from '../config.js';
import { detectOS, fetchReleases, formatDate, formatSize, parseReleases } from '../services/releases.js';

const PLATFORMS = [
  {
    id: 'win',
    name: 'Windows',
    sub: 'Windows 10 / 11',
    icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5.5 10.6 4.4v7.1H3V5.5Zm8.6-1.3L21 2.8v8.7h-9.4V4.2ZM3 12.5h7.6v7.1L3 18.5v-6Zm8.6 0H21v8.7l-9.4-1.4v-7.3Z"/></svg>`,
  },
  {
    id: 'mac',
    name: 'macOS',
    sub: 'Apple Silicon & Intel',
    icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.63c-.02-2.16 1.77-3.2 1.85-3.25-1.01-1.48-2.58-1.68-3.13-1.7-1.32-.14-2.59.79-3.26.79-.67 0-1.71-.77-2.82-.75-1.45.02-2.79.85-3.53 2.15-1.52 2.63-.39 6.51 1.08 8.64.72 1.04 1.57 2.2 2.69 2.16 1.08-.04 1.49-.7 2.8-.7 1.3 0 1.67.7 2.81.68 1.16-.02 1.9-1.05 2.6-2.1.83-1.2 1.17-2.37 1.19-2.43-.03-.01-2.26-.87-2.28-3.49ZM14.2 6.26c.59-.72.99-1.72.88-2.72-.85.03-1.89.57-2.5 1.29-.55.63-1.03 1.65-.9 2.63.95.07 1.93-.48 2.52-1.2Z"/></svg>`,
  },
  {
    id: 'linux',
    name: 'Linux',
    sub: 'AppImage & Debian',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7l5 5-5 5M12 17h7"/></svg>`,
  },
];

const DL_ICON = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 2v9M4 7.5 8 11.5l4-4M3 14h10"/></svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'
));

const renderAssets = (assets, label) => {
  if (!assets?.length) return `<p class="rel-none">No ${esc(label)} build in this release.</p>`;
  return `<div class="rel-list">${assets.map((a) => `<a class="rel-item" href="${esc(a.url)}" rel="noopener noreferrer" download>
      <span class="rel-item-main"><span class="rel-label">${esc(a.label)}</span><span class="rel-ext">${esc(a.ext)}</span></span>
      <span class="rel-item-side"><span class="rel-size">${esc(formatSize(a.size))}</span>${DL_ICON}</span>
    </a>`).join('')}</div>`;
};

const renderGridHtml = (release, channel, visitorOS) => {
  if (!release) {
    const isStable = channel === 'stable';
    return `<div class="rel-empty">
      <p class="rel-empty-title">${isStable ? 'No stable release published yet.' : 'No beta release published yet.'}</p>
      <p class="rel-empty-sub">${isStable ? 'Ortres is currently shipping builds on the Beta channel.' : 'Check back soon or browse all releases on GitHub.'}</p>
      ${isStable ? `<button class="btn ghost sm" type="button" data-switch="beta">Switch to latest Beta</button>` : ''}
    </div>`;
  }
  return PLATFORMS.map((p) => {
    const isCurrent = visitorOS && visitorOS === p.id;
    return `<article class="rel-card" data-os="${p.id}"${isCurrent ? ' data-current="true"' : ''}>
      <header class="rel-card-head">
        <span class="rel-icon">${p.icon}</span>
        <div class="rel-title-wrap">
          <h3>${p.name}</h3>
          <p>${p.sub}</p>
        </div>
        ${isCurrent ? '<span class="rel-you">Your OS</span>' : ''}
      </header>
      ${renderAssets(release.platforms?.[p.id], p.name)}
    </article>`;
  }).join('');
};

const renderOptionsHtml = (list, activeTag) => list.map((r, i) => {
  const date = formatDate(r.publishedAt);
  const label = i === 0 ? `${r.tag} · Latest` : date ? `${r.tag} · ${date}` : r.tag;
  const sel = r.tag === activeTag ? ' selected' : '';
  return `<option value="${esc(r.tag)}"${sel}>${esc(label)}</option>`;
}).join('');

const renderInfoHtml = (release) => {
  if (!release) return `<span class="rel-meta-empty">Release channel empty</span>`;
  const parts = [];
  const date = formatDate(release.publishedAt);
  if (date) parts.push(`<span class="rel-date">${esc(date)}</span>`);
  if (release.htmlUrl) {
    parts.push(`<a class="rel-notes" href="${esc(release.htmlUrl)}" target="_blank" rel="noopener noreferrer">Release notes <span aria-hidden="true">↗</span></a>`);
  }
  return parts.join('<span class="rel-dot" aria-hidden="true">·</span>');
};

const defaultChannel = (data) => (data.stable ? 'stable' : 'beta');

const initialData = parseReleases(FALLBACK_RELEASES);
const initialChannel = defaultChannel(initialData);
const initialList = initialData.channels[initialChannel];

export const Releases = () => {
  const rel = initialList[0] ?? null;
  const stableTag = initialData.stable?.tag || 'Soon';
  const betaTag = initialData.beta?.tag || 'None';
  return `<p class="lbl"><span class="sq">■</span>Download</p>
      <h2 id="cta-h">Get Ortres <span class="ac">today.</span></h2>
      <p class="csub">Free and open source. Choose a release channel and download for your platform.</p>
      <div class="rel-bar">
        <div class="rel-tabs" id="rel-tabs" role="tablist" aria-label="Release channel">
          <button class="rel-tab" role="tab" type="button" data-channel="stable" aria-selected="${initialChannel === 'stable'}" tabindex="${initialChannel === 'stable' ? 0 : -1}">Stable <span class="rel-badge" data-badge="stable">${esc(stableTag)}</span></button>
          <button class="rel-tab" role="tab" type="button" data-channel="beta" aria-selected="${initialChannel === 'beta'}" tabindex="${initialChannel === 'beta' ? 0 : -1}">Beta <span class="rel-badge" data-badge="beta">${esc(betaTag)}</span></button>
        </div>
      </div>
      <div class="rel-meta" id="rel-meta">
        <select class="rel-select" id="rel-ver" aria-label="Release version"${initialList.length ? '' : ' hidden'}>${renderOptionsHtml(initialList, rel?.tag)}</select>
        <span class="rel-info" id="rel-info">${renderInfoHtml(rel)}</span>
      </div>
      <div class="rel-grid" id="rel-grid" role="tabpanel">${renderGridHtml(rel, initialChannel, null)}</div>
      <div class="row rel-actions">
        <a class="btn ghost sm" href="${GITHUB_URL}/releases" target="_blank" rel="noopener noreferrer">All releases on GitHub <span aria-hidden="true">↗</span></a>
        <a class="btn ghost sm" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">Star on GitHub <span aria-hidden="true">↗</span></a>
      </div>`;
};

export function initReleases() {
  const tablist = $('rel-tabs'), meta = $('rel-meta'), grid = $('rel-grid');
  const verSelect = $('rel-ver'), info = $('rel-info');
  if (!tablist || !meta || !grid || !verSelect || !info) return;

  const tabs = [...tablist.querySelectorAll('.rel-tab')];
  const visitorOS = detectOS();
  let data = parseReleases(FALLBACK_RELEASES);
  let channel = defaultChannel(data);
  let selected = { stable: null, beta: null };
  let userPicked = false;

  const currentList = () => data.channels?.[channel] || [];
  const currentRelease = () => {
    const list = currentList();
    if (!list.length) return null;
    const tag = selected[channel];
    return (tag && list.find((r) => r.tag === tag)) || list[0];
  };

  const updateBadges = () => {
    const sb = tablist.querySelector('[data-badge="stable"]');
    const bb = tablist.querySelector('[data-badge="beta"]');
    if (sb) sb.textContent = data.stable?.tag || 'Soon';
    if (bb) bb.textContent = data.beta?.tag || 'None';
  };

  const render = (syncOptions = true) => {
    const list = currentList();
    const rel = currentRelease();
    tabs.forEach((b) => {
      const on = b.dataset.channel === channel;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    updateBadges();
    if (syncOptions) {
      verSelect.hidden = list.length === 0;
      verSelect.innerHTML = renderOptionsHtml(list, rel?.tag);
    }
    if (rel && verSelect.value !== rel.tag) verSelect.value = rel.tag;
    info.innerHTML = renderInfoHtml(rel);
    grid.innerHTML = renderGridHtml(rel, channel, visitorOS);
    const sw = grid.querySelector('[data-switch]');
    if (sw) {
      sw.onclick = () => {
        userPicked = true;
        channel = sw.dataset.switch;
        render(true);
      };
    }
  };

  verSelect.onchange = () => {
    selected[channel] = verSelect.value;
    render(false);
  };

  tabs.forEach((b, i) => {
    b.onclick = () => {
      userPicked = true;
      channel = b.dataset.channel;
      render(true);
    };
    b.onkeydown = (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      userPicked = true;
      channel = next.dataset.channel;
      render(true);
    };
  });

  render(true);

  fetchReleases(GITHUB_REPO).then((live) => {
    if (!live || (!live.stable && !live.beta)) return;
    data = live;
    for (const ch of ['stable', 'beta']) {
      const list = data.channels?.[ch] || [];
      if (selected[ch] && !list.some((r) => r.tag === selected[ch])) selected[ch] = null;
    }
    if (!userPicked) channel = defaultChannel(data);
    render(true);
  });
}
