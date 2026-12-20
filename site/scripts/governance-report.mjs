// Governance report: what needs doing this month and this quarter. Run: npm run governance
// It reads the data files only (no network). In CI the monthly run adds it to the job summary.
//   - reviews due: tools, guides, rights pages, courses and templates due in the next 90 days, or overdue
//   - yearly rates: whether next April's figures are in yet (see RATE_CHANGES)
//   - sources: recorded checks older than 11 months, and key legislation with no link
// GOVERNANCE.md says what to do with each item.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { buildRegister } from './source-register.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const iso = (d) => d.toISOString().slice(0, 10);
const addMonths = (d, m) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + m); return iso(x); };
const dateStr = (v) => (v instanceof Date ? iso(v) : v ? String(v).slice(0, 10) : '');

/**
 * Yearly rate changes. `month`/`day` is when the new figures usually start (the exact date varies a little, so
 * any entry starting within 7 days of it counts). Figures that stay the same still need a new entry: that is the
 * record that someone checked.
 */
export const RATE_CHANGES = [
  { name: 'National Minimum Wage and National Living Wage', file: 'rates.json → nmw', month: 4, day: 1, starts: () => json('src/data/rates.json').nmw.map((r) => r.effective_from) },
  { name: 'Tax, National Insurance and pension thresholds', file: 'pay-rules.json → tax_years', month: 4, day: 6, starts: () => json('src/data/pay-rules.json').tax_years.map((r) => r.starts) },
  { name: 'Statutory Sick Pay', file: 'pay-rules.json → ssp', month: 4, day: 6, starts: () => json('src/data/pay-rules.json').ssp.map((r) => r.starts) },
  { name: 'Statutory maternity and paternity pay', file: 'pay-rules.json → statutory_parental', month: 4, day: 6, starts: () => json('src/data/pay-rules.json').statutory_parental.map((r) => r.starts) },
  { name: 'Statutory redundancy pay cap', file: 'pay-rules.json → redundancy_cap', month: 4, day: 6, starts: () => json('src/data/pay-rules.json').redundancy_cap.map((r) => r.starts) },
  { name: "Ofsted children's home fees", file: 'ofsted-fees.json', month: 4, day: 1, starts: () => [json('src/data/ofsted-fees.json').effective_from] },
];
const WINDOW_DAYS = 7;

/** For each yearly rate: the next (or current) change date, and whether an entry for it exists. */
export function rateReadiness(today) {
  const y = Number(today.slice(0, 4));
  return RATE_CHANGES.map((r) => {
    const starts = r.starts().filter(Boolean).sort();
    const thisYear = `${y}-${String(r.month).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`;
    const due = thisYear >= addDays(today, -WINDOW_DAYS) ? thisYear : `${y + 1}${thisYear.slice(4)}`;
    const lastDue = thisYear <= today ? thisYear : `${y - 1}${thisYear.slice(4)}`;
    const covers = (d) => starts.some((s) => s >= addDays(d, -WINDOW_DAYS) && s <= addDays(d, WINDOW_DAYS));
    return { ...r, latest: starts.at(-1), due, ready: covers(due), lastDue, lastCovered: covers(lastDue) };
  });
}
function addDays(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return iso(x); }

export function governanceReport(today = iso(new Date())) {
  const horizon = addDays(today, 90);
  const due = [];
  for (const r of json('src/data/tool-reviews.json').tools) {
    const d = addMonths(r.reviewed, r.review_every_months || 12);
    if (d <= horizon) due.push({ what: `/tools/${r.slug}/`, due: d });
  }
  for (const dir of ['guides', 'rights', 'courses']) {
    for (const f of fs.readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.md'))) {
      const fm = parseYaml(read(`src/content/${dir}/${f}`).split(/^---$/m)[1] || '') || {};
      if (fm.draft) continue;
      const base = dateStr(fm.last_reviewed) || dateStr(fm.updated) || dateStr(fm.published);
      const d = dateStr(fm.review_due) || (base ? addMonths(base, 12) : '');
      if (d && d <= horizon) due.push({ what: `/${dir}/${f.replace(/\.md$/, '')}/`, due: d });
    }
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'src/content/templates')).filter((f) => f.endsWith('.json'))) {
    const t = json(`src/content/templates/${f}`);
    if (t.draft) continue;
    const base = dateStr(t.last_reviewed) || dateStr(t.updated) || dateStr(t.published);
    const d = dateStr(t.review_due) || (base ? addMonths(base, 12) : '');
    if (d && d <= horizon) due.push({ what: `/templates/${f.replace(/\.json$/, '')}/`, due: d });
  }
  due.sort((a, b) => a.due.localeCompare(b.due) || a.what.localeCompare(b.what));

  const rates = rateReadiness(today);
  const { rows, uncited } = buildRegister();
  const old = rows.filter((r) => r.checked && r.checked < addMonths(today, -11)).sort((a, b) => a.checked.localeCompare(b.checked));

  const out = [`# Governance report, ${today}`, ''];
  out.push('## Yearly rates', '', '| Rates | Next change | Figures in? | Latest entry |', '|---|---|---|---|');
  for (const r of rates) out.push(`| ${r.name} (\`${r.file}\`) | ${r.due} | ${r.ready ? 'Yes' : '**Not yet**'} | ${r.latest || '—'} |`);
  const overdue = rates.filter((r) => !r.lastCovered && addDays(r.lastDue, WINDOW_DAYS) < today);
  if (overdue.length) out.push('', `**Overdue:** no figures from ${overdue.map((r) => `${r.lastDue} for ${r.name}`).join('; ')}. The tools are using last year's rates.`);
  const missing = rates.filter((r) => !r.ready);
  out.push('', missing.length ? `Add the new figures (with source and checked date) once they're published, then run the tests. See GOVERNANCE.md, "Each April".` : 'All of next April\'s figures are in.', '');
  out.push(`## Reviews due by ${horizon}`, '');
  if (due.length) { for (const d of due) out.push(`- ${d.due < today ? '**Overdue** ' : ''}${d.due}: ${d.what}`); } else out.push('Nothing due in the next 90 days.');
  out.push('', '## Sources', '');
  out.push(`- ${rows.length} official sources in SOURCE-REGISTER.md.`);
  out.push(`- ${old.length ? `${old.length} last checked more than 11 months ago: ${old.slice(0, 10).map((r) => `${r.url} (${r.checked})`).join('; ')}${old.length > 10 ? '; …' : ''}` : 'No recorded check is more than 11 months old.'}`);
  out.push(`- ${rows.filter((r) => !r.checked).length} linked from pages with no recorded check date (opened monthly by test:sources).`);
  out.push(`- ${uncited.length} key legislation citations have no link (listed at the end of SOURCE-REGISTER.md).`);
  out.push('', '## By hand this month', '', '- Search Console: coverage, Core Web Vitals and manual actions (SEARCH-CONSOLE.md).',
    '- Cloudflare: Worker errors and logs, and form emails arriving.', '- Dependency update pull requests from Dependabot.', '- The monthly "Site checks" run on GitHub passed.');
  return { markdown: out.join('\n') + '\n', due, rates, old };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const today = process.env.GOVERNANCE_DATE || iso(new Date());
  const { markdown } = governanceReport(today);
  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
}
