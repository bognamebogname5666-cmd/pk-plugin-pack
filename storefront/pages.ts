import { articles, campaign, categories, familyLabels, getItem, guides, isCampaignActive, items, lists, offers, productId, services, solutions, supportGroups, type Family, type Item, type Offer } from './data';
import { findOffer, money, offerTotal, state, summary } from './cart';
import { a, actions, artwork, asset, badge, cards, crumb, empty, esc, heading, notice, pluginCards, route, saveButton } from './ui';
import relayExample from './media/relay-example.webp';

const section = (title: string, html: string, id = '') => `<section${id ? ` id="${id}"` : ''} class="content-section"><h2>${esc(title)}</h2>${html}</section>`;
const split = (title: string, url: string, label: string) => `<div class="section-head"><h2>${title}</h2>${a(url, label, 'view-link')}</div>`;
const wrap = (html: string) => `<div class="wrap page">${html}</div>`;
const copy = (paragraphs: string[]) => paragraphs.map(paragraph => `<p>${esc(paragraph)}</p>`).join('');
const buy = (offer: Offer, text = 'Add to demo cart') => `<button type="button" class="button primary" data-add="${offer.sku}">${text}</button>`;
const explainer = 'Sample pricing and checkout. No payment, activation, or shipment takes place.';

function entry(path: string, title: string, text: string, style = '') {
  return `<a class="entry ${style}" href="${route(path)}"><h3>${esc(title)}</h3><p>${esc(text)}</p><span class="entry-arrow" aria-hidden="true"></span></a>`;
}

export function home() {
  return `<section class="hero" aria-labelledby="home-title">
      <div class="wrap hero-frame">
        <div class="hero-copy"><h1 id="home-title">Tools for every mix.</h1>
          <p>27 audio tools for Windows. Shape your sound from vocal cleanup and EQ to the final limiter.</p>
          ${actions(a('plugins', 'Explore plugins', 'button hero-button') + a('plugins/air#demos', 'Hear the difference', 'button hero-secondary'))}
        </div>
        <div class="hero-art">
          <img class="hero-back" src="${asset('media/ui/facet.webp')}" alt="" width="1302" height="841" decoding="async">
          <img class="hero-front" src="${asset('media/ui/contour.webp')}" width="1352" height="761" alt="PK Contour with an equalizer curve and frequency analyzer" fetchpriority="high" decoding="async">
        </div>
      </div>
    </section>
    <div class="wrap home-body">
      <section class="quick-start" aria-labelledby="quick-title"><h2 id="quick-title" class="sr-only">Find a starting point</h2><div class="entry-grid">
        ${entry('plugins/category/vocal', 'Vocal Production', 'Tune, shape and finish a take.', 'entry-vocal')}
        ${entry('best-sellers', 'Featured Tools', 'Start with a curated selection.', 'entry-featured')}
        ${isCampaignActive() ? entry('specials', 'Vocal Session Offers', 'Explore the sandbox promotion.', 'entry-special') : ''}
        ${entry('bundles', 'Bundles', 'Build a chain around the job.', 'entry-bundle')}
      </div></section>
      <section class="home-section">${split('In the spotlight', 'new', 'See release notes')}${pluginCards(lists.featured)}</section>
      <section class="live-feature">
        <img src="${asset('media/ui/clamp.webp')}" width="852" height="487" alt="PK Clamp compressor interface" loading="lazy">
        <div><h2>Plan your live signal path.</h2><p>Explore dynamics and level tools, then compare example server and rack configurations.</p>${a('solutions/live-sound','Explore Live Sound','button hero-button')}</div>
      </section>
      <section class="home-section">${split('From the listening desk','learn','Browse learning')}${articleCards(articles)}</section>
      <section class="home-section">${split('Find your tools','products','All product families')}<div class="entry-grid">${entry('hardware','Hardware','Explore sample configurations.')}${entry('presets','Preset library','Audition PackAudio sounds.')}${entry('courses','Courses','Follow guided mix workflows.')}${entry('downloads','Downloads','Compatibility and build help.')}</div></section>
    </div>`;
}

const descriptions: Record<Family, string> = {
  plugins: 'Filter by function and workflow to find the right tool for your Windows session.',
  bundles: 'Plugin collections assembled for mixing, mastering and production.',
  hardware: 'Illustrative hardware for exploring configuration and shopping flows.',
  'mixers-racks': 'Example systems for stage and fixed-installation signal chains.',
  courses: 'Self-guided preview courses for developing practical mixing decisions.',
  presets: 'Audition recorded sounds and plugin settings from PackAudio.',
  subscriptions: 'Compare example access plans and choose a billing cadence in the sandbox.',
};

export function products() {
  return wrap(heading('Products', 'Find PackAudio software, example hardware and learning resources.') +
    `<div class="entry-grid hub-grid">${Object.entries(familyLabels).map(([family, label]) => entry(family, label, descriptions[family as Family])).join('')}</div>` +
    section('Explore online services', `<div class="entry-grid">${services.map(service => entry('services/' + service.id, service.name, service.text)).join('')}</div>`));
}

