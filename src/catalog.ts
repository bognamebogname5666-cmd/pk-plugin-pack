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
  let category = 'all';
  let expanded = false;

  function render() {
    let matches = 0;
    const words = foldWords(search.value).split(/\s+/).filter(Boolean);
    const limited = category === 'all' && words.length === 0;
    list.classList.toggle('is-showcase', limited);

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
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      category = button.dataset.categoryFilter ?? 'all';
      render();
    });
  }
  search.addEventListener('input', render);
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
  render();
}
