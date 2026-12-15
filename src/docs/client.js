// Client-side enhancements for the static documentation pages: drawer, copy buttons, TOC spy, and search.

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function docUrl(slug, rootPrefix) {
  const clean = String(slug || '').replace(/^\/+|\/+$/g, '');
  return clean ? `${rootPrefix}docs/${clean}/` : `${rootPrefix}docs/`;
}

function initSidebar() {
  const btn = document.getElementById('docs-menu-btn');
  const side = document.getElementById('docs-side');
  const backdrop = document.getElementById('docs-backdrop');
  if (!btn || !side || !backdrop) return;

  const setOpen = (open) => {
    side.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('docs-lock', open);
  };

  btn.addEventListener('click', () => setOpen(!side.classList.contains('is-open')));
  backdrop.addEventListener('click', () => setOpen(false));
  side.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && side.classList.contains('is-open')) setOpen(false);
  });
}

function initCopyButtons() {
  document.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-copy]');
    if (!btn) return;
    const block = btn.closest('.doc-code');
    const code = block?.querySelector('pre code');
    if (!code) return;

    const text = code.textContent || '';
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
      btn.classList.add('is-copied');
      setTimeout(() => {
        btn.textContent = 'Copy';
        btn.classList.remove('is-copied');
      }, 1800);
    } catch {
      btn.textContent = 'Failed';
      setTimeout(() => {
        btn.textContent = 'Copy';
      }, 1800);
    }
  });
}

function initTocSpy() {
  const tocLinks = [...document.querySelectorAll('.docs-toc-nav a[href^="#"]')];
  if (!tocLinks.length) return;

  const headings = tocLinks
    .map((link) => {
      const id = decodeURIComponent(link.getAttribute('href').slice(1));
      return { link, el: document.getElementById(id) };
    })
    .filter((entry) => entry.el);

  if (!headings.length) return;

  const setActive = (id) => {
    for (const item of headings) {
      const match = item.el.id === id;
      item.link.classList.toggle('is-active', match);
    }
  };

  setActive(headings[0].el.id);

  const visible = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      if (visible.size > 0) {
        const first = headings.find((h) => visible.has(h.el.id));
        if (first) setActive(first.el.id);
      }
    },
    { rootMargin: '-80px 0px -65% 0px', threshold: 0 },
  );

  for (const h of headings) observer.observe(h.el);
}

function initSearch() {
  const input = document.getElementById('docs-search');
  const resultsEl = document.getElementById('docs-search-results');
  const indexEl = document.getElementById('docs-index');
  const shell = document.querySelector('.docs-shell');
  if (!input || !resultsEl || !indexEl || !shell) return;

  let index = [];
  try {
    index = JSON.parse(indexEl.textContent || '[]');
  } catch {
    return;
  }

  const rootPrefix = shell.dataset.root || '/';
  let activeIdx = -1;
  let matches = [];

  const close = () => {
    resultsEl.hidden = true;
    resultsEl.innerHTML = '';
    activeIdx = -1;
    matches = [];
  };

  const render = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      close();
      return;
    }

    matches = index
      .map((item) => {
        const title = item.title.toLowerCase();
        const desc = (item.description || '').toLowerCase();
        const cat = (item.category || '').toLowerCase();
        const headings = (item.headings || []).map((h) => h.toLowerCase());
        let score = 0;
        if (title.includes(q)) score += title.startsWith(q) ? 10 : 6;
        if (cat.includes(q)) score += 3;
        if (headings.some((h) => h.includes(q))) score += 4;
        if (desc.includes(q)) score += 2;
        return score > 0 ? { item, score } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((entry) => entry.item);

    if (!matches.length) {
      resultsEl.innerHTML = '<div class="docs-search-empty">No matching pages found.</div>';
      resultsEl.hidden = false;
      activeIdx = -1;
      return;
    }

    activeIdx = 0;
    resultsEl.innerHTML = matches
      .map((item, idx) => {
        const cls = idx === 0 ? ' class="is-active"' : '';
        const href = docUrl(item.slug, rootPrefix);
        return `<a href="${escapeAttr(href)}" role="option"${cls}><span class="docs-search-cat">${escapeAttr(item.category)}</span><span class="docs-search-title">${escapeAttr(item.title)}</span><span class="docs-search-desc">${escapeAttr(item.description)}</span></a>`;
      })
      .join('');
    resultsEl.hidden = false;
  };

  const updateActive = () => {
    const items = resultsEl.querySelectorAll('a');
    items.forEach((el, idx) => el.classList.toggle('is-active', idx === activeIdx));
  };

  input.addEventListener('input', () => render(input.value));
  input.addEventListener('focus', () => {
    if (input.value.trim()) render(input.value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close();
      input.blur();
      return;
    }
    if (!matches.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIdx = (activeIdx + 1) % matches.length;
      updateActive();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIdx = (activeIdx - 1 + matches.length) % matches.length;
      updateActive();
    } else if (event.key === 'Enter' && activeIdx >= 0) {
      event.preventDefault();
      window.location.href = docUrl(matches[activeIdx].slug, rootPrefix);
    }
  });

  document.addEventListener('keydown', (event) => {
    const tag = document.activeElement?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
    if ((event.key === '/' && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      input.focus();
      input.select();
    }
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.docs-search-wrap')) close();
  });
}

export function initDocs() {
  initSidebar();
  initCopyButtons();
  initTocSpy();
  initSearch();
}