const jobLabels: Record<string, string> = { vocal: 'Vocals', mixing: 'Mixing', mastering: 'Mastering', production: 'Production', 'post-production': 'Post-production', 'live-sound': 'Live sound' };
const sortLabels: Record<string, string> = { featured: 'Featured', name: 'Name (A to Z)', price: 'Sandbox price (low to high)' };
const planLabels = { session: 'Session Plan', complete: 'Complete Plan' };
const optionSet = (options: Record<string, string>, value: string, all: string) =>
  `<option value="">${all}</option>` + Object.entries(options).map(([key, name]) => `<option value="${key}"${key === value ? ' selected' : ''}>${name}</option>`).join('');

export function catalogue(family: Family, category: string, params: URLSearchParams, tag = '') {
  const scope = tag ? 'presets/tag/' + tag : category ? family + '/category/' + category : family === 'presets' ? 'presets/browse' : family;
  const rawQuery = (params.get('q') ?? '').slice(0, 80).trim();
  const query = rawQuery.toLowerCase();
  const current = category || params.get('category') || '';
  const job = params.get('job') ?? '';
  const plan = params.get('plan') ?? '';
  const price = params.get('price') ?? '';
  const sort = params.get('sort') ?? '';
  const lowest = (item: Item) => Math.min(...offers.filter(offer => offer.ref === productId(item)).map(offer => offer.cents));
  let results = items.filter(item => {
    if (item.family !== family) return false;
    if (current && item.category !== current && !(current === 'vocal' && item.jobs?.includes('vocal'))) return false;
    if (job && !item.jobs?.includes(job)) return false;
    if (plan && !getItem('subscriptions/' + plan)?.includes?.includes(item.slug)) return false;
    if (price && (price !== 'under-30' || lowest(item) >= 3000)) return false;
    if (tag && !item.features?.some(value => value.toLowerCase() === tag)) return false;
    return !query || (item.name + ' ' + item.summary + ' ' + (item.features ?? []).join(' ')).toLowerCase().includes(query);
  });
  if (sort === 'name') results = results.sort((left, right) => left.name.localeCompare(right.name));
  if (sort === 'price') results = results.sort((left, right) => lowest(left) - lowest(right));
  const pageCount = Math.max(1, Math.ceil(results.length / 12));
  const page = Math.min(pageCount, Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1));
  const title = tag ? `Presets tagged ${tag}` : categories[family][current] || familyLabels[family];
  const reliable = new URLSearchParams();
  for (const [key, value] of [['q', rawQuery], ['category', category ? '' : current], ['job', job], ['plan', plan], ['price', price], ['sort', sort]]) {
    if (value) reliable.set(key, value);
  }
  const queryLink = (next: URLSearchParams, root = scope) => root + (next.size ? '?' + next : '');
  const chips = [...reliable.entries()].filter(([key]) => key !== 'sort').map(([key, value]) => {
    const next = new URLSearchParams(reliable);
    next.delete(key);
    const friendly = key === 'q' ? value : categories[family][value] ?? jobLabels[value] ?? planLabels[value as keyof typeof planLabels] ?? 'Under $30';
    return a(queryLink(next), friendly + ' ×', 'filter-chip');
  }).join('');
  const select = (name: string, title: string, values: Record<string, string>, currentValue: string, emptyLabel: string) =>
    `<label for="filter-${name}">${title}</label><select id="filter-${name}" name="${name}">${optionSet(values, currentValue, emptyLabel)}</select>`;
  const filters = `<button id="open-filters" type="button" class="button outline" aria-controls="filter-drawer">Filter and sort</button>
    <div id="filter-rail" class="catalog-filters"><form id="catalog-filter-form" class="filter-form" method="get" action="${route(scope)}">
      <label for="search-catalog">Search ${familyLabels[family].toLowerCase()}</label><input id="search-catalog" name="q" type="search" value="${esc(rawQuery)}" maxlength="80">
      ${category || !Object.keys(categories[family]).length ? '' : select('category','Category',categories[family],current,'All categories')}
      ${family === 'plugins' ? select('job','Use case',jobLabels,job,'All workflows') + select('plan','Plan inclusion',planLabels,plan,'Any plan') : ''}
      ${offers.some(offer => offer.ref.startsWith(family + '/') && offer.cents < 3000) ? select('price','Price range',{'under-30':'Under $30 (demo)'},price,'Any price') : ''}
      ${select('sort','Sort by',sortLabels,sort,'Default order')}<button class="button primary" type="submit">Apply filters</button>${a(scope,'Clear all')}
    </form></div>
    <dialog class="drawer" id="filter-drawer" aria-labelledby="filter-drawer-title"><div class="drawer-header"><h2 id="filter-drawer-title">Filters</h2><form method="dialog"><button type="submit">Close filters</button></form></div><div id="filter-slot"></div></dialog>`;
  const pagination = pageCount > 1 ? `<nav aria-label="Catalogue pages" class="pagination">${Array.from({ length: pageCount }, (_, index) => {
    const next = new URLSearchParams(reliable);
    if (index > 0) next.set('page', String(index + 1));
    return index + 1 === page ? `<span aria-current="page">${page}</span>` : a(queryLink(next), String(index + 1));
  }).join('')}</nav>` : '';
  const rail = category ? `<p>${a(family, 'View all ' + familyLabels[family].toLowerCase())}</p>` : '';
  return {
    title,
    html: wrap(crumb('products','Products') + heading(title, descriptions[family]) +
      (family === 'hardware' ? actions(a('hardware/compare','Compare example servers','button outline')) : '') +
      `<div class="catalog-layout"><aside aria-label="Catalogue filters">${rail}${filters}</aside><section class="catalog-results"><h2 class="sr-only">Results</h2>
      <div class="result-head"><p role="status">${results.length} ${results.length === 1 ? 'result' : 'results'}</p><div>${chips}</div></div>
      ${results.length ? cards(results.slice((page - 1) * 12, page * 12)) + pagination : empty('No results','Try a different search or clear the filters.',scope,'Clear filters')}</section></div>`),
  };
}

