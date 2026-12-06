import './studio.css';
import './player.css';
import { initAudio } from '../src/audio';
import { required } from '../src/dom';

type Plugin = {
  id: string;
  name: string;
  type: string;
  category: string;
  categoryLabel: string;
  summary: string;
  image: 0 | 1;
  demo: 'air' | 'facet' | null;
};
type Detail = Plugin & { details: string | null; features: string[] };
type Results = { plugins: Plugin[] };
type Catalogue = Results & { categories: { id: string; label: string }[] };
type PublishedCatalogue = { categories: Catalogue['categories']; plugins: Detail[] };

const base = import.meta.env.BASE_URL;
const published = import.meta.env.MODE === 'pages';

function sitePath(href: string) {
  if (!published) return href;
  const [route, query] = href.slice(1).split('?');
  return base + (route ? route + '/' : '') + (query ? '?' + query : '');
}

class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new ApiError(response.status, data.error);
  return data as T;
}

async function loadCatalogue(query: URLSearchParams, signal: AbortSignal): Promise<Catalogue> {
  if (!published) return api<Catalogue>('/api/plugins?' + query, { signal });
  const data = await api<PublishedCatalogue>(base + 'data/catalogue.json', { signal });
  const search = (query.get('q') ?? '').trim().toLowerCase();
  const category = query.get('category');
  if (search.length > 80) throw new ApiError(400, 'Use up to 80 characters in search.');
  if (category && !data.categories.some(({ id }) => id === category)) throw new ApiError(400, 'Choose a category from the catalogue.');
  return {
    categories: data.categories,
    plugins: data.plugins.filter((plugin) => (!category || plugin.category === category) &&
      (plugin.name + ' ' + plugin.type + ' ' + plugin.summary).toLowerCase().includes(search)),
  };
}

async function loadDetails(id: string): Promise<{ plugin: Detail; saved: boolean }> {
  if (!published) return api('/api/plugins/' + id);
  const data = await api<PublishedCatalogue>(base + 'data/catalogue.json');
  const plugin = data.plugins.find((entry) => entry.id === id);
  if (!plugin) throw new ApiError(404, 'Plugin not found.');
  return { plugin, saved: false };
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function link(href: string, text: string, className?: string) {
  const anchor = node('a', text, className);
  anchor.href = sitePath(href);
  return anchor;
}

function pluginImage(plugin: Plugin, lazy = false) {
  const img = node('img');
  img.src = base + 'media/ui/' + plugin.id + '.webp';
  img.alt = lazy ? '' : 'PK ' + plugin.name + ' interface';
  img.loading = lazy ? 'lazy' : 'eager';
  img.decoding = 'async';
  return img;
}

function pluginList(plugins: Plugin[]) {
  return plugins.map((plugin) => {
    const row = node('li');
    const anchor = link('/plugins/' + plugin.id, '', 'catalogue-link');
    if (plugin.image) {
      const preview = node('span', undefined, 'catalogue-preview');
      preview.append(pluginImage(plugin, true));
      anchor.append(preview);
    } else {
      anchor.classList.add('no-preview');
    }
    const title = node('div');
    title.append(node('h2', 'PK ' + plugin.name), node('p', plugin.type));
    anchor.append(title, node('p', plugin.summary, 'row-summary'));
    const arrow = node('span', '↗', 'row-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    anchor.append(arrow);
    row.append(anchor);
    return row;
  });
}

function showError(status: HTMLElement, error: unknown, fallback: string, retry: () => void) {
  const button = node('button', 'Try again', 'retry');
  button.type = 'button';
  button.addEventListener('click', retry, { once: true });
  status.replaceChildren(document.createTextNode((error instanceof ApiError ? error.message : fallback) + ' '), button);
}

function initCatalogue() {
  const form = required<HTMLFormElement>('#filters');
  const search = required<HTMLInputElement>('#search');
  const category = required<HTMLSelectElement>('#category');
  const status = required('#results-status');
  const results = required('#results');
  let activeRequest: AbortController | undefined;

  async function load() {
    activeRequest?.abort();
    const request = new AbortController();
    activeRequest = request;
    const query = new URLSearchParams(location.search);
    search.value = query.get('q') ?? '';
    category.value = query.get('category') ?? '';
    status.textContent = 'Loading plugins…';
    results.replaceChildren();
    try {
      const data = await loadCatalogue(query, request.signal);
      if (request.signal.aborted) return;
      category.replaceChildren(new Option('All categories', ''), ...data.categories.map(({ id, label }) => new Option(label, id)));
      category.value = query.get('category') ?? '';
      results.replaceChildren(...pluginList(data.plugins));
      const count = data.plugins.length;
      status.textContent = count ? count + (count === 1 ? ' plugin' : ' plugins') : 'No plugins found. Try another search or clear the filters.';
    } catch (error) {
      if (!request.signal.aborted) showError(status, error, 'The catalogue couldn’t load.', load);
    }
  }

  function submit() {
    const params = new URLSearchParams();
    if (search.value.trim()) params.set('q', search.value.trim());
    if (category.value) params.set('category', category.value);
    const path = sitePath('/plugins' + (params.size ? '?' + params : ''));
    if (path !== location.pathname + location.search) history.pushState(null, '', path);
    void load();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  category.addEventListener('change', submit);
  window.addEventListener('popstate', load);
  void load();
}

async function initPlugin(id: string) {
  const view = required('#plugin-view');
  const status = node('p', 'Loading plugin…');
  status.setAttribute('role', 'status');
  view.replaceChildren(node('h1', 'Plugin details'), status);
  try {
    const data = await loadDetails(id);
    const plugin = data.plugin;
    document.title = 'PK ' + plugin.name + ' | PackAudio';
    let saved = data.saved;
    const save = node('button', undefined, 'button button-outline');
    save.type = 'button';
    const saveStatus = node('p', '', 'save-status');
    saveStatus.setAttribute('role', 'status');
    function syncSave() {
      save.textContent = saved ? 'Remove from saved' : 'Save plugin';
      save.dataset.saved = String(saved);
    }
    syncSave();
    save.addEventListener('click', async () => {
      save.disabled = true;
      saveStatus.textContent = 'Updating your list…';
      try {
        const updated = await api<{ saved: boolean }>('/api/saved/' + id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ saved: !saved }),
        });
        saved = updated.saved;
        syncSave();
        saveStatus.textContent = saved ? 'Plugin saved.' : 'Plugin removed.';
      } catch (error) {
        saveStatus.textContent = error instanceof ApiError ? error.message : 'Your list couldn’t be updated. Try again.';
      } finally {
        save.disabled = false;
      }
    });

    const copy = node('div', undefined, 'detail-copy');
    copy.append(node('p', plugin.categoryLabel + ' / ' + plugin.type, 'overline'), node('h1', 'PK ' + plugin.name), node('p', plugin.summary, 'intro'));
    if (plugin.details) copy.append(node('p', plugin.details));
    const actions = node('div', undefined, 'actions');
    if (plugin.demo) actions.append(link('/listen?demo=' + plugin.demo, 'Play audio demo', 'button button-dark'));
    if (!published) actions.append(save);
    if (actions.childElementCount) copy.append(actions);
    if (!published) copy.append(saveStatus);
    const hero = node('div', undefined, 'detail-layout');
    hero.append(copy);
    if (plugin.image) {
      const art = node('figure', undefined, 'detail-art');
      art.append(pluginImage(plugin));
      hero.append(art);
    }
    view.replaceChildren(link('/plugins', '← All plugins', 'back-link'), hero);
    if (plugin.features.length) {
      const featureSection = node('section', undefined, 'detail-features');
      const list = node('ul');
      list.append(...plugin.features.map((feature) => node('li', feature)));
      featureSection.append(node('h2', 'Features'), list);
      view.append(featureSection);
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      view.replaceChildren(node('h1', 'Plugin not found'), link('/plugins', 'Browse plugins', 'button button-dark'));
      return;
    }
    showError(status, error, 'The plugin couldn’t load.', () => void initPlugin(id));
  }
}

