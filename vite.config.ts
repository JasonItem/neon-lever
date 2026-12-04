import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: true,
  },
  server: {
    host: true,
    port: 5173,
  },
});
