import './styles.css';
import '../studio/player.css';
import { initAudio } from '../src/audio';
import { required } from '../src/dom';
import { articles, campaign, categories, familyLabels, getItem, guides, isCampaignActive, routes, services, solutions, supportGroups, type Family } from './data';
import { add, reloadState, state, submitOrder, summary, update } from './cart';
import * as pages from './pages';
import { base, esc, footer, header, route } from './ui';

const path = location.pathname.slice(base.length).replace(/\/$/, '');
const params = new URLSearchParams(location.search);
const main = required('#main');
const [segment, branch, slug] = path.split('/');
const isFamily = (name: string): name is Family => Object.hasOwn(familyLabels,name);

const legacy: Record<string,string> = { '#plugins':'plugins', '#listen':'listen', '#build':'support/installation' };
if (!path && legacy[location.hash]) location.replace(route(legacy[location.hash]));

const item = getItem(path);
const category = isFamily(segment) && branch === 'category' ? slug : '';
const tag = segment === 'presets' && branch === 'tag' ? slug : '';
const catalog = isFamily(segment) && !item && (category || tag || branch === 'browse' || (!branch && segment !== 'presets' && segment !== 'subscriptions'));
const titles: Record<string,string> = {
  products:'Products', solutions:'Solutions', new:'Release highlights', 'best-sellers':'Featured tools',
  specials:'Specials', search:'Search', subscriptions:'Compare plans', presets:'Preset library',
  learn:'Learn', downloads:'Downloads', 'downloads/manager':'Installation manager', 'downloads/release-notes':'Release notes',
  support:'Support', contact:'Contact options', cart:'Demo cart', checkout:'Review demo order', account:'Demo account',
  listen:'Audio demos', 'hardware/compare':'Compare DSP servers', privacy:'Privacy',
};

function renderContent(message = '') {
  if (!routes.has(path)) return pages.simple('missing');
  if (!path) return pages.home();
  if (item) return pages.detail(item,params);
  if (catalog && isFamily(segment)) {
    try { sessionStorage.setItem('pk-v1-catalog-' + segment,location.pathname + location.search); } catch { /* Optional return link. */ }
    return pages.catalogue(segment,category,params,tag).html;
  }
  switch (segment) {
    case 'products': return pages.products();
    case 'solutions': return pages.solution(branch);
    case 'hardware': return pages.compare();
    case 'specials': return pages.specials();
    case 'subscriptions': return pages.plans(params);
    case 'presets': return pages.presetHub(branch === 'creator');
    case 'services': return pages.service(branch);
    case 'downloads': return pages.downloads(path,params);
    case 'support': return branch === 'category' ? pages.support(slug,params) : branch ? pages.guide(branch) : pages.support('',params);
    case 'learn': return branch === 'article' || branch === 'audio' ? pages.article(slug) : pages.learn(branch === 'topic' ? slug : '',params.get('type') ?? '');
    case 'search': return pages.search(params);
    case 'cart': return pages.cartPage(false,message);
    case 'checkout': return pages.cartPage(true);
    case 'account': return pages.account(params);
    default: return pages.simple(path);
  }
}

const inferredTitle = item?.name ?? titles[path] ??
  (category && isFamily(segment) ? categories[segment][category] : undefined) ??
  (tag ? 'Presets tagged ' + tag : undefined) ??
  solutions.find(solution => 'solutions/' + solution.id === path)?.name ??
  guides.find(guide => 'support/' + guide.slug === path)?.title ??
  supportGroups[slug] ?? services.find(service => 'services/' + service.id === path)?.name ??
  articles.find(article => 'learn/' + article.type + '/' + article.slug === path)?.title ??
  (isFamily(segment) ? familyLabels[segment] : undefined) ?? (path ? 'Page unavailable' : 'Plugin storefront');
document.title = inferredTitle + ' | PackAudio';
if (params.size || ['cart','checkout','account','search'].includes(path)) {
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex,follow';
  document.head.append(robots);
}

required('#header').innerHTML = header(path === 'search' ? (params.get('q') ?? '').slice(0,80) : '');
required('#footer').innerHTML = footer();
main.innerHTML = renderContent();

let statusTimer: number | undefined;
function announce(message: string) {
  const status = required('#site-status');
  status.textContent = message;
  window.clearTimeout(statusTimer);
  statusTimer = window.setTimeout(() => { status.textContent = ''; },5000);
}

function cartCount() {
  const count = state.lines.reduce((total,line) => total + line.quantity,0);
  required('[data-cart-count]').textContent = String(count);
}

