import sourcePlugins from '../shared/plugins.json' with { type: 'json' };

export type Family = 'plugins' | 'bundles' | 'hardware' | 'mixers-racks' | 'courses' | 'presets' | 'subscriptions';
export type Item = {
  family: Family;
  slug: string;
  name: string;
  summary: string;
  category: string;
  details?: string;
  image?: string;
  features?: readonly string[];
  jobs?: readonly string[];
  includes?: readonly string[];
  audio?: string;
  demo?: 'air' | 'facet';
  specs?: Record<string, string>;
  example?: true;
  dealer?: true;
};

export const familyLabels: Record<Family, string> = {
  plugins: 'Plugins', bundles: 'Bundles', hardware: 'Hardware', 'mixers-racks': 'Mixers and racks',
  courses: 'Courses', presets: 'Presets', subscriptions: 'Plans',
};

export const categories: Record<Family, Record<string, string>> = {
  plugins: {
    vocal: 'Vocal production', eq: 'EQ and filtering', dynamics: 'Compression and dynamics',
    limiting: 'Limiting and levels', reverb: 'Reverb', delay: 'Delay', pitch: 'Pitch and timing',
    restoration: 'Resonance control', modulation: 'Modulation and saturation', instruments: 'Instruments',
  },
  bundles: { 'home-studio': 'Home studio', mastering: 'Mastering', production: 'Production' },
  hardware: { servers: 'DSP servers', interfaces: 'Audio interfaces', consoles: 'Consoles', racks: 'Processing racks' },
  'mixers-racks': { live: 'Live systems' },
  courses: { vocals: 'Vocals', mastering: 'Mastering' },
  presets: { instruments: 'Instruments', effects: 'Audio effects' },
  subscriptions: {},
};

const pluginGroups: Record<string, string> = {
  contour: 'eq', filter: 'eq', air: 'vocal', doubler: 'vocal', tame: 'restoration',
  tune: 'pitch', half: 'pitch', brake: 'pitch', warp: 'pitch',
  clamp: 'dynamics', gate: 'dynamics', press: 'dynamics', triband: 'dynamics',
  maximizer: 'limiting', limit: 'limiting', clip: 'limiting', gain: 'limiting',
  room: 'reverb', verb: 'reverb', echo: 'delay', facet: 'instruments',
  character: 'modulation', chorus: 'modulation', crush: 'modulation', flanger: 'modulation', heat: 'modulation', width: 'modulation',
};
const vocals = ['air', 'doubler', 'tune', 'tame', 'contour', 'press', 'room'];
const mastering = ['contour', 'tame', 'triband', 'maximizer', 'limit', 'clip', 'gain', 'width'];
const live = ['gain', 'gate', 'filter', 'clamp', 'contour'];

