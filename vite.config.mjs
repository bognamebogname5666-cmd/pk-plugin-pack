import { defineConfig } from 'vite';
import { catalogHtml } from './build/catalog.mjs';

export default defineConfig({
  base: './',
  plugins: [catalogHtml()]
});
