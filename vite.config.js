import { defineConfig } from 'vite';
import { Page } from './src/components/Page.js';

// The page's sections are components (src/components); they are rendered into index.html here, so the HTML stays
// static. Relative base: the built dist/ works from any folder or static host.
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  plugins: [{ name: 'render-page', transformIndexHtml: (html) => html.replace(/<!-- page -->\r*\n?/, () => Page()) }],
});
