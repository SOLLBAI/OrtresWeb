// Node-only docs loader: reads sidebar.json and every referenced Markdown file from src/content/docs/web/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './markdown.js';

const DEFAULT_CONTENT_DIR = fileURLToPath(new URL('../content/docs/web', import.meta.url));

function normalizeSlug(slug) {
  return String(slug ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
}

export function loadDocs(contentDir = DEFAULT_CONTENT_DIR) {
  const sidebarPath = path.join(contentDir, 'sidebar.json');
  const sidebar = JSON.parse(fs.readFileSync(sidebarPath, 'utf8'));

  const sections = [];
  const pages = [];

  for (const section of sidebar.sections || []) {
    const items = [];
    for (const entry of section.items || []) {
      const filePath = path.join(contentDir, entry.file);
      const raw = fs.readFileSync(filePath, 'utf8');
      const { data, content } = parseFrontmatter(raw);
      const slug = normalizeSlug(entry.slug ?? data.slug ?? '');
      const title = data.title || entry.title;
      const sidebarTitle = entry.title || title;
      const page = {
        title,
        sidebarTitle,
        description: data.description || '',
        slug,
        category: section.title || data.category || 'Documentation',
        file: entry.file,
        rawMarkdown: content,
        prev: null,
        next: null,
      };
      pages.push(page);
      items.push({
        title: sidebarTitle,
        slug,
        file: entry.file,
      });
    }
    sections.push({ title: section.title, items });
  }

  for (let i = 0; i < pages.length; i += 1) {
    if (i > 0) {
      pages[i].prev = { title: pages[i - 1].sidebarTitle, slug: pages[i - 1].slug };
    }
    if (i < pages.length - 1) {
      pages[i].next = { title: pages[i + 1].sidebarTitle, slug: pages[i + 1].slug };
    }
  }

  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  return { sections, pages, bySlug, contentDir };
}
