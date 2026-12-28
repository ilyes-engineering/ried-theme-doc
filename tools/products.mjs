// Lists product ids and photos from the dev store (via the running theme dev server).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('/home/ilyescodes/Mobde3/');
const { chromium } = require('playwright-core');
const B = 'http://localhost:5173/dev-vgckq3fssfhjewwi/ar';
const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const all = new Map();
for (const path of ['/%D8%A7%D9%84%D9%85%D8%AF%D8%AE%D9%84/c1265994686', '/offers', '/search?q=%D8%A7']) {
  await p.goto(B + path, { waitUntil: 'load', timeout: 120000 }).catch(() => {});
  await p.waitForTimeout(6000);
  for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 1500); await p.waitForTimeout(600); }
  const items = await p.evaluate(() => [...document.querySelectorAll('.ried-card')].map((card) => {
    const a = [...card.querySelectorAll('a')].find((x) => /\/p\d{5,}/.test(x.href)); const img = card.querySelector('img.ried-card__img');
    const m = a && a.href.match(/\/p(\d{5,})/);
    return m && img ? { id: Number(m[1]), name: (card.querySelector('.ried-card__title')?.textContent || img.alt || '').trim().slice(0, 60), image: (img.getAttribute('src') || '').replace(/\/cdn-cgi\/image\/[^/]+/, '') } : null;
  }).filter(Boolean));
  for (const it of items) if (!all.has(it.id) && /cdn\.salla/.test(it.image)) all.set(it.id, it);
  console.log(path, items.length, 'total', all.size);
}
writeFileSync('tools/raw-products.json', JSON.stringify([...all.values()], null, 1));
await b.close();
