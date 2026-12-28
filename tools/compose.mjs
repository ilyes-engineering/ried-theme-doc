// Composes wide hero/banner images from the dev store's 500×500 product cut-outs, at native
// size, cut out onto one warm background, so full-width blocks stay sharp in the screenshots.
// Output: tools/raw/compose/*.jpg, served by `python3 -m http.server 5190` from the docs root.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const sharp = createRequire('/home/ilyescodes/www/binarymoon/')('sharp');
const products = JSON.parse(readFileSync(new URL('./raw-products.json', import.meta.url), 'utf8'));
const OUT = new URL('./raw/compose/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const cache = new Map();
async function photo(i) {
  if (!cache.has(i)) {
    const r = await fetch(products[i].image, { headers: { 'user-agent': 'Mozilla/5.0' } });
    cache.set(i, Buffer.from(await r.arrayBuffer()));
  }
  return cache.get(i);
}
const BG = { r: 241, g: 237, b: 230 };

/** The product on a transparent background: pixels close to the photo's corner colour fade out. */
async function cutout(i, size) {
  const { data, info } = await sharp(await photo(i)).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [r0, g0, b0] = [data[0], data[1], data[2]];
  for (let k = 0; k < data.length; k += 4) {
    const d = Math.max(Math.abs(data[k] - r0), Math.abs(data[k + 1] - g0), Math.abs(data[k + 2] - b0));
    data[k + 3] = Math.round(Math.min(1, Math.max(0, (d - 5) / 22)) * 255);
  }
  return sharp(data, { raw: info }).png().toBuffer();
}

/** items: [productIndex, x, y, size] in px of the canvas. */
async function compose(name, width, height, items) {
  const layers = await Promise.all(items.map(async ([i, left, top, size = 500]) => ({ input: await cutout(i, size), left, top })));
  await sharp({ create: { width, height, channels: 3, background: BG } }).composite(layers).jpeg({ quality: 86 }).toFile(`${OUT}${name}.jpg`);
  console.log(name, width + 'x' + height);
}

// Text sits at the inline start (right in Arabic), so products go on the left.
await compose('hero-1', 1920, 1080, [[12, 120, 330, 560], [5, 560, 420, 500], [8, 340, 0, 420]]);
await compose('hero-1-m', 1080, 1350, [[12, 40, 700, 560], [5, 520, 760, 500], [8, 330, 120, 420]]);
await compose('hero-2', 1920, 1080, [[19, 160, 380, 560], [13, 600, 470, 480], [9, 420, 0, 400]]);
await compose('hero-2-m', 1080, 1350, [[19, 40, 720, 560], [13, 540, 800, 480], [9, 340, 120, 400]]);
await compose('banner-1', 800, 1000, [[19, 50, 60, 700]]);
await compose('banner-2', 800, 1000, [[9, 100, 0, 600], [17, 150, 480, 500]]);
await compose('wide-1', 1920, 800, [[13, 100, 160, 560], [10, 620, 190, 540], [18, 1140, 200, 520]]);
await compose('tall-1', 900, 1200, [[5, 150, 520, 620], [8, 250, 0, 420]]);
await compose('tall-2', 900, 1200, [[13, 60, 300, 800]]);
await compose('split-1', 900, 1125, [[2, 100, 300, 700]]);
