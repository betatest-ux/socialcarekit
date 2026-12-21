// Source register: every official source the site relies on, and every page, tool or data set that depends on it.
// Writes SOURCE-REGISTER.md:   npm run sources:register
// tests/content-checks.mjs rebuilds it and fails if the committed file is out of date, so it can't drift.
// Nothing here goes online: tests/check-sources.mjs is what opens each address (monthly in CI).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const list = (dir, ext) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(ext)).sort();

/** Domains we treat as official sources, and the kind of source each is. Order matters: first match wins. */
const KINDS = [
  ['Legislation', /(^|\.)legislation\.gov\.uk$/],
  ['Clinical', /(^|\.)(nice\.org\.uk|rcp\.ac\.uk|rcplondon\.ac\.uk|bapen\.org\.uk|nhs\.uk|ukhsa|nmc\.org\.uk)$/],
  ['Regulator', /(^|\.)(cqc\.org\.uk|ofsted\.gov\.uk|careinspectorate\.(com|wales)|rqia\.org\.uk|socialcare\.wales|sssc\.uk\.com|niscc\.info)$/],
  ['Employment guidance', /(^|\.)acas\.org\.uk$/],
  ['Government guidance', /(^|\.)(gov\.uk|gov\.scot|gov\.wales|nidirect\.gov\.uk)$/],
];
const kindOf = (url) => {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
  if (/^(www\.)?gov\.uk$/.test(host) && /\/government\/organisations\/ofsted|ofsted/i.test(url)) return 'Regulator';
  const k = KINDS.find(([, re]) => re.test(host));
  return k ? k[0] : null;
};
const clean = (url) => url.replace(/[#?].*$/, '').replace(/\/+$/, '');

export function buildRegister() {
  const sources = new Map(); // clean url -> { url, titles:Set, checked:Set, usedBy:Set }
  const add = (url, { title, checked, usedBy }) => {
    if (!url || !kindOf(url)) return;
    const key = clean(url);
    const s = sources.get(key) || { url: key, titles: new Set(), checked: new Set(), usedBy: new Set() };
    if (title) s.titles.add(title.trim());
    if (checked) s.checked.add(String(checked).slice(0, 10));
    if (usedBy) s.usedBy.add(usedBy);
    sources.set(key, s);
  };

  // Source links (editor: Site settings → Source links), matched to articles by their "Key legislation" names.
  const links = json('src/data/source-links.json').links.filter((l) => l.name && /^https:\/\//.test(l.url));
  const byLength = [...links].sort((a, b) => b.name.length - a.name.length);
  const linkFor = (c) => byLength.find((l) => c.trim().toLowerCase().startsWith(l.name.toLowerCase()));
  for (const l of links) add(l.url, { title: l.name, checked: l.checked });

  // Tools: their review register, plus official links written into the tool page.
  const reviews = json('src/data/tool-reviews.json').tools;
  for (const r of reviews) for (const s of r.sources || []) add(s.url, { title: s.title, checked: s.checked, usedBy: `/tools/${r.slug}/` });
  for (const f of list('src/pages/tools', '.astro')) {
    if (f === 'index.astro') continue;
    const page = `/tools/${f.replace(/\.astro$/, '')}/`;
    for (const m of read(`src/pages/tools/${f}`).matchAll(/href="(https:\/\/[^"]+)"/g)) add(m[1], { usedBy: page });
  }

  // Articles, courses and topics: "Key legislation" and official links in the text.
  const uncited = [];
  for (const dir of ['guides', 'rights', 'courses', 'topics']) {
    for (const f of list(`src/content/${dir}`, '.md')) {
      const raw = read(`src/content/${dir}/${f}`);
      const fm = parseYaml(raw.split(/^---$/m)[1] || '') || {};
      if (fm.draft) continue;
      const page = `/${dir}/${f.replace(/\.md$/, '')}/`;
      for (const c of fm.key_legislation || []) {
        const l = linkFor(String(c));
        if (l) add(l.url, { title: l.name, usedBy: page });
        else uncited.push(`${page}: ${c}`);
      }
      for (const m of raw.matchAll(/\]\((https:\/\/[^)\s]+)\)|href="(https:\/\/[^"]+)"/g)) add(m[1] || m[2], { usedBy: page });
    }
  }

  // Data sets that hold rates or fees, and the tools that read them.
  // A tool uses a data set if its page imports the file (and, for pay-rules.json, reads that key).
  const toolsUsing = (file, key) => list('src/pages/tools', '.astro')
    .filter((f) => { const t = read(`src/pages/tools/${f}`); return t.includes(`data/${file}'`) && (!key || new RegExp(`\\.${key}\\b`).test(t)); })
    .map((f) => `/tools/${f.replace(/\.astro$/, '')}/`);
  const pay = json('src/data/pay-rules.json');
  for (const [key, rows] of Object.entries(pay)) {
    for (const r of rows) if (r.source) add(r.source, { checked: r.checked, usedBy: `data: pay-rules.json → ${key}` });
  }
  const fees = json('src/data/ofsted-fees.json');
  for (const s of fees.sources || []) add(s.url, { title: s.title, checked: fees.checked, usedBy: 'data: ofsted-fees.json' });

  // Legal updates page.
  for (const u of json('src/data/legal-updates.json').updates) for (const s of u.sources || []) add(s.url, { title: s.title, usedBy: '/updates/' });

  const latest = (rows, key) => rows.map((r) => r[key]).filter(Boolean).sort().at(-1) || '';
  const rates = json('src/data/rates.json');
  const dataSets = [
    ['rates.json → nmw', 'National Minimum Wage and National Living Wage', latest(rates.nmw, 'effective_from'), 'April', toolsUsing('rates.json')],
    ['pay-rules.json → tax_years', 'Tax, National Insurance and pension thresholds', latest(pay.tax_years, 'starts'), 'April', toolsUsing('pay-rules.json', 'tax_years')],
    ['pay-rules.json → ssp', 'Statutory Sick Pay', latest(pay.ssp, 'starts'), 'April', toolsUsing('pay-rules.json', 'ssp')],
    ['pay-rules.json → redundancy_cap', 'Statutory redundancy pay cap', latest(pay.redundancy_cap, 'starts'), 'April', toolsUsing('pay-rules.json', 'redundancy_cap')],
    ['pay-rules.json → statutory_parental', 'Statutory maternity and paternity pay', latest(pay.statutory_parental, 'starts'), 'April', toolsUsing('pay-rules.json', 'statutory_parental')],
    ['pay-rules.json → mileage', 'HMRC approved mileage rates', latest(pay.mileage, 'starts'), 'April (when changed)', toolsUsing('pay-rules.json', 'mileage')],
    ['ofsted-fees.json', "Ofsted children's home fees", fees.effective_from, 'April', toolsUsing('ofsted-fees.json')],
  ];

  // Render.
  const rows = [...sources.values()].map((s) => ({ ...s, kind: kindOf(s.url), title: [...s.titles].sort((a, b) => a.length - b.length)[0] || s.url,
    checked: [...s.checked].sort().at(-1) || '', usedBy: [...s.usedBy].sort() }));
  const order = ['Legislation', 'Regulator', 'Clinical', 'Government guidance', 'Employment guidance'];
  const esc = (t) => String(t).replace(/\|/g, '\\|');
  const out = [];
  out.push('# Source register', '',
    'Every official source the site relies on (legislation, regulators, clinical bodies, GOV.UK and Acas), and what depends on it.',
    'Generated by `npm run sources:register` from the data files and pages: don\'t edit it by hand. The content checks fail if it is',
    'out of date. When a source changes, re-check every page and tool listed against it, then update the "checked" date in the data',
    'file (`tool-reviews.json`, `source-links.json`, `pay-rules.json` or `ofsted-fees.json`). See `GOVERNANCE.md`.', '');
  const counts = order.map((k) => `${k}: ${rows.filter((r) => r.kind === k).length}`).join(' · ');
  out.push(`**${rows.length} sources.** ${counts}. **Not cited anywhere:** ${rows.filter((r) => !r.usedBy.length).length}.`, '');
  out.push('## Rates and fees that change each year', '', '| Data set | What | Latest entry starts | Usually changes | Tools that use it |', '|---|---|---|---|---|');
  for (const [file, what, starts, when, tools] of dataSets) out.push(`| \`${file}\` | ${what} | ${starts} | ${when} | ${tools.join(', ') || '—'} |`);
  out.push('');
  for (const kind of order) {
    const group = rows.filter((r) => r.kind === kind).sort((a, b) => a.title.localeCompare(b.title) || a.url.localeCompare(b.url));
    if (!group.length) continue;
    out.push(`## ${kind}`, '', '| Source | Last checked | Used by |', '|---|---|---|');
    for (const r of group) out.push(`| [${esc(r.title)}](${r.url}) | ${r.checked || 'not recorded'} | ${r.usedBy.length ? r.usedBy.map(esc).join('<br>') : '**not cited**'} |`);
    out.push('');
  }
  if (uncited.length) {
    out.push('## Key legislation with no link', '', 'These citations have no matching entry in Source links (editor: Site settings → Source links), so readers see them as plain text.', '');
    for (const u of uncited.sort()) out.push(`- ${u}`);
    out.push('');
  }
  return { markdown: out.join('\n'), rows, dataSets, uncited };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { markdown, rows, uncited } = buildRegister();
  fs.writeFileSync(path.join(ROOT, 'SOURCE-REGISTER.md'), markdown);
  console.log(`SOURCE-REGISTER.md: ${rows.length} sources, ${rows.filter((r) => !r.usedBy.length).length} not cited, ${uncited.length} citations without a link`);
}
