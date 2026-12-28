// Raw PNG screenshots (tools/raw/shots) → WebP in assets/shots/{blocks,settings}.
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync } from 'node:fs';
const sharp = createRequire('/home/ilyescodes/www/binarymoon/')('sharp');
const RAW = new URL('./raw/shots/', import.meta.url).pathname;
const OUT = new URL('../assets/shots/', import.meta.url).pathname;
mkdirSync(OUT + 'blocks', { recursive: true });
mkdirSync(OUT + 'settings', { recursive: true });

const rules = [
  [/^block-(.+)-(d|m)\.png$/, (m) => `blocks/${m[1]}-${m[2]}.webp`],
  [/^editor-block-(.+)\.png$/, (m) => `blocks/editor-${m[1]}.webp`],
  [/^depth-(\w+)-d-35\.png$/, (m) => `blocks/depth-${m[1]}-d.webp`],
  [/^depth-(\w+)-m-60\.png$/, (m) => `blocks/depth-${m[1]}-m.webp`],
  [/^set-(.+)\.png$/, (m) => `settings/${m[1]}.webp`],
  [/^editor-settings-(.+)\.png$/, (m) => `settings/editor-${m[1]}.webp`],
];
let n = 0, bytes = 0;
for (const f of readdirSync(RAW).sort()) {
  const rule = rules.find(([re]) => re.test(f));
  if (!rule) continue;
  const dest = rule[1](f.match(rule[0]));
  const info = await sharp(RAW + f).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(OUT + dest);
  n++; bytes += info.size;
}
console.log(n, 'images', Math.round(bytes / 1024), 'KB');
