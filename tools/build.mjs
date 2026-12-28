// Builds the static site (ar/ and en/) from content/: manifest.json (from tools/extract.mjs),
// en.json (Arabic → English), intros.json, settings-shots.json and content/pages/*.html.
//   node tools/build.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
const { blocks, groups } = read('content/manifest.json');
const EN = read('content/en.json');
const INTROS = read('content/intros.json');
// content/pages/<key>.<lang>.html, first line: <!-- title: … | description: … -->
const PAGES = new Proxy({}, { get: (_, key) => Object.fromEntries(['ar', 'en'].map((lang) => {
  const raw = readFileSync(join(ROOT, `content/pages/${key}.${lang}.html`), 'utf8');
  const m = raw.match(/^<!--\s*title:\s*(.*?)\s*\|\s*description:\s*(.*?)\s*-->\n/);
  return [lang, { title: m[1], description: m[2], html: raw.slice(m[0].length) }];
})) });
const missing = new Set();

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tr = (lang, ar) => {
  if (lang === 'ar' || ar == null || typeof ar !== 'string' || !/[؀-ۿ]/.test(ar)) return ar;
  if (EN[ar]) return EN[ar];
  missing.add(ar);
  return ar;
};
const L = (lang, ar, en) => (lang === 'ar' ? ar : en);
const slug = (key) => key.replace(/^ried-/, '');
const shotExists = (rel) => existsSync(join(ROOT, 'assets/shots', rel));

// ── Site structure ───────────────────────────────────────────────────────────
const SETTINGS_PAGES = [
  ['style', ['style']], ['colors', ['colors']], ['announcement', ['announcement']], ['header', ['header']],
  ['mobile', ['mobile']], ['card', ['card']], ['listing', ['listing']], ['product', ['product']], ['cart', ['cart']],
  ['footer', ['footer']], ['floating', ['floating']], ['marketing', ['marketing', 'scratch', 'coupon']], ['loader', ['loader']],
];
const groupById = Object.fromEntries(groups.map((g) => [g.id, g]));
const BLOCK_ORDER = blocks.map((b) => b.key);

