// Screenshots of the docs site itself (served on :5190) for review.
import { browser } from './shoot.mjs';
const b = await browser();
const pages = (process.argv[2] || 'ar/index.html').split(',');
for (const path of pages) for (const w of (process.argv[3] || '1440').split(',').map(Number)) {
  const p = await b.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 } });
  await p.goto('http://localhost:5190/' + path, { waitUntil: 'load' });
  await p.waitForTimeout(800);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.screenshot({ path: `tools/raw/docs-${path.replace(/\W+/g, '_')}-${w}.png`, fullPage: process.argv[4] === 'full' });
  console.log(path, w, 'horizontal overflow', over);
  await p.close();
}
await b.close();
