// Writes a showcase home layout into the theme's local editor state (twilight.preview.json, gitignored)
// so the dev server renders every Ried block with real photos. Images are the dev store's own
// product photos (tools/raw-products.json). Restore the original with `node tools/showcase.mjs --restore`.
//
//   node tools/showcase.mjs [--settings '{"header_layout":"split"}']   write
//   node tools/showcase.mjs --restore                                  put the backup back
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const THEME = '/home/ilyescodes/salem-salla-theme';
const TARGET = `${THEME}/twilight.preview.json`;
const BACKUP = new URL('./.backup/twilight.preview.json', import.meta.url).pathname;
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

if (process.argv.includes('--restore')) {
  copyFileSync(BACKUP, TARGET);
  console.log('restored', sha(TARGET) === sha(BACKUP) ? 'OK' : 'MISMATCH', sha(TARGET).slice(0, 12));
  process.exit(0);
}
if (!existsSync(BACKUP)) throw new Error('No backup of twilight.preview.json: copy it to tools/.backup first.');

const manifest = JSON.parse(readFileSync(`${THEME}/twilight.json`, 'utf8'));
const products = JSON.parse(readFileSync(new URL('./raw-products.json', import.meta.url), 'utf8'));
const img = (i) => products[i % products.length].image;
const pid = (i) => products[i % products.length].id;
const C = (n) => `http://localhost:5190/tools/raw/compose/${n}.jpg`;
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const soon = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 16);

const ORDER = [
  ['ried-hero', { overlay: 0, slides: [
    { image: C('hero-1'), mobile_image: C('hero-1-m'), eyebrow: 'مجموعة جديدة', title: 'بيت أهدأ، تفاصيل أجمل', text: 'قطع مختارة بخامات طبيعية لكل زاوية', button: 'التسوق الآن', position: 'start', tone: 'dark' },
    { image: C('hero-2'), mobile_image: C('hero-2-m'), eyebrow: 'لفترة محدودة', title: 'عروض الموسم', text: 'خصومات تصل إلى ٤٠٪ على الكراسي', button: 'اكتشاف العروض', position: 'end', tone: 'dark' },
  ] }],
  ['ried-marquee', { items: ['توصيل لجميع مناطق المملكة', 'خشب طبيعي', 'ضمان سنتين', 'تركيب مجاني', 'دفع آمن'].map((text) => ({ text })) }],
  ['ried-category-links', { title: 'تسوّق حسب الفئة', items: [['كراسي', 3], ['كنب', 5], ['طاولات', 4], ['كمودينو', 7], ['إنارة', 8], ['طاولات سفرة', 18]].map(([title, i]) => ({ title, image: img(i) })) }],
  ['ried-products', { title: 'وصل حديثاً' }],
  ['ried-banner-grid', { banners: [
    { eyebrow: 'غرفة الجلوس', title: 'راحة بتصميم بسيط', button: 'التسوق', image: C('banner-1'), tone: 'dark' },
    { eyebrow: 'الإنارة', title: 'ضوء دافئ لكل مساحة', button: 'التسوق', image: C('banner-2'), tone: 'dark' },
  ] }],
  ['ried-product-tabs'],
  ['ried-before-after', { title: 'قبل وبعد التنجيد', before: img(15), after: img(16) }],
  ['ried-countdown', { title: 'تخفيضات نهاية العام', ends_at: soon(9), image: C('wide-1'), tone: 'dark', overlay: 0 }],
  ['ried-features', { layout: 'cards' }],
  ['ried-image-text', { title: 'خشب طبيعي، صنعة متقنة', image: C('split-1'), button: 'قصتنا', button_2: 'تواصل معنا',
    paragraphs: [{ text: 'نختار الخشب بعناية ونصنع كل قطعة لتدوم سنوات، بتصاميم هادئة تناسب كل بيت. مساحة لقصة متجرك وما يميز منتجاته.' }] }],
  ['ried-swatch-links'],
  ['ried-depth', { effect: process.env.DEPTH_EFFECT || 'ring', items: [['كراسي', 3], ['كنب', 19], ['طاولات', 4], ['كمودينو', 7], ['إنارة', 9], ['طاولات سفرة', 13], ['كراسي هزازة', 10]].map(([title, i]) => ({ title, subtitle: 'مجموعة جديدة', image: img(i) })), button: 'تسوّق الكل' }],
  ['ried-media-products', { image: C('tall-1'), media_title: 'مختارات الموسم', button: 'اكتشاف' }],
  ['ried-lookbook', { looks: [
    { image: C('tall-2'), title: 'ركن القراءة', product_1: [pid(13)], x_1: 62, y_1: 70, product_2: [pid(18)], x_2: 30, y_2: 78, product_3: [pid(9)], x_3: 52, y_3: 36 },
  ] }],
  ['ried-video-reels', { reels: [0, 2, 4, 6].map((i, n) => ({ video: VIDEO, poster: img(i), product: [pid(i)], caption: ['@ried', 'إطلالة اليوم', 'جديدنا', 'الأكثر طلباً'][n] })) }],
  ['ried-featured-product', { product: [pid(1)], ends_at: soon(3) }],
  ['ried-testimonials'],
  ['brands', { style: 'grid' }],
  ['ried-social-gallery', { profile: 'https://instagram.com', images: [0, 5, 9, 12, 16, 19].map((i) => ({ image: img(i) })) }],
  ['blog'],
  ['ried-locations', { locations: [
    { name: 'فرع الرياض', city: 'الرياض', address: 'طريق الملك فهد، حي العليا، الرياض', hours: 'يومياً ١٠ص – ١١م', phone: '920000000', whatsapp: '966500000000', image: img(19) },
    { name: 'فرع جدة', city: 'جدة', address: 'شارع التحلية، حي الروضة، جدة', hours: 'يومياً ٤م – ١٢ص', phone: '920000001', image: img(5) },
  ] }],
  ['ried-scratch'],
  ['ried-spacer', { line: true }],
  ['ried-faq'],
];

