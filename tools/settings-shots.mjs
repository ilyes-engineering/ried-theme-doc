// Storefront screenshots for the settings pages: each shot opens a page showing the showcase
// layout (tools/showcase.mjs) with its settings and captures a region. Nothing is written to the theme.
//   node tools/settings-shots.mjs [name,name]
import { BASE, OUT, browser, clean, open, settle } from './shoot.mjs';

const PRODUCT = '/-/p1436244360'; // in stock, no required options (the cart shots add it)
const LISTING = '/-/c1373748323'; // a category: /offers has no filters
const top = { region: 'top' }; // from the page top to the header's bottom
const vp = { region: 'viewport' };

const SHOTS = [
  ['style-editorial', { heading_font: 'editorial' }, '', { sel: '.ried-slot--ried-image-text' }],
  ['style-modern', { heading_font: 'modern' }, '', { sel: '.ried-slot--ried-image-text' }],
  ['style-round', { corner_style: 'round', button_shape: 'pill' }, '', { sel: '.ried-slot--ried-banner-grid' }],
  ['style-sharp', { corner_style: 'sharp' }, '', { sel: '.ried-slot--ried-banner-grid' }],
  ['colors-dark-d', {}, '', { ...vp, mode: 'dark' }],
  ['colors-dark-m', {}, '', { ...vp, mode: 'dark', width: 390 }],
  ['colors-dark-product', {}, PRODUCT, { ...vp, mode: 'dark' }],
  ['colors-dark-footer', {}, '', { sel: 'footer', mode: 'dark' }],
  ['announce-rotate', { announcement_style: 'rotate' }, '', top],
  ['announce-marquee', { announcement_style: 'marquee', announcement_bg: '#2b2420' }, '', top],
  ['header-center', { header_layout: 'center' }, '', top],
  ['header-start', { header_layout: 'start' }, '', top],
  ['header-labels', { header_layout: 'start', header_icon_labels: 'labels' }, '', top],
  ['header-transparent', { header_transparent_home: true, announcement_enabled: false }, '', vp],
  ['header-m', {}, '', { ...top, width: 390 }],
  ['mobile-nav', {}, '', { ...vp, width: 390 }],
  ['mobile-labels', { mobile_nav_labels: 'always' }, '', { region: 'bottom', width: 390 }],
  ['card-default', {}, '', { sel: '.ried-slot--ried-products' }],
  ['card-hover', {}, '', { sel: '.ried-slot--ried-products', hover: '.ried-slot--ried-products .ried-card' }],
  ['card-below', { card_add_button: 'below', card_image_ratio: '1-1', card_text_align: 'center', card_image_fit: 'contain' }, '', { sel: '.ried-slot--ried-products' }],
  ['card-icon', { card_add_button: 'icon', card_image_ratio: '4-5', card_sale_badge: 'label' }, '', { sel: '.ried-slot--ried-products' }],
  ['card-m', {}, '', { sel: '.ried-slot--ried-products', width: 390 }],
  ['listing-sidebar', {}, LISTING, vp],
  ['listing-drawer', { filters_layout: 'drawer', products_per_row: '3' }, LISTING, vp],
  ['listing-m', {}, LISTING, { ...vp, width: 390 }],
  ['product-thumbs', {}, PRODUCT, vp],
  ['product-grid', { product_gallery_layout: 'grid' }, PRODUCT, { ...vp, height: 1500 }],
  ['product-slider', { product_gallery_layout: 'slider' }, PRODUCT, vp],
  ['product-m', {}, PRODUCT, { ...vp, width: 390 }],
  ['product-sticky-m', {}, PRODUCT, { ...vp, width: 390, scroll: 500, back: 60 }],
  ['cart-drawer', {}, PRODUCT, { ...vp, addToCart: true }],
  ['cart-page', {}, '/cart', { ...vp, addToCart: true }],
  ['footer-editorial', { footer_layout: 'editorial', footer_style: 'dark' }, '', { sel: 'footer' }],
  ['footer-editorial-light', { footer_layout: 'editorial', footer_style: 'light' }, '', { sel: 'footer' }],
  ['footer-classic', { footer_layout: 'classic', footer_style: 'dark' }, '', { sel: 'footer' }],
  ['footer-m', { footer_layout: 'editorial', footer_style: 'dark' }, '', { sel: 'footer', width: 390 }],
  ['floating-d', {}, '', { region: 'bottom', scroll: 1600 }],
  ['floating-m', {}, '', { ...vp, width: 390, scroll: 1600, back: 60 }],
  ['scratch-popup', { coupon_slide: false, scratch_delay: 1, scratch_pages: 'all' }, '', { ...vp, popups: true, wait: 6000 }],
  ['scratch-popup-m', { coupon_slide: false, scratch_delay: 1, scratch_pages: 'all' }, '', { ...vp, width: 390, popups: true, wait: 6000 }],
  ['coupon-tab', { scratch_popup: false, coupon_delay: 1 }, '', { ...vp, popups: true, wait: 5000 }],
  ['coupon-open', { scratch_popup: false, coupon_delay: 1 }, '', { ...vp, popups: true, wait: 5000, click: '.ried-coupon__tab' }],
  ['loader-logo', { loader_style: 'logo' }, '', { ...vp, width: 960, height: 600, loader: true }],
  ['loader-ring', { loader_style: 'ring' }, '', { ...vp, width: 960, height: 600, loader: true }],
  ['loader-curtain', { loader_style: 'curtain', announcement_enabled: false }, '', { ...vp, width: 1200, height: 750, loader: true }],
];

