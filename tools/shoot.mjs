// Screenshots from the theme's running dev server (localhost:5173). Raw PNGs go to tools/raw/shots,
// then tools/webp.mjs converts them into assets/shots.
//   node tools/shoot.mjs blocks [key,key]      every home block, desktop + mobile
//   node tools/shoot.mjs pages                 header, footer, product, category, cart (settings results)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire('/home/ilyescodes/Mobde3/');
const { chromium } = require('playwright-core');

export const BASE = 'http://localhost:5173/dev-vgckq3fssfhjewwi/ar';
export const OUT = new URL('./raw/shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

export async function browser() {
  return chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome' });
}

/** A page with popups, the loader and (by default) motion out of the way. */
export async function open(b, { width = 1440, height = 900, mode = 'light', motion = false, popups = false, loader = false } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1, isMobile: width < 500, hasTouch: width < 500, reducedMotion: motion ? 'no-preference' : 'reduce', locale: 'ar-SA' });
  await ctx.addInitScript(({ m, popups, loader }) => {
    try {
      localStorage.setItem('ried:color-mode', m);
      if (!loader) sessionStorage.setItem('ried:loader-seen', '1');
      if (!popups) for (const k of ['scratch', 'coupon']) { localStorage.setItem('ried:popup:' + k, String(Date.now())); sessionStorage.setItem('ried:popup:' + k, '1'); }
    } catch {}
  }, { m: mode, popups, loader });
  return ctx.newPage();
}

export async function settle(p, root = 'body') {
  await p.evaluate(async (sel) => {
    const el = document.querySelector(sel) || document.body;
    const imgs = [...el.querySelectorAll('img')];
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); }))));
  }, root);
  await p.waitForTimeout(600);
}

/** Hide dev-only overlays (the engine's theme-editor link) and, unless kept, the coupon tab. */
export async function clean(p, keepPopups = false) {
  const coupon = keepPopups ? '' : ',.ried-coupon';
  await p.addStyleTag({ content: `a[aria-label="Open the theme editor"],[class*="tsrd-"]${coupon}{display:none!important}` }).catch(() => {});
}

async function blocks(keys) {
  const b = await browser();
  for (const [w, tag] of [[1440, 'd'], [390, 'm']]) {
    const p = await open(b, { width: w, height: w < 500 ? 844 : 900 });
    await p.goto(BASE, { waitUntil: 'load', timeout: 120000 });
    await p.waitForTimeout(5000);
    await clean(p);
    await p.addStyleTag({ content: '.ried-header{position:relative!important}.ried-to-top,.ried-floating{display:none!important}' });
    // Walk down the page once so every lazy slot mounts.
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H + 4000; y += 700) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(250); }
    await p.waitForTimeout(3000);
    for (const key of keys) {
      const sel = `.ried-slot--${key}`;
      const el = await p.$(sel);
      if (!el) { console.log('missing', key, tag); continue; }
      await el.scrollIntoViewIfNeeded();
      await p.waitForTimeout(800);
      await settle(p, sel);
      const box = await el.boundingBox();
      if (!box || box.height < 20) { console.log('empty', key, tag); continue; }
      await el.screenshot({ path: `${OUT}block-${key}-${tag}.png` });
      console.log('shot', key, tag, Math.round(box.height));
    }
    await p.context().close();
  }
  await b.close();
}

/** The 3D block mid-animation: motion on, scrolled part-way through its sticky track. */
async function depth(effect) {
  const b = await browser();
  for (const [w, tag] of [[1440, 'd'], [390, 'm']]) {
    const p = await open(b, { width: w, height: w < 500 ? 844 : 900, motion: true });
    await p.goto(BASE, { waitUntil: 'load', timeout: 120000 });
    await p.waitForTimeout(5000);
    await clean(p);
    const sel = '.ried-slot--ried-depth';
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 700) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(200); }
    const { top, height } = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top + scrollY, height: r.height }; }, sel);
    await settle(p, sel);
    for (const f of [0.35, 0.6]) {
      await p.evaluate(({ t, h, f }) => window.scrollTo(0, t + (h - innerHeight) * f), { t: top, h: height, f });
      await p.waitForTimeout(1200);
      await p.screenshot({ path: `${OUT}depth-${effect}-${tag}-${Math.round(f * 100)}.png` });
    }
    console.log('depth', effect, tag);
    await p.context().close();
  }
  await b.close();
}

const main = process.argv[1] === fileURLToPath(import.meta.url);
const [cmd, arg] = main ? process.argv.slice(2) : [];
if (cmd === 'depth') await depth(arg || 'ring');
if (cmd === 'blocks') {
  const all = ['ried-hero', 'ried-marquee', 'ried-category-links', 'ried-products', 'ried-banner-grid', 'ried-product-tabs', 'ried-before-after', 'ried-countdown', 'ried-features', 'ried-image-text', 'ried-swatch-links', 'ried-depth', 'ried-media-products', 'ried-lookbook', 'ried-video-reels', 'ried-featured-product', 'ried-testimonials', 'brands', 'ried-social-gallery', 'blog', 'ried-locations', 'ried-scratch', 'ried-spacer', 'ried-faq'];
  await blocks(arg ? arg.split(',') : all);
}
