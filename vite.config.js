import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vite';
import { Page } from './src/components/Page.js';
import { docsPlugin } from './src/docs/plugin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The page's sections are components (src/components); they are rendered into index.html here, so the HTML stays
// static. Relative base: the built dist/ works from any folder or static host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        docs: path.resolve(__dirname, 'docs.html'),
      },
    },
  },
  plugins: [
    {
      name: 'render-page',
      transformIndexHtml: (html) => (html.includes('<!-- page -->') ? html.replace(/<!-- page -->\r*\n?/, () => Page()) : html),
    },
    docsPlugin(),
  ],
});
