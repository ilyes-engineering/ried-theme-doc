// Screenshots of the local theme editor's panels (`/__twilight/editor` on the dev server):
// one per home block (its form, with the how-to guide) and one per settings group.
//   node tools/editor.mjs blocks | settings
import { readFileSync } from 'node:fs';
import { browser, open, OUT } from './shoot.mjs';

const EDITOR = 'http://localhost:5173/__twilight/editor';
const { blocks, groups } = JSON.parse(readFileSync(new URL('../content/manifest.json', import.meta.url), 'utf8'));
const PANEL_X = 1000, PANEL_W = 385, TOP = 52;

/** Bottom (page y) of the panel's last form control, above the fixed notes at its foot. */
const formBottom = (p) => p.evaluate(({ x }) => {
  const foot = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /twilight\.preview\.json/.test(e.textContent || ''));
  const limit = foot ? foot.getBoundingClientRect().top - 120 : innerHeight;
  let max = 0;
  for (const e of document.querySelectorAll('input,select,textarea,button,label,ol,p')) {
    const r = e.getBoundingClientRect();
    if (r.left >= x && r.bottom < limit && r.height > 0) max = Math.max(max, r.bottom);
  }
  return max + 16;
}, { x: PANEL_X });

async function blockPanels() {
  const b = await browser();
  const p = await open(b, { width: 1440, height: 3000 });
  for (const bl of blocks) {
    await p.goto(EDITOR, { waitUntil: 'load', timeout: 120000 });
    await p.waitForTimeout(3500);
    try {
      await p.getByRole('button', { name: bl.title.ar, exact: true }).first().click({ timeout: 10000 });
    } catch { console.log('no button', bl.key); continue; }
    await p.waitForTimeout(1500);
    const bottom = await formBottom(p);
    await p.screenshot({ path: `${OUT}editor-block-${bl.key}.png`, clip: { x: PANEL_X, y: TOP, width: PANEL_W, height: Math.min(2940, bottom - TOP) } });
    console.log('editor block', bl.key, Math.round(bottom));
  }
  await b.close();
}

async function settingsPanels() {
  const b = await browser();
  const p = await open(b, { width: 1440, height: 3200 });
  await p.goto(EDITOR, { waitUntil: 'load', timeout: 120000 });
  await p.waitForTimeout(4000);
  await p.mouse.click(1412, 178);
  await p.waitForTimeout(2500);
  const titles = groups.map((g) => g.title);
  for (const [i, g] of groups.entries()) {
    // The group's title box, then the distance to the next group's title (or the panel's end).
    const range = await p.evaluate(({ title, next, x }) => {
      const find = (t) => t && [...document.querySelectorAll('div')].filter((d) => d.getBoundingClientRect().left >= x && d.textContent.trim() === t).pop();
      const el = find(title);
      if (!el) return null;
      el.scrollIntoView({ block: 'start' });
      const top = el.getBoundingClientRect().top;
      const n = find(next);
      return { top, end: n ? n.getBoundingClientRect().top : null };
    }, { title: g.title, next: titles[i + 1], x: PANEL_X });
    if (!range) { console.log('no title', g.id); continue; }
    await p.waitForTimeout(500);
    const r2 = await p.evaluate(({ title, next, x }) => {
      const find = (t) => t && [...document.querySelectorAll('div')].filter((d) => d.getBoundingClientRect().left >= x && d.textContent.trim() === t).pop();
      const top = find(title).getBoundingClientRect().top;
      const n = find(next);
      return { top, end: n ? n.getBoundingClientRect().top : innerHeight };
    }, { title: g.title, next: titles[i + 1], x: PANEL_X });
    const end = i === groups.length - 1 ? await formBottom(p) : r2.end - 8;
    const top = Math.max(TOP, r2.top - 8);
    await p.screenshot({ path: `${OUT}editor-settings-${g.id}.png`, clip: { x: PANEL_X, y: top, width: PANEL_W, height: Math.max(60, Math.min(3150 - top, end - top)) } });
    console.log('editor settings', g.id, Math.round(end - top));
  }
  await b.close();
}

const cmd = process.argv[2];
if (cmd === 'blocks') await blockPanels();
if (cmd === 'settings') await settingsPanels();