export const items: Item[] = [
  ...sourcePlugins.map<Item>((source) => ({
    family: 'plugins', slug: source.id, name: 'PK ' + source.name, summary: source.summary,
    category: pluginGroups[source.id], details: source.details, features: source.features,
    image: source.image === false ? undefined : source.id, demo: source.demo === 'air' || source.demo === 'facet' ? source.demo : undefined,
    jobs: [
      'studio', source.category === 'instrument' || source.category === 'time' ? 'production' : 'mixing',
      ...(mastering.includes(source.id) ? ['mastering'] : []), ...(vocals.includes(source.id) ? ['vocal'] : []),
      ...(live.includes(source.id) ? ['live-sound', 'houses-of-worship', 'broadcast', 'post-production'] : []),
    ],
  })),
  {
    family: 'bundles', slug: 'vocal-session', name: 'Vocal Session', category: 'home-studio', image: 'air',
    summary: 'A practical collection for tuning, shaping and adding space to vocals.',
    includes: ['tune', 'contour', 'tame', 'air', 'doubler', 'room'], example: true,
  },
  {
    family: 'bundles', slug: 'mix-finish', name: 'Mix Finish', category: 'mastering', image: 'maximizer',
    summary: 'Shape the spectrum, manage dynamics and control final peaks.',
    includes: ['contour', 'tame', 'triband', 'maximizer', 'limit', 'width'], example: true,
  },
  {
    family: 'bundles', slug: 'production-kit', name: 'Production Kit', category: 'production', image: 'facet',
    summary: 'A wavetable synth and effects for movement, texture and space.',
    includes: ['facet', 'warp', 'echo', 'heat', 'chorus', 'room'], example: true,
  },
  {
    family: 'hardware', slug: 'relay-dsp-1', name: 'Relay DSP 1', category: 'servers', example: true,
    summary: 'A sample 1U server configuration for a compact live rig.',
    specs: { 'Rack space': '1U', Network: '1 GbE', Power: 'Single PSU', 'Sample use': 'Compact live rig' },
  },
  {
    family: 'hardware', slug: 'relay-dsp-2', name: 'Relay DSP 2', category: 'servers', example: true, dealer: true,
    summary: 'A sample redundant server layout for fixed installations.',
    specs: { 'Rack space': '2U', Network: 'Dual 1 GbE', Power: 'Redundant PSU', 'Sample use': 'Fixed installation' },
  },
  {
    family: 'hardware', slug: 'relay-io', name: 'Relay I/O', category: 'interfaces', example: true,
    summary: 'An illustrative stage interface for routing microphone and line signals.',
    specs: { Inputs: '8 mic/line', Outputs: '4 line', Network: '1 GbE' },
  },
  {
    family: 'mixers-racks', slug: 'relay-stage-system', name: 'Relay Stage System', category: 'live', example: true, dealer: true,
    summary: 'See how an example server, I/O unit and console fit together.',
    specs: { 'Example configuration': 'Relay DSP 2 + Relay I/O + control surface', 'Use case': 'Stage and fixed installation' },
  },
  {
    family: 'courses', slug: 'vocal-decisions', name: 'Vocal Mixing Decisions', category: 'vocals', image: 'air', example: true,
    summary: 'Follow a dry vocal from resonance control to high-frequency enhancement.',
    details: 'A sample self-guided syllabus prepared for this storefront. Use the Air comparison to hear the last step.',
    features: ['Check the dry recording', 'Locate harsh resonances', 'Add air and compare at the same playback position'],
    includes: ['air', 'tame'], demo: 'air',
  },
  {
    family: 'courses', slug: 'mix-bus-checks', name: 'Mix Bus Checks', category: 'mastering', image: 'contour', example: true,
    summary: 'Plan an EQ and peak-control pass before exporting a mix.',
    features: ['Check input gain', 'Identify broad tonal changes', 'Compare peaks before export'], includes: ['contour', 'maximizer'],
  },
  {
    family: 'presets', slug: 'glass', name: 'Glass', category: 'instruments', image: 'facet',
    summary: 'A glassy Facet patch for sparse melodic lines.', audio: 'facet-glass', includes: ['facet'],
    features: ['Keys', 'Bright'],
  },
  {
    family: 'presets', slug: 'supersaw', name: 'Supersaw', category: 'instruments', image: 'facet',
    summary: 'A stacked saw patch with a wide unison sound.', audio: 'facet-supersaw', includes: ['facet'],
    features: ['Lead', 'Wide'],
  },
  {
    family: 'presets', slug: '808-slide', name: '808 Slide', category: 'instruments', image: 'facet',
    summary: 'A pitched bass patch with a sliding attack.', audio: 'facet-808', includes: ['facet'],
    features: ['Bass', 'Glide'],
  },
  {
    family: 'presets', slug: 'air-presence', name: 'Air Presence', category: 'effects', image: 'air',
    summary: 'The 60% Mid Air and High Air setting from the vocal comparison.', includes: ['air'], demo: 'air',
    features: ['Vocals', 'Presence'],
  },
  {
    family: 'subscriptions', slug: 'session', name: 'Session Plan', category: 'plans', example: true,
    summary: 'Core tools for shaping vocals, instruments and a stereo mix.',
    includes: ['air', 'tune', 'contour', 'clamp', 'room', 'maximizer', 'echo', 'gate'],
  },
  {
    family: 'subscriptions', slug: 'complete', name: 'Complete Plan', category: 'plans', example: true,
    summary: 'The full set of effects plus Facet, modelled as a single plan.',
    includes: sourcePlugins.map(({ id }) => id),
  },
];

