// Pure HTML renderer for documentation pages (no DOM, safe in Node and Vite build hooks).
import { GITHUB_URL } from '../config.js';
import { escapeHtml, renderMarkdown } from './markdown.js';

const GITHUB_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

export function docUrl(slug, rootPrefix = '/') {
  const clean = String(slug ?? '').replace(/^\/+|\/+$/g, '');
  return clean ? `${rootPrefix}docs/${clean}/` : `${rootPrefix}docs/`;
}

export function resolveDocHref(href, rootPrefix = '/') {
  const hashIdx = href.indexOf('#');
  const pathPart = hashIdx === -1 ? href : href.slice(0, hashIdx);
  const hashPart = hashIdx === -1 ? '' : href.slice(hashIdx);
  const slug = pathPart.replace(/^\/docs\/?/, '').replace(/\/+$/, '');
  return `${docUrl(slug, rootPrefix)}${hashPart}`;
}

function buildSearchIndex(docs) {
  return docs.pages.map((p) => {
    const { toc } = renderMarkdown(p.rawMarkdown);
    return {
      title: p.title,
      description: p.description,
      category: p.category,
      slug: p.slug,
      headings: toc.map((item) => item.text),
    };
  });
}

function safeJsonForScript(data) {
  return JSON.stringify(data).replace(/<\//g, '<\\/');
}

export function renderDocPage(page, docs, { rootPrefix = '/' } = {}) {
  const { html: articleHtml, toc } = renderMarkdown(page.rawMarkdown, {
    resolveHref: (href) => resolveDocHref(href, rootPrefix),
  });

  const sidebarHtml = docs.sections
    .map((section) => {
      const links = section.items
        .map((item) => {
          const active = item.slug === page.slug;
          const cls = active ? ' class="is-active"' : '';
          const aria = active ? ' aria-current="page"' : '';
          return `<a href="${escapeHtml(docUrl(item.slug, rootPrefix))}"${cls}${aria}>${escapeHtml(item.title)}</a>`;
        })
        .join('');
      return `<div class="docs-group"><h3>${escapeHtml(section.title)}</h3><div class="docs-group-links">${links}</div></div>`;
    })
    .join('');

  const tocHtml = toc.length
    ? toc
        .map((item) => {
          const cls = item.level === 3 ? ' class="is-sub"' : '';
          return `<a href="#${escapeHtml(item.id)}"${cls}>${escapeHtml(item.text)}</a>`;
        })
        .join('')
    : '<span class="docs-toc-empty">No subsections</span>';

  const prevHtml = page.prev
    ? `<a class="doc-pager-link is-prev" href="${escapeHtml(docUrl(page.prev.slug, rootPrefix))}"><span class="doc-pager-label">Previous</span><span class="doc-pager-title">← ${escapeHtml(page.prev.title)}</span></a>`
    : '<span></span>';

  const nextHtml = page.next
    ? `<a class="doc-pager-link is-next" href="${escapeHtml(docUrl(page.next.slug, rootPrefix))}"><span class="doc-pager-label">Next</span><span class="doc-pager-title">${escapeHtml(page.next.title)} →</span></a>`
    : '<span></span>';

  const searchIndex = buildSearchIndex(docs);

  const bodyHtml = `<header class="docs-top">
  <div class="docs-top-left">
    <button type="button" class="docs-menu-btn" id="docs-menu-btn" aria-label="Toggle documentation navigation" aria-controls="docs-side" aria-expanded="false">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
    <a class="docs-brand" href="${escapeHtml(rootPrefix)}" aria-label="Ortres home">
      <img class="mark" src="${escapeHtml(rootPrefix)}brand/ortres-mark-flat.svg" alt="" width="24" height="24">
      <img class="wm" src="${escapeHtml(rootPrefix)}brand/ortres-wordmark.svg" alt="Ortres" width="96" height="14">
    </a>
    <a class="docs-badge" href="${escapeHtml(docUrl('', rootPrefix))}">Docs</a>
  </div>
  <div class="docs-search-wrap" role="search">
    <svg class="docs-search-ico" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M14.5 14.5L18 18M9 15a6 6 0 100-12 6 6 0 000 12z"/></svg>
    <input id="docs-search" type="search" placeholder="Search documentation…" autocomplete="off" spellcheck="false" aria-label="Search documentation">
    <kbd class="docs-search-kbd" aria-hidden="true">/</kbd>
    <div class="docs-search-results" id="docs-search-results" role="listbox" hidden></div>
  </div>
  <div class="docs-top-right">
    <a class="docs-home-link" href="${escapeHtml(rootPrefix)}">Home</a>
    <a class="docs-gh" href="${escapeHtml(GITHUB_URL)}" target="_blank" rel="noopener noreferrer" aria-label="Ortres on GitHub">${GITHUB_ICON}</a>
    <a class="docs-get" href="${escapeHtml(rootPrefix)}#get">Get Ortres</a>
  </div>
</header>
<div class="docs-shell" data-root="${escapeHtml(rootPrefix)}">
  <div class="docs-backdrop" id="docs-backdrop" hidden></div>
  <aside class="docs-side" id="docs-side" aria-label="Documentation navigation">
    <nav class="docs-side-nav">${sidebarHtml}</nav>
  </aside>
  <main class="docs-main" id="docs-main">
    <div class="docs-main-inner">
      <div class="docs-eyebrow">${escapeHtml(page.category)}</div>
      <article class="doc-prose">
        ${articleHtml}
      </article>
      <nav class="doc-pager" aria-label="Pagination">
        ${prevHtml}
        ${nextHtml}
      </nav>
      <footer class="docs-foot">
        <span>© 2026 Ortres · MIT</span>
        <span class="docs-foot-links">
          <a href="${escapeHtml(GITHUB_URL)}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="${escapeHtml(rootPrefix)}">Back to Ortres</a>
        </span>
      </footer>
    </div>
  </main>
  <aside class="docs-toc" aria-label="On this page">
    <div class="docs-toc-inner">
      <div class="docs-toc-title">On this page</div>
      <nav class="docs-toc-nav">${tocHtml}</nav>
    </div>
  </aside>
</div>
<script id="docs-index" type="application/json">${safeJsonForScript(searchIndex)}</script>`;

  const pageTitle = page.slug === '' ? 'Ortres Documentation' : `${page.title} · Ortres Docs`;
  return {
    title: pageTitle,
    description: page.description || 'Ortres documentation: install, configure, and run AI coding agents.',
    bodyHtml,
  };
}
