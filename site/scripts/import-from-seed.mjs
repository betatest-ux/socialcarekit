#!/usr/bin/env node
/**
 * One-off import: turns the PHP site's seed content into the files the
 * Astro site and the browser editor (Sveltia CMS) use.
 *
 *   node scripts/import-from-seed.mjs
 *
 * Reads  ../database/seed-content/  (guides, rights, templates, acronyms)
 * Writes src/content/guides/*.md, src/content/rights/*.md,
 *        src/content/templates/*.json, src/data/*.json
 *
 * Existing files are overwritten, so run it once, before editing in the CMS.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import YAML from 'yaml';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const seed = path.resolve(site, '../database/seed-content');

// Every published article on the live site went live at this moment (from its Article schema).
const PUBLISHED = '2026-08-16T09:58:59+02:00';
const TEMPLATES_REVIEWED = '2026-07-01';

const td = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  emDelimiter: '*',
  strongDelimiter: '**',
  codeBlockStyle: 'fenced',
});
td.use(gfm);

/** Same plain-text quiz format as the PHP site (Q:, -, *, >). */
function parseQuiz(text) {
  const out = [];
  let cur = null;
  const finish = () => {
    if (cur) {
      const right = cur.answers.filter((a) => a.correct).length;
      if (cur.answers.length < 2 || cur.answers.length > 6 || right !== 1) {
        throw new Error(`Bad quiz question: ${cur.question}`);
      }
      out.push(cur);
    }
    cur = null;
  };
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let m;
    if ((m = line.match(/^Q[:.]\s*(.+)$/i))) {
      finish();
      cur = { question: m[1], answers: [], explanation: '' };
    } else if (cur && (m = line.match(/^([*-])\s*(.+)$/))) {
      cur.answers.push({ text: m[2], correct: m[1] === '*' });
    } else if (cur && (m = line.match(/^>\s*(.+)$/))) {
      cur.explanation = (cur.explanation + ' ' + m[1]).trim();
    } else {
      throw new Error(`Quiz line not understood: ${line}`);
    }
  }
  finish();
  return out;
}

function writeFile(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

let count = { articles: 0, drafts: 0 };
for (const section of ['guides', 'rights']) {
  const dir = path.join(seed, section);
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const a = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    const draft = a.status === 'draft';
    const fm = {
      title: a.title,
      meta_description: a.meta_description || '',
      summary: a.summary || '',
      key_legislation: a.key_legislation || [],
      draft,
      published: draft ? undefined : PUBLISHED,
      updated: draft ? undefined : PUBLISHED,
    };
    const quiz = parseQuiz(a.quiz);
    if (quiz.length) fm.quiz = quiz;
    for (const k of Object.keys(fm)) if (fm[k] === undefined) delete fm[k];
    const body = td.turndown(a.body_html).trim() + '\n';
    const yaml = YAML.stringify(fm, { lineWidth: 0 });
    writeFile(path.join(site, 'src/content', section, `${a.slug}.md`), `---\n${yaml}---\n\n${body}`);
    count.articles++;
    if (draft) count.drafts++;
  }
}

const templates = JSON.parse(fs.readFileSync(path.join(seed, 'templates.json'), 'utf8'));
for (const t of templates) {
  const entry = {
    title: t.title,
    regulator: t.regulator,
    category: t.category,
    format: t.format,
    file: `/files/templates/${t.filename}`,
    description: t.description || '',
    supports: t.supports || '',
    last_reviewed: TEMPLATES_REVIEWED,
    draft: false,
  };
  if (!fs.existsSync(path.join(site, 'public', entry.file))) {
    throw new Error(`Missing template file ${entry.file}`);
  }
  writeFile(path.join(site, 'src/content/templates', `${t.slug}.json`), JSON.stringify(entry, null, 2) + '\n');
}

const acronyms = JSON.parse(fs.readFileSync(path.join(seed, 'acronyms.json'), 'utf8'))
  .map((a) => ({ acronym: a.acronym, full_term: a.full_term, meaning: a.meaning, sector: a.sector }))
  .sort((x, y) => x.acronym.localeCompare(y.acronym, 'en', { sensitivity: 'base' }));
writeFile(path.join(site, 'src/data/acronyms.json'), JSON.stringify({ entries: acronyms }, null, 2) + '\n');

// Values below match the live site (checked on socialcarekit.com).
writeFile(path.join(site, 'src/data/settings.json'), JSON.stringify({
  hero_heading: 'Practical tools for people who do the real work of care',
  hero_lead: "Free calculators, templates and plain-English guidance for the UK social care workforce — children's homes and adult services, Ofsted and CQC.",
  featured_tools: ['sleep-in-pay-checker', 'holiday-accrual-calculator', 'notification-decision-tool', 'acronym-decoder', 'training-matrix', 'body-map'],
  site_banner: '',
}, null, 2) + '\n');

writeFile(path.join(site, 'src/data/rates.json'), JSON.stringify({
  nmw: [
    { band: 'nlw_21_over', label: 'National Living Wage (21 and over)', hourly_rate: 12.21, effective_from: '2025-04-01' },
    { band: 'age_18_20', label: '18–20 rate', hourly_rate: 10.0, effective_from: '2025-04-01' },
    { band: 'age_16_17', label: '16–17 rate', hourly_rate: 7.55, effective_from: '2025-04-01' },
    { band: 'apprentice', label: 'Apprentice rate', hourly_rate: 7.55, effective_from: '2025-04-01' },
    { band: 'nlw_21_over', label: 'National Living Wage (21 and over)', hourly_rate: 11.44, effective_from: '2024-04-01' },
    { band: 'age_18_20', label: '18–20 rate', hourly_rate: 8.6, effective_from: '2024-04-01' },
    { band: 'age_16_17', label: '16–17 rate', hourly_rate: 6.4, effective_from: '2024-04-01' },
    { band: 'apprentice', label: 'Apprentice rate', hourly_rate: 6.4, effective_from: '2024-04-01' },
  ],
  wtr: { weekly_limit: 48, daily_rest: 11, weekly_rest: 24, break_minutes: 20, break_trigger_hours: 6, night_limit: 8 },
}, null, 2) + '\n');

console.log(`Imported ${count.articles} articles (${count.drafts} drafts), ${templates.length} templates, ${acronyms.length} acronyms.`);
