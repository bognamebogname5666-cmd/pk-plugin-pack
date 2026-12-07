import { campaign, familyLabels, getItem, isCampaignActive, offers, productId, type Item } from './data';
import { money, offerTotal, state } from './cart';

export const base = import.meta.env.BASE_URL;
export const route = (path = '') => {
  const match = /^([^?#]*)(.*)$/.exec(path);
  return base + (match?.[1] ? match[1].replace(/\/$/, '') + '/' : '') + (match?.[2] ?? '');
};
export const asset = (path: string) => base + path;
export const esc = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
export const a = (path: string, text: string, css = '') => `<a href="${esc(route(path))}"${css ? ` class="${css}"` : ''}>${esc(text)}</a>`;
export const badge = (text: string) => `<span class="tag">${esc(text)}</span>`;
export const crumb = (path: string, name: string) => `<nav class="breadcrumbs" aria-label="Breadcrumb">${a('', 'PackAudio')}<span aria-hidden="true">/</span>${a(path, name)}</nav>`;
export const heading = (title: string, text = '') => `<div class="page-heading"><h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
export const actions = (html: string) => `<div class="actions">${html}</div>`;
export const empty = (title: string, text: string, href = 'plugins', label = 'Browse plugins') => `<section class="empty"><h2>${esc(title)}</h2><p>${esc(text)}</p>${a(href, label, 'button primary')}</section>`;
export const notice = (text: string) => `<p class="notice">${esc(text)}</p>`;

export function artwork(item: Item, className = '', loading = 'lazy') {
  if (item.image) return `<figure class="artwork ${className}"><img src="${asset('media/ui/' + item.image + '.webp')}" alt="${item.family === 'plugins' ? esc(item.name + ' interface') : ''}" ${loading === 'eager' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
  const hardware = item.family === 'hardware' || item.family === 'mixers-racks';
  return `<figure class="artwork artwork-label ${className}"><span aria-hidden="true">${hardware ? 'RELAY' : 'PK'}</span><figcaption>${hardware ? 'Example configuration' : esc(familyLabels[item.family])}</figcaption></figure>`;
}

export function saveButton(item: Item) {
  const id = productId(item);
  const selected = state.saved.includes(id);
  return `<button type="button" class="text-button" data-save="${id}" aria-pressed="${selected}" aria-label="Save ${esc(item.name)}">${selected ? 'Saved' : 'Save'}</button>`;
}

export function card(item: Item) {
  const id = productId(item);
  const options = offers.filter(entry => entry.ref === id);
  const offer = options[0];
  const details = item.includes ? item.includes.length + (item.family === 'presets' ? ' required plugin' : ' included tools') : familyLabels[item.family];
  return `<article class="product-card">
    <a href="${route(id)}" class="card-media" aria-label="View ${esc(item.name)}">${artwork(item)}</a>
    <div class="card-content">
      <p class="card-meta">${esc(details)}${item.example ? ' / Example' : ''}</p>
      <h3>${a(id, item.name)}</h3><p>${esc(item.summary)}</p>
      <div class="card-bottom">${offer ? `<span><strong>${offerTotal(offer)}</strong>${offer.list && isCampaignActive() ? ` <del>${money(offer.list)}</del>` : ''}<small>Sandbox price</small></span>` : a(id, item.dealer ? 'View dealer status' : 'View details')}${saveButton(item)}</div>
      ${offer ? options.length > 1 ? a(id, 'Select options', 'button outline card-action') :
        `<button type="button" class="button outline card-action" data-add="${offer.sku}" aria-label="Add ${esc(item.name)} to demo cart">Add to demo cart</button>` : ''}
    </div>
  </article>`;
}
export const cards = (items: readonly Item[]) => `<div class="card-grid">${items.map(card).join('')}</div>`;
export const pluginCards = (ids: readonly string[]) => cards(ids.flatMap(id => getItem('plugins/' + id) ?? []));

type MenuGroup = { name: string; links: [string, string][] };
export const menus: { id: string; label: string; groups: MenuGroup[] }[] = [
  { id: 'products', label: 'Products', groups: [
    { name: 'Software and learning', links: [['plugins','Plugins'],['bundles','Bundles'],['subscriptions','Plans'],['presets','Preset library'],['mixers-racks','Mixers and racks'],['courses','Courses']] },
    { name: 'Online services', links: [['services/online-mastering','Online mastering'],['services/voice-cleanup','Voice cleanup'],['services/text-to-sample','Text to sample'],['services/remote-collaboration','Remote collaboration']] },
    { name: 'Hardware', links: [['hardware','All hardware'],['hardware/category/consoles','Consoles'],['hardware/category/racks','Processing racks'],['hardware/category/servers','DSP servers'],['hardware/category/interfaces','Audio interfaces']] },
  ] },
  { id: 'solutions', label: 'Solutions', groups: [
    { name: 'By workflow', links: [['solutions/studio','Studio'],['solutions/live-sound','Live Sound'],['solutions/broadcast','Broadcast'],['solutions/houses-of-worship','Houses of Worship']] },
  ] },
  { id: 'downloads', label: 'Downloads', groups: [
    { name: 'Installation', links: [['downloads','All downloads'],['downloads/manager','Installation manager'],['downloads/release-notes','Release notes']] },
  ] },
  { id: 'support', label: 'Support', groups: [
    { name: 'Help center', links: [['support/activation','Activation'],['support/system-requirements','System requirements'],['support/supported-hosts','Supported hosts'],['support','Help articles'],['contact','Contact options']] },
  ] },
  { id: 'learn', label: 'Learn', groups: [
    { name: 'Resources', links: [['learn','All resources'],['learn?type=audio','Audio lessons'],['learn?type=article','Articles'],['learn/topic/vocals','Vocal production'],['courses','Courses']] },
  ] },
];

function groups(menu: typeof menus[number]) {
  return menu.groups.map(group => `<div class="menu-group"><strong>${group.name}</strong>${group.links.map(([path, label]) => a(path, label)).join('')}</div>`).join('');
}

export function header(query: string) {
  const wordmark = `<a class="brand" href="${route()}" aria-label="PackAudio home"><span class="brand-block" aria-hidden="true"><i></i><i></i><i></i><i></i></span>PackAudio</a>`;
  return `${isCampaignActive() ? `<div class="promo"><div class="wrap"><span>Storefront preview</span>${a('specials', campaign.title + ' demo offers')}</div></div>` : ''}
    <header class="site-header">
      <div class="wrap header-main">
        ${wordmark}
        <form id="global-search" class="site-search" action="${route('search')}" role="search">
          <label for="site-query" class="sr-only">Search PackAudio</label>
          <input id="site-query" name="q" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suggestions" placeholder="Search plugins, collections and help" autocomplete="off" maxlength="80" value="${esc(query)}">
          <button type="submit" class="search-submit" aria-label="Submit search"><span aria-hidden="true"></span></button>
          <div id="suggestions" class="suggestions" role="listbox" aria-label="Search suggestions" hidden></div>
        </form>
        <div class="header-actions">${a('account', 'Account', 'account-link')}<a href="${route('cart')}" class="cart-link">Cart <span data-cart-count>0</span></a><button id="open-menu" type="button" aria-controls="mobile-menu">Menu</button></div>
      </div>
      <nav id="primary-nav" class="wrap primary-nav" aria-label="Main navigation">
        ${menus.map(menu => `<div class="nav-item">${a(menu.id, menu.label)}<button type="button" data-menu="${menu.id}" aria-label="${menu.label} menu" aria-expanded="false" aria-controls="menu-${menu.id}"><span aria-hidden="true"></span></button><div id="menu-${menu.id}" class="menu-panel${menu.groups.length > 1 ? ' menu-wide' : ''}" hidden>${groups(menu)}</div></div>`).join('')}
        ${a('specials','Specials')}${a('subscriptions','Compare plans','nav-plan')}
      </nav>
    </header>
    <dialog class="drawer" id="mobile-menu" aria-labelledby="mobile-menu-title"><div class="drawer-header"><h2 id="mobile-menu-title">Menu</h2><form method="dialog"><button type="submit">Close</button></form></div>
      <nav aria-label="Mobile navigation">${menus.map(menu => `<div class="drawer-group">${a(menu.id, menu.label)}<details><summary>Explore ${menu.label.toLowerCase()}</summary>${groups(menu)}</details></div>`).join('')}${a('specials','Specials')}${a('subscriptions','Compare plans')}${a('account','Account')}</nav>
    </dialog>`;
}

export function footer() {
  const cols: [string, [string, string][]][] = [
    ['Explore', [['plugins/contour','PK Contour'],['plugins/air','PK Air'],['plugins/facet','PK Facet'],['plugins','All plugins']]],
    ['Shopping', [['specials','Specials'],['subscriptions','Plans'],['cart','Demo cart'],['account','Demo account']]],
    ['Support', [['downloads','Downloads'],['support/system-requirements','Compatibility'],['support','Help center'],['contact','Contact options']]],
  ];
  return `<footer class="site-footer"><div class="wrap footer-grid"><div>${a('','PackAudio','footer-brand')}<p>Tools for mixing, mastering and sound design.</p>${a('privacy','Privacy and sandbox data')}</div>${cols.map(([title, links]) => `<div><h2>${title}</h2>${links.map(([href,label]) => a(href,label)).join('')}</div>`).join('')}</div></footer>`;
}