function syncSaved() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-save]')) {
    const saved = state.saved.includes(button.dataset.save ?? '');
    button.setAttribute('aria-pressed',String(saved));
    button.textContent = saved ? 'Saved' : 'Save';
  }
}

function initPageControls() {
  const demo = main.querySelector<HTMLElement>('[data-demo]');
  if (demo) {
    demo.append(required<HTMLTemplateElement>('#demo-template').content.cloneNode(true));
    const select = initAudio();
    if (demo.dataset.demo === 'facet' || (!item && path === 'listen' && params.get('demo') === 'facet')) select('facet');
  }
  for (const sample of main.querySelectorAll('audio[controls]')) {
    sample.addEventListener('error', () => {
      if (sample.nextElementSibling instanceof HTMLElement) sample.nextElementSibling.hidden = false;
    });
  }
  const rail = main.querySelector('#filter-rail');
  if (rail) {
    const narrow = matchMedia('(max-width: 740px)');
    const dialog = required<HTMLDialogElement>('#filter-drawer');
    const slot = required('#filter-slot');
    const control = required<HTMLButtonElement>('#open-filters');
    const form = required('#catalog-filter-form');
    const place = () => {
      if (!narrow.matches && dialog.open) dialog.close();
      (narrow.matches ? slot : rail).append(form);
    };
    place();
    narrow.addEventListener('change',place);
    control.addEventListener('click',() => dialog.showModal());
    dialog.addEventListener('close',() => control.focus());
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
  }
}

function redraw(message = '', focusSelector = '') {
  main.innerHTML = renderContent(message);
  if (focusSelector) main.querySelector<HTMLElement>(focusSelector)?.focus();
  cartCount();
}

cartCount();
initPageControls();
if (location.hash && !legacy[location.hash]) {
  requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
}

document.addEventListener('click', async event => {
  const control = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!control) return;
  try {
    if (control.dataset.add) announce(add(control.dataset.add));
    if (control.dataset.remove) {
      update({lines:state.lines.filter(line => line.sku !== control.dataset.remove)});
      redraw('', 'h2, .empty a');
      announce('Item removed from your demo cart.');
    }
    if (control.dataset.save) {
      const id = control.dataset.save;
      const removing = state.saved.includes(id);
      update({saved:removing ? state.saved.filter(value => value !== id) : [...state.saved,id]});
      if (path === 'account' && params.get('view') === 'saved') redraw('', '.card-media, .empty a');
      else syncSaved();
      announce(removing ? 'Removed from saved items.' : 'Added to saved items.');
    }
    if (control.id === 'submit-order') {
      const receipt = submitOrder();
      if (receipt) location.assign(route('account?view=orders&receipt=' + receipt.id));
    }
    if (control.dataset.copy) {
      const text = document.getElementById(control.dataset.copy)?.textContent ?? '';
      try { await navigator.clipboard.writeText(text); announce('Build commands copied.'); }
      catch { announce('Select the commands to copy them manually.'); }
    }
    cartCount();
  } catch {
    announce('The browser could not save this change. Check whether site storage is available.');
  }
});

document.addEventListener('change', event => {
  const control = event.target;
  if (control instanceof HTMLSelectElement && control.dataset.offerPath) {
    location.assign(route(control.dataset.offerPath + '?option=' + encodeURIComponent(control.value)));
  }
  if (control instanceof HTMLInputElement && control.dataset.quantity) {
    try {
      const quantity = Number.isInteger(control.valueAsNumber) ? Math.min(9,Math.max(1,control.valueAsNumber)) : 1;
      update({lines:state.lines.map(line => line.sku === control.dataset.quantity ? { ...line, quantity } : line)});
      redraw('', '[data-quantity="' + control.dataset.quantity + '"]');
    } catch { announce('Could not save this quantity. Check site storage.'); }
  }
});

document.addEventListener('submit', event => {
  if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'coupon-form') return;
  event.preventDefault();
  const input = new FormData(event.target).get('coupon');
  const code = typeof input === 'string' ? input.trim().toUpperCase() : '';
  const valid = isCampaignActive() && code === campaign.coupon && summary().eligible > 0;
  try {
    update({coupon:valid ? campaign.coupon : ''});
    redraw(valid ? 'Coupon applied to eligible items.' : code ? 'This coupon is invalid or there are no eligible items.' : 'Coupon cleared.', '#coupon');
  } catch { announce('Could not save the coupon. Check site storage.'); }
});