const only = process.argv[2]?.split(',');
const b = await browser();
for (const [name, settings, path, o] of SHOTS.filter(([n]) => !only || only.includes(n))) {
  const width = o.width || 1440;
  const h = o.height || (width < 500 ? 844 : 900);
  const p = await open(b, { width, height: h, motion: o.loader, mode: o.mode || 'light', popups: o.popups, loader: o.loader, settings });
  try {
    if (o.addToCart) {
      await p.goto(BASE + PRODUCT, { waitUntil: 'load', timeout: 120000 });
      await p.waitForTimeout(6000);
      const btn = p.locator('.product-form salla-add-product-button button', { hasText: 'أضف إلى السلة' }).first();
      await btn.click({ timeout: 15000 }).catch((e) => console.log('add failed', String(e).slice(0, 80)));
      await p.waitForTimeout(5000);
      if (path === '/cart') { await p.goto(BASE + path, { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(6000); }
    } else if (o.loader) {
      await p.goto(BASE + path, { waitUntil: 'commit', timeout: 120000 });
      await p.waitForSelector('.ried-loader', { timeout: 30000 }).catch(() => {});
      await p.waitForTimeout(6000); // the page hydrates and takes the settings; the loader is held
      await clean(p);
      // Freeze the animation at a telling frame: the ring mostly drawn, the curtain half open.
      await p.evaluate(async () => {
        const el = document.querySelector('.ried-loader');
        const curtain = el.classList.contains('ried-loader--curtain');
        if (curtain) el.classList.add('is-leaving');
        await new Promise(requestAnimationFrame);
        for (const a of el.getAnimations({ subtree: true })) { a.pause(); a.currentTime = curtain ? 120 : 640; }
      });
      await p.screenshot({ path: `${OUT}set-${name}.png` });
      console.log('shot', name);
      await p.context().close();
      continue;
    } else {
      // Salla's API sometimes times out and the dev server answers 500: retry until the header renders.
      let ok = false;
      for (let tries = 0; tries < 2 && !ok; tries++) {
        await p.goto(BASE + path, { waitUntil: 'load', timeout: 120000 }).catch(() => {});
        ok = await p.waitForSelector('.ried-header', { timeout: 30000 }).then(() => true, () => false);
        if (!ok) { console.log('retry', name, tries + 1); await p.waitForTimeout(10000); }
      }
      // Still failing: most likely Salla's rate limit (HTTP 429). Stop rather than keep hitting it.
      if (!ok) { console.log('stopping at', name); await b.close(); process.exit(3); }
      await p.waitForTimeout(o.wait || 5000);
    }
    await clean(p, o.popups);
    if (o.sel) {
      const el = p.locator(o.sel).first();
      await el.scrollIntoViewIfNeeded({ timeout: 20000 });
      if (o.sel === 'footer') { await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(4000); } // its payment icons load once in view
      await p.waitForTimeout(1500);
      await p.addStyleTag({ content: '.ried-header{position:relative!important}.ried-to-top,.ried-floating{display:none!important}' });
      await settle(p, o.sel);
      if (o.hover) { await p.locator(o.hover).first().hover(); await p.waitForTimeout(900); }
      await el.screenshot({ path: `${OUT}set-${name}.png` });
    } else {
      if (o.scroll) { await p.mouse.wheel(0, o.scroll); await p.waitForTimeout(1500); }
      if (o.back) { await p.mouse.wheel(0, -o.back); await p.waitForTimeout(1200); } // scrolling up brings the bottom bar back
      if (o.click) { await p.locator(o.click).first().click({ timeout: 10000 }).catch(() => {}); await p.waitForTimeout(1200); }
      await settle(p);
      if (o.region === 'top') {
        const bottom = await p.evaluate(() => (document.querySelector('.ried-header') || document.querySelector('header'))?.getBoundingClientRect().bottom || 200);
        await p.screenshot({ path: `${OUT}set-${name}.png`, clip: { x: 0, y: 0, width, height: Math.ceil(bottom) + 2 } });
      } else if (o.region === 'bottom') {
        await p.screenshot({ path: `${OUT}set-${name}.png`, clip: { x: 0, y: h - 260, width, height: 260 } });
      } else await p.screenshot({ path: `${OUT}set-${name}.png` });
    }
    console.log('shot', name);
  } catch (e) {
    console.log('fail', name, String(e).slice(0, 120));
  }
  await p.context().close();
  // Stay well under Salla's API rate limit (the dev server fetches store data per page load).
  await new Promise((r) => setTimeout(r, Number(process.env.PAUSE || 12000)));
}
await b.close();