const linkItem = (item: Item) => a(productId(item), item.name);
function inclusion(item: Item) {
  const children = (item.includes ?? []).flatMap(id => getItem('plugins/' + id) ?? []);
  const title = item.family === 'courses' ? 'Tools used in this course' : item.family === 'presets' ? 'Required plugin' : 'What’s included';
  return children.length ? section(title,`<ul class="inclusion-list" data-inclusion>${children.map(child => `<li>${linkItem(child)}<span>${esc(child.summary)}</span></li>`).join('')}</ul>`,'included') : '';
}

function specifications(item: Item) {
  const specs: Record<string,string> | undefined = item.family === 'plugins' ? { Platform: 'Windows x64', Formats: 'VST3 and standalone', 'Project release': '0.1.0' } : item.specs;
  if (!specs) return '';
  return section('Specifications and compatibility', `<dl class="specs">${Object.entries(specs).map(([name,value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
    ${actions(a('support/supported-hosts','Supported hosts','button outline') + a('downloads?product=' + item.slug,'Downloads and build notes','button outline'))}`, 'compatibility');
}

function offerBox(item: Item, selected: string) {
  const available = offers.filter(offer => offer.ref === productId(item));
  if (item.dealer) return notice('Example dealer-only listing. Dealer contact and live inventory are not configured.') + a('contact','See contact options','button outline');
  if (available.length === 0) return item.family === 'plugins' ? a('downloads?product=' + item.slug,'View build options','button outline') : '';
  const offer = available.find(option => (option.cadence ?? option.sku) === selected) ?? available[0];
  const label = item.family === 'courses' ? 'Add demo enrollment' : 'Add to demo cart';
  return `<section class="offer-box" aria-label="Example purchase options">
    <p>${badge('Sandbox offer')}</p><p class="offer-price"><strong>${offerTotal(offer)}</strong>${offer.list && isCampaignActive() ? ` <del>${money(offer.list)}</del>` : ''}</p>
    <p>${esc(offer.label)}${offer.cadence === 'annual' ? ` billed annually (${money(offer.cents / 12)} equivalent per month)` : ''}</p>
    ${available.length > 1 ? `<label class="variant-label" for="offer-variant">${offer.cadence ? 'Billing cadence' : 'Configuration'}</label><select id="offer-variant" data-offer-path="${productId(item)}">${available.map(option => `<option value="${option.cadence ?? option.sku}"${option.sku === offer.sku ? ' selected' : ''}>${option.cadence === 'annual' ? 'Annual' : option.cadence === 'monthly' ? 'Monthly' : esc(option.label)}</option>`).join('')}</select>` : ''}
    ${buy(offer,label)}<small>${explainer}</small></section>`;
}

