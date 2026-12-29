// Screenshots from the theme's running dev server (localhost:5173). Raw PNGs go to tools/raw/shots,
// then tools/webp.mjs converts them into assets/shots.
//   node tools/shoot.mjs blocks [key,key]      every home block, desktop + mobile
//   node tools/shoot.mjs pages                 header, footer, product, category, cart (settings results)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { showcaseState } from './showcase.mjs';
const require = createRequire('/home/ilyescodes/Mobde3/');
const { chromium } = require('playwright-core');

export const BASE = 'http://localhost:5173/dev-vgckq3fssfhjewwi/ar';
export const OUT = new URL('./raw/shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

export async function browser() {
  return chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome' });
}

/** A page showing the showcase with `settings`, with popups, the loader and (by default) motion out
 *  of the way. The state goes over the dev engine's in-browser channel, so it lives in this context
 *  only; saving to the theme's twilight.preview.json is blocked. */
export async function open(b, { width = 1440, height = 900, mode = 'light', motion = false, popups = false, loader = false, settings = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1, isMobile: width < 500, hasTouch: width < 500, reducedMotion: motion ? 'no-preference' : 'reduce', locale: 'ar-SA' });
  await ctx.route('**/__twilight/preview**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await ctx.addInitScript((state) => {
    // Repeated because the store only listens once the page has hydrated; an unchanged state is ignored.
    const channel = new BroadcastChannel('twilight:preview');
    setInterval(() => channel.postMessage({ from: 'ried-docs', state }), 300);
  }, showcaseState(settings));
  await ctx.addInitScript(({ m, popups, loader }) => {
    try {
      localStorage.setItem('ried:color-mode', m);
      if (!loader) sessionStorage.setItem('ried:loader-seen', '1');
      else {
        // Hold the loader on screen: drop the timers that end it (250 ms after load, 1.2 s at most).
        const timeout = window.setTimeout;
        window.setTimeout = (fn, ms, ...a) => (ms === 250 || ms === 1200 ? 0 : timeout(fn, ms, ...a));
        const listen = window.addEventListener;
        window.addEventListener = (type, ...a) => (type === 'load' ? undefined : listen.call(window, type, ...a));
      }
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
  await p.addStyleTag({ content: `a[aria-label="Open the theme editor"],[class*="tsrd-"],.ried-skip${coupon}{display:none!important}` }).catch(() => {});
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
