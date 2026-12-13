#!/usr/bin/env node
// Makes the store screenshots in store/screenshots/ from a running copy of the site.
//
//   cd site && npm run preview            # in one terminal (needs CERT_SECRET in site/.dev.vars for the certificate shot)
//   node store/screenshots.mjs [http://localhost:8787]
//
// Each screenshot is a real page at phone size, with sample data that is made up
// (no real people), under a short headline on the brand colour.
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/usr/lib/node_modules/playwright']) {
  try { playwright = require(p); break; } catch { /* try next */ }
}
if (!playwright) { console.error('Playwright not found: npm i -D playwright'); process.exit(1); }

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'screenshots');
const BASE = (process.argv[2] || 'http://localhost:8787').replace(/\/+$/, '');
const TEAL = '#0f5257';
const ACCENT = '#f4a35c';

// Store sizes: CSS width × height at a device pixel ratio gives the exact pixel size each store wants.
const SETS = [
  { name: 'ios-6.9', w: 440, h: 956, dpr: 3 },     // 1320 × 2868
  { name: 'play-phone', w: 360, h: 720, dpr: 3 },  // 1080 × 2160
  { name: 'ipad-13', w: 1032, h: 1376, dpr: 2, pageDpr: 3 },   // 2064 × 2752; page drawn larger so text is readable
];

const SHOTS = [
  { id: '1-my-kit', title: 'Your shift kit, in your pocket', sub: 'Training due, CPD hours and your favourite tools', url: '/my-kit/' },
  { id: '2-pay', title: "Check you're paid properly", sub: 'Pay, payslip, sick pay, holiday and sleep-in checkers', url: '/tools/home-care-pay-checker/',
    act: async (p) => { await p.fill('#hc-basic', '1000'); await p.fill('#hc-contact', '60'); await p.fill('#hc-travel', '30'); await p.click('#hc-form button[type="submit"]'); }, focus: '#hc-result' },
  { id: '3-charts', title: 'Care tools that work offline', sub: 'NEWS2, fluid, repositioning and bowel charts', url: '/tools/news2-calculator/',
    act: async (p) => { await p.fill('#nw-rr', '22'); await p.fill('#nw-spo2', '94'); await p.fill('#nw-sbp', '105'); await p.fill('#nw-hr', '95'); await p.fill('#nw-temp', '38.4'); await p.click('#nw-form button[type="submit"]'); }, focus: '#nw-result' },
  { id: '4-courses', title: 'Free courses with certificates', sub: 'Anyone can check your certificate online', url: 'CERT' },
  { id: '5-cpd', title: 'Your CPD and training records', sub: 'Kept on your phone, never sent to us', url: '/tools/cpd-log/', focus: '#cp-summary',
    act: async (p) => { await p.evaluate(() => document.querySelectorAll('main details[open]').forEach((d) => { d.open = false; })); } },
  { id: '6-guides', title: 'Plain-English guides', sub: 'Your rights, visas, practice guides and 200+ acronyms', url: '/topics/' },
];