export function detail(item: Item, params: URLSearchParams) {
  const id = productId(item);
  const related = item.family === 'plugins' ? items.filter(other => (other.family === 'subscriptions' || other.family === 'bundles') && other.includes?.includes(item.slug)) : [];
  const features = item.features?.length ? section(item.family === 'courses' ? 'Syllabus' : item.family === 'presets' ? 'Tags' : 'Features',
    item.family === 'presets' ? `<div class="chips">${item.features.map(tag => a('presets/tag/' + tag.toLowerCase(),tag,'filter-chip')).join('')}</div>` : `<ul>${item.features.map(feature => `<li>${esc(feature)}</li>`).join('')}</ul>`, 'features') : '';
  const demos = item.demo || item.audio ? section(item.family === 'courses' ? 'Course preview' : 'Listen to the demo',
    item.demo ? `<div data-demo="${item.demo}"></div>` : `<audio controls preload="none" src="${asset('media/audio/' + item.audio + '.mp3')}" aria-label="${esc(item.name + ' audio preview')}"></audio><p class="media-error" role="status" hidden>Preview unavailable. Try another sound or reload this page.</p>`, 'demos') : '';
  const specs = specifications(item);
  const included = inclusion(item);
  const relatedLinks = related.length ? section('Find this plugin in',`<div class="chips">${related.map(linkItem).join('')}</div>`, 'related') : '';
  const setup = item.family === 'presets' ? section('Setup', `<p>Open ${getItem('plugins/' + item.includes?.[0])?.name ?? 'the required plugin'} in your VST3 host or standalone build. ${item.demo === 'air' ? 'Set both Mid Air and High Air to 60% to recreate the demo.' : 'The audio here is a rendered preview. A downloadable preset file is not included.'}</p>${actions(a('presets/creator/packaudio','Creator: PackAudio','button outline') + a('support/installation','Installation guide','button outline'))}`, 'setup') : '';
  let back = '';
  try {
    const recent = sessionStorage.getItem('pk-v1-catalog-' + item.family);
    if (recent && recent.startsWith(route(item.family)) && recent !== route(id)) back = `<p class="back"><a href="${esc(recent)}">Back to catalogue results</a></p>`;
  } catch { /* The family breadcrumb remains available. */ }
  const tabs = [[demos,'demos','Demo'],[features,'features',item.family === 'courses' ? 'Syllabus' : 'Features'],[included,'included','Included tools'],[specs,'compatibility','Compatibility'],[relatedLinks,'related','Bundles and plans'],[setup,'setup','Setup']];
  return wrap(crumb(item.family,familyLabels[item.family]) + back +
    `<div class="detail-grid"><div>${item.image || item.family !== 'subscriptions' ? artwork(item,'detail-art','eager') : ''}</div>
    <div class="detail-copy">${item.example ? badge('Example listing') : ''}${heading(item.name,item.summary)}${item.details ? `<p>${esc(item.details)}</p>` : ''}
    ${offerBox(item,params.get('option') ?? params.get('cadence') ?? '')}${actions(saveButton(item))}</div></div>` +
    (tabs.some(([html]) => html) ? `<nav class="section-tabs" aria-label="On this page">${tabs.filter(([html]) => html).map(([,sectionId,label]) => `<a href="#${sectionId}">${label}</a>`).join('')}</nav>` : '') +
    [demos,features,included,specs,relatedLinks,setup].join(''));
}

export function solution(id = '') {
  const selected = solutions.find(entry => entry.id === id);
  if (!selected) return wrap(heading('Solutions','Start with the session or venue you need to support.') + `<div class="entry-grid hub-grid">${solutions.map(entryData => entry('solutions/' + entryData.id,entryData.name,entryData.text)).join('')}</div>`);
  const picks = items.filter(item => item.family === 'plugins' && item.jobs?.includes(id)).slice(0, 8);
  return wrap(crumb('solutions','Solutions') + heading(selected.name,selected.text) +
    (id !== 'studio' ? section('Explore example systems',actions(a('hardware/compare','Compare DSP servers','button primary') + a('mixers-racks/relay-stage-system','Relay Stage System','button outline'))) : '') +
    section('Tools for this workflow',cards(picks)));
}

