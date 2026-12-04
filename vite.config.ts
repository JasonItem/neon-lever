import { defineConfig } from 'vite';

/** GitHub Pages project site needs `/repo-name/` base; local/dev stays `/`. */
const base = process.env.GITHUB_PAGES === 'true' ? '/neon-lever/' : '/';

export default defineConfig({
  base,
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
