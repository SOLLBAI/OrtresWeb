// Pure Markdown and YAML frontmatter renderer for static docs generation (Node-safe, no DOM).

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripMarkdown(text) {
  return String(text)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export function slugify(text) {
  const base = stripMarkdown(text)
    .toLowerCase()
    .replace(/&[a-z0-9#]+;/gi, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || 'section';
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

export function parseFrontmatter(raw) {
  const text = String(raw).replace(/\r\n?/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return { data: {}, content: text };

  const data = {};
  for (const line of match[1].split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1);
    data[key] = unquote(val);
  }
  return { data, content: text.slice(match[0].length) };
}

function renderInline(text, resolveHref) {
  const codes = [];
  let out = String(text).replace(/`([^`]+)`/g, (_, code) => {
    const id = codes.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `\u0000CODE${id}\u0000`;
  });

  out = escapeHtml(out);

  // Links: [label](href)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, rawHref) => {
    const unescapedHref = rawHref.replace(/&amp;/g, '&');
    let href = unescapedHref;
    let extra = '';
    if (/^https?:\/\//i.test(unescapedHref)) {
      extra = ' target="_blank" rel="noopener noreferrer"';
    } else if (unescapedHref === '/docs' || unescapedHref.startsWith('/docs/') || unescapedHref.startsWith('/docs#')) {
      href = resolveHref ? resolveHref(unescapedHref) : unescapedHref;
    }
    return `<a href="${escapeHtml(href)}"${extra}>${label}</a>`;
  });

  // Bold then italic.
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^\*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codes[Number(idx)]);
  return out;
}

function splitTableRow(line) {
  let row = line.trim();
  if (row.startsWith('|')) row = row.slice(1);
  if (row.endsWith('|')) row = row.slice(0, -1);
  return row.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function isBlockStart(line, nextLine) {
  const t = line.trim();
  if (!t) return true;
  if (/^```/.test(t)) return true;
  if (/^#{1,4}\s+/.test(t)) return true;
  if (/^>\s?/.test(t)) return true;
  if (/^[-*]\s+/.test(t)) return true;
  if (/^\d+\.\s+/.test(t)) return true;
  if (/^\|/.test(t) && nextLine && isTableSeparator(nextLine)) return true;
  return false;
}

export function renderMarkdown(markdown, { resolveHref } = {}) {
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
  const html = [];
  const toc = [];
  const seenIds = new Map();

  const nextId = (text) => {
    const base = slugify(text);
    const count = seenIds.get(base) ?? 0;
    seenIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block.
    const fence = trimmed.match(/^```([\w-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || 'text';
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const code = escapeHtml(codeLines.join('\n'));
      html.push(
        `<div class="doc-code"><div class="doc-code-bar"><span>${escapeHtml(lang)}</span><button type="button" class="doc-copy" data-copy aria-label="Copy code">Copy</button></div><pre><code class="lang-${escapeHtml(lang)}">${code}</code></pre></div>`,
      );
      continue;
    }

    // Heading (# .. ####).
    const heading = trimmed.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      const rawText = heading[2];
      const inner = renderInline(rawText, resolveHref);
      if (level === 2 || level === 3) {
        const plain = stripMarkdown(rawText);
        const id = nextId(plain);
        toc.push({ level, id, text: plain });
        html.push(
          `<h${level} id="${escapeHtml(id)}">${inner}<a class="doc-anchor" href="#${escapeHtml(id)}" aria-label="Link to section ${escapeHtml(plain)}">#</a></h${level}>`,
        );
      } else {
        html.push(`<h${level}>${inner}</h${level}>`);
      }
      i += 1;
      continue;
    }

    // GFM table.
    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitTableRow(lines[i].trim()));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h, resolveHref)}</th>`).join('')}</tr></thead>`;
      const tbody = rows.length
        ? `<tbody>${rows.map((r) => `<tr>${headers.map((_, ci) => `<td>${renderInline(r[ci] ?? '', resolveHref)}</td>`).join('')}</tr>`).join('')}</tbody>`
        : '';
      html.push(`<div class="doc-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote.
    if (/^>\s?/.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const inner = renderMarkdown(quoteLines.join('\n'), { resolveHref }).html;
      html.push(`<blockquote>${inner}</blockquote>`);
      continue;
    }

    // Unordered list.
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      html.push(`<ul>${items.map((item) => `<li>${renderInline(item, resolveHref)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list.
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      html.push(`<ol>${items.map((item) => `<li>${renderInline(item, resolveHref)}</li>`).join('')}</ol>`);
      continue;
    }

    // Paragraph.
    const paraLines = [];
    while (i < lines.length) {
      if (paraLines.length > 0 && isBlockStart(lines[i], lines[i + 1])) break;
      paraLines.push(lines[i].trim());
      i += 1;
    }
    html.push(`<p>${renderInline(paraLines.join(' '), resolveHref)}</p>`);
  }

  return { html: html.join('\n'), toc };
}