export function compare() {
  const servers = items.filter(item => item.family === 'hardware' && item.category === 'servers');
  const rows = [...new Set(servers.flatMap(item => Object.keys(item.specs ?? {})))];
  return wrap(crumb('hardware','Hardware') + heading('Compare DSP servers','Compare sample rack, network and power configurations.') +
    notice('Illustrative specifications. These examples have not been benchmarked and are not live products.') +
    `<figure class="compare-image"><img src="${relayExample}" alt="Illustration of two charcoal audio rack units" width="1200" height="800" loading="lazy"><figcaption>Illustration of a sample audio rack.</figcaption></figure>` +
    `<div class="table-scroll" tabindex="0" role="region" aria-label="Example server comparison"><table><thead><tr><th scope="col">Specification</th>${servers.map(item => `<th scope="col">${linkItem(item)}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row => `<tr><th scope="row">${esc(row)}</th>${servers.map(item => `<td>${esc(item.specs?.[row] ?? 'Unavailable')}</td>`).join('')}</tr>`).join('')}
    <tr><th scope="row">Purchase route</th>${servers.map(item => `<td>${a(productId(item),item.dealer ? 'Dealer status' : 'Choose a demo variant')}</td>`).join('')}</tr>
    </tbody></table></div>`);
}

export function specials() {
  return wrap(heading('Specials', 'Explore available demo offers and verify their eligibility in the cart.') + (isCampaignActive() ?
    section(campaign.title,notice('Use STUDIO10 in the sandbox for 10% off the eligible items shown below. Sample prices in USD. No funds move.') +
      cards(campaign.offerSkus.flatMap(sku => getItem(findOffer(sku)?.ref ?? '') ?? []))) :
    empty('No active offers','Browse the current catalogue while there are no demo promotions.')));
}

export function plans(params: URLSearchParams) {
  const cadence = params.get('cadence') === 'annual' ? 'annual' : 'monthly';
  const query = (params.get('q') ?? '').slice(0, 80).trim().toLowerCase();
  const plans = items.filter(item => item.family === 'subscriptions');
  const found = items.filter(item => item.family === 'plugins' && item.name.toLowerCase().includes(query));
  return wrap(heading('Compare plans', descriptions.subscriptions) + notice(explainer) +
    `<nav class="pills" aria-label="Billing cadence">${['monthly','annual'].map(value => `<a class="${cadence === value ? 'selected' : ''}" href="${route('subscriptions?cadence=' + value)}"${cadence === value ? ' aria-current="true"' : ''}>${value === 'annual' ? 'Annual' : 'Monthly'}</a>`).join('')}</nav>
    <div class="plans-grid">${plans.map(item => {
      const offer = offers.find(entry => entry.ref === productId(item) && entry.cadence === cadence)!;
      return `<article class="plan"><h2>${item.name}</h2><p>${item.summary}</p><p class="offer-price"><strong>${offerTotal(offer)}</strong></p>
      ${cadence === 'annual' ? `<p>${money(offer.cents / 12)} equivalent per month, billed ${money(offer.cents)} annually.</p>` : ''}
      <p>${item.includes?.length} included plugins</p>${actions(buy(offer,'Select ' + item.name) + a(productId(item) + '?cadence=' + cadence,'Plan details','button outline'))}</article>`;
    }).join('')}</div>` +
    section('Compare included plugins', `<form class="inline-form" action="${route('subscriptions')}"><input type="hidden" name="cadence" value="${cadence}"><label for="plan-search">Find a plugin</label><input id="plan-search" name="q" value="${esc(query)}" type="search" maxlength="80"><button class="button outline">Search</button></form>
    ${found.length ? `<div class="table-scroll" role="region" aria-label="Plan comparison" tabindex="0"><table><thead><tr><th scope="col">Plugin</th>${plans.map(item => `<th scope="col">${item.name}</th>`).join('')}</tr></thead><tbody>
    ${found.map(plugin => `<tr><th scope="row">${linkItem(plugin)}</th>${plans.map(item => `<td>${item.includes?.includes(plugin.slug) ? 'Included' : 'Unavailable'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p>No matching plugins.</p>'}`) +
    section('Plan FAQ', `<details><summary>How are annual prices shown?</summary><p>The full annual amount is shown in the cart and order review.</p></details><details><summary>How does plan access compare with a perpetual license?</summary><p>The plan examples model access for a billed term. The perpetual offer examples carry a single charge. Sandbox receipts never grant a production license.</p></details>`));
}

export function presetHub(creator = false) {
  return wrap(heading(creator ? 'PackAudio Presets' : 'Preset library', creator ? 'Recordings and settings for the PackAudio plugin pack.' : descriptions.presets) +
    `<div class="entry-grid hub-grid">${entry('presets/category/effects','Audio Effects','Explore the PK Air presence setting.')}${entry('presets/category/instruments','Instruments','Hear Facet keys, bass and lead sounds.')}${entry('presets/browse','Browse presets','Search the complete recording library.')}</div>` +
    section('Sounds and settings',cards(items.filter(item => item.family === 'presets'))));
}

export function service(id: string) {
  const entryData = services.find(entry => entry.id === id);
  if (!entryData) return '';
  return wrap(crumb('products','Products') + heading(entryData.name,entryData.text) +
    notice('This service has no live processor or upload connection in the storefront preview.') +
    (id === 'voice-cleanup' ? section('Recorded vocal example','<div data-demo="air"></div>') : '') +
    (id === 'text-to-sample' ? section('Instrument recordings',cards(items.filter(item => item.family === 'presets' && item.audio))) : '') +
    actions(a(entryData.next,entryData.nextLabel,'button primary')));
}

