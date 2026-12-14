import { defineConfig } from 'vite';

// three/examples (GLTFLoader, BloomNode…) import 'three': alias it to the WebGPU build so only one copy ships.
export default defineConfig({
  base: './',
  resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] },
  build: { target: 'esnext', chunkSizeWarningLimit: 2000 },
});