function refresh() {
  reloadState();
  cartCount();
  if (['cart','checkout','account'].includes(path)) redraw();
  else syncSaved();
}
window.addEventListener('storage', refresh);
window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });

const nav = required('#primary-nav');
let activeMenu: HTMLButtonElement | undefined;
function closeMenu(focus = false) {
  if (!activeMenu) return;
  document.getElementById(activeMenu.getAttribute('aria-controls') ?? '')!.hidden = true;
  activeMenu.setAttribute('aria-expanded','false');
  if (focus) activeMenu.focus();
  activeMenu = undefined;
}
nav.addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-menu]');
  if (!button) return;
  const wasOpen = activeMenu === button;
  closeMenu();
  if (wasOpen) return;
  activeMenu = button;
  button.setAttribute('aria-expanded','true');
  document.getElementById(button.getAttribute('aria-controls') ?? '')!.hidden = false;
});
document.addEventListener('pointerdown',event => {
  if (activeMenu && !activeMenu.parentElement?.contains(event.target as Node)) closeMenu();
});
nav.addEventListener('focusout',event => {
  if (event.relatedTarget && activeMenu && !activeMenu.parentElement?.contains(event.relatedTarget as Node)) closeMenu();
});
const drawer = required<HTMLDialogElement>('#mobile-menu');
const drawerButton = required<HTMLButtonElement>('#open-menu');
drawerButton.addEventListener('click',() => drawer.showModal());
drawer.addEventListener('close',() => drawerButton.focus());
drawer.addEventListener('click',event => { if (event.target === drawer) drawer.close(); });
matchMedia('(min-width: 921px)').addEventListener('change',event => { if (event.matches && drawer.open) drawer.close(); });

const globalSearch = required<HTMLFormElement>('#global-search');
const input = required<HTMLInputElement>('#site-query');
const suggestions = required('#suggestions');
let selected = -1;
let suggestionsList: ReturnType<typeof pages.searchRecords> = [];

function closeSuggestions() {
  selected = -1;
  suggestions.hidden = true;
  input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
}
function populateSuggestions() {
  const value = input.value.trim();
  if (value.length < 2) return closeSuggestions();
  const matches = pages.searchRecords(value);
  const types = ['Product','Collection','Help and learning'];
  const grouped = types.map(type => matches.filter(record => record.type === type).slice(0,3));
  suggestionsList = grouped.flat();
  let index = 0;
  suggestions.innerHTML = grouped.map((group,groupIndex) => group.length ? `<div role="group" aria-label="${types[groupIndex]}"><strong>${types[groupIndex]}</strong>${group.map(result => {
    const option = index++;
    return `<div role="option" aria-selected="false" data-option="${option}" id="search-option-${option}">${esc(result.title)}</div>`;
  }).join('')}</div>` : '').join('') || '<div class="suggestion-empty">No suggestions. Submit to see all results.</div>';
  suggestions.hidden = false;
  selected = -1;
  input.setAttribute('aria-expanded','true');
  input.removeAttribute('aria-activedescendant');
}
input.addEventListener('input',populateSuggestions);
input.addEventListener('focus',() => { if (path !== 'search') populateSuggestions(); });
input.addEventListener('keydown',event => {
  if (event.key === 'Escape') { closeSuggestions(); return; }
  if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
  if (suggestions.hidden) populateSuggestions();
  if (!suggestionsList.length || suggestions.hidden) return;
  event.preventDefault();
  selected = event.key === 'ArrowDown' ? (selected + 1) % suggestionsList.length : selected <= 0 ? suggestionsList.length - 1 : selected - 1;
  suggestions.querySelectorAll('[role="option"]').forEach((option,index) => option.setAttribute('aria-selected',String(selected === index)));
  input.setAttribute('aria-activedescendant','search-option-' + selected);
});
suggestions.addEventListener('pointerdown', event => event.preventDefault());
suggestions.addEventListener('click',event => {
  const option = (event.target as HTMLElement).closest<HTMLElement>('[data-option]');
  if (option) location.assign(route(suggestionsList[Number(option.dataset.option)].href));
});
globalSearch.addEventListener('submit',event => {
  if (selected >= 0 && !suggestions.hidden) {
    event.preventDefault();
    location.assign(route(suggestionsList[selected].href));
  }
});
globalSearch.addEventListener('focusout',event => {
  if (!globalSearch.contains(event.relatedTarget as Node | null)) closeSuggestions();
});
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && activeMenu) closeMenu(true);
});