export type Offer = { sku: string; ref: string; label: string; cents: number; list?: number; cadence?: 'monthly' | 'annual'; physical?: true; promo?: true };
export const offers: Offer[] = [
  ...['air', 'contour', 'tame', 'facet', 'tune', 'maximizer'].map((slug, index): Offer => ({
    sku: 'pk-' + slug, ref: 'plugins/' + slug, label: 'Perpetual license', cents: [1900, 3900, 2900, 4900, 2900, 3900][index],
    ...(slug === 'air' ? { list: 2900, promo: true } : {}),
  })),
  { sku: 'vocal-session', ref: 'bundles/vocal-session', label: 'Perpetual bundle', cents: 5900, list: 7900, promo: true },
  { sku: 'mix-finish', ref: 'bundles/mix-finish', label: 'Perpetual bundle', cents: 6900 },
  { sku: 'production-kit', ref: 'bundles/production-kit', label: 'Perpetual bundle', cents: 6900 },
  { sku: 'relay-dsp-1-us', ref: 'hardware/relay-dsp-1', label: '120 V / US', cents: 59000, physical: true },
  { sku: 'relay-dsp-1-eu', ref: 'hardware/relay-dsp-1', label: '230 V / EU', cents: 59000, physical: true },
  { sku: 'vocal-course', ref: 'courses/vocal-decisions', label: 'Course access', cents: 2400 },
  { sku: 'session-monthly', ref: 'subscriptions/session', label: 'Session access', cadence: 'monthly', cents: 900 },
  { sku: 'session-annual', ref: 'subscriptions/session', label: 'Session access', cadence: 'annual', cents: 8400 },
  { sku: 'complete-monthly', ref: 'subscriptions/complete', label: 'Complete access', cadence: 'monthly', cents: 1900 },
  { sku: 'complete-annual', ref: 'subscriptions/complete', label: 'Complete access', cadence: 'annual', cents: 18000 },
];

export const solutions = [
  { id: 'studio', name: 'Studio', text: 'EQ, dynamics and space for recording and mixing.', image: 'contour' },
  { id: 'live-sound', name: 'Live Sound', text: 'Signal control and an example stage system.', image: 'clamp' },
  { id: 'houses-of-worship', name: 'Houses of Worship', text: 'Practical signal control for spoken word and music.', image: 'gate' },
  { id: 'broadcast', name: 'Broadcast', text: 'Level and intelligibility tools for spoken audio.', image: 'gain' },
];

export const services = [
  { id: 'online-mastering', name: 'Online mastering', text: 'Review a mastering workflow and explore the tools for managing final peaks.', next: 'learn/article/mix-bus', nextLabel: 'Read the mastering guide' },
  { id: 'voice-cleanup', name: 'Voice cleanup', text: 'The Air example demonstrates presence processing on an existing vocal stem.', next: 'plugins/air#demos', nextLabel: 'Hear the vocal comparison' },
  { id: 'text-to-sample', name: 'Text to sample', text: 'Browse three recorded wavetable sounds to evaluate what is available in the pack.', next: 'presets/browse', nextLabel: 'Browse recorded sounds' },
  { id: 'remote-collaboration', name: 'Remote audio collaboration', text: 'Review build and host requirements before sharing a session with another engineer.', next: 'support/supported-hosts', nextLabel: 'Check host requirements' },
];

export const guides = [
  { slug: 'installation', title: 'Build and install PK Plugin Pack', group: 'installation-activation', summary: 'Compile the source handoff and locate your VST3 files.', paragraphs: ['Use the Windows x64 source handoff with Visual Studio 2022, Desktop development with C++, and CMake 3.25 or newer. The archive includes JUCE 9.0.6.', 'Open PowerShell in the extracted PluginPack folder, then follow the build commands below.'], links: ['downloads', 'support/supported-hosts'] },
  { slug: 'activation', title: 'Activation and demo entitlements', group: 'installation-activation', summary: 'Understand what a test receipt grants in this preview.', paragraphs: ['Sandbox checkout writes a test entitlement to the browser. It has no activation key and grants no executable plugin.', 'The source handoff uses the Windows build process. A production account or activation service has not been connected.'], links: ['account', 'support/installation'] },
  { slug: 'system-requirements', title: 'System requirements', group: 'compatibility', summary: 'The documented Windows and VST3 build targets.', paragraphs: ['The documented target is Windows x64, with VST3 and standalone outputs. A macOS build, AU, and AAX are not supplied in the handoff.', 'The build guide uses Visual Studio 2022 and CMake 3.25 or later. The source README also documents a Visual Studio 2026 workflow with CMake 4.x.'], links: ['support/supported-hosts', 'downloads/manager'] },
  { slug: 'supported-hosts', title: 'Supported hosts and formats', group: 'compatibility', summary: 'Check the VST3 format and scan path in your DAW.', paragraphs: ['Use a Windows x64 host that can scan VST3 bundles. The archive does not provide a certified matrix by DAW name and version.', 'Check the host’s scan settings for %LOCALAPPDATA%\\Programs\\Common\\VST3, then rescan after installation. Standalone builds can also run independently.'], links: ['support/installation', 'support/activation'] },
  { slug: 'troubleshooting', title: 'Troubleshoot playback and scanning', group: 'troubleshooting', summary: 'Common checks for the website audio and your local plugin scan.', paragraphs: ['If an audio example stalls, pause and try another recording or reload the page. Browser controls start playback only when you request it.', 'If the built plugin fails to appear in your DAW, check that it is a Release x64 VST3 build and verify your host scan locations.'], links: ['support/supported-hosts', 'plugins/air#demos'] },
  { slug: 'licenses-accounts', title: 'Licenses and account preview', group: 'licenses-accounts', summary: 'See demo licenses, downloads, and orders stored in this browser.', paragraphs: ['Each browser has its own sandbox account. Its saved items, receipts and test entitlements are available on the Account page.', 'Clearing the site’s browser storage removes sandbox records. No credentials are required.'], links: ['account', 'downloads'] },
  { slug: 'plans-billing', title: 'Plans and billing preview', group: 'plans-billing', summary: 'How monthly and annual examples are shown in the order review.', paragraphs: ['The plan selector changes both the amount and cadence carried to the cart. Annual plans show the full annual amount charged in the simulation.', 'All sample offers are in USD. The preview does not create subscriptions, collect taxes or authorize charges.'], links: ['subscriptions', 'cart'] },
];