function articleCards(entries: typeof articles) {
  return `<div class="editorial-grid">${entries.map(entry => `<article class="editorial-card">
    <a href="${route('learn/' + entry.type + '/' + entry.slug)}" class="card-media" tabindex="-1" aria-hidden="true"><img src="${asset('media/ui/' + entry.image + '.webp')}" alt="" loading="lazy"></a>
    <div><span>${entry.type === 'audio' ? 'Listening exercise' : 'Article'}</span><h3>${a('learn/' + entry.type + '/' + entry.slug,entry.title)}</h3><p>${entry.summary}</p></div>
  </article>`).join('')}</div>`;
}
export function learn(topic: string, type: string) {
  const entries = articles.filter(entry => (!topic || entry.topic === topic) && (!type || entry.type === type));
  return wrap(heading('Learn', 'Practice mixing and sound design with tools and recordings from the pack.') +
    `<nav class="pills" aria-label="Learning topics">${a('learn','All resources')}${a('learn/topic/vocals','Vocals')}${a('learn/topic/mastering','Mastering')}${a('learn/topic/production','Production')}${a('courses','Courses')}</nav>` +
    (entries.length ? section('Resources',articleCards(entries)) : empty('No resources','Choose another learning topic.','learn','View all resources')));
}
export function article(slug: string) {
  const item = articles.find(entry => entry.slug === slug);
  if (!item) return '';
  return wrap(crumb('learn','Learn') + heading(item.title,item.summary) + `<div class="prose">${copy(item.paragraphs)}</div>` +
    (item.type === 'audio' ? section('Listen','<div data-demo="facet"></div>') : '') +
    actions(a('plugins/' + item.product + (item.product === 'air' ? '#demos' : ''),'Open the plugin','button primary') +
      (item.course ? a('courses/' + item.course,'View course syllabus','button outline') : '')));
}

export function downloads(path: string, params: URLSearchParams) {
  const plugin = getItem('plugins/' + (params.get('product') ?? ''));
  const title = path.endsWith('manager') ? 'Installation manager' : path.endsWith('release-notes') ? 'Release notes' : 'Downloads';
  if (path.endsWith('release-notes')) return wrap(crumb('downloads','Downloads') + heading(title,'Release information from the source project.') +
    section('PK Plugin Pack 0.1.0', '<p>The source project contains 26 audio effects and PK Facet. It targets Windows x64 and generates VST3 and standalone builds.</p>') +
    actions(a('support/installation','Build guide','button primary')));
  if (path.endsWith('manager')) return wrap(crumb('downloads','Downloads') + heading(title, 'Install from the supplied PluginPack source handoff.') +
    notice('A downloadable installation manager and installer binaries are unavailable in this storefront.') +
    section('Windows x64','<p>Build release 0.1.0 from source, install the VST3 bundles, and rescan from your DAW.</p>' + actions(a('support/installation','Build and install','button primary') + a('support/system-requirements','Requirements','button outline'))) +
    section('macOS','<p>A macOS build is not supplied in the source handoff.</p>'));
  return wrap(heading(title, plugin ? 'Build resources for ' + plugin.name + '.' : 'Find installation, compatibility and release information for PK Plugin Pack.') +
    section('Latest', `<p>PK Plugin Pack 0.1.0, Windows x64.</p>${actions(a('downloads/manager','Installation manager','button primary') + a('downloads/release-notes','Release notes','button outline'))}`) +
    section('Legacy', '<p>No older builds are listed for this release.</p>') +
    section('Other resources',actions(a('support/system-requirements','System requirements','button outline') + a('support/supported-hosts','Supported hosts','button outline') + a('support/activation','Activation guide','button outline'))));
}

const resourceTitles: Record<string,string> = { downloads: 'Downloads', account: 'Demo account', subscriptions: 'Plans', cart: 'Demo cart', 'downloads/manager': 'Installation manager', 'plugins/air#demos': 'PK Air audio demo' };
const guideName = (path: string) => guides.find(entry => 'support/' + entry.slug === path)?.title ?? resourceTitles[path] ?? path;

export function support(group: string, params: URLSearchParams) {
  const query = (params.get('q') ?? '').slice(0, 80).trim();
  const results = guides.filter(guide => (!group || guide.group === group) && (guide.title + ' ' + guide.summary + ' ' + guide.paragraphs.join(' ')).toLowerCase().includes(query.toLowerCase()));
  return wrap(heading(supportGroups[group] ?? 'Support','Find build steps, compatibility notes and storefront help.') +
    `<form class="inline-form" action="${route(group ? 'support/category/' + group : 'support')}"><label for="help-query">Search help</label><input id="help-query" type="search" name="q" value="${esc(query)}" maxlength="80"><button class="button primary">Search</button></form>
    <nav class="pills" aria-label="Support categories">${a('support','All help')}${Object.entries(supportGroups).map(([id,title]) => a('support/category/' + id,title)).join('')}</nav>` +
    section('Help articles', results.length ? `<ul class="inclusion-list">${results.map(guide => `<li>${a('support/' + guide.slug,guide.title)}<span>${esc(guide.summary)}</span></li>`).join('')}</ul>` : empty('No matching articles','Try installation, compatibility or billing.','support','Clear search')) +
    actions(a('contact','Contact options','button outline')));
}

export function guide(slug: string) {
  const item = guides.find(entry => entry.slug === slug);
  if (!item) return '';
  const commands = 'cmake -S . -B build -G "Visual Studio 17 2022" -A x64\ncmake --build build --config Release\npowershell -File tools\\install.ps1';
  return wrap(crumb('support','Support') + heading(item.title,item.summary) +
    `<div class="prose">${copy(item.paragraphs)}${slug === 'installation' ? `<pre id="build-commands">${esc(commands)}</pre><button class="button outline" type="button" data-copy="build-commands">Copy commands</button>` : ''}</div>` +
    section('Related resources',actions(item.links.map(path => a(path,guideName(path),'button outline')).join(''))));
}

