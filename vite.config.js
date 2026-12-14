import { defineConfig } from 'vite';

// Relative base: the built dist/ works from any folder or static host. Shaders are imported as text (?raw).
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
});