export const articles = [
  { slug: 'vocal-presence', title: 'Set vocal presence by ear', type: 'article', topic: 'vocals', image: 'air', summary: 'Use the same phrase to compare upper-mid detail and high-end air.', paragraphs: ['Listen to the dry recording at normal level. Focus on consonants and the space above the vocal, then switch to Processed without moving the playhead.', 'Try Delta to hear what changed. If consonants become distracting, use less High Air or address the resonance first.'], product: 'air', course: 'vocal-decisions' },
  { slug: 'mix-bus', title: 'Three checks before you export', type: 'article', topic: 'mastering', image: 'contour', summary: 'Check tone, gain and peaks before delivering a mix.', paragraphs: ['Start with a broad spectrum check. Make EQ moves for an audible reason and keep enough room for transients.', 'Compare the bypassed and active signal at similar level. Check the limiter only after the overall balance is stable.'], product: 'contour', course: 'mix-bus-checks' },
  { slug: 'listen-to-facet', title: 'Hear three Facet sounds', type: 'audio', topic: 'production', image: 'facet', summary: 'Audition a wide lead, a glassy key sound and a sliding bass.', paragraphs: ['Switch between Supersaw, Glass and 808 Slide. Listen for the attack and stereo character of each take.', 'Open the preset library to preview an individual recording and see which instrument you need.'], product: 'facet' },
];

export const supportGroups: Record<string, string> = {
  'installation-activation': 'Installation and activation', compatibility: 'Compatibility',
  troubleshooting: 'Troubleshooting', 'licenses-accounts': 'Licenses and accounts', 'plans-billing': 'Plans and billing',
};
export const campaign = { active: true, starts: '2026-01-01', ends: '2027-01-01', title: 'Vocal Session', offerSkus: ['pk-air', 'vocal-session'], coupon: 'STUDIO10', percent: 10 };
export const lists = { featured: ['contour', 'air', 'facet', 'tame'], new: ['facet', 'contour', 'tame'], best: ['air', 'contour', 'tame', 'facet', 'maximizer'] };
export const productId = (item: Item) => item.family + '/' + item.slug;
export const getItem = (id: string) => items.find((item) => productId(item) === id);
export const isCampaignActive = (now = Date.now()) => campaign.active && now >= Date.parse(campaign.starts) && now < Date.parse(campaign.ends);

const sections = [
  '', 'products', 'solutions', 'new', 'best-sellers', 'specials', 'search', 'cart', 'checkout', 'account', 'contact', 'privacy', 'listen',
  'downloads', 'downloads/manager', 'downloads/release-notes', 'support', 'learn', 'hardware/compare', 'presets/browse', 'presets/creator/packaudio',
];
export const routes = new Set([
  ...sections, ...Object.keys(familyLabels), ...items.map(productId),
  ...solutions.map(({id}) => 'solutions/' + id), ...services.map(({id}) => 'services/' + id),
  ...guides.map(({slug}) => 'support/' + slug), ...Object.keys(supportGroups).map(group => 'support/category/' + group),
  ...articles.map(({slug,type}) => `learn/${type}/${slug}`), ...articles.map(({topic}) => 'learn/topic/' + topic),
  ...Object.entries(categories).flatMap(([family, values]) => Object.keys(values).map(category => family + '/category/' + category)),
  ...items.filter(item => item.family === 'presets').flatMap(item => (item.features ?? []).map(tag => 'presets/tag/' + tag.toLowerCase())),
]);