async function initSaved() {
  const status = required('#saved-status');
  const results = required('#saved-results');
  status.textContent = 'Loading saved plugins…';
  try {
    const { plugins } = await api<Results>('/api/saved');
    results.replaceChildren(...pluginList(plugins));
    status.textContent = plugins.length ? plugins.length + (plugins.length === 1 ? ' saved plugin' : ' saved plugins') : 'Your list is empty. Open a plugin to save it here.';
  } catch (error) {
    showError(status, error, 'Your saved plugins couldn’t load.', initSaved);
  }
}

const paths: Record<string, [string, string]> = {
  '/': ['home', 'Plugins for music production'],
  '/plugins': ['catalogue', 'Plugins'],
  '/listen': ['listen', 'Audio demos'],
  '/saved': ['saved', 'Saved plugins'],
  '/faq': ['faq', 'Frequently asked questions'],
  '/support': ['support', 'Build guide'],
  '/privacy': ['privacy', 'Saved data'],
};
const path = published ? '/' + location.pathname.slice(base.length).replace(/\/$/, '') : location.pathname;
const id = /^\/plugins\/([a-z0-9-]{1,50})$/.exec(path)?.[1];
const [page, title] = paths[path] ?? (id ? ['plugin', 'Plugin details'] : ['missing', 'Page unavailable']);
required<HTMLElement>('[data-page="' + page + '"]').hidden = false;
document.title = title + ' | PackAudio';
if (page === 'home') {
  const questions = Array.from(document.querySelectorAll('.faq-list details')).slice(0, 2);
  required('#home-faq-list').replaceChildren(...questions.map((item) => item.cloneNode(true)));
}
if (page === 'catalogue') initCatalogue();
if (id) void initPlugin(id);
if (page === 'saved') void initSaved();
if (page === 'listen') {
  const selectDemo = initAudio();
  if (new URLSearchParams(location.search).get('demo') === 'facet') selectDemo('facet');
}
if (page === 'support') {
  required('#copy-commands').addEventListener('click', async () => {
    const status = required('#copy-status');
    try {
      await navigator.clipboard.writeText(required('#build-commands').textContent ?? '');
      status.textContent = 'Commands copied.';
    } catch {
      status.textContent = 'Select the commands above to copy them.';
    }
  });
}

const menu = required<HTMLButtonElement>('#menu-toggle');
const nav = required('#nav');
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true')));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});
for (const anchor of nav.querySelectorAll('a')) {
  if (anchor.pathname === sitePath(path) || (id && anchor.pathname === sitePath('/plugins'))) anchor.setAttribute('aria-current', anchor.pathname === sitePath(path) ? 'page' : 'location');
  anchor.addEventListener('click', () => menu.setAttribute('aria-expanded', 'false'));
}
window.addEventListener('pageshow', (event) => {
  if (event.persisted && id) void initPlugin(id);
  if (event.persisted && page === 'saved') void initSaved();
});

if (page === 'home' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const section of document.querySelectorAll('[data-reveal]')) reveal.observe(section);
}