const strip = (id, items) => items.map((item) => Object.fromEntries(Object.entries(item).map(([k, v]) => [k.startsWith(`${id}.`) ? k.slice(id.length + 1) : k, v])));
const layout = ORDER.map(([key, overrides = {}], i) => {
  const block = manifest.components.find((c) => c.path === `home.${key}`);
  const fields = {};
  for (const f of block.fields) {
    if (f.type === 'static') continue;
    if (f.type === 'collection') fields[f.id] = strip(f.id, f.value ?? []);
    else if (f.format === 'dropdown-list' && (!f.source || f.source === 'Manual')) fields[f.id] = f.selected?.[0]?.value ?? null;
    else fields[f.id] = f.value ?? null;
  }
  const merged = { ...fields, ...overrides };
  for (const id of ['slides', 'banners']) if (Array.isArray(merged[id])) merged[id] = merged[id].map((x) => ({ link__type: 'offers_link', ...x }));
  if ('link' in merged && !merged.link?.length) merged.link__type = 'offers_link';
  return { id: `ried-${i}-${key}`, path: key, key: block.key, fields: merged };
});

const argSettings = process.argv.indexOf('--settings');
// Every optional feature on, so the editor shows all its fields (popups and the loader are kept
// out of storefront shots by tools/shoot.mjs).
const DOCS = { mode_switch: true, custom_colors: true, scratch_popup: true, coupon_slide: true, coupon_code: 'RIED15', loader_style: 'logo',
  footer_layout: 'editorial', whatsapp_number: '966500000000', card_show_rating: true, announcement_enabled: true };
const settings = { ...DOCS, ...(argSettings > 0 ? JSON.parse(process.argv[argSettings + 1]) : {}) };
writeFileSync(TARGET, `${JSON.stringify({ enabled: true, settings, layout }, null, 2)}\n`);
console.log(`showcase: ${layout.length} blocks, settings ${JSON.stringify(settings)}`);