function monthsAgo(n) { const d = new Date(); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 10); }
const SEED = {
  sck_my_training_v1: [
    { id: 't1', course: 'Moving and handling', done: monthsAgo(11), every: 12, provider: 'In-house', hours: 3 },
    { id: 't2', course: 'Basic life support', done: monthsAgo(11.5), every: 12, provider: 'In-house', hours: 3 },
    { id: 't3', course: 'Fire safety', done: monthsAgo(4), every: 12, provider: 'E-learning', hours: 1 },
    { id: 't4', course: 'Safeguarding adults', done: monthsAgo(10), every: 36, provider: 'Local authority', hours: 6 },
  ],
  sck_cpd_v1: [
    { id: 'c1', title: 'Dementia care workshop', date: monthsAgo(1), hours: 6, type: 'Workshop', provider: 'Local authority', part: true, learned: 'Using life story work to plan person-centred care.', change: 'Started building a life story book with one person I support.', standard: 'Care Certificate Standard 9', evidence: 'Attendance letter' },
    { id: 'c2', title: 'Reading: NICE guidance on pressure ulcers', date: monthsAgo(2), hours: 2, type: 'Reading', provider: 'NICE', part: false, learned: 'When to escalate skin changes.', change: 'Check heels at every reposition.', standard: '', evidence: 'Notes' },
    { id: 'c3', title: 'Medication awareness course', date: monthsAgo(3), hours: 1.5, type: 'E-learning', provider: 'SocialCareKit', part: false, learned: 'The 6 Rs and recording on the MAR.', change: '', standard: '', evidence: 'Certificate' },
    { id: 'c4', title: 'Shadowing the night senior', date: monthsAgo(5), hours: 4, type: 'Shadowing', provider: 'In-house', part: true, learned: 'Handover structure at night.', change: '', standard: '', evidence: 'Supervision notes' },
  ],
  sck_courses_v1: { 'infection-prevention-and-control-awareness': { m: { 'module-1': monthsAgo(0), 'module-2': monthsAgo(0) } } },
  sck_saved_v1: [
    { type: 'guide', id: 'night-shifts-looking-after-yourself', title: 'Night shifts: looking after yourself', url: '/guides/night-shifts-looking-after-yourself/', savedAt: monthsAgo(0) },
    { type: 'rights', id: 'mileage-and-car-costs-home-care', title: 'Mileage and car costs in home care', url: '/rights/mileage-and-car-costs-home-care/', savedAt: monthsAgo(0) },
  ],
  sck_kit_v1: { installDismissed: true, pins: ['my-training-record', 'cpd-log', 'home-care-pay-checker', 'payslip-checker', 'news2-calculator', 'fluid-balance-chart'] },
};

