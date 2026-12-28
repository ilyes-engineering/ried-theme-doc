// Every local href/src in the built pages resolves to a file, and every ar page has an en twin.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
const ROOT = new URL('..', import.meta.url).pathname;
const pages = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) { if (!/^(tools|content|node_modules|\.git|assets)$/.test(f)) walk(p); } else if (f.endsWith('.html')) pages.push(p); });
walk(ROOT);
let bad = 0;
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(url)) continue;
    const target = join(dirname(page), url.split('?')[0]);
    if (!existsSync(target)) { bad++; console.log('broken', relative(ROOT, page), '→', url); }
  }
}
for (const p of pages.filter((p) => relative(ROOT, p).startsWith('ar/'))) {
  const twin = p.replace(`${ROOT}ar/`, `${ROOT}en/`);
  if (!existsSync(twin)) { bad++; console.log('no en twin', relative(ROOT, p)); }
}
console.log(pages.length, 'pages,', bad, 'problems');
process.exit(bad ? 1 : 0);
