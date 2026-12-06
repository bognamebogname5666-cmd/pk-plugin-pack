import catalog from '../shared/plugins.json';
import { required } from './dom';
import type { DemoId } from './audio';

const initialLimit = 6;
const foldWords = (value: string) => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();

export function initCatalog(selectDemo: (id: DemoId) => void) {
  const list = required<HTMLUListElement>('#plugin-list');
  const toolbar = required('#catalog-toolbar');
  const filters = [...toolbar.querySelectorAll<HTMLButtonElement>('[data-category-filter]')];
  const search = required<HTMLInputElement>('#plugin-search');
  const count = required('#catalog-count');
  const more = required('#catalog-more');
  const showAll = required<HTMLButtonElement>('#show-all');
  const empty = required('#catalog-empty');
  const items = catalog.map(plugin => ({
    plugin,
    row: required<HTMLLIElement>(`[data-item="${plugin.id}"]`, list),
    searchable: foldWords(`PK ${plugin.name} ${plugin.type} ${plugin.summary}`)
  }));
  const forms: Record<string, string> = { one: 'плагин', few: 'плагина', many: 'плагинов', other: 'плагинов' };
  const plural = new Intl.PluralRules('ru');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const movements = new Map<HTMLElement, Animation>();
  let category = 'all';
  let expanded = false;

  function render(allowAnimation = true) {
    let matches = 0;
    const words = foldWords(search.value).split(/\s+/).filter(Boolean);
    const limited = category === 'all' && words.length === 0;
    const animate = allowAnimation && !reduced.matches;
    const old = new Map<HTMLElement, DOMRect>();
    for (const animation of movements.values()) animation.cancel();
    movements.clear();
    if (animate) {
      for (const { row } of items) {
        if (!row.hidden) old.set(row, row.getBoundingClientRect());
      }
    }

    for (const { plugin, row, searchable } of items) {
      const match = (category === 'all' || plugin.category === category) && words.every(word => searchable.includes(word));
      if (match) matches++;
      row.hidden = !match || (limited && !expanded && matches > initialLimit);
    }
    count.textContent = limited && !expanded && matches > initialLimit
      ? `Показано ${initialLimit} из ${matches}`
      : `${matches} ${forms[plural.select(matches)]}`;
    empty.hidden = matches !== 0;
    more.hidden = !limited || matches <= initialLimit;
    showAll.textContent = expanded ? 'Свернуть каталог' : `Показать все ${catalog.length} плагинов`;
    showAll.setAttribute('aria-expanded', String(expanded));
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.categoryFilter === category));
    if (!animate) return;

    let delay = 0;
    for (const { row } of items) {
      if (row.hidden || row.matches(':focus-within')) continue;
      const next = row.getBoundingClientRect();
      if (next.bottom < 0 || next.top > innerHeight) continue;
      const previous = old.get(row);
      const x = previous ? previous.left - next.left : 0;
      const y = previous ? previous.top - next.top : 13;
      if (previous && Math.abs(x) + Math.abs(y) < 1) continue;
      const movement = row.animate([
        { transform: `translate(${x}px, ${y}px)`, opacity: previous ? 1 : .25 },
        { transform: 'none', opacity: 1 }
      ], { duration: 330, delay: previous ? 0 : delay, fill: 'backwards', easing: 'cubic-bezier(.2,.75,.28,1)' });
      movements.set(row, movement);
      movement.addEventListener('finish', () => movements.delete(row), { once: true });
      if (!previous) delay = Math.min(delay + 24, 110);
    }
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      category = button.dataset.categoryFilter ?? 'all';
      render();
    });
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-route-filter]')) {
    link.addEventListener('click', () => {
      category = link.dataset.routeFilter ?? 'all';
      search.value = '';
      render();
    });
  }
  search.addEventListener('input', () => render());
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    for (const animation of movements.values()) animation.cancel();
    movements.clear();
  });
  showAll.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (!expanded) showAll.scrollIntoView({ block: 'nearest' });
  });
  required('#reset-catalog').addEventListener('click', () => {
    category = 'all';
    search.value = '';
    render();
    search.focus();
  });

  const dialog = required<HTMLDialogElement>('#plugin-dialog');
  const title = required('#detail-title');
  const type = required('#detail-type');
  const image = required<HTMLImageElement>('#detail-image');
  const description = required('#detail-description');
  const features = required('#detail-features');
  const demoLink = required<HTMLAnchorElement>('#detail-demo');
  let demo: DemoId | undefined;

  list.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-plugin]') : null;
    const plugin = catalog.find(item => item.id === target?.dataset.plugin);
    if (!plugin) return;
    const from = target?.getBoundingClientRect();
    if (from) {
      dialog.style.setProperty('--entry-x', `${Math.max(-50, Math.min(50, (from.left + from.width / 2 - innerWidth / 2) * .18))}px`);
      dialog.style.setProperty('--entry-y', `${Math.max(-38, Math.min(38, (from.top + from.height / 2 - innerHeight / 2) * .2))}px`);
    }
    dialog.dataset.category = plugin.category;
    dialog.dataset.item = plugin.id;
    title.textContent = `PK ${plugin.name}`;
    type.textContent = plugin.type;
    description.textContent = plugin.details ?? plugin.summary;
    image.hidden = plugin.image === false;
    if (image.hidden) {
      image.removeAttribute('src');
      image.alt = '';
    } else {
      image.src = `${import.meta.env.BASE_URL}media/ui/${plugin.id}.webp`;
      image.alt = `Интерфейс PK ${plugin.name}`;
    }
    features.replaceChildren(...(plugin.features ?? []).map(feature => {
      const item = document.createElement('li');
      item.textContent = feature;
      return item;
    }));
    features.hidden = features.childElementCount === 0;
    demo = plugin.demo === 'air' || plugin.demo === 'facet' ? plugin.demo : undefined;
    demoLink.hidden = demo === undefined;
    dialog.showModal();
    dialog.scrollTop = 0;
  });

  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
  demoLink.addEventListener('click', () => {
    if (demo) selectDemo(demo);
    dialog.close();
    required<HTMLHeadingElement>('.listen-copy h2').focus({ preventScroll: true });
  });
  toolbar.hidden = false;
  render(false);
}
