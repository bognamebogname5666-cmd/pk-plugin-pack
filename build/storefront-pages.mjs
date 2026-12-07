import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { articles, categories, familyLabels, getItem, guides, routes, solutions, services, supportGroups } from '../storefront/data.ts';

const output = fileURLToPath(new URL('../dist-storefront/', import.meta.url));
const index = readFileSync(join(output, 'index.html'), 'utf8');
const titles = {
  '': 'Plugin storefront', search: 'Search', 'new': 'Release highlights', 'best-sellers': 'Featured tools',
  'presets/browse': 'Browse presets', 'presets/creator/packaudio': 'PackAudio presets',
  'hardware/compare': 'Compare DSP servers', 'downloads/manager': 'Installation manager',
  'downloads/release-notes': 'Release notes', checkout: 'Review demo order', cart: 'Demo cart',
  account: 'Demo account', listen: 'Audio demos',
};
const noIndex = new Set(['cart','checkout','account','search']);
for (const route of routes) {
  const [root, branch, slug] = route.split('/');
  const title = getItem(route)?.name ?? titles[route] ??
    (branch === 'category' ? categories[root]?.[slug] : undefined) ??
    solutions.find(value => 'solutions/' + value.id === route)?.name ??
    services.find(value => 'services/' + value.id === route)?.name ??
    guides.find(value => 'support/' + value.slug === route)?.title ??
    articles.find(value => 'learn/' + value.type + '/' + value.slug === route)?.title ??
    (root === 'support' && branch === 'category' ? supportGroups[slug] : undefined) ??
    (branch === 'tag' ? 'Presets tagged ' + slug : undefined) ??
    familyLabels[root] ?? root.charAt(0).toUpperCase() + root.slice(1);
  const safe = title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const html = index.replace('<title>PackAudio | Plugin storefront</title>',`<title>${safe} | PackAudio</title>${noIndex.has(route) ? '<meta name="robots" content="noindex,follow">' : ''}`);
  const target = join(output, route);
  mkdirSync(target,{ recursive:true });
  writeFileSync(join(target,'index.html'),html);
}
console.log('PackAudio v1: ' + routes.size + ' direct routes.');
