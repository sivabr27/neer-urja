import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
// In dev, serve the repo's static folders (audio, data, docs, api spec) the same way the built site does.
const repoStatic = () => ({
  name: 'repo-static',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = decodeURIComponent((req.url || '').split('?')[0]);
      if (!/^\/(audio|data|docs|api|results)\//.test(url)) return next();
      const file = path.join(ROOT, url);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return next();
      res.end(fs.readFileSync(file));
    });
  },
});

export default defineConfig({
  root: __dirname,
  base: './',
  publicDir: false,
  plugins: [react(), repoStatic()],
  // The built console lands at the repo root (index.html + assets/), so GitHub Pages or any static host serves it as is.
  build: { outDir: ROOT, emptyOutDir: false, assetsDir: 'assets', chunkSizeWarningLimit: 2500 },
  server: { port: 5173, fs: { allow: [ROOT] } },
});
