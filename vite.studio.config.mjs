import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export const pagesBase = '/pk-plugin-pack/v6/';

export default defineConfig(({ mode }) => ({
  root: fileURLToPath(new URL('./studio/', import.meta.url)),
  base: mode === 'pages' ? pagesBase : '/',
  publicDir: fileURLToPath(new URL('./public/', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL(mode === 'pages' ? './dist-studio-pages/' : './dist-studio/', import.meta.url)),
    emptyOutDir: true,
  },
}));
