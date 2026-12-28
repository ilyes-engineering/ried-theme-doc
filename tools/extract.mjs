// Reads the theme's twilight.json into content/manifest.json: blocks (title, guide steps, tip,
// fields) and settings groups (title, guide, settings), the source for every doc page.
import { readFileSync, writeFileSync } from 'node:fs';
const m = JSON.parse(readFileSync('/home/ilyescodes/salem-salla-theme/twilight.json', 'utf8'));
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
function guide(html) {
  const steps = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((x) => text(x[1]));
  const divs = [...html.matchAll(/<div[^>]*>([\s\S]*?)<\/div>/g)].map((x) => text(x[1]));
  const head = divs[0] && !divs[0].includes('<') ? divs[0] : '';
  const tip = divs.slice(1).find((d) => d && !steps.some((s) => d.includes(s))) || '';
  return { head, steps, tip, body: steps.length ? '' : text(html) };
}
function field(f) {
  const out = { id: f.id, type: f.type, format: f.format, label: f.label, description: f.description ? text(f.description) : undefined };
  if (f.options) out.options = f.options.map((o) => ({ label: o.label, value: o.value }));
  if (f.format === 'dropdown-list' && f.selected?.length) out.default = f.selected[0].label;
  else if (f.type === 'boolean') out.default = !!f.value;
  else if (f.type !== 'collection' && f.value != null && typeof f.value !== 'object') out.default = f.value;
  if (f.type === 'collection') out.fields = (f.fields || []).map((x) => field({ ...x, id: x.id.split('.').pop() }));
  if (f.conditions?.length) out.when = f.conditions.map((c) => `${c.id} ${c.operation} ${c.value}`).join(', ');
  return out;
}
const blocks = m.components.map((c) => {
  const g = c.fields.find((f) => f.type === 'static' && /guide/.test(f.id));
  return { path: c.path, key: c.path.replace('home.', ''), title: c.title, icon: c.icon, isDefault: !!c.is_default,
    guide: g ? guide(g.value) : null,
    fields: c.fields.filter((f) => f.type !== 'static').map(field),
    sections: c.fields.filter((f) => f.type === 'static' && !/guide/.test(f.id)).map((f) => ({ after: f.id, title: text(f.value) })) };
});
const groups = []; let cur = null;
for (const s of m.settings) {
  if (s.type === 'static' && /^ried-title-/.test(s.id)) { cur = { id: s.id.replace('ried-title-', ''), title: text(s.value), guide: null, settings: [] }; groups.push(cur); continue; }
  if (s.type === 'static' && /^ried-guide-/.test(s.id)) { cur.guide = guide(s.value); continue; }
  if (s.type === 'static') { if (cur) cur.settings.push({ id: s.id, type: 'note', label: text(s.value) }); continue; }
  if (cur) cur.settings.push(field(s));
}
writeFileSync('content/manifest.json', JSON.stringify({ blocks, groups }, null, 1));
console.log(blocks.length, 'blocks', groups.map((g) => `${g.id}:${g.settings.length}`).join(' '));
const labels = new Set();
const walk = (f) => { if (f.label) labels.add(f.label); f.options?.forEach((o) => labels.add(o.label)); f.fields?.forEach(walk); };
blocks.forEach((b) => b.fields.forEach(walk)); groups.forEach((g) => g.settings.forEach(walk));
console.log('distinct labels', labels.size);