async function seed(page) {
  await page.goto(`${BASE}/my-kit/`);
  await page.evaluate((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, SEED);
}

// Pass a course assessment so the certificate screen is real (needs CERT_SECRET on the local Worker).
async function makeCertificate(page) {
  const key = JSON.parse(await readFile(join(here, '..', '..', 'site', 'dist', 'course-answer-key.json'), 'utf8'))['medication-awareness'];
  await page.goto(`${BASE}/courses/medication-awareness/assessment/`);
  const f = page.locator('.course-assessment fieldset');
  const n = await f.count();
  for (let i = 0; i < n; i++) await f.nth(i).locator('input').nth(key.answers[i]).check();
  await page.fill('#cert-name', 'Sam Taylor');
  await page.click('.course-assessment button[type="submit"]');
  await page.waitForURL(/\/certificate\/#/, { timeout: 10000 });
  return page.url().replace(BASE, '');
}

function frame(set, shot, png) {
  const big = set.w > 700;
  const pad = Math.round(set.w * (big ? 0.08 : 0.06));
  const titleSize = big ? 46 : Math.round(set.w * 0.068);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;width:${set.w}px;height:${set.h}px;overflow:hidden;background:${TEAL};font-family:Inter,'Segoe UI',system-ui,-apple-system,sans-serif}
    .cap{padding:${Math.round(pad * 1.3)}px ${pad}px ${Math.round(pad * 0.8)}px;color:#fff;text-align:center}
    h1{font-size:${titleSize}px;line-height:1.12;margin:0 0 ${Math.round(titleSize * 0.3)}px;font-weight:800;letter-spacing:-.01em}
    p{font-size:${Math.round(titleSize * 0.5)}px;line-height:1.3;margin:0;color:#d5ecec}
    .bar{width:${Math.round(titleSize * 1.4)}px;height:5px;border-radius:3px;background:${ACCENT};margin:0 auto ${Math.round(titleSize * 0.45)}px}
    .shot{margin:0 auto;width:${set.w - pad * 2}px;border-radius:${big ? 22 : 18}px ${big ? 22 : 18}px 0 0;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.35)}
    .shot img{display:block;width:100%}
  </style></head><body><div class="cap"><div class="bar"></div><h1>${shot.title}</h1><p>${shot.sub}</p></div>
  <div class="shot"><img src="data:image/png;base64,${png.toString('base64')}"></div></body></html>`;
}

await mkdir(OUT, { recursive: true });
const browser = await playwright.chromium.launch();
let certUrl = null;
for (const set of SETS) {
  const pad = Math.round(set.w * (set.w > 700 ? 0.08 : 0.06));
  const pageDpr = set.pageDpr || set.dpr;
  const inner = { width: Math.round((set.w - pad * 2) * set.dpr / pageDpr), height: Math.round(set.h * set.dpr / pageDpr) };
  const ctx = await browser.newContext({ viewport: inner, deviceScaleFactor: pageDpr, isMobile: set.w < 700, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  // Keep the first-visit welcome card out of the store screenshots.
  await ctx.addInitScript(() => { try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  await seed(page);
  if (!certUrl) {
    try {
      certUrl = await makeCertificate(page);
      await page.waitForTimeout(1200);
      // Later sets start from a clean browser: give them the same certificate.
      SEED.sck_certs_v1 = await page.evaluate(() => JSON.parse(localStorage.getItem('sck_certs_v1') || '[]'));
    } catch (e) { console.warn('  certificate shot skipped (is CERT_SECRET set?):', e.message.split('\n')[0]); }
  }
  for (const shot of SHOTS) {
    let url = shot.url;
    if (url === 'CERT') { if (!certUrl) continue; url = certUrl; }
    await page.goto(BASE + url);
    await page.addStyleTag({ content: '.site-banner{display:none!important} *{caret-color:transparent!important}' });
    if (shot.act) await shot.act(page);
    await page.waitForTimeout(600);
    if (shot.focus) await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 90); }, shot.focus);
    else if (url.startsWith('/certificate/')) await page.evaluate(() => { const el = document.querySelector('.certificate'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 20); });
    await page.waitForTimeout(200);
    const png = await page.screenshot();
    const wrap = await browser.newPage({ viewport: { width: set.w, height: set.h }, deviceScaleFactor: set.dpr, locale: 'en-GB' });
    await wrap.setContent(frame(set, shot, png));
    await wrap.waitForTimeout(150);
    await wrap.screenshot({ path: join(OUT, `${set.name}-${shot.id}.png`) });
    await wrap.close();
    console.log(`  ✓ ${set.name}-${shot.id}.png (${set.w * set.dpr} × ${set.h * set.dpr})`);
  }
  await ctx.close();
}

// Google Play feature graphic, 1024 × 500.
const icon = (await readFile(join(here, '..', 'assets', 'icon-only.png'))).toString('base64');
const fg = await browser.newPage({ viewport: { width: 1024, height: 500 } });
await fg.setContent(`<!doctype html><html><body style="margin:0;width:1024px;height:500px;background:${TEAL};display:flex;align-items:center;gap:48px;padding:0 80px;box-sizing:border-box;font-family:Inter,'Segoe UI',system-ui,sans-serif;color:#fff">
  <img src="data:image/png;base64,${icon}" style="width:200px;height:200px;border-radius:44px;box-shadow:0 10px 30px rgba(0,0,0,.3)">
  <div><div style="font-size:64px;font-weight:800;letter-spacing:-.02em">SocialCare<span style="color:${ACCENT}">Kit</span></div>
  <div style="font-size:30px;line-height:1.3;margin-top:12px;color:#d5ecec">Free tools, courses and records<br>for UK care workers. Works offline.</div></div></body></html>`);
await fg.screenshot({ path: join(OUT, 'play-feature.png') });
console.log('  ✓ play-feature.png (1024 × 500)');
await browser.close();
