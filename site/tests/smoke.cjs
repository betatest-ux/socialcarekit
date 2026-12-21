/**
 * Browser smoke test for the built site, run against `wrangler dev`.
 *
 *   npm run build && npx wrangler dev --port 8787 --var FORM_TO:you@example.com \
 *     --var PREMIUM_SECRET:test-secret --var PREMIUM_CODES:SCK-TEST-CODE-0001
 *   node tests/smoke.cjs [http://127.0.0.1:8787]
 *
 * Loads every page in the sitemap and checks for script errors and blocked
 * requests (CSP), then works through the tools, search, quiz, saved list and forms.
 */
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:8787';
let failures = 0;
const ok = (cond, label) => {
  console.log(`${cond ? 'pass' : 'FAIL'}  ${label}`);
  if (!cond) failures++;
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // The first-visit welcome card is tested on its own (section 17); keep it out of the way here.
  await ctx.addInitScript(() => { try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`${page.url()} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${page.url()} console: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`${page.url()} failed: ${r.url()} ${r.failure().errorText}`));

  // 1. Every page in the sitemap loads cleanly.
  const sm = await (await fetch(`${BASE}/sitemap-0.xml`)).text();
  const urls = [...sm.matchAll(/<loc>https:\/\/socialcarekit\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
  urls.push('/search/?q=restraint', '/saved/', '/no-such-page/', '/newsletter/confirmed/');
  for (const u of urls) {
    const res = await page.goto(BASE + u, { waitUntil: 'load' });
    const want = u === '/no-such-page/' ? 404 : 200;
    if (res.status() !== want) ok(false, `${u} status ${res.status()}`);
  }
  ok(urls.length > 70, `loaded ${urls.length} pages`);
  // A 404 page logs a console error for its own status; that one is expected.
  const real = (list) => list.filter((p) => !/no-such-page.*404/.test(p));
  ok(real(problems).length === 0, 'no script errors or blocked requests' + (real(problems).length ? '\n  ' + [...new Set(real(problems))].slice(0, 15).join('\n  ') : ''));
  problems.length = 0;

  // 2. Header type-ahead suggestions.
  await page.goto(`${BASE}/`);
  await page.fill('#header-q', 'sleep');
  await page.waitForSelector('#header-suggest:not([hidden]) [role="option"]', { timeout: 5000 }).catch(() => {});
  const sugg = await page.$$eval('#header-suggest [role="option"]', (els) => els.map((e) => e.textContent));
  ok(sugg.some((t) => /Sleep-in Pay/.test(t)), `suggestions for "sleep": ${sugg.length}`);

  // 3. Search page.
  await page.goto(`${BASE}/search/?q=restraint`);
  await page.waitForSelector('#search-results .meta-line');
  const meta = await page.textContent('#search-results .meta-line');
  const nResults = await page.$$eval('.search-result', (e) => e.length);
  ok(nResults > 0 && /result/.test(meta), `search "restraint": ${meta}`);
  ok((await page.title()).startsWith('Search: restraint'), 'search page title includes the query');
  await page.goto(`${BASE}/search/?q=LADO`);
  await page.waitForSelector('#search-results .meta-line');
  ok(await page.$('.search-result a[href^="/tools/acronym-decoder/?q=LADO"]'), 'search finds the LADO acronym');

  // 4. Sleep-in checker.
  await page.goto(`${BASE}/tools/sleep-in-pay-checker/`);
  await page.fill('#si-rate', '12.50');
  await page.fill('#si-hours', '160');
  await page.fill('#si-shifts', '4');
  await page.fill('#si-flat', '40');
  await page.click('#sleepin-form button[type="submit"]');
  ok(await page.isVisible('#si-result'), 'sleep-in checker shows a result');
  // The 21-and-over rate in force today, from the same data the site is built from.
  const today = new Date().toISOString().slice(0, 10);
  const nlw = require('../src/data/rates.json').nmw
    .filter((r) => r.band === 'nlw_21_over' && r.effective_from <= today)
    .sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0];
  const nlwRate = Number(nlw.hourly_rate).toFixed(2);
  ok((await page.textContent('#si-result')).includes(nlwRate), `sleep-in checker uses today's £${nlwRate} rate`);

  // 5. Working time checker with the WTR settings from rates.json.
  await page.goto(`${BASE}/tools/working-time-checker/`);
  for (let i = 0; i < 5; i++) { await page.fill(`#wtr-s${i}`, '07:00'); await page.fill(`#wtr-e${i}`, '19:00'); }
  await page.click('#wtr-form button[type="submit"]');
  const wtr = await page.textContent('#wtr-result');
  ok(/48/.test(wtr) && /60/.test(wtr), 'WTR checker flags a 60-hour week against the 48-hour limit');

  // 6. Acronym decoder filter.
  await page.goto(`${BASE}/tools/acronym-decoder/`);
  await page.fill('#ac-search', 'lado');
  await page.waitForTimeout(300);
  const visible = await page.$$eval('#ac-table tbody tr', (rows) => rows.filter((r) => !r.hidden && r.offsetParent).length);
  ok(visible >= 1 && visible < 5, `acronym filter "lado" shows ${visible} row(s)`);
  const acrCount = require('../src/data/acronyms.json').length;
  ok(new RegExp(`Search ${acrCount} of them`).test(await page.textContent('.lead')), `acronym count matches the data (${acrCount})`);

  // 7. Picture cards load.
  await page.goto(`${BASE}/tools/picture-cards/`);
  await page.waitForFunction(() => document.querySelectorAll('#pc-grid > *').length > 0);
  const cards = await page.$$eval('#pc-grid > *', (e) => e.length);
  ok(cards > 50, `picture cards grid shows ${cards} cards`);

  // 8a. Now/Next board: library pictures, categories, search, words fill in, print views.
  await page.goto(`${BASE}/tools/visual-timer/`);
  await page.waitForSelector('#vt-icons button');
  const vtCats = await page.$$eval('#vt-cats button', (e) => e.map((b) => b.dataset.cat));
  ok(vtCats.includes('transitions') && vtCats.includes('calm') && vtCats.length >= 18, 'timer picker shows the picture categories');
  await page.click('#vt-cats button[data-cat="food"]');
  ok(await page.$$eval('#vt-icons button', (e) => e.length > 30) &&
     await page.$('#vt-icons button[data-id="pizza"]') && !(await page.$('#vt-icons button[data-id="bus"]')), 'a category shows only its own pictures');
  await page.click('#vt-icons button[data-id="pizza"]');
  ok(await page.inputValue('#vt-now-label') === 'Pizza' && await page.getAttribute('#vt-pick-next', 'aria-pressed') === 'true', 'choosing a picture fills in the words and moves on to Next');
  await page.fill('#vt-search', 'ear defenders');
  await page.waitForFunction(() => document.querySelectorAll('#vt-icons button').length === 1);
  ok(await page.$('#vt-icons button[data-id="ear-defenders"]'), 'timer search finds a picture by name');
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#vt-print-cards');
  ok(await page.$$eval('#vt-print-area .vt-pr-card', (e) => e.length) > 600, 'print cards builds every picture by default');
  await page.uncheck('#vt-pr-all');
  await page.check('#vt-pr-cats input[value="calm"]');
  await page.click('#vt-print-cards');
  ok(await page.$$eval('#vt-print-area .vt-pr-cat', (e) => e.length) === 1 && /Calm/.test(await page.textContent('#vt-print-area h2')), 'print cards can be limited to chosen categories');
  await page.click('#vt-print-board');
  ok(await page.$$eval('#vt-print-area .vt-pr-pane', (e) => e.length) === 2, 'print board builds a Now and Next sheet');
  await page.evaluate(() => document.body.classList.remove('vt-printing'));

  // 8. Incident assessor.
  await page.goto(`${BASE}/tools/incident-assessor/`);
  ok(await page.$('#ia-form'), 'incident assessor form present');

  // 8b. Money tools give the right answers for known figures.
  await page.goto(`${BASE}/tools/payslip-checker/`);
  await page.fill('#ps-gross', '2000');
  await page.click('#ps-form button[type="submit"]');
  const ps = await page.textContent('#ps-result');
  ok(ps.includes('£190.20') && ps.includes('£76.16'), 'payslip checker: £2,000 a month on 1257L gives £190.20 tax and £76.16 NI');
  await page.goto(`${BASE}/tools/home-care-pay-checker/`);
  await page.fill('#hc-basic', '1000');
  await page.fill('#hc-contact', '60');
  await page.fill('#hc-travel', '30');
  await page.click('#hc-form button[type="submit"]');
  ok((await page.getAttribute('#hc-result', 'class')).includes('fail'), 'home care pay checker: unpaid travel time can take pay below the minimum wage');
  await page.goto(`${BASE}/tools/sick-pay-calculator/`);
  await page.selectOption('#ssp-how', 'week');
  await page.fill('#ssp-earned', '800');
  await page.fill('#ssp-days', '5');
  await page.click('#ssp-form button[type="submit"]');
  ok((await page.textContent('#ssp-result')).includes('£80.00'), 'sick pay calculator: low earner gets 80% of earnings');
  await page.goto(`${BASE}/tools/notice-and-redundancy-calculator/`);
  await page.fill('#nr-start', '2010-01-15');
  await page.fill('#nr-end', '2026-12-11');
  await page.fill('#nr-dob', '1980-06-01');
  await page.fill('#nr-pay', '800');
  await page.click('#nr-form button[type="submit"]');
  ok((await page.textContent('#nr-result')).includes('£13,893.50'), 'redundancy calculator: 18.5 weeks at the £751 cap');

  // 8c. Care charts.
  await page.goto(`${BASE}/tools/fluid-balance-chart/`);
  await page.click('[data-ml="250"]');
  await page.click('[data-ml="150"]');
  ok((await page.textContent('#fb-totals')).includes('400 ml'), 'fluid chart totals intake');
  await page.goto(`${BASE}/tools/news2-calculator/`);
  await page.fill('#nw-rr', '22'); await page.fill('#nw-spo2', '94'); await page.fill('#nw-sbp', '105');
  await page.fill('#nw-hr', '95'); await page.fill('#nw-temp', '38.4');
  await page.click('#nw-form button[type="submit"]');
  ok((await page.textContent('#nw-result')).includes('NEWS2 score: 6'), 'NEWS2 calculator scores 6 for a medium-risk set of observations');
  await page.goto(`${BASE}/tools/bowel-chart/`);
  ok((await page.$$('.bss-type')).length === 7, 'bowel chart shows all 7 Bristol stool types');
  await page.goto(`${BASE}/tools/repositioning-chart/`);
  ok((await page.$$('#rp-rows tr')).length === 12, 'repositioning chart builds a 2-hourly schedule');

  // 8d. Personal records (saved on the device).
  await page.goto(`${BASE}/tools/my-training-record/`);
  await page.fill('#tr-course', 'Fire safety');
  await page.fill('#tr-done', '2020-01-10');
  await page.click('#tr-form button[type="submit"]');
  ok((await page.textContent('#tr-rows')).includes('Out of date'), 'training record flags out-of-date training');
  await page.reload();
  ok((await page.textContent('#tr-rows')).includes('Fire safety'), 'training record is kept on the device after a reload');
  await page.goto(`${BASE}/tools/cpd-log/`);
  await page.fill('#cp-title', 'Dementia awareness');
  await page.fill('#cp-hours', '2.5');
  await page.click('#cp-form button[type="submit"]');
  ok((await page.textContent('#cp-summary')).includes('2.5'), 'CPD log totals hours');
  page.once('dialog', (d) => d.accept()); // "fill your rota automatically?"
  await page.goto(`${BASE}/tools/shift-rota/`);
  await page.click('[data-preset="four"]');
  await page.click('#ro-pat-save');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('sck_rota_v1')) || { shifts: [] }).shifts.length > 0);
  const rota = await page.evaluate(() => JSON.parse(localStorage.getItem('sck_rota_v1')));
  const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  ok(rota.filled === `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`, 'shift rota fills this month and next from the pattern');
  await page.reload();
  ok((await page.$$('#ro-cal .rota-chip')).length > 0 && /Your next shift/.test(await page.textContent('#ro-next')), 'shift rota shows the shifts and the next one after a reload');

  // 8e. Topic hubs: index, a hub with its linked guides and tools, and search.
  await page.goto(`${BASE}/topics/`);
  ok((await page.$$('a.card-wrap[href^="/topics/"]')).length >= 5, 'topics page lists the topic hubs');
  await page.goto(`${BASE}/topics/home-care/`);
  ok((await page.$$('#t-read ~ .grid a[href^="/guides/"]')).length > 0 && (await page.$$('#t-tools ~ .grid a[href^="/tools/"]')).length > 0, 'topic hub lists its guides and tools');
  ok(await page.isVisible('#t-help'), 'topic hub shows where to get help');
  const sidx = await (await fetch(`${BASE}/search-index.json`)).json();
  ok(sidx.articles.some((x) => x.k === 'Topic' && x.u === '/topics/overseas-care-workers/'), 'search index includes topic hubs');

  // 8f. Courses: list, module check, answer key kept private, fail and pass the assessment, certificate and verify.
  await page.goto(`${BASE}/courses/`);
  ok((await page.$$('a[href^="/courses/"][href$="/"]:not([href="/courses/"])')).length >= 6, 'courses page lists the courses');
  ok((await fetch(`${BASE}/course-answer-key.json`)).status === 404, 'course answer key is not public');
  ok(sidx.articles.some((x) => x.k === 'Free course'), 'search index includes courses');
  const cslug = 'record-keeping-and-confidentiality';
  await page.goto(`${BASE}/courses/${cslug}/`);
  const cmods = await page.$$eval('.course-modules li[data-module^="module-"] a', (as) => as.map((a) => a.getAttribute('href')));
  for (const m of cmods) {
    await page.goto(BASE + m);
    const qs = page.locator('.quiz-q[data-answer]');
    const n = await qs.count();
    for (let i = 0; i < n; i++) await qs.nth(i).locator('input').nth(+(await qs.nth(i).getAttribute('data-answer'))).check();
    if (n) { await qs.first().locator('xpath=ancestor::form').locator('button[type=submit]').click(); await page.waitForTimeout(150); }
  }
  await page.goto(`${BASE}/courses/${cslug}/`);
  await page.waitForTimeout(300);
  ok((await page.locator('.course-done:not([hidden])').count()) === cmods.length && cmods.length > 0, `course modules marked done after the checks (${cmods.length})`);
  const health = await (await fetch(`${BASE}/api/health`)).json();
  let ckey = null;
  try { ckey = require('../dist/course-answer-key.json')[cslug]; } catch (e) { /* testing a remote site without a local build */ }
  if (!health.certificates) {
    console.log('SKIP  certificate checks: CERT_SECRET is not set on this Worker');
  } else if (ckey) {
    const answer = async (right) => {
      await page.goto(`${BASE}/courses/${cslug}/assessment/`);
      const fs_ = page.locator('.course-assessment fieldset');
      const qn = await fs_.count();
      for (let i = 0; i < qn; i++) await fs_.nth(i).locator('input').nth(right ? ckey.answers[i] : (ckey.answers[i] === 0 ? 1 : 0)).check();
      await page.fill('#cert-name', 'Smoke Test');
      await page.click('.course-assessment button[type="submit"]');
    };
    await answer(false);
    await page.waitForTimeout(1200);
    ok(/You scored 0%/.test(await page.textContent('.course-assessment')), 'failed assessment is marked and no certificate is issued');
    await answer(true);
    await page.waitForURL(/\/certificate\/#/, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1200);
    ok(/genuine/.test(await page.textContent('[data-cert-status]')) && (await page.locator('[data-f="qr"] svg').count()) === 1, 'passing issues a genuine certificate with a QR code');
    const token = page.url().split('#')[1] || '';
    const [pl, sig] = token.split('.');
    const v = async (t) => (await (await fetch(`${BASE}/api/certificate/verify`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify({ token: t }) })).json()).valid;
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(pl, 'base64url').toString()), s: 100, n: 'Someone Else' })).toString('base64url') + '.' + sig;
    ok((await v(token)) === true && (await v(forged)) !== true, 'verify accepts the real certificate and rejects an altered one');
    const xo = await fetch(`${BASE}/api/certificate`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
    ok(xo.status === 403, 'certificate API refuses other sites');
  }

  // 9. Quiz marking on a guide.
  await page.goto(`${BASE}/guides/de-escalation-low-arousal/`);
  const qs = await page.$$('.quiz-q');
  for (const q of qs) {
    const right = await q.getAttribute('data-answer');
    await (await q.$$('input[type="radio"]'))[Number(right)].check();
  }
  await page.click('.quiz-form button[type="submit"]');
  await page.waitForSelector('.quiz-result:not([hidden])');
  const quizText = (await page.textContent('.quiz-result')).trim();
  ok(/\b5\b/.test(quizText) && !/\b[0-4] out of 5\b/.test(quizText), 'quiz marks all 5 right: ' + quizText.slice(0, 70));

  // 10. Saved list.
  await page.click('[data-save]');
  await page.goto(`${BASE}/saved/`);
  await page.waitForTimeout(200);
  ok(/De-escalation/.test(await page.textContent('#saved-list')), 'saved guide appears on /saved/');

  // 11. Template download link.
  await page.goto(`${BASE}/templates/placement-plan/`);
  const href = await page.getAttribute('a.btn-primary[href^="/download/"]', 'href');
  const dl = await fetch(BASE + href, { redirect: 'manual' });
  ok(dl.status === 302 && /\/files\/templates\/placement-plan\.docx$/.test(dl.headers.get('location')), `download ${href} redirects to the file`);
  const file = await fetch(new URL(dl.headers.get('location'), BASE));
  ok(file.status === 200 && (await file.arrayBuffer()).byteLength > 1000, 'template file is served');
  ok(/\(\d+ KB\)/.test(await page.textContent('a.btn-primary[href^="/download/"]')), 'download button shows the file size');

  // 12. Forms: contact, report-error (with ?tool=), newsletter.
  await page.goto(`${BASE}/contact/`);
  ok(!(await page.isVisible('[data-show-if="sent"]')), 'contact thank-you hidden before sending');
  await page.fill('#ct-message', 'Smoke test message');
  await page.waitForTimeout(3100);
  await page.click('form[action="/api/contact"] button[type="submit"]');
  await page.waitForURL(/\/contact\/\?sent=1/);
  ok(await page.isVisible('[data-show-if="sent"]'), 'contact form shows the thank-you message');
  ok(!(await page.isVisible('#ct-message')), 'contact form hidden after sending');

  await page.goto(`${BASE}/report-error/?tool=body-map`);
  ok((await page.$eval('#re-tool', (s) => s.value)) === 'body-map', 'report-error preselects ?tool=');
  await page.fill('#re-message', 'Smoke test report');
  await page.waitForTimeout(3100);
  await page.click('form[action="/api/report-error"] button[type="submit"]');
  await page.waitForURL(/\/report-error\/\?sent=1/);
  ok(await page.isVisible('[data-show-if="sent"]'), 'report-error shows the thank-you message');

  await page.goto(`${BASE}/report-error/?page=/rights/payslips-what-to-check/`);
  ok((await page.$eval('#re-page', (i) => i.value)) === '/rights/payslips-what-to-check/' && await page.isVisible('#re-page-note'),
    'report-error from a guide carries the page address (?page=)');
  await page.goto(`${BASE}/report-error/?page=https://evil.example/`);
  ok((await page.$eval('#re-page', (i) => i.value)) === '', 'report-error ignores a ?page= that is not one of our pages');
  await page.goto(`${BASE}/report-error/?page=/rights/payslips-what-to-check/`);
  await page.fill('#re-message', 'Smoke test report from a page');
  await page.waitForTimeout(3100);
  await page.click('form[action="/api/report-error"] button[type="submit"]');
  await page.waitForURL(/\/report-error\/\?sent=1/);
  ok(await page.isVisible('[data-show-if="sent"]'), 'report-error from a page sends');

  await page.goto(`${BASE}/story-builder/`);
  await page.fill('#sb-email', 'someone@example.org');
  await page.waitForTimeout(3100);
  await page.click('form[action="/api/newsletter"] button[type="submit"]');
  await page.waitForURL(/\/story-builder\/\?requested=1/);
  // Without Brevo no confirmation email is sent, so the page must not claim one was (?requested=1).
  ok(await page.isVisible('[data-show-if="requested"]') && !(await page.isVisible('[data-show-if="subscribed"]')), 'newsletter sign-up without Brevo says we will confirm by email, not that an email was sent');

  // 12b. Premium document pack: counts match the contents list, search and filter, enquiry and order forms.
  const premium = require('../src/data/premium.json');
  const groupsIn = (tier) => premium.sections.flatMap((s) => s.groups).filter((g) => tier === 'all' || g.tier === 'essentials');
  const countDocs = (tier) => groupsIn(tier).flatMap((g) => g.docs).reduce((n, d) => n + (d.count || 1), 0);
  await page.goto(`${BASE}/premium/`);
  const heroTotal = await page.textContent('.hero-stats li:first-child strong');
  ok(Number(heroTotal) === countDocs('all') && countDocs('all') > 200, `premium page shows all ${countDocs('all')} documents`);
  ok((await page.$$('[data-pm-doc]')).length === premium.sections.flatMap((s) => s.groups).flatMap((g) => g.docs).length, 'every document in the contents list is on the page');
  ok((await page.$$('.pm-tier')).length === premium.tiers.length, 'premium page shows every pack');
  const essentialsCard = await page.textContent('#tier-essentials .pm-count');
  ok(essentialsCard.includes(String(countDocs('essentials'))), `Essentials card shows ${countDocs('essentials')} documents`);
  await page.fill('#pm-q', 'medication');
  await page.waitForTimeout(300);
  const medLive = await page.textContent('#pm-live');
  const medShown = await page.$$eval('[data-pm-doc]:not([hidden])', (e) => e.length);
  ok(medShown > 2 && medShown < 20 && /match "medication"/.test(medLive) && (await page.$('[data-pm-doc]:not([hidden]) mark')), `searching "medication" shows ${medShown} documents, highlighted`);
  await page.fill('#pm-q', '');
  await page.click('[data-pm-tier="essentials"]');
  await page.waitForTimeout(100);
  ok(await page.$eval('#sec-policies', (d) => d.hidden) && (await page.$$eval('[data-pm-doc]:not([hidden])', (e) => e.length)) > 50, 'Essentials only hides the policies folder');
  await page.click('[data-pm-tier="bespoke"]');
  await page.click('[data-pm-expand]');
  ok(await page.$$eval('[data-pm-section]', (s) => s.every((d) => d.open)), 'Open all folders opens every folder');
  if (premium.tiers.every((t) => !t.stripe_link)) {
    ok((await page.$$('[data-buy]')).length === 0, 'with no Stripe links set, the packs are ordered through the enquiry form');
  }
  await page.click('#tier-bespoke a[data-enquire="bespoke"]:has-text("Ask a question")');
  ok((await page.$eval('#pe-tier', (s) => s.value)) === 'bespoke', '"Ask a question" chooses the pack on the enquiry form');
  await page.fill('#pe-name', 'Smoke Test');
  await page.fill('#pe-email', 'someone@example.org');
  await page.check('input[name="sample"]');
  await page.waitForTimeout(3100);
  await page.click('form[action="/api/premium-enquiry"] button[type="submit"]');
  await page.waitForURL(/\/premium\/\?sent=1/);
  ok(await page.isVisible('[data-show-if="sent"]') && !(await page.isVisible('#pe-name')), 'premium enquiry shows the thank-you message');

  await page.goto(`${BASE}/premium/thank-you/?tier=complete&session_id=cs_test_a1B2c3D4e5`);
  ok((await page.$eval('#po-tier', (s) => s.value)) === 'complete', 'thank-you page chooses the pack bought');
  ok((await page.$eval('[data-session]', (i) => i.value)) === 'cs_test_a1B2c3D4e5', 'thank-you page keeps the Stripe checkout reference');
  ok(/noindex/.test(await page.$eval('meta[name="robots"]', (m) => m.content).catch(() => '')), 'thank-you page is noindex');
  await page.fill('#po-name', 'Smoke Test');
  await page.fill('#po-email', 'someone@example.org');
  await page.fill('#po-company', 'Example Care Ltd');
  await page.waitForTimeout(3100);
  await page.click('form[action="/api/premium-order"] button[type="submit"]');
  await page.waitForURL(/\/premium\/thank-you\/\?sent=1/);
  ok(await page.isVisible('[data-show-if="sent"]'), 'tailoring details form shows the thank-you message');
  await page.goto(`${BASE}/premium/terms/`);
  ok(/Cancellations and refunds/.test(await page.textContent('main, body')), 'terms of sale page loads');

  // 12c. Premium tools and templates: locked until a valid access code is entered (needs the PREMIUM_* vars above).
  {
    const health = await (await page.request.get(`${BASE}/api/health`)).json();
    if (!health.premium) {
      console.log('skip  premium unlock (start wrangler with PREMIUM_SECRET and PREMIUM_CODES:SCK-TEST-CODE-0001)');
    } else {
      const pctx = await browser.newContext();
      const pp = await pctx.newPage();
      const perrs = [];
      pp.on('pageerror', (e) => perrs.push(e.message));
      await pp.goto(`${BASE}/tools/childrens-home-start-up-costs/`);
      ok(await pp.isVisible('[data-premium-gate]') && !(await pp.isVisible('#su-form')), 'premium tool is locked at first');
      const direct = await pp.request.get(`${BASE}/p/js/start-up-costs.js`);
      ok(direct.status() === 403, 'premium script cannot be fetched without a token');
      await pp.fill('[data-premium-gate] input[name="code"]', 'wrong-code-123');
      await pp.click('[data-premium-gate] button[type="submit"]');
      await pp.waitForFunction(() => /didn.t work/.test(document.querySelector('[data-premium-status]').textContent));
      ok(true, 'a wrong access code is refused');
      await pp.fill('[data-premium-gate] input[name="code"]', 'sck-test-code-0001');
      await pp.click('[data-premium-gate] button[type="submit"]');
      await pp.waitForSelector('#su-form', { state: 'visible' });
      await pp.waitForFunction(() => window.SCK_StartUp);
      await pp.fill('#su-places', '4');
      await pp.fill('#su-property', '10000');
      await pp.fill('#mo-rent', '2000');
      await pp.click('#su-form button[type="submit"]');
      const res = await pp.textContent('#su-result');
      ok(/£3,284/.test(res) && /£910/.test(res) && /£5,926 a year/.test(res), 'start-up calculator shows Ofsted fees for 4 places (£3,284 + £910; annual £5,926)');
      await pp.goto(`${BASE}/tools/childrens-home-start-up-costs/`);
      await pp.waitForSelector('#su-result', { state: 'visible' });
      ok(true, 'unlock and figures are remembered on this device');
      await pp.goto(`${BASE}/templates/young-persons-guide-skeleton/`);
      const href = await pp.getAttribute('[data-premium-href]', 'href');
      ok(/^\/p\/files\/.+\?t=/.test(href || '') && (await pp.request.get(BASE + href)).status() === 200, 'premium template downloads once unlocked');
      ok(perrs.length === 0, 'no script errors on premium pages', perrs);
      await pctx.close();
    }
  }

  // 13. Visual timer manifest and service worker.
  const man = await fetch(`${BASE}/tools/visual-timer/manifest.json`);
  ok(man.ok && (await man.json()).short_name === 'Visual Timer', 'timer manifest served');
  const sw = await fetch(`${BASE}/tools/visual-timer/sw.js`);
  const swText = sw.ok ? await sw.text() : '';
  ok(sw.ok && sw.headers.get('service-worker-allowed') === '/tools/visual-timer/' && swText.includes('picture-cards-data.js'), 'timer service worker served with its scope header and caches the pictures');

  // 14. Editor checklist: loads, noindex, and the in-browser statuses are filled in.
  const rep = await page.goto(`${BASE}/admin/report/`);
  ok(rep.ok() && /noindex/.test(rep.headers()['x-robots-tag'] || ''), 'editor checklist served with noindex');
  ok((await page.$$eval('.report [data-status]', (els) => els.length > 0 && els.every((e) => e.textContent.trim() !== '—'))), 'editor checklist works out review and rate statuses');
  ok((await page.$$('.report ul.checks')).length > 0, 'editor checklist lists SEO checks');

  // 15. SEO: visible FAQs with matching structured data, share image, RSS and sitemap dates.
  await page.goto(`${BASE}/tools/sleep-in-pay-checker/`);
  ok(await page.isVisible('.faq-block h3'), 'tool FAQs are visible on the page');
  const ld = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent)['@type']));
  ok(ld.includes('FAQPage') && ld.includes('WebApplication'), 'tool page has FAQ and web app structured data');
  const og = await page.getAttribute('meta[property="og:image"]', 'content');
  ok(og && (await fetch(BASE + new URL(og).pathname)).ok, 'share image is served');
  const rss = await fetch(`${BASE}/rss.xml`);
  ok(rss.ok && (await rss.text()).includes('<item>'), 'RSS feed lists articles');
  ok(sm.includes('<lastmod>') && !sm.includes('/admin/'), 'sitemap has last-modified dates and no admin pages');

  // 16. App features: manifest, My Kit, and offline use through the service worker (own browser context).
  const mf = await fetch(`${BASE}/manifest.webmanifest`);
  const mfj = mf.ok ? await mf.json() : {};
  ok(mfj.start_url && mfj.start_url.startsWith('/my-kit/') && (mfj.icons || []).some((i) => i.purpose === 'maskable'), 'web app manifest starts at My Kit and has a maskable icon');
  const swr = await fetch(`${BASE}/sw.js`);
  ok(swr.ok && /no-cache/.test(swr.headers.get('cache-control') || '') && !/__(VERSION|CORE|EXTRA)__/.test(await swr.text()), 'service worker is built and not cached by the browser');
  const octx = await browser.newContext();
  const op = await octx.newPage();
  await op.goto(`${BASE}/my-kit/`);
  await op.evaluate(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 13);
    localStorage.setItem('sck_my_training_v1', JSON.stringify([{ id: 'a', course: 'Fire safety', done: d.toISOString().slice(0, 10), every: 12, provider: '', hours: 1 }]));
  });
  await op.reload();
  ok(/Fire safety/.test(await op.textContent('#kit-due')) && (await op.$$('.kit-tool:not([hidden])')).length >= 4, 'My Kit shows training that is due and the chosen tools');
  await op.evaluate(() => navigator.serviceWorker.ready);
  await op.reload();
  ok(await op.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');
  await octx.setOffline(true);
  await op.goto(`${BASE}/tools/payslip-checker/`);
  ok(/Payslip/i.test(await op.textContent('h1')) && await op.isVisible('#offline-note'), 'a tool opens offline, with the offline notice');
  await op.goto(`${BASE}/guides/no-reply-and-missed-visits/`);
  ok(/offline/i.test(await op.textContent('h1')), 'a page not stored yet shows the offline page');
  await octx.close();

  // 17. Setting preferences: welcome card on a first visit, own setting first, notes and Picked for you.
  const pctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const pp = await pctx.newPage();
  pp.on('pageerror', (e) => problems.push(`${pp.url()} pageerror: ${e.message}`));
  await pp.goto(`${BASE}/guides/`);
  await pp.waitForSelector('#pref-card', { timeout: 5000 }).catch(() => {});
  ok(await pp.isVisible('#pref-card'), 'a first visit shows the welcome card');
  ok(/Which part of the UK/.test(await pp.textContent('#pref-card legend')), 'the card asks for the country first');
  await pp.click('#pref-card label:has-text("Wales")');
  await pp.click('[data-pref-next]');
  ok(/Care Inspectorate Wales/.test(await pp.textContent('#pref-card .pref-group[data-group="adults"] .pref-reg')), 'settings are grouped with the regulator for the chosen country');
  await pp.click('#pref-card .pref-step:not([hidden]) label:has-text("Home care")');
  await pp.click('[data-pref-next]');
  await pp.click('#pref-card label:has-text("Tucked into")');
  await pp.click('[data-pref-save]');
  const firstGuide = await pp.$eval('[data-tailor] > a h2', (e) => e.textContent);
  const folded = await pp.$$eval('details.pref-more a.card-wrap', (e) => e.length);
  ok(/Home Care|Missed Visits/i.test(firstGuide) && folded > 0 && !(await pp.$eval('details.pref-more', (d) => d.open)), 'guides for home care come first and other settings are folded at the bottom');
  await pp.click('details.pref-more > summary');
  // The fold opens with a short animation in the Modern theme.
  ok(await pp.waitForSelector('details.pref-more a.card-wrap', { state: 'visible', timeout: 3000 }).then(() => true, () => false), 'content for other settings opens with one tap');
  await pp.reload();
  ok(!(await pp.$('#pref-card')) && /home care/.test(await pp.textContent('.pref-note')), 'the choice is remembered and the card does not come back');
  await pp.goto(`${BASE}/guides/childrens-homes-quality-standards/`);
  ok(/children.s/i.test(await pp.textContent('#pref-page-note')) && /Wales/.test(await pp.textContent('#pref-page-note')), 'a page for another setting and country says so');
  await pp.goto(`${BASE}/`);
  await pp.waitForSelector('#for-you:not([hidden])', { timeout: 5000 }).catch(() => {});
  ok((await pp.$$('#for-you .card')).length >= 3, 'home page shows Picked for you');
  await pp.goto(`${BASE}/my-settings/`);
  await pp.waitForSelector('#prefs-page form');
  ok(await pp.isChecked('#prefs-page input[name="p-mine"][value="home-care"]'), 'My settings shows the saved choices');
  await pp.click('[data-pref-clear]');
  await pp.goto(`${BASE}/guides/`);
  ok(!(await pp.$('.pref-note')) && !(await pp.$('#pref-card')), 'clearing settings restores the usual order without asking again');
  await pctx.close();

  // 18. Offers: filters, and an offer leaves the list (and its page says it has ended) after its closing date.
  await page.goto(`${BASE}/offers/`);
  const nOffers = await page.$$eval('[data-offer-card]', (e) => e.length);
  ok(nOffers > 0, `offers page lists ${nOffers} offers`);
  await page.click('[data-filter-value="unpaid-carer"]');
  const shownOffers = await page.$$eval('[data-offer-card]', (e) => e.filter((x) => !x.hidden).length);
  ok(shownOffers > 0 && shownOffers < nOffers, `"unpaid carer" filter shows ${shownOffers} of ${nOffers}`);
  const closing = await page.$('[data-offer-card][data-expires]');
  if (closing) {
    const href = await closing.getAttribute('href');
    const until = await closing.getAttribute('data-expires');
    const later = new Date(Date.parse(until) + 3 * 86400e3).getTime();
    const octx = await browser.newContext();
    await octx.addInitScript((t) => {
      const D = Date;
      globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } };
      try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {}
    }, later);
    const op = await octx.newPage();
    await op.goto(`${BASE}/offers/`);
    ok(!(await op.$(`[data-offer-card][href="${href}"]`)), `${href} is off the list after ${until}`);
    await op.goto(BASE + href);
    ok(await op.isVisible('[data-offer-ended]') && !(await op.isVisible('[data-offer-cta]')), `${href} says it has ended after ${until}`);
    await octx.close();
  } else console.log('SKIP  offer closing-date checks: no offer has a closing date');

  ok(problems.length === 0, 'no script errors during the interactions' + (problems.length ? '\n  ' + [...new Set(problems)].slice(0, 10).join('\n  ') : ''));
  await browser.close();
  console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
  process.exit(failures ? 1 : 0);
})();