function sidebar(lang, prefix, current) {
  const link = (href, label) => `<a href="${prefix}${href}"${current === href ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
  return `<aside class="side" aria-label="${L(lang, 'الدليل', 'Guide')}">
<h4>${L(lang, 'البداية', 'Start')}</h4>
${link(`${lang}/index.html`, L(lang, 'نظرة عامة', 'Overview'))}
${link(`${lang}/getting-started.html`, L(lang, 'خطوات البدء', 'Getting started'))}
<h4>${L(lang, 'أقسام الصفحة الرئيسية', 'Home page blocks')}</h4>
${blocks.map((b) => link(`${lang}/blocks/${slug(b.key)}.html`, b.title[lang])).join('\n')}
<h4>${L(lang, 'إعدادات الثيم', 'Theme settings')}</h4>
${SETTINGS_PAGES.map(([id]) => link(`${lang}/settings/${id}.html`, tr(lang, groupById[id].title))).join('\n')}
<h4>${L(lang, 'المدونة', 'Blog')}</h4>
${link(`${lang}/blog/why-ried.html`, L(lang, 'لماذا رياد؟', 'Why Ried?'))}
</aside>`;
}

function page({ lang, path, title, description, body }) {
  const depth = path.split('/').length - 1;
  const prefix = '../'.repeat(depth);
  const other = lang === 'ar' ? 'en' : 'ar';
  const otherPath = path.replace(/^(ar|en)\//, `${other}/`);
  return `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${L(lang, 'دليل رياد', 'Ried docs')}</title>
<meta name="description" content="${esc(description || '')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="${prefix}assets/docs.css">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" hreflang="${other}" href="${prefix}${otherPath}">
</head>
<body>
<a class="skip" href="#main" style="position:absolute;inset-inline-start:-9999px">${L(lang, 'تخطي إلى المحتوى', 'Skip to content')}</a>
<header class="top">
<button class="icon-btn menu-btn" data-action="menu" aria-label="${L(lang, 'القائمة', 'Menu')}">☰</button>
<a class="brand" href="${prefix}${lang}/index.html">${L(lang, 'رياد', 'Ried')} <small>${L(lang, 'دليل الاستخدام', 'Documentation')}</small></a>
<nav>
<a class="hide-sm" href="${prefix}${lang}/getting-started.html">${L(lang, 'البدء', 'Start')}</a>
<a class="hide-sm" href="${prefix}${lang}/blog/why-ried.html">${L(lang, 'المدونة', 'Blog')}</a>
<button class="icon-btn" data-action="theme" aria-label="${L(lang, 'الوضع الفاتح أو الداكن', 'Light or dark mode')}">◐</button>
<a class="lang" href="${prefix}${otherPath}" hreflang="${other}" lang="${other}">${other === 'ar' ? 'العربية' : 'English'}</a>
</nav>
</header>
<div class="layout">
${sidebar(lang, prefix, path)}
<main id="main"><div class="doc">
${body(prefix)}
</div></main>
</div>
<footer class="site">${L(lang, 'قالب رياد لمنصة سلة · تصميم وتطوير', 'Ried theme for Salla · designed and built by')} <a href="https://binarymoon.tech">Binary Moon</a></footer>
<script src="${prefix}assets/docs.js" defer></script>
</body>
</html>
`;
}

const img = (prefix, rel, alt, cls = 'shot') => (shotExists(rel) ? `<img class="${cls}" src="${prefix}assets/shots/${rel}" alt="${esc(alt)}" loading="lazy" decoding="async">` : '');
const fig = (prefix, rel, alt, caption) => {
  const i = img(prefix, rel, alt);
  return i ? `<figure>${i}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>` : '';
};

// ── Field tables ─────────────────────────────────────────────────────────────
function typeLabel(lang, f) {
  const k = `${f.type}/${f.format}`;
  const T = {
    'items/dropdown-list': ['قائمة اختيار', 'Drop-down'], 'string/text': ['نص قصير', 'Text'], 'string/color': ['لون', 'Colour'],
    'boolean/switch': ['مفتاح تشغيل', 'Switch'], 'string/textarea': ['نص طويل', 'Long text'], 'collection/collection': ['عناصر متكررة', 'Repeating items'],
    'string/image': ['صورة', 'Image'], 'items/variable-list': ['اختيار من المتجر', 'Store picker'], 'number/integer': ['رقم', 'Number'],
    'string/url': ['رابط', 'URL'], 'string/datetime': ['تاريخ ووقت', 'Date and time'], 'string/icon': ['أيقونة', 'Icon'],
  }[k];
  return T ? T[lang === 'ar' ? 0 : 1] : k;
}
function defaultOf(lang, f) {
  if (f.type === 'boolean/switch' || f.type === 'boolean') return f.default ? L(lang, 'مفعّل', 'On') : L(lang, 'متوقف', 'Off');
  if (f.default == null || f.default === '') return '—';
  return esc(tr(lang, String(f.default)));
}
function rows(lang, fields, sub = false) {
  return fields.map((f) => {
    if (f.type === 'note') return `<tr class="note"><td colspan="3">${esc(tr(lang, f.label))}</td></tr>`;
    const opts = f.options?.length ? `<div>${f.options.map((o) => `<span class="opt">${esc(tr(lang, o.label))}</span>`).join('')}</div>` : '';
    const desc = f.description ? `<small>${esc(tr(lang, f.description))}</small>` : '';
    const own = `<tr${sub ? ' class="sub"' : ''}><td><strong>${esc(tr(lang, f.label))}</strong>${desc}</td><td>${typeLabel(lang, f)}${opts}</td><td>${f.type === 'boolean' ? defaultOf(lang, { ...f, type: 'boolean/switch' }) : defaultOf(lang, f)}</td></tr>`;
    return own + (f.fields ? rows(lang, f.fields, true) : '');
  }).join('\n');
}
const table = (lang, fields) => `<div class="table-wrap"><table>
<thead><tr><th>${L(lang, 'الإعداد', 'Setting')}</th><th>${L(lang, 'النوع والخيارات', 'Type and options')}</th><th>${L(lang, 'الافتراضي', 'Default')}</th></tr></thead>
<tbody>
${rows(lang, fields)}
</tbody></table></div>`;

function guideHtml(lang, g) {
  if (!g) return '';
  const steps = g.steps?.length ? `<ol class="steps">${g.steps.map((s) => `<li>${esc(tr(lang, s))}</li>`).join('')}</ol>` : '';
  const tip = g.tip ? `<p class="tip">${esc(tr(lang, g.tip))}</p>` : '';
  return steps + tip;
}

function pager(lang, prefix, list, i, dir) {
  const prev = list[i - 1], next = list[i + 1];
  const a = (x, label) => (x ? `<a href="${prefix}${lang}/${dir}/${x.slug}.html"><small>${label}</small>${esc(x.title)}</a>` : '<span></span>');
  return `<nav class="pager">${a(prev, L(lang, 'السابق', 'Previous'))}${a(next, L(lang, 'التالي', 'Next'))}</nav>`;
}

// ── Block pages ──────────────────────────────────────────────────────────────
const DEPTH_VARIANTS = [['ring', 'حلقة دوّارة', 'Rotating ring'], ['tunnel', 'ممر عمق', 'Depth tunnel'], ['tilt', 'لوحة مائلة', 'Tilted board']];
function blockPage(lang, b, i) {
  const s = slug(b.key);
  const intro = INTROS.blocks[b.key]?.[lang] ?? '';
  const title = b.title[lang];
  const list = blocks.map((x) => ({ slug: slug(x.key), title: x.title[lang] }));
  return page({
    lang, path: `${lang}/blocks/${s}.html`, title, description: intro,
    body: (p) => `<div class="crumbs"><a href="${p}${lang}/index.html">${L(lang, 'الدليل', 'Guide')}</a> › ${L(lang, 'أقسام الصفحة الرئيسية', 'Home page blocks')}</div>
<h1>${esc(title)}</h1>
<p class="lead">${esc(intro)}</p>
${b.isDefault ? `<div class="chips"><span class="chip">${L(lang, 'ضمن الصفحة الرئيسية الافتراضية', 'In the default home page')}</span></div>` : ''}
${fig(p, `blocks/${b.key}-d.webp`, title, L(lang, 'على الكمبيوتر', 'On desktop'))}
${b.key === 'ried-depth' ? `<h2>${L(lang, 'الحركات الثلاث', 'The three motions')}</h2><div class="grid3">${DEPTH_VARIANTS.map(([v, ar, en]) => fig(p, `blocks/depth-${v}-d.webp`, L(lang, ar, en), L(lang, ar, en))).join('')}</div>` : ''}
<h2>${L(lang, 'على الجوال وفي المحرر', 'On phones and in the editor')}</h2>
<div class="pair">
${fig(p, `blocks/${b.key}-m.webp`, `${title} — ${L(lang, 'الجوال', 'mobile')}`, L(lang, 'على الجوال', 'On phones'))}
<div class="tall">${fig(p, `blocks/editor-${b.key}.webp`, `${title} — ${L(lang, 'المحرر', 'editor')}`, L(lang, 'إعدادات القسم في محرر الثيم', 'The block’s settings in the theme editor'))}</div>
</div>
<h2>${L(lang, 'طريقة الاستخدام', 'How to use it')}</h2>
<p>${L(lang, 'من لوحة سلة: <strong>الثيمات ← تخصيص (رياد) ← الصفحة الرئيسية ← إضافة قسم</strong>، ثم اختيار', 'In the Salla dashboard: <strong>Themes → Customize (Ried) → Home page → Add block</strong>, then choose')} «${esc(b.title.ar)}»${lang === 'en' ? ` (${esc(b.title.en)})` : ''}.</p>
${guideHtml(lang, b.guide)}
<h2>${L(lang, 'كل الإعدادات', 'All settings')}</h2>
${table(lang, b.fields)}
${pager(lang, p, list, i, 'blocks')}`,
  });
}

// ── Settings pages ───────────────────────────────────────────────────────────
const SHOTS = read('content/settings-shots.json');
function settingsPage(lang, [id, gids], i) {
  const main = groupById[id];
  const title = tr(lang, main.title);
  const intro = INTROS.groups[id]?.[lang] ?? '';
  const list = SETTINGS_PAGES.map(([x]) => ({ slug: x, title: tr(lang, groupById[x].title) }));
  const shots = (SHOTS[id] || []).map(([name, ar, en]) => fig('{P}', `settings/${name}.webp`, L(lang, ar, en), L(lang, ar, en))).filter(Boolean);
  return page({
    lang, path: `${lang}/settings/${id}.html`, title, description: intro,
    body: (p) => `<div class="crumbs"><a href="${p}${lang}/index.html">${L(lang, 'الدليل', 'Guide')}</a> › ${L(lang, 'إعدادات الثيم', 'Theme settings')}</div>
<h1>${esc(title)}</h1>
<p class="lead">${esc(intro)}</p>
${shots.length ? `<div class="${shots.length > 1 ? 'pair' : ''}">${shots.join('\n').replaceAll('{P}', p)}</div>` : ''}
<h2>${L(lang, 'طريقة الاستخدام', 'How to use it')}</h2>
<p>${L(lang, 'من لوحة سلة: <strong>الثيمات ← تخصيص (رياد) ← إعدادات الثيم</strong>، ثم مجموعة', 'In the Salla dashboard: <strong>Themes → Customize (Ried) → Theme settings</strong>, then the group')} «${esc(main.title)}»${lang === 'en' ? ` (${esc(title)})` : ''}.</p>
${guideHtml(lang, main.guide)}
${gids.map((g) => {
  const grp = groupById[g];
  return `${g !== id ? `<h2>${esc(tr(lang, grp.title))}</h2>` : `<h2>${L(lang, 'كل الإعدادات', 'All settings')}</h2>`}
<div class="pair--editor pair"><div>${grp.settings.length ? table(lang, grp.settings) : ''}</div><div class="tall">${fig(p, `settings/editor-${g}.webp`, `${tr(lang, grp.title)} — ${L(lang, 'المحرر', 'editor')}`, L(lang, 'في محرر الثيم', 'In the theme editor'))}</div></div>`;
}).join('\n')}
${pager(lang, p, list, i, 'settings')}`,
  });
}

// ── Other pages ──────────────────────────────────────────────────────────────
function htmlPage(lang, key, path) {
  const c = PAGES[key][lang];
  return page({ lang, path, title: c.title, description: c.description, body: (p) => c.html.replaceAll('{P}', p).replace('{BLOCK_CARDS}', blockCards(lang, p)).replace('{SETTINGS_CARDS}', settingsCards(lang, p)) });
}
function blockCards(lang, p) {
  return `<div class="cards">${blocks.map((b) => `<a class="card" href="${p}${lang}/blocks/${slug(b.key)}.html">${img(p, `blocks/${b.key}-d.webp`, '', '')}<span>${esc(b.title[lang])}</span></a>`).join('')}</div>`;
}
function settingsCards(lang, p) {
  return `<div class="cards">${SETTINGS_PAGES.map(([id]) => {
    const first = (SHOTS[id] || [])[0];
    return `<a class="card" href="${p}${lang}/settings/${id}.html">${first ? img(p, `settings/${first[0]}.webp`, '', '') : ''}<span>${esc(tr(lang, groupById[id].title))}<small>${esc(INTROS.groups[id]?.[lang] ?? '')}</small></span></a>`;
  }).join('')}</div>`;
}

function write(path, html) {
  const f = join(ROOT, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, html);
}
let n = 0;
for (const lang of ['ar', 'en']) {
  blocks.forEach((b, i) => { write(`${lang}/blocks/${slug(b.key)}.html`, blockPage(lang, b, i)); n++; });
  SETTINGS_PAGES.forEach((s, i) => { write(`${lang}/settings/${s[0]}.html`, settingsPage(lang, s, i)); n++; });
  write(`${lang}/index.html`, htmlPage(lang, 'index', `${lang}/index.html`));
  write(`${lang}/getting-started.html`, htmlPage(lang, 'start', `${lang}/getting-started.html`));
  write(`${lang}/blog/why-ried.html`, htmlPage(lang, 'blog', `${lang}/blog/why-ried.html`));
  n += 3;
}
write('index.html', `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ried · رياد</title><meta http-equiv="refresh" content="0; url=ar/index.html">
<style>body{font-family:system-ui,sans-serif;background:#faf7f2;color:#1c1917;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#8a6a3b;margin:0 12px}@media (prefers-color-scheme:dark){body{background:#141110;color:#f3ede4}a{color:#d4b07a}}</style>
</head><body><p><a href="ar/index.html">العربية</a> · <a href="en/index.html" lang="en">English</a></p></body></html>
`);
console.log(`${n + 1} pages`);
if (missing.size) console.log('untranslated:', [...missing].slice(0, 20));
void BLOCK_ORDER;
