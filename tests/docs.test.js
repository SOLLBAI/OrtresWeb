import { describe, expect, it } from 'vitest';
import { loadDocs } from '../src/docs/loader.js';
import { parseFrontmatter, renderMarkdown } from '../src/docs/markdown.js';
import { renderDocPage, resolveDocHref } from '../src/docs/render.js';

const docs = loadDocs();

describe('docs loader', () => {
  it('loads all 16 pages with metadata and linear prev/next navigation', () => {
    expect(docs.pages).toHaveLength(16);
    expect(docs.pages[0].slug).toBe('');
    expect(docs.pages[0].prev).toBeNull();
    expect(docs.pages[0].next).not.toBeNull();
    expect(docs.pages[docs.pages.length - 1].next).toBeNull();

    for (let i = 0; i < docs.pages.length; i += 1) {
      const page = docs.pages[i];
      expect(page.title.length).toBeGreaterThan(0);
      expect(page.description.length).toBeGreaterThan(0);
      if (i > 0) expect(page.prev.slug).toBe(docs.pages[i - 1].slug);
      if (i < docs.pages.length - 1) expect(page.next.slug).toBe(docs.pages[i + 1].slug);
    }
  });

  it('has no broken internal /docs links across any markdown file', () => {
    for (const page of docs.pages) {
      for (const [, rawHref] of page.rawMarkdown.matchAll(/\]\((\/docs[^)\s]*)\)/g)) {
        const cleanPath = rawHref.split('#')[0];
        const slug = cleanPath.replace(/^\/docs\/?/, '').replace(/\/+$/, '');
        expect(docs.bySlug.has(slug), `Broken link "${rawHref}" in ${page.file}`).toBe(true);
      }
    }
  });
});

describe('markdown renderer', () => {
  it('parses frontmatter with quoted strings and numbers', () => {
    const { data, content } = parseFrontmatter('---\ntitle: "Hello"\norder: 2\nslug: "a/b"\n---\n\n# Body\n');
    expect(data).toEqual({ title: 'Hello', order: 2, slug: 'a/b' });
    expect(content.trim()).toBe('# Body');
  });

  it('renders headings, toc, tables, code blocks, lists, inline code, and external links', () => {
    const md = [
      '# Title',
      '',
      'Read **bold**, *italic*, `t3 workflow show <run>`, and [GitHub](https://github.com/SOLLBAI/Ortres).',
      '',
      '## Section One',
      '',
      '- First',
      '- Second',
      '',
      '1. Step A',
      '2. Step B',
      '',
      '| Col A | Col B |',
      '| --- | --- |',
      '| Val 1 | [Install](/docs/getting-started/installation) |',
      '',
      '```sh',
      'echo "<tag>"',
      '```',
      '',
      '### Section One',
      '',
      '> Quoted line',
    ].join('\n');

    const { html, toc } = renderMarkdown(md, {
      resolveHref: (href) => resolveDocHref(href, '../../../'),
    });

    expect(toc).toEqual([
      { level: 2, id: 'section-one', text: 'Section One' },
      { level: 3, id: 'section-one-2', text: 'Section One' },
    ]);
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code>t3 workflow show &lt;run&gt;</code>');
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('<ul><li>First</li><li>Second</li></ul>');
    expect(html).toContain('<ol><li>Step A</li><li>Step B</li></ol>');
    expect(html).toContain('<div class="doc-table-wrap"><table>');
    expect(html).toContain('href="../../../docs/getting-started/installation/"');
    expect(html).toContain('&lt;tag&gt;');
    expect(html).toContain('<blockquote><p>Quoted line</p></blockquote>');
  });
});

describe('renderDocPage', () => {
  it('marks the active sidebar item, embeds search index, and uses relative root prefixes', () => {
    const indexPage = docs.bySlug.get('');
    const rootOut = renderDocPage(indexPage, docs, { rootPrefix: '../' });
    expect(rootOut.title).toBe('Ortres Documentation');
    expect(rootOut.bodyHtml).toContain('data-root="../"');
    expect(rootOut.bodyHtml).toContain('aria-current="page"');
    expect(rootOut.bodyHtml).toContain('src="../brand/ortres-mark-flat.svg"');
    expect(rootOut.bodyHtml).toContain('href="../docs/getting-started/what-is-ortres/"');
    expect(rootOut.bodyHtml).toContain('<script id="docs-index" type="application/json">');

    const nestedPage = docs.bySlug.get('getting-started/installation');
    const nestedOut = renderDocPage(nestedPage, docs, { rootPrefix: '../../../' });
    expect(nestedOut.title).toBe('Installation · Ortres Docs');
    expect(nestedOut.bodyHtml).toContain('data-root="../../../"');
    expect(nestedOut.bodyHtml).toContain('src="../../../brand/ortres-mark-flat.svg"');
    expect(nestedOut.bodyHtml).toContain('href="../../../docs/remote/mobile/"');
  });
});