export function searchRecords(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  const synonyms: Record<string,string> = { compressor:'compression', vocal:'voice vocals pitch', eq:'equalizer filtering', reverb:'space reflections', limiter:'peak limiting' };
  const records = [
    ...items.map(item => ({ title:item.name, text:item.summary, terms:[item.category, ...(item.jobs ?? []), ...(item.features ?? [])].join(' '), href: productId(item), type: item.family === 'plugins' ? 'Product' : 'Collection' })),
    ...guides.map(guide => ({ title:guide.title, text:guide.summary, terms:guide.group, href:'support/' + guide.slug, type:'Help and learning' })),
    ...articles.map(article => ({ title:article.title, text:article.summary, terms:article.topic, href:'learn/' + article.type + '/' + article.slug, type:'Help and learning' })),
    ...solutions.map(entry => ({ title:entry.name, text:entry.text, terms:entry.id, href:'solutions/' + entry.id, type:'Collection' })),
    { title:'Vocal Production', text:'Find plugins for voice and vocal mixing.', terms:'air vocal plugins tune', href:'plugins/category/vocal', type:'Collection' },
  ];
  const exact = (title: string) => title.toLowerCase() === query.toLowerCase() || title.toLowerCase() === 'pk ' + query.toLowerCase();
  return query.trim() ? records.filter(record => {
    const haystack = (record.title + ' ' + record.text + ' ' + record.terms).toLowerCase();
    return terms.every(term => [term,...(synonyms[term]?.split(' ') ?? [])].some(value => haystack.includes(value)));
  }).sort((left,right) => Number(exact(right.title)) - Number(exact(left.title))) : [];
}

export function search(params: URLSearchParams) {
  const query = (params.get('q') ?? '').slice(0,80).trim();
  const type = params.get('type') ?? '';
  const matches = searchRecords(query).filter(record => !type || record.type === type);
  return wrap(heading('Search', query ? 'Results for “' + query + '”' : 'Search by plugin name, workflow, collection or help topic.') +
    `<nav class="pills" aria-label="Search result type">${['','Product','Collection','Help and learning'].map(label => {
      const next = new URLSearchParams({ q:query });
      if (label) next.set('type',label);
      return `<a href="${route('search?' + next)}"${type === label ? ' aria-current="true" class="selected"' : ''}>${label || 'All'}</a>`;
    }).join('')}</nav><p role="status">${matches.length} results</p>` +
    (matches.length ? `<ul class="inclusion-list search-results">${matches.map(record => `<li>${a(record.href,record.title)}<span>${esc(record.type + ' / ' + record.text)}</span></li>`).join('')}</ul>` :
      empty(query ? 'No results found' : 'Find something to explore',query ? 'Try another search or choose a different result type.' : 'Try Air, vocal, or installation.')));
}

function orderLines(editable: boolean) {
  return `<ul class="order-lines">${state.lines.map(line => {
    const offer = findOffer(line.sku)!;
    const name = getItem(offer.ref)?.name ?? offer.ref;
    return `<li><div><h3>${a(offer.ref,name)}</h3><p>${esc(offer.label)}${offer.cadence ? ' / ' + offer.cadence : ''} / SKU ${esc(line.sku)}</p>
      ${editable ? `<div class="line-actions">${offer.physical ? `<label>Quantity <input type="number" min="1" max="9" value="${line.quantity}" data-quantity="${line.sku}" aria-label="Quantity for ${esc(name)}"></label>` : ''}<button type="button" class="text-button" data-remove="${line.sku}">Remove</button></div>` : line.quantity > 1 ? `<p>Quantity: ${line.quantity}</p>` : ''}</div>
      <strong>${money(offer.cents * line.quantity)}</strong></li>`;
  }).join('')}</ul>`;
}

function totals(checkout: boolean) {
  const { subtotal, discount, total } = summary();
  return `<aside class="totals" aria-labelledby="order-summary"><h2 id="order-summary">Order summary</h2>
  <dl><div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div><div><dt>Coupon savings</dt><dd>${money(discount)}</dd></div>
  <div class="total"><dt>Demo total</dt><dd>${money(total)} USD</dd></div></dl><p>Taxes and shipping are excluded from the simulation.</p>
  ${checkout ? '<button class="button primary" type="button" id="submit-order">Place demo order</button>' : a('checkout','Review demo order','button primary')}</aside>`;
}

