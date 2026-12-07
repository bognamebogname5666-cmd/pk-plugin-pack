import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  root: fileURLToPath(new URL('./storefront/', import.meta.url)),
  base: mode === 'pages' ? '/pk-plugin-pack/v1/' : '/',
  publicDir: fileURLToPath(new URL('./public/', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL('./dist-storefront/', import.meta.url)),
    emptyOutDir: true,
  },
}));
