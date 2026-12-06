import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStudioDatabase } from '../server/database.mjs';
import { pagesBase } from '../vite.studio.config.mjs';

const output = fileURLToPath(new URL('../dist-studio-pages/', import.meta.url));
const db = openStudioDatabase(':memory:');
let catalogue;
try {
  catalogue = { categories: db.categories, plugins: db.search('', '').map(({ id }) => db.plugin(id)) };
} finally {
  db.close();
}

const routes = new Set(['', 'plugins', 'listen', 'faq', 'support', 'privacy']);
for (const { id } of catalogue.plugins) routes.add('plugins/' + id);
const index = readFileSync(join(output, 'index.html'), 'utf8')
  .replace('<html lang="en">', '<html lang="en" data-edition="pages">')
  .replace(/\b(href|action)="\/([^"?#]*)([^"]*)"/g, (original, attr, path, tail) => {
    const route = path.replace(/\/$/, '');
    if (!routes.has(route)) return original;
    return `${attr}="${pagesBase}${route ? route + '/' : ''}${tail}"`;
  });

for (const route of routes) {
  const directory = join(output, route);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'index.html'), index);
}
mkdirSync(join(output, 'data'), { recursive: true });
writeFileSync(join(output, 'data', 'catalogue.json'), JSON.stringify(catalogue));