export function cartPage(checkout: boolean, message = '') {
  return wrap(heading(checkout ? 'Review demo order' : 'Demo cart',explainer) + (state.lines.length ?
    `<div class="order-grid"><section><h2>${checkout ? 'Items and billing cadence' : 'Items in your cart'}</h2>${orderLines(!checkout)}
    ${checkout ? a('cart','Edit cart','button outline') : `<form id="coupon-form" class="inline-form"><label for="coupon">Coupon code</label><input id="coupon" name="coupon" type="text" maxlength="24" value="${esc(state.coupon)}"><button type="submit" class="button outline">Apply coupon</button></form><p class="coupon-message" role="status">${esc(message || (state.coupon ? 'Coupon in cart: ' + state.coupon : ''))}</p>`}</section>${totals(checkout)}</div>` :
    empty('Your cart is empty','Add an eligible demo offer from the catalogue or open your sandbox account.','specials','Browse demo offers')));
}

export function account(params: URLSearchParams) {
  const options = { licenses:'Licenses and downloads', orders:'Orders', subscriptions:'Subscriptions', saved:'Saved items' };
  const view = Object.hasOwn(options,params.get('view') ?? '') ? params.get('view') as keyof typeof options : 'licenses';
  const confirmed = state.orders.find(order => order.id === params.get('receipt'));
  const lines = state.orders.flatMap(order => order.lines).map(line => findOffer(line.sku)).filter(offer => offer !== undefined);
  let content = '';
  if (view === 'saved') {
    const saved = state.saved.flatMap(id => getItem(id) ?? []);
    content = saved.length ? cards(saved) : empty('No saved items','Save a plugin or collection while you browse.');
  } else if (view === 'orders') {
    content = state.orders.length ? `<ul class="receipts">${state.orders.map(order => `<li><strong>Demo receipt ${esc(order.id)}</strong><p>${new Date(order.date).toLocaleDateString('en-US')} / ${money(order.subtotal - order.discount)} USD</p><ul>${order.lines.map(line => {
      const offer = findOffer(line.sku)!;
      return `<li>${a(offer.ref,getItem(offer.ref)?.name ?? offer.ref)} / ${esc(offer.label)}${offer.cadence ? ' / ' + offer.cadence : ''} × ${line.quantity}</li>`;
    }).join('')}</ul></li>`).join('')}</ul>` : empty('No demo orders','Completed orders will appear here.','specials','Browse demo offers');
  } else {
    const owned = [...new Map(lines.filter(offer => view === 'subscriptions' ? offer.cadence : !offer.cadence && !offer.physical).map(offer => [offer.sku,offer])).values()];
    content = owned.length ? `<ul class="inclusion-list">${owned.map(offer => `<li>${a(offer.ref,getItem(offer.ref)?.name ?? offer.ref)}
      <span>${esc(offer.label)}${offer.cadence ? ' / ' + offer.cadence : ''} / Sandbox only</span>${offer.cadence ? a('support/plans-billing','Billing help') : a('downloads?product=' + offer.ref.split('/')[1],'Download and build information')}</li>`).join('')}</ul>` :
      empty(view === 'subscriptions' ? 'No demo subscriptions' : 'No demo licenses','Complete a sample order to see its test entitlements.',view === 'subscriptions' ? 'subscriptions' : 'specials',view === 'subscriptions' ? 'Compare plans' : 'Browse demo offers');
  }
  return wrap(heading('Demo account','Orders, saved items and sample entitlements are stored in this browser.') +
    (confirmed ? notice('Demo order ' + confirmed.id + ' recorded. No payment was collected.') : '') +
    `<nav class="pills" aria-label="Account views">${Object.entries(options).map(([id,label]) => `<a href="${route('account?view=' + id)}"${id === view ? ' class="selected" aria-current="page"' : ''}>${label}</a>`).join('')}</nav>` + section(options[view],content));
}

export function simple(path: string) {
  if (path === 'best-sellers') return wrap(heading('Featured tools','A curated starting point for exploring the plugin pack.') + cards(lists.best.flatMap(id => getItem('plugins/' + id) ?? [])));
  if (path === 'new') return wrap(heading('Release highlights','Explore tools from PK Plugin Pack 0.1.0.') + pluginCards(lists.new) + actions(a('downloads/release-notes','Read release notes','button outline')));
  if (path === 'listen') return wrap(heading('Audio demos','Compare a dry vocal with PK Air or audition three PK Facet sounds.') + '<div data-demo="air"></div>');
  if (path === 'contact') return wrap(heading('Contact options','Choose a support topic for this storefront preview.') + notice('Sales, order and technical contact channels have not been configured.') +
    `<div class="entry-grid">${entry('specials','Sales','See the current demo offers.')}${entry('account?view=orders','Orders','Find receipts in this browser.')}${entry('support','Technical help','Check compatibility and build guidance.')}</div>`);
  if (path === 'privacy') return wrap(heading('Privacy and sandbox data','The demo cart, receipts, and saved items use browser storage.') + '<p>No payment or account credentials are collected. Clear this site’s browser storage to remove the demo records.</p>');
  return wrap(heading('Page unavailable','The address does not match a PackAudio page.') + actions(a('products','Explore products','button primary')));
}
