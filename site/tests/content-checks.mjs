/**
 * Fast checks on the content and the built site (dist/). No browser or server needed.
 *
 *   npm run build && npm run test:content
 *
 * Fails the build in CI when something that must never ship goes wrong: a tool overdue
 * for review, minimum-wage or tax rates more than 13 months old, a missing sitemap,
 * a hard-coded count in the SEO settings, a broken internal link, a page title off pattern.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE = 'https://socialcarekit.com';
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
// TODAY can be set to test a future date, e.g. TODAY=2027-04-02 npm run test:content
const today = process.env.TODAY || new Date().toISOString().slice(0, 10);

let failures = 0, passes = 0;
const ok = (cond, label, detail = []) => {
  if (cond) passes++; else failures++;
  if (!cond || process.env.VERBOSE) console.log(`${cond ? 'pass' : 'FAIL'}  ${label}${!cond && detail.length ? '\n  ' + detail.slice(0, 20).join('\n  ') : ''}`);
};
const addMonths = (d, m) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + m); return x.toISOString().slice(0, 10); };

if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('Build the site first: npm run build'); process.exit(2); }

// ---- 1. Tool review register -------------------------------------------------------
{
  const reviews = Object.fromEntries(json('src/data/tool-reviews.json').tools.map((r) => [r.slug, r]));
  const toolSlugs = [...read('src/lib/tools.ts').matchAll(/^  '([a-z0-9-]+)': \{/gm)].map((m) => m[1]);
  const missing = toolSlugs.filter((s) => !reviews[s]);
  ok(toolSlugs.length > 15 && missing.length === 0, `every tool (${toolSlugs.length}) has an entry in the review register`, missing);
  const overdue = toolSlugs.filter((s) => reviews[s] && addMonths(reviews[s].reviewed, reviews[s].review_every_months || 12) < today)
    .map((s) => `${s}: reviewed ${reviews[s].reviewed}, every ${reviews[s].review_every_months} months`);
  ok(overdue.length === 0, `no tool is overdue for review (as at ${today})`, overdue);
  const noScope = toolSlugs.filter((s) => !reviews[s]?.scope?.trim());
  ok(noScope.length === 0, 'every tool states where it applies', noScope);
  // Premium access (Data → Premium access): only real tools and templates, and every tool can be picked in the editor.
  const access = json('src/data/premium-access.json');
  const badPremium = [...(access.tools || []).filter((s) => !toolSlugs.includes(s)).map((s) => `tool ${s}`),
    ...(access.templates || []).filter((s) => !fs.existsSync(path.join(ROOT, 'src/content/templates', `${s}.json`))).map((s) => `template ${s}`)];
  ok(badPremium.length === 0, 'every premium tool and template exists', badPremium);
  const cms = read('public/admin/config.yml');
  const cmsBlock = (cms.match(/- name: premium_access[\s\S]*?- name: templates/) || [''])[0];
  const notInCms = toolSlugs.filter((s) => !cmsBlock.includes(`value: ${s} }`));
  ok(notInCms.length === 0, 'every tool can be set as premium in the editor', notInCms);
  const leaked = (access.tools || []).filter((s) => fs.existsSync(path.join(DIST, 'tools', s, 'index.html')) && !fs.readFileSync(path.join(DIST, 'tools', s, 'index.html'), 'utf8').includes('data-premium-gate'));
  ok(leaked.length === 0, 'every premium tool page is locked in the build', leaked);
  // My Kit backup covers everything the tools keep on the device. "Seen" flags only stop a welcome card coming back.
  const NOT_BACKED_UP = ['sck_prefs_seen_v1', 'sck_rota_seen_v1'];
  const jsFiles = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.js')).map((f) => read(path.join(d, f)));
  const toolPages = fs.readdirSync(path.join(ROOT, 'src/pages/tools')).filter((f) => f.endsWith('.astro')).map((f) => read(path.join('src/pages/tools', f)));
  const stored = new Set([...jsFiles('public/assets/js'), ...jsFiles('public/assets/js/tools'), ...toolPages].flatMap((t) => [...t.matchAll(/['"](sck_[a-z0-9_]+|sck-training-matrix-v1)['"]/g)].map((m) => m[1])));
  const backup = (read('public/assets/js/my-kit.js').match(/BACKUP_KEYS = \[([\s\S]*?)\];/) || ['', ''])[1];
  const notBacked = [...stored].filter((k) => !NOT_BACKED_UP.includes(k) && !backup.includes(`'${k}'`));
  ok(notBacked.length === 0, `My Kit backup covers everything saved on the device (${stored.size} keys)`, notBacked);
  const NATION_KEYS = ['england', 'wales', 'scotland', 'northern_ireland'];
  const badNations = toolSlugs.filter((s) => !NATION_KEYS.every((k) => ['yes', 'own-rules', 'no'].includes(reviews[s]?.nations?.[k])));
  ok(badNations.length === 0, 'every tool says whether it works in England, Wales, Scotland and Northern Ireland', badNations);
  const table = fs.readFileSync(path.join(DIST, 'topics', 'uk-nations', 'index.html'), 'utf8');
  const notInTable = toolSlugs.filter((s) => !table.includes(`<a href="/tools/${s}/">`));
  ok(notInTable.length === 0, 'the UK nations topic page lists every tool by nation', notInTable);
  const badSrc = Object.entries(reviews).filter(([k]) => !k.startsWith('_'))
    .flatMap(([k, r]) => r.sources.filter((x) => !/^https:\/\//.test(x.url) || !x.title).map((x) => `${k}: ${x.url}`));
  ok(badSrc.length === 0, 'every source has a title and an https address', badSrc);
  const pages = toolSlugs.filter((s) => !fs.readFileSync(path.join(DIST, 'tools', s, 'index.html'), 'utf8').includes('class="tool-scope"'));
  ok(pages.length === 0, 'every tool page shows "Where this applies" at the top', pages);
}

// ---- 2. Rates are current ------------------------------------------------------------
{
  const rates = json('src/data/rates.json');
  const pay = json('src/data/pay-rules.json');
  const limit = addMonths(today, -13);
  const latest = (list, key) => list.map((r) => r[key]).sort().at(-1);
  const bands = [...new Set(rates.nmw.map((r) => r.band))];
  const stale = bands.filter((b) => latest(rates.nmw.filter((r) => r.band === b), 'effective_from') < limit);
  ok(stale.length === 0, 'every minimum-wage band has a rate from the last 13 months', stale);
  ok(latest(pay.tax_years, 'starts') >= limit, `tax year rules are current (latest starts ${latest(pay.tax_years, 'starts')})`);
  ok(latest(pay.ssp, 'starts') >= limit, `Statutory Sick Pay rate is current (latest starts ${latest(pay.ssp, 'starts')})`);
  ok(latest(pay.redundancy_cap, 'starts') >= limit, `redundancy pay cap is current (latest starts ${latest(pay.redundancy_cap, 'starts')})`);
  ok(latest(pay.statutory_parental, 'starts') >= limit, `statutory maternity and paternity pay rate is current (latest starts ${latest(pay.statutory_parental, 'starts')})`);
  ok(latest(pay.mileage, 'starts') >= limit, `HMRC mileage rates are current (latest starts ${latest(pay.mileage, 'starts')})`);
  // Each April: once a usual change date is more than a week past, the new year's figures must be in (GOVERNANCE.md).
  const { rateReadiness } = await import('../scripts/governance-report.mjs');
  const late = rateReadiness(today).filter((r) => !r.lastCovered && addMonths(r.lastDue, 0) < today && new Date(today) - new Date(r.lastDue) > 7 * 86400000)
    .map((r) => `${r.file}: nothing starting around ${r.lastDue}`);
  ok(late.length === 0, "this year's April rates are in (or confirmed unchanged with a new entry)", late);
  const nlw = rates.nmw.filter((r) => r.band === 'nlw_21_over').sort((a, b) => a.effective_from.localeCompare(b.effective_from));
  ok(nlw.every((r, i) => i === 0 || r.hourly_rate > nlw[i - 1].hourly_rate), 'National Living Wage rises each year (no typo)');
  const dupes = rates.nmw.filter((r, i) => rates.nmw.findIndex((x) => x.band === r.band && x.effective_from === r.effective_from) !== i);
  ok(dupes.length === 0, 'no minimum-wage band has two rates for the same date');
}

// ---- 3. Sitemap and robots.txt -----------------------------------------------------------
{
  const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
  ok(fs.existsSync(path.join(DIST, 'sitemap.xml')), '/sitemap.xml is built');
  ok(robots.includes(`Sitemap: ${SITE}/sitemap.xml`), 'robots.txt lists /sitemap.xml');
  ok(!/^Disallow:\s*\/\s*$/m.test(robots), 'robots.txt does not block the whole site');
  const sm = fs.readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8');
  const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const notFound = urls.filter((u) => !fs.existsSync(path.join(DIST, u.replace(SITE, ''), 'index.html')));
  ok(urls.length > 100 && notFound.length === 0, `every sitemap address (${urls.length}) is a built page`, notFound);
  const toolLastmod = [...sm.matchAll(/<loc>[^<]*\/tools\/[a-z0-9-]+\/<\/loc><lastmod>/g)].length;
  ok(toolLastmod >= 20, `tool pages have a last-modified date in the sitemap (${toolLastmod})`);
  const utility = ['/my-kit/', '/saved/', '/my-settings/', '/search/', '/offline/', '/premium/thank-you/', '/verify/', '/certificate/'];
  const leaked = utility.filter((u) => urls.includes(SITE + u));
  ok(leaked.length === 0, 'utility pages are not in the sitemap', leaked);
  const indexable = utility.filter((u) => {
    const f = path.join(DIST, u, 'index.html');
    return fs.existsSync(f) && !/<meta name="robots" content="[^"]*noindex/.test(fs.readFileSync(f, 'utf8'));
  });
  ok(indexable.length === 0, 'utility pages (My Kit, Saved, My settings…) are noindex', indexable);
}

// ---- 4. Counts are never typed by hand ------------------------------------------------------
{
  const words = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|\\d+';
  const re = new RegExp(`\\b(${words})\\+?\\s+(free\\s+)?(browser-based\\s+)?(interactive\\s+)?(tools|templates|guides|courses|documents)\\b`, 'i');
  const typed = json('src/data/seo.json').flatMap((e) => ['title', 'description', 'og_title', 'og_description']
    .filter((k) => e[k] && re.test(e[k])).map((k) => `${e.path} ${k}: "${e[k]}"`));
  ok(typed.length === 0, 'SEO settings use {tools}, {templates}… instead of typed counts', typed);
  const html = (u) => fs.readFileSync(path.join(DIST, u, 'index.html'), 'utf8');
  const home = html('/');
  ok(!/\d+\+ (templates|professionally)/.test(home), 'home page shows exact template counts, not "31+"');
  const desc = (h) => (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const premiumTools = json('src/data/premium-access.json').tools || [];
  const nTools = [...read('src/lib/tools.ts').matchAll(/^  '([a-z0-9-]+)': \{/gm)].filter((m) => !premiumTools.includes(m[1])).length;
  ok(desc(html('/tools/')).startsWith(String(nTools)), `/tools/ description starts with the real count of free tools (${nTools}): "${desc(html('/tools/'))}"`);
  ok(!/\{[a-z_]+\}/.test(desc(html('/tools/'))), 'no unfilled {placeholder} in descriptions');
}

// ---- 5. Every built page: title, description, canonical, links ---------------------------------
{
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const pages = walk(DIST).filter((f) => f.endsWith('index.html') && !f.includes(`${path.sep}admin${path.sep}`));
  const urlOf = (f) => '/' + path.relative(DIST, path.dirname(f)).split(path.sep).join('/').replace(/^\.?$/, '') + (path.dirname(f) === DIST ? '' : '/');
  const titles = [], noDesc = [], canon = [], broken = new Set(), picked = [];
  const exists = (u) => {
    const p = decodeURI(u.split(/[?#]/)[0]);
    if (p === '/' || p === '') return true;
    const f = path.join(DIST, p);
    return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html')));
  };
  const redirects = fs.readFileSync(path.join(DIST, '_redirects'), 'utf8').split('\n').map((l) => l.split(/\s+/)[0]).filter(Boolean);
  for (const f of pages) {
    const h = fs.readFileSync(f, 'utf8');
    const u = urlOf(f);
    const noindex = /<meta name="robots" content="[^"]*noindex/.test(h);
    const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    if (!(/ — SocialCareKit$/.test(t) || /^SocialCareKit — /.test(t))) titles.push(`${u}: "${t}"`);
    if (!noindex && !/<meta name="description" content="[^"]{50,}"/.test(h)) noDesc.push(u);
    const c = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    if (!noindex && u !== '/404/' && c !== SITE + u) canon.push(`${u} → ${c}`);
    if (/>Picked for you</.test(h)) picked.push(u);
    for (const m of h.matchAll(/href="(\/[^"]*)"/g)) {
      const link = m[1];
      if (link.startsWith('//') || /^\/(api|admin|cdn-cgi)\//.test(link) || link.startsWith('/download/')) continue;
      if (!exists(link) && !redirects.includes(link.split(/[?#]/)[0])) broken.add(`${u} → ${link}`);
    }
  }
  ok(pages.length > 150, `checked ${pages.length} built pages`);
  ok(titles.length === 0, 'every page title follows "<title> — SocialCareKit" (TITLES.md)', titles);
  ok(noDesc.length === 0, 'every indexable page has a meta description', noDesc);
  ok(canon.length === 0, 'every indexable page has a self-referencing canonical', canon);
  ok(broken.size === 0, 'no broken internal links', [...broken]);
  ok(picked.length === 0, '"Picked for you" is not in the HTML before there is something to show', picked);
  const status = fs.readFileSync(path.join(DIST, '404.html'), 'utf8');
  ok(/Page not found|not found/i.test(status), '404 page is built (Cloudflare serves it with a 404 status: wrangler.jsonc not_found_handling)');
}

// ---- 6. Form notices: hidden until sent, and a failure message exists -----------------------------
{
  const forms = ['/contact/', '/report-error/', '/premium/', '/premium/thank-you/', '/story-builder/'];
  const bad = forms.filter((u) => {
    const h = fs.readFileSync(path.join(DIST, u, 'index.html'), 'utf8');
    const notices = [...h.matchAll(/<div[^>]*data-show-if="[^"]+"[^>]*>/g)].map((m) => m[0]);
    return !notices.length || notices.some((n) => !/\shidden(\s|>|=)/.test(n)) || !h.includes('data-show-if="failed"');
  });
  ok(bad.length === 0, 'every form page hides its thank-you message until sent, and can say when sending failed', bad);
}

// ---- 7. Premium pack numbers reconcile ----------------------------------------------------------
{
  const p = json('src/data/premium.json');
  const count = (d) => (d.count > 0 ? d.count : 1);
  const per = p.sections.map((s) => s.groups.reduce((n, g) => n + g.docs.reduce((m, d) => m + count(d), 0), 0));
  const total = per.reduce((a, b) => a + b, 0);
  const html = fs.readFileSync(path.join(DIST, 'premium', 'index.html'), 'utf8');
  ok(html.includes(String(total)), `premium page shows the total from the contents list (${total}; folders ${per.join(', ')})`);
  const seller = p.seller || {};
  const missing = ['legal_name', 'address', 'email'].filter((k) => !String(seller[k] || '').trim());
  if (missing.length) console.log(`warn  premium seller details are empty: ${missing.join(', ')} (owner must fill in before selling: SETUP-CLOUDFLARE.md 5c)`);
  // Testimonials are only published with recorded written permission; anything else stays off the page.
  const unpermitted = (p.testimonials || []).filter((t) => String(t.quote || '').trim() && !(t.permission === true && t.permission_date)).map((t) => t.name || '(no name)');
  if (unpermitted.length) console.log(`warn  testimonials not shown until written permission and its date are recorded: ${unpermitted.join(', ')}`);
  const hidden = (p.testimonials || []).filter((t) => !(t.permission === true && t.permission_date) && t.quote && html.includes(t.quote));
  ok(hidden.length === 0, 'no testimonial without recorded permission appears on the premium page', hidden.map((t) => t.name));
  const subs = [...(p.tiers || []), ...(p.bundles || [])].filter((t) => t.kind && t.kind !== 'tailored').map((t) => `${t.name} (${t.kind})`);
  if (subs.length) console.log(`warn  instant or subscription packs need matching terms of sale: ${subs.join(', ')}`);
}

// ---- 8. Every guide, rights page, template and course has a review date that hasn't passed --------
// Same rule as src/lib/review-dates.ts: "Review due" if set, else 12 months after the last review
// or update. The monthly CI run makes this the automated overdue flag.
{
  const { parse } = await import('yaml');
  const dateStr = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v ? String(v).slice(0, 10) : '');
  const items = [];
  for (const dir of ['guides', 'rights', 'courses']) {
    for (const f of fs.readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.md'))) {
      const fm = parse(read(`src/content/${dir}/${f}`).split(/^---$/m)[1] || '') || {};
      if (fm.draft) continue;
      items.push({ id: `/${dir}/${f.replace(/\.md$/, '')}/`, d: fm });
    }
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'src/content/templates')).filter((f) => f.endsWith('.json'))) {
    const d = json(`src/content/templates/${f}`);
    if (!d.draft) items.push({ id: `/templates/${f.replace(/\.json$/, '')}/`, d });
  }
  const dueOf = (d) => dateStr(d.review_due) || ((b) => (b ? addMonths(b, 12) : ''))(dateStr(d.last_reviewed) || dateStr(d.updated) || dateStr(d.published));
  const none = items.filter((i) => !dueOf(i.d)).map((i) => i.id);
  ok(none.length === 0, `every guide, rights page, course and template (${items.length}) has a review date`, none);
  const overdue = items.filter((i) => dueOf(i.d) && dueOf(i.d) < today).map((i) => `${i.id}: due ${dueOf(i.d)}`);
  ok(overdue.length === 0, `no guide, rights page, course or template is overdue for review (as at ${today})`, overdue);
  const soon = items.filter((i) => dueOf(i.d) >= today && dueOf(i.d) <= addMonths(today, 1)).map((i) => `${i.id}: due ${dueOf(i.d)}`);
  if (soon.length) console.log(`warn  ${soon.length} due for review within a month:\n  ${soon.join('\n  ')}`);
  const unreviewed = items.filter((i) => i.id.match(/^\/(guides|rights)\//) && !i.d.reviewer).length;
  if (unreviewed) console.log(`warn  ${unreviewed} guides and rights pages have no named reviewer (CMS → People, then "Reviewed by")`);
}

// ---- 9. Source register is up to date (Phase 5 governance) ------------------------------------------
// SOURCE-REGISTER.md lists every official source and what depends on it. Rebuild with: npm run sources:register
{
  const { buildRegister } = await import('../scripts/source-register.mjs');
  const { markdown, rows } = buildRegister();
  const file = fs.existsSync(path.join(ROOT, 'SOURCE-REGISTER.md')) ? read('SOURCE-REGISTER.md') : '';
  ok(file === markdown, 'SOURCE-REGISTER.md is up to date (run npm run sources:register)');
  const stale = rows.filter((r) => r.checked && r.checked < addMonths(today, -12)).map((r) => `${r.url}: checked ${r.checked}`);
  ok(stale.length === 0, 'no recorded source check is more than 12 months old', stale);
  const unchecked = rows.filter((r) => !r.checked).length;
  if (unchecked) console.log(`warn  ${unchecked} sources linked from pages have no recorded check date (see SOURCE-REGISTER.md; they are still opened monthly)`);
}

console.log(`${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
