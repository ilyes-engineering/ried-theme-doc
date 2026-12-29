// Editor gallery previews for the blocks whose own screenshot reads poorly as a thumbnail, made
// from the shots in assets/shots/blocks. The theme's scripts/manifest/blocks.mjs links to them.
import { createRequire } from 'node:module';
const sharp = createRequire('/home/ilyescodes/www/binarymoon/')('sharp');
const DIR = new URL('../assets/shots/blocks/', import.meta.url).pathname;
const save = async (img, key) => {
  const { width, height } = await img.webp({ quality: 85, effort: 5 }).toFile(`${DIR}preview-${key}.webp`);
  console.log(`preview-${key}.webp`, `${width}x${height}`);
};

/** The strip between its neighbours: the end of the block above, the strip, the start of the one below. */
async function between(key, above, below, show = 330) {
  const read = async (k, edge) => {
    const file = `${DIR}${k}-d.webp`;
    const { width, height } = await sharp(file).metadata();
    const h = edge ? Math.min(show, height) : height;
    const input = await sharp(file).extract({ left: 0, top: edge === 'end' ? height - h : 0, width, height: h }).png().toBuffer();
    return { input, width, height: h };
  };
  const parts = [await read(above, 'end'), await read(key), await read(below, 'start')];
  let top = 0;
  const layers = parts.map((p) => { const l = { input: p.input, left: 0, top }; top += p.height; return l; });
  await save(sharp({ create: { width: parts[0].width, height: top, channels: 3, background: '#fbf8f1' } }).composite(layers), key);
}

await between('ried-marquee', 'ried-hero', 'ried-category-links');
await between('ried-spacer', 'ried-features', 'ried-faq');
// The 3D ring mid-motion, without the store header above it or the back-to-top button below.
await save(sharp(`${DIR}depth-ring-d.webp`).extract({ left: 0, top: 140, width: 1425, height: 680 }), 'ried-depth');
