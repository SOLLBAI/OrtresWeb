// Vite plugin that serves /docs/* in dev and emits static docs/**/index.html pages during build.
import fs from 'node:fs';
import path from 'node:path';
import { loadDocs } from './loader.js';
import { escapeHtml } from './markdown.js';
import { renderDocPage } from './render.js';

function injectDocHtml(template, { title, description, bodyHtml }, rootPrefix) {
  const headTags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
  ].join('\n');

  let out = template
    .replace(/<!-- docs-head -->/, () => headTags)
    .replace(/<!-- docs-page -->/, () => bodyHtml);

  // Rewrite root/relative asset & brand URLs so nested pages (e.g. docs/a/b/index.html) resolve cleanly.
  if (rootPrefix !== './') {
    out = out
      .replace(/(href|src)="\.\/assets\//g, `$1="${rootPrefix}assets/`)
      .replace(/(href|src)="\/assets\//g, `$1="${rootPrefix}assets/`)
      .replace(/(href|src)="\.\/brand\//g, `$1="${rootPrefix}brand/`);
  }

  return out;
}

export function docsPlugin() {
  let rootDir = process.cwd();

  return {
    name: 'ortres-docs',
    enforce: 'post',

    configResolved(config) {
      rootDir = config.root;
    },

    configureServer(server) {
      const contentDir = path.join(rootDir, 'src', 'content', 'docs', 'web');
      server.watcher.add(contentDir);
      server.watcher.on('change', (file) => {
        if (file.startsWith(contentDir)) {
          server.ws.send({ type: 'full-reload' });
        }
      });

      // Registered directly (not in a returned post-hook) so /docs/* intercepts before Vite's static server.
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '';
        const qIdx = rawUrl.indexOf('?');
        const pathname = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
        const search = qIdx === -1 ? '' : rawUrl.slice(qIdx);

        const match = pathname.match(/^\/docs(?:\/(.*))?$/);
        if (!match) {
          next();
          return;
        }

        if (pathname === '/docs') {
          res.statusCode = 302;
          res.setHeader('Location', `/docs/${search}`);
          res.end();
          return;
        }

        const slug = (match[1] || '').replace(/\/+$/, '');
        // Do not intercept direct static asset requests under /docs/ if any ever exist.
        if (/\.[a-z0-9]+$/i.test(slug) && !slug.endsWith('.html')) {
          next();
          return;
        }

        try {
          const docs = loadDocs(contentDir);
          const page = docs.bySlug.get(slug.replace(/\/index\.html$/, '').replace(/\.html$/, ''));
          if (!page) {
            next();
            return;
          }

          const templatePath = path.join(rootDir, 'docs.html');
          const template = fs.readFileSync(templatePath, 'utf8');
          const rendered = renderDocPage(page, docs, { rootPrefix: '/' });
          const html = injectDocHtml(template, rendered, '/');
          const transformed = await server.transformIndexHtml(req.url, html);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(transformed);
        } catch (err) {
          next(err);
        }
      });
    },

    generateBundle(_, bundle) {
      const docsEntry = bundle['docs.html'];
      if (!docsEntry || docsEntry.type !== 'asset') return;

      const template = String(docsEntry.source);
      const contentDir = path.join(rootDir, 'src', 'content', 'docs', 'web');
      const docs = loadDocs(contentDir);

      for (const page of docs.pages) {
        const fileName = page.slug ? `docs/${page.slug}/index.html` : 'docs/index.html';
        const depth = fileName.split('/').length - 1;
        const rootPrefix = '../'.repeat(depth);
        const rendered = renderDocPage(page, docs, { rootPrefix });
        const source = injectDocHtml(template, rendered, rootPrefix);

        this.emitFile({
          type: 'asset',
          fileName,
          source,
        });
      }

      delete bundle['docs.html'];
    },
  };
}
