/**
 * Worked-example tests for every calculator, run against the built site (dist/).
 * No Worker needed: the tools run in the browser, so this serves dist/ itself.
 *
 *   npm run build && npm run test:calculators
 *
 * Expected figures are worked out by hand from the official rules (sources below) and the
 * rates in src/data/rates.json and src/data/pay-rules.json, verified on 19 December 2026:
 *   NMW rates:           https://www.gov.uk/national-minimum-wage-rates
 *   Tax, NI, SSP 26-27:  https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027
 *   Scottish bands:      https://www.gov.uk/scottish-income-tax
 *   Redundancy cap:      https://www.legislation.gov.uk/uksi/2026/310/made (GB), Dept for the Economy (NI)
 *   Redundancy formula:  Employment Rights Act 1996 s162; notice: s86
 *   Holiday:             Working Time Regulations 1998 regs 13, 13A, 14, 15B (12.07% accrual)
 *   NEWS2:               Royal College of Physicians, NEWS2 (2017) chart 1 and chart 2
 * The browser clock is fixed per test, so rate changes are tested on their start dates.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = path.resolve(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml' };

function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

let failures = 0, passes = 0;
const ok = (cond, label) => {
  if (cond) passes++; else failures++;
  if (!cond || process.env.VERBOSE) console.log(`${cond ? 'pass' : 'FAIL'}  ${label}`);
};

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('Build the site first: npm run build'); process.exit(2); }
  const server = await serve();
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];

  /** A fresh page with the clock fixed at noon UK time on `date` (YYYY-MM-DD). */
  async function open(url, date) {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => { try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {} });
    const page = await ctx.newPage();
    if (date) await page.clock.setFixedTime(new Date(`${date}T12:00:00Z`));
    page.on('pageerror', (e) => errors.push(`${url}: ${e.message}`));
    await page.goto(BASE + url);
    return page;
  }
  async function submit(page, form, out, fields) {
    for (const [sel, v] of Object.entries(fields)) {
      const tag = await page.$eval(sel, (e) => e.tagName + ':' + (e.type || ''));
      if (tag.startsWith('SELECT')) await page.selectOption(sel, String(v));
      else if (tag === 'INPUT:checkbox') { if (v) await page.check(sel); else await page.uncheck(sel); }
      else await page.fill(sel, String(v));
    }
    await page.click(`${form} button[type="submit"]`);
    return (await page.textContent(out)).replace(/\s+/g, ' ');
  }

  // ---- 1. Sleep-in Pay Checker ----------------------------------------------------
  {
    const p = await open('/tools/sleep-in-pay-checker/', '2026-12-19');
    let t = await submit(p, '#sleepin-form', '#si-result', { '#si-band': 'nlw_21_over', '#si-period': 'monthly', '#si-rate': 12.71, '#si-hours': 160, '#si-shifts': 4, '#si-flat': 40, '#si-awake': 0 });
    // (160 × 12.71 + 4 × 40) ÷ 160 = 13.71
    ok(/PASS/.test(t) && t.includes('£13.71/hour'), 'sleep-in: £12.71 + four £40 sleep-ins passes at £13.71/hour');
    t = await submit(p, '#sleepin-form', '#si-result', { '#si-rate': 12.70, '#si-shifts': 0, '#si-flat': 0 });
    ok(/BREACH/.test(t) && t.includes('£1.60'), 'sleep-in: 1p under £12.71 for 160 hours is a £1.60 shortfall');
    t = await submit(p, '#sleepin-form', '#si-result', { '#si-rate': 12.70, '#si-awake': 4, '#si-shifts': 4, '#si-flat': 0 });
    // Awake time on a sleep-in counts as working time (paid at the basic rate, as the tool says): 1p × 164 hours.
    ok(/BREACH/.test(t) && t.includes('164.00') && t.includes('£1.64'), 'sleep-in: awake hours count as working time (164 hours, £1.64 short)');
    t = await submit(p, '#sleepin-form', '#si-result', { '#si-band': 'age_18_20', '#si-rate': 10.85, '#si-awake': 0 });
    ok(/PASS/.test(t) && t.includes('£10.85'), 'sleep-in: 18–20 band uses £10.85 in 2026');
    await p.context().close();

    // Rate switch-over: 31 March 2027 still £12.71; 1 April 2027 £13.21 (gov.uk, accepted 28 Oct 2026).
    const before = await open('/tools/sleep-in-pay-checker/', '2027-03-31');
    t = await submit(before, '#sleepin-form', '#si-result', { '#si-band': 'nlw_21_over', '#si-rate': 13.00, '#si-hours': 160 });
    ok(/PASS/.test(t) && t.includes('£12.71'), 'sleep-in: on 31 March 2027 the £12.71 rate still applies');
    await before.context().close();
    const after = await open('/tools/sleep-in-pay-checker/', '2027-04-01');
    const label = await after.textContent('#si-band option[value="nlw_21_over"]');
    ok(label.includes('13.21'), `sleep-in: on 1 April 2027 the age-band list shows £13.21 (${label.trim()})`);
    t = await submit(after, '#sleepin-form', '#si-result', { '#si-band': 'nlw_21_over', '#si-rate': 13.00, '#si-hours': 160 });
    ok(/BREACH/.test(t) && t.includes('£33.60'), 'sleep-in: from 1 April 2027, £13.00 an hour is £33.60 short over 160 hours');
    const a1820 = await after.textContent('#si-band option[value="age_18_20"]');
    ok(a1820.includes('11.27'), 'sleep-in: 18–20 rate is £11.27 from 1 April 2027');
    await after.context().close();
  }

  // ---- 2. Holiday Accrual Calculator ---------------------------------------------
  {
    const p = await open('/tools/holiday-accrual-calculator/', '2026-12-19');
    const mode = async (m) => p.check(`input[name="hol-mode"][value="${m}"]`);
    await mode('regular');
    let t = await submit(p, '#hol-form', '#hol-result', { '#hol-days-week': 5, '#hol-hours-day': 8 });
    ok(t.includes('28.0 days') && t.includes('224.0 hours'), 'holiday: 5 days a week = 28 days (5.6 weeks)');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-days-week': 6 });
    ok(t.includes('28.0 days') && /capped/.test(t), 'holiday: 6 days a week is capped at 28 days');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-days-week': 3 });
    ok(t.includes('16.8 days'), 'holiday: 3 days a week = 16.8 days');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-days-week': 2.5, '#hol-hours-day': 7.5 });
    ok(t.includes('14.0 days') && t.includes('105.0 hours'), 'holiday: 2.5 days a week = 14 days (105 hours at 7.5 a day)');
    await mode('irregular');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-worked': 100, '#hol-rolled': true, '#hol-rate-i': 12.71 });
    // 100 × 12.07% = 12.07 hours; rolled-up uplift 100 × 12.71 × 12.07% = £153.41
    ok(t.includes('12.07 hours') && t.includes('£153.41'), 'holiday: irregular hours accrue 12.07% (100 hours → 12.07 hours, £153.41 rolled up)');
    await mode('leaver');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-ly-start': '2026-01-01', '#hol-leave-date': '2026-07-02', '#hol-entitle': 28, '#hol-taken': 10, '#hol-hours-day-l': 8, '#hol-rate-l': 12.71 });
    // 182 of 365 days elapsed: 28 × 182/365 = 13.9616 days accrued; 3.9616 owed × 8 = 31.69 hours.
    ok(t.includes('13.96 days') && t.includes('3.96 days') && t.includes('31.69 hours'), 'holiday: leaver after 182 of 365 days accrues 13.96 days, 3.96 owed');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-taken': 15 });
    ok(/Taken over accrual/.test(t) && t.includes('1.04 days'), 'holiday: leaver who took 15 days has taken 1.04 days too many');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-leave-date': '2025-12-01' });
    ok(/Check your dates/.test(t), 'holiday: a leaving date before the leave year is rejected');
    await p.context().close();
  }

  // ---- 3. Payslip Checker (2026-27) -----------------------------------------------
  {
    const p = await open('/tools/payslip-checker/', '2026-12-19');
    const run = (f) => submit(p, '#ps-form', '#ps-result', { '#ps-pct': 0, ...f });
    let t = await run({ '#ps-period': 'month', '#ps-gross': 2000, '#ps-code': '1257L' });
    // Free pay £12,579 ÷ 12 = £1,048.25; taxable £951 × 20% = £190.20. NI (2,000 − 1,048) × 8% = £76.16.
    ok(t.includes('£190.20') && t.includes('£76.16'), 'payslip: £2,000 a month, 1257L → £190.20 tax, £76.16 NI');
    t = await run({ '#ps-period': 'month', '#ps-gross': 5000, '#ps-code': '1257L' });
    // Taxable £3,951: £3,142 × 20% + £809 × 40% = £952.00. NI £3,141 × 8% + £811 × 2% = £267.50.
    ok(t.includes('£952.00') && t.includes('£267.50'), 'payslip: £5,000 a month → higher rate £952.00 tax and NI above the UEL £267.50');
    t = await run({ '#ps-period': 'month', '#ps-gross': 3000, '#ps-code': 'S1257L' });
    // Scottish: taxable £1,951: £331 × 19% + £1,082 × 20% + £538 × 21% = £392.27. NI (3,000 − 1,048) × 8% = £156.16.
    ok(t.includes('£392.27') && t.includes('£156.16'), 'payslip: Scottish S1257L, £3,000 a month → £392.27 tax');
    t = await run({ '#ps-period': 'month', '#ps-gross': 3000, '#ps-code': 'C1257L' });
    // Welsh rates match England in 2026-27: taxable £1,951 × 20% = £390.20.
    ok(t.includes('£390.20'), 'payslip: Welsh C1257L, £3,000 a month → £390.20 tax');
    t = await run({ '#ps-period': 'week', '#ps-gross': 500, '#ps-code': '1257L' });
    // Free pay £12,579 ÷ 52 = £241.90; taxable £258 × 20% = £51.60. NI (500 − 242) × 8% = £20.64.
    ok(t.includes('£51.60') && t.includes('£20.64'), 'payslip: £500 a week → £51.60 tax, £20.64 NI');
    t = await run({ '#ps-period': 'month', '#ps-gross': 1000, '#ps-code': 'BR' });
    ok(t.includes('£200.00'), 'payslip: BR code taxes all £1,000 at 20%');
    t = await run({ '#ps-period': 'month', '#ps-gross': 1000, '#ps-code': '1257L' });
    // Below the primary threshold (£1,048 a month): no NI.
    ok(t.includes('£0.00'), 'payslip: £1,000 a month pays no NI (below £1,048)');
    await p.context().close();
  }

  // ---- 4. Statutory Sick Pay (from 6 April 2026) ----------------------------------
  {
    const p = await open('/tools/sick-pay-calculator/', '2026-12-19');
    const run = (f) => submit(p, '#ssp-form', '#ssp-result', { '#ssp-qdays': 5, '#ssp-used': 0, ...f });
    let t = await run({ '#ssp-how': 'week', '#ssp-earned': 4000, '#ssp-days': 5 });
    // AWE £500; 80% = £400 is more than £123.25, so the flat rate applies from day one.
    ok(t.includes('£123.25 for 5 days'), 'SSP: £500 a week → £123.25 for a 5-day week, paid from day one');
    t = await run({ '#ssp-how': 'week', '#ssp-earned': 800, '#ssp-days': 5 });
    ok(t.includes('£80.00 for 5 days'), 'SSP: £100 a week → 80% = £80.00 (no lower earnings limit)');
    t = await run({ '#ssp-how': 'month', '#ssp-earned': 4000, '#ssp-days': 10 });
    // Monthly: £4,000 × 6 ÷ 52 = £461.54 AWE → full rate; 10 days = £246.50.
    ok(t.includes('£461.54') && t.includes('£246.50 for 10 days'), 'SSP: monthly paid, 2 × £2,000 → AWE £461.54, £246.50 for 10 days');
    t = await run({ '#ssp-how': 'week', '#ssp-earned': 4000, '#ssp-days': 20, '#ssp-used': 26 });
    ok(t.includes('for 10 days') && /28 weeks/.test(t), 'SSP: stops at 28 weeks (26 used → 10 more days only)');
    await p.context().close();
  }

  // ---- 5. Notice & Redundancy Pay ---------------------------------------------------
  {
    const p = await open('/tools/notice-and-redundancy-calculator/', '2026-12-19');
    const run = (f) => submit(p, '#nr-form', '#nr-result', { '#nr-where': 'great_britain', '#nr-contract': '', ...f });
    let t = await run({ '#nr-start': '2016-12-19', '#nr-end': '2026-12-19', '#nr-dob': '1981-12-19', '#nr-pay': 800 });
    // 10 years: 4 at 41+ (× 1.5) + 6 at 22–40 (× 1) = 12 weeks × £751 cap = £9,012. Notice 10 weeks.
    ok(t.includes('£9,012.00') && t.includes('10 weeks'), 'redundancy: age 45, 10 years, £800 a week → 12 weeks at the £751 cap = £9,012; 10 weeks\' notice');
    t = await run({ '#nr-start': '2016-12-19', '#nr-end': '2026-12-19', '#nr-dob': '1981-12-19', '#nr-pay': 800, '#nr-where': 'northern_ireland' });
    ok(t.includes('£9,396.00'), 'redundancy: Northern Ireland cap £783 → £9,396');
    t = await run({ '#nr-start': '2023-06-01', '#nr-end': '2026-06-01', '#nr-dob': '2002-06-01', '#nr-pay': 300 });
    // Years starting at ages 21, 22, 23: 0.5 + 1 + 1 = 2.5 weeks × £300 = £750.
    ok(t.includes('£750.00'), 'redundancy: age 24, 3 years, £300 a week → 2.5 weeks = £750');
    t = await run({ '#nr-start': '1996-12-19', '#nr-end': '2026-12-19', '#nr-dob': '1966-12-19', '#nr-pay': 500 });
    // Last 20 years only (ages 40 to 59): 1 + 19 × 1.5 = 29.5 weeks × £500 = £14,750. Notice capped at 12 weeks.
    ok(t.includes('£14,750.00') && t.includes('12 weeks'), 'redundancy: 30 years → only the last 20 count (29.5 weeks = £14,750); notice capped at 12 weeks');
    t = await run({ '#nr-start': '2025-01-20', '#nr-end': '2026-12-19', '#nr-dob': '1990-01-01', '#nr-pay': 500 });
    ok(/aren't entitled yet/.test(t) && t.includes('1 week'), 'redundancy: under 2 years\' service → no redundancy pay; 1 week\'s notice');
    t = await run({ '#nr-start': '2016-12-19', '#nr-end': '2026-03-31', '#nr-dob': '1981-12-19', '#nr-pay': 800 });
    // Dismissed before 6 April 2026: the £719 cap applies. 9 complete years (ages 35–43): 3 × 1.5 + 6 = 10.5 weeks.
    ok(t.includes('£7,549.50'), 'redundancy: dismissal before 6 April 2026 uses the old £719 cap (10.5 weeks = £7,549.50)');
    await p.context().close();
  }

  // ---- 6. NEWS2: every band boundary in the RCP chart -----------------------------
  {
    const p = await open('/tools/news2-calculator/', '2026-12-19');
    const f = await p.evaluate(() => {
      const N = window.SCKNews2;
      return {
        rr: [8, 9, 11, 12, 20, 21, 24, 25].map((v) => N.rr(v)),
        s1: [91, 92, 93, 94, 95, 96].map((v) => N.spo2(v, '1', false)),
        s2air: [83, 84, 85, 86, 87, 88, 92, 93, 100].map((v) => N.spo2(v, '2', false)),
        s2o2: [92, 93, 94, 95, 96, 97].map((v) => N.spo2(v, '2', true)),
        sbp: [90, 91, 100, 101, 110, 111, 219, 220].map((v) => N.sbp(v)),
        hr: [40, 41, 50, 51, 90, 91, 110, 111, 130, 131].map((v) => N.hr(v)),
        temp: [35.0, 35.1, 36.0, 36.1, 38.0, 38.1, 39.0, 39.1].map((v) => N.temp(v)),
      };
    });
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ok(eq(f.rr, [3, 1, 1, 0, 0, 2, 2, 3]), `NEWS2 respiration bands ${f.rr}`);
    ok(eq(f.s1, [3, 2, 2, 1, 1, 0]), `NEWS2 SpO2 scale 1 bands ${f.s1}`);
    ok(eq(f.s2air, [3, 2, 2, 1, 1, 0, 0, 0, 0]), `NEWS2 SpO2 scale 2 on air ${f.s2air}`);
    ok(eq(f.s2o2, [0, 1, 1, 2, 2, 3]), `NEWS2 SpO2 scale 2 on oxygen ${f.s2o2}`);
    ok(eq(f.sbp, [3, 2, 2, 1, 1, 0, 0, 3]), `NEWS2 systolic BP bands ${f.sbp}`);
    ok(eq(f.hr, [3, 1, 1, 0, 0, 1, 1, 2, 2, 3]), `NEWS2 pulse bands ${f.hr}`);
    ok(eq(f.temp, [3, 1, 1, 0, 0, 1, 1, 2]), `NEWS2 temperature bands ${f.temp}`);
    const run = (o) => submit(p, '#nw-form', '#nw-result', { '#nw-scale': 1, '#nw-o2': 'air', '#nw-acvpu': 'A', ...o });
    let t = await run({ '#nw-rr': 16, '#nw-spo2': 97, '#nw-sbp': 120, '#nw-hr': 70, '#nw-temp': 37.0 });
    ok(t.includes('NEWS2 score: 0'), 'NEWS2: normal observations score 0');
    t = await run({ '#nw-rr': 8, '#nw-spo2': 97, '#nw-sbp': 120, '#nw-hr': 70, '#nw-temp': 37.0 });
    ok(t.includes('NEWS2 score: 3') && /score of 3 in one measurement/i.test(t) && /urgent/i.test(t), 'NEWS2: a 3 in one parameter (RR 8) triggers the single-parameter response');
    t = await run({ '#nw-rr': 25, '#nw-spo2': 91, '#nw-o2': 'oxygen', '#nw-sbp': 90, '#nw-hr': 131, '#nw-acvpu': 'V', '#nw-temp': 39.1 });
    ok(t.includes('NEWS2 score: 19') && /emergency/i.test(t), 'NEWS2: worst case scores 19 and is an emergency');
    t = await run({ '#nw-rr': 16, '#nw-spo2': 97, '#nw-scale': 2, '#nw-o2': 'oxygen', '#nw-sbp': 120, '#nw-hr': 70, '#nw-temp': 37.0 });
    ok(t.includes('NEWS2 score: 5'), 'NEWS2: scale 2, 97% on oxygen = 3 + 2 for oxygen = 5');
    await p.context().close();
  }

  // ---- 7. Home Care Pay Checker ------------------------------------------------------
  {
    const p = await open('/tools/home-care-pay-checker/', '2026-12-19');
    const run = (o) => submit(p, '#hc-form', '#hc-result', { '#si-band': 'nlw_21_over', '#hc-period': 'week', '#hc-travelpay': 0, '#hc-other': 0, '#hc-costs': 0, '#hc-unpaid': 0, '#hc-travel': 0, ...o });
    // 35 contact hours × £14 = £490; + 5 hours travel unpaid → £490 ÷ 40 = £12.25 < £12.71.
    let t = await run({ '#hc-basic': 490, '#hc-contact': 35, '#hc-travel': 5 });
    ok((await p.getAttribute('#hc-result', 'class')).includes('fail') && t.includes('12.25'), 'home care: £490 for 35 contact + 5 travel hours = £12.25/hour, below £12.71');
    t = await run({ '#hc-basic': 520, '#hc-contact': 35, '#hc-travel': 5 });
    ok(/At or above the minimum wage/.test(t) && t.includes('£13.00'), 'home care: £520 for 40 hours (£13.00) passes');
    t = await run({ '#hc-basic': 520, '#hc-contact': 35, '#hc-travel': 5, '#hc-costs': 20 });
    // Uniform costs paid by the worker reduce minimum-wage pay: (520 − 20) ÷ 40 = £12.50.
    ok((await p.getAttribute('#hc-result', 'class')).includes('fail') && t.includes('12.50'), 'home care: £20 of uniform costs takes £13.00 down to £12.50/hour');
    await p.context().close();
  }

  // ---- 8. Working Time Regulations checker ------------------------------------------
  {
    const p = await open('/tools/working-time-checker/', '2026-12-19');
    const clear = async () => { for (let i = 0; i < 7; i++) { await p.fill(`#wtr-s${i}`, ''); await p.fill(`#wtr-e${i}`, ''); await p.fill(`#wtr-b${i}`, '0'); } };
    await clear();
    // Four 12-hour nights (48 hours): reg 6(5) average = 48 ÷ (7 − 24/24) = 8.0 hours per 24 — within the limit.
    for (const i of [0, 1, 2, 3]) { await p.fill(`#wtr-s${i}`, '20:00'); await p.fill(`#wtr-e${i}`, '08:00'); }
    await p.check('#wtr-night');
    let t = await submit(p, '#wtr-form', '#wtr-result', {});
    ok(/averages 8\.0 hours for each 24 hours, within/.test(t), 'WTR: four 12-hour nights average 8.0 hours per 24 (reg 6(5)), within the limit');
    await p.fill('#wtr-s4', '20:00'); await p.fill('#wtr-e4', '08:00');
    t = await submit(p, '#wtr-form', '#wtr-result', {});
    ok(/averages 10\.0 hours/.test(t), 'WTR: five 12-hour nights average 10.0 hours per 24, over the limit');
    await clear(); await p.uncheck('#wtr-night');
    // A 6h20 shift with a 20-minute break is 6 hours' working time: no break entitlement is missed.
    await p.fill('#wtr-s0', '09:00'); await p.fill('#wtr-e0', '15:20'); await p.fill('#wtr-b0', '20');
    t = await submit(p, '#wtr-form', '#wtr-result', {});
    ok(/Every shift over 6 hours included/.test(t), 'WTR: break rule tests working time, not shift length (reg 12)');
    await p.fill('#wtr-b0', '0');
    t = await submit(p, '#wtr-form', '#wtr-result', {});
    ok(/Missing or short breaks/.test(t) && /speak|manager/i.test(t), 'WTR: 6h20 with no break is flagged, with a "raise it with your manager" prompt');
    await clear();
    for (let i = 0; i < 5; i++) { await p.fill(`#wtr-s${i}`, '07:00'); await p.fill(`#wtr-e${i}`, '19:00'); await p.fill(`#wtr-b${i}`, '30'); }
    await p.check('#wtr-optout');
    t = await submit(p, '#wtr-form', '#wtr-result', {});
    ok(/at least 7 days' written notice/.test(t) && /never more than 3 months/.test(t), 'WTR: opt-out notice is 7 days unless the agreement says otherwise, up to 3 months (reg 5)');
    await p.context().close();
  }

  // ---- 9. Holiday rounding (reg 15B(5)) ------------------------------------------------
  {
    const p = await open('/tools/holiday-accrual-calculator/', '2026-12-19');
    await p.check('input[name="hol-mode"][value="irregular"]');
    let t = await submit(p, '#hol-form', '#hol-result', { '#hol-worked': 20 });
    // 20 × 12.07% = 2.414 hours = 2 hours 25 minutes → rounds down to 2.
    ok(t.includes('2.41 hours') && /rounds to 2 hours/.test(t), 'holiday: 20 hours → 2.41 hours accrued, rounds to 2 (reg 15B(5))');
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-worked': 25 });
    // 25 × 12.07% = 3.0175 → 3; 30 hours → 3.621 → 4.
    t = await submit(p, '#hol-form', '#hol-result', { '#hol-worked': 30 });
    ok(t.includes('3.62 hours') && /rounds to 4 hours/.test(t), 'holiday: 30 hours → 3.62 hours, rounds up to 4');
    await p.context().close();
  }

  // ---- 10. Notification Decision Tool: walk every path --------------------------------
  {
    const p = await open('/tools/notification-decision-tool/', '2026-12-19');
    const outcomes = [];
    async function walk(pathSoFar) {
      await p.reload();
      for (const i of pathSoFar) await p.click(`#ndt-question [data-opt="${i}"]`);
      if (await p.isVisible('#ndt-result')) {
        outcomes.push({ path: pathSoFar.join('-'), text: (await p.textContent('#ndt-result')).replace(/\s+/g, ' ') });
        return;
      }
      const n = await p.$$eval('#ndt-question [data-opt]', (b) => b.length);
      for (let i = 0; i < n; i++) await walk([...pathSoFar, i]);
    }
    await walk([]);
    ok(outcomes.length >= 20, `notification tool: walked ${outcomes.length} decision paths`);
    const noDoubt = outcomes.filter((o) => !/If in doubt, notify/.test(o.text)).map((o) => o.path);
    ok(noDoubt.length === 0, 'notification tool: every path ends with "If in doubt, notify" and speak to your manager' + (noDoubt.length ? ` (missing: ${noDoubt})` : ''));
    const badRef = outcomes.filter((o) => /40\(4\)\([f-z]\)|Reg 17A|18\(2\)\(g\)–\(h\)/.test(o.text)).map((o) => o.path);
    ok(badRef.length === 0, 'notification tool: no references to regulation paragraphs that do not exist' + (badRef.length ? ` (${badRef})` : ''));
    const noLaw = outcomes.filter((o) => !/Regs? (40|16|18)/.test(o.text)).map((o) => o.path);
    ok(noLaw.length === 0, 'notification tool: every outcome names the regulation it relies on');
    const death = outcomes.find((o) => /Notification required: YES/.test(o.text) && /Reg 40\(1\)/.test(o.text));
    ok(death && /Secretary of State, directly/.test(death.text) && /integrated care board/.test(death.text), 'notification tool: a child\'s death lists everyone in reg 40(1)');
    const dols = outcomes.find((o) => /Reg 18\(4A\)/.test(o.text));
    ok(dols && /once the outcome/i.test(dols.text), 'notification tool: DoLS is one notification once the outcome is known (reg 18(4B))');
    await p.context().close();
  }

  // ---- 11. Incident Assessor: police involvement is notifiable to CQC -------------------
  {
    const src = fs.readFileSync(path.join(DIST, 'assets/js/tools/incident-assessor.js'), 'utf8');
    ok(!/policeType !== 'called'\) notifiable/.test(src), 'incident assessor: any police involvement is notifiable (CQC reg 18(2)(f))');
    ok(/within 5 days/i.test(src) && /Regulation 35\(3\)/.test(src), 'incident assessor: restraint follow-up matches reg 35(3) (48 hours, 5 days)');
  }

  // ---- 12. Overtime and enhanced pay: premiums don't count for the minimum wage (NMW Regs 2015 reg 10) ----
  {
    const p = await open('/tools/overtime-and-enhanced-pay-calculator/', '2026-12-19');
    let t = await submit(p, '#ot-form', '#ot-result', { '#ot-band': 'nlw_21_over', '#ot-rate': 12.71, '#ot-hours': 100, '#ot-over-h': 10, '#ot-over-r': 19.07, '#ot-unpaid': 5 });
    // Gross 100 × 12.71 + 10 × 19.07 = £1,461.70. Counted 110 × 12.71 = £1,398.10 over 115 hours; short 115 × 12.71 − 1,398.10 = £63.55.
    ok(t.includes('£1,461.70') && /BELOW THE MINIMUM WAGE/.test(t) && t.includes('£63.55'), 'overtime: overtime premium does not cover 5 unpaid hours (£63.55 short)');
    t = await submit(p, '#ot-form', '#ot-result', { '#ot-unpaid': 0 });
    ok(/PASS/.test(t) && t.includes('£12.71'), 'overtime: with no unpaid hours, £12.71 basic passes');
    await p.context().close();
  }

  // ---- 13. Maternity and paternity pay (rates from 5 April 2026: £194.32, LEL £129) --------------------
  {
    const p = await open('/tools/maternity-and-paternity-pay-calculator/', '2026-12-19');
    let t = await submit(p, '#mp-form', '#mp-result', { '#mp-who': 'smp', '#mp-due': '2027-06-15', '#mp-start': '2026-01-05', '#mp-how': 'month', '#mp-earned': 4000 });
    // Due week starts Sun 13 June 2027; qualifying week from 28 Feb 2027; AWE 4000 × 6 ÷ 52 = £461.54; 6 × £415.38 + 33 × £194.32 = £8,904.87.
    ok(t.includes('13 June 2027') && t.includes('28 February 2027') && t.includes('28 March 2027'), 'maternity: key dates from a due date of 15 June 2027');
    ok(t.includes('£461.54') && t.includes('£415.38') && t.includes('£194.32') && t.includes('£8,904.87'), 'maternity: SMP is 6 weeks at 90% then 33 weeks at £194.32 (£8,904.87)');
    t = await submit(p, '#mp-form', '#mp-result', { '#mp-earned': 900 });
    ok(/don.t look eligible/.test(t) && t.includes('£129.00'), 'maternity: average earnings of £103.85 are below the £129 lower earnings limit');
    t = await submit(p, '#mp-form', '#mp-result', { '#mp-earned': 4000, '#mp-start': '2026-10-01' });
    ok(/don.t look eligible/.test(t) && /26 weeks/.test(t), 'maternity: starting 1 Oct 2026 misses 26 weeks\u2019 service');
    t = await submit(p, '#mp-form', '#mp-result', { '#mp-who': 'spp', '#mp-start': '2026-01-05' });
    ok(t.includes('£194.32 a week') && t.includes('£388.64'), 'paternity: SPP is the lower of £194.32 and 90% for 2 weeks');
    await p.context().close();
  }

  // ---- 14. Pension auto-enrolment (2026-27: £6,240 / £10,000 / £50,270; 3% employer, 8% total) ----------
  {
    const p = await open('/tools/pension-auto-enrolment-checker/', '2026-12-19');
    let t = await submit(p, '#pe-form', '#pe-result', { '#pe-age': '22-spa', '#pe-how': 'month', '#pe-pay': 2000 });
    // Qualifying earnings 2000 − 520 = 1,480; employer 3% £44.40; total 8% £118.40.
    ok(/must enrol you/.test(t) && t.includes('£118.40') && t.includes('£44.40') && t.includes('£74.00'), 'pension: £2,000 a month aged 22+ is enrolled; £44.40 employer, £118.40 total');
    t = await submit(p, '#pe-form', '#pe-result', { '#pe-age': '16-21' });
    ok(/choose to join, and your employer must pay in/.test(t), 'pension: aged 16 to 21 over the trigger can opt in with employer contributions');
    t = await submit(p, '#pe-form', '#pe-result', { '#pe-age': '22-spa', '#pe-pay': 700 });
    ok(/choose to join, and your employer must pay in/.test(t), 'pension: £700 a month (over £520, under £833) can opt in with employer contributions');
    t = await submit(p, '#pe-form', '#pe-result', { '#pe-pay': 520 });
    ok(/You can choose to join ?You can ask/.test(t) && !/must pay in/.test(t), 'pension: £520 a month (not over the lower limit) can join; employer need not pay');
    t = await submit(p, '#pe-form', '#pe-result', { '#pe-age': '75plus', '#pe-pay': 3000 });
    ok(/doesn.t apply/.test(t), 'pension: automatic enrolment does not apply at 75 or over');
    await p.context().close();
  }

  // ---- 15. Mileage (2026-27 approved rates: 55p first 10,000, then 25p) ------------------------------
  {
    const p = await open('/tools/mileage-and-travel-calculator/', '2026-12-19');
    let t = await submit(p, '#mi-form', '#mi-result', { '#mi-vehicle': 'car', '#mi-miles': 12000, '#mi-paid': 30, '#mi-tax': 20 });
    // 10,000 × 55p + 2,000 × 25p = £6,000; paid £3,600; shortfall £2,400; relief at 20% = £480.
    ok(t.includes('£6,000.00') && t.includes('£3,600.00') && t.includes('£480.00'), 'mileage: 12,000 car miles at 30p gives £480 relief at 20%');
    t = await submit(p, '#mi-form', '#mi-result', { '#mi-miles': 5000, '#mi-paid': 60 });
    ok(/taxable/.test(t) && t.includes('£250.00'), 'mileage: 60p a mile over 5,000 miles is £250 above the approved amount');
    t = await submit(p, '#mi-form', '#mi-result', { '#mi-year': '2025-04-06', '#mi-miles': 6000, '#mi-paid': 20 });
    ok(t.includes('£2,700.00') && t.includes('£300.00'), 'mileage: 2025-26 uses 45p (6,000 miles: £2,700 approved, £300 relief)');
    t = await submit(p, '#mi-form', '#mi-result', { '#mi-year': '2026-04-06', '#mi-vehicle': 'bicycle', '#mi-miles': 1000, '#mi-paid': 0 });
    ok(t.includes('£200.00') && t.includes('£40.00'), 'mileage: bicycles are 20p a mile');
    await p.context().close();
  }

  // ---- 16. Children's home start-up costs (premium; Ofsted fees from 1 April 2026) --------------------
  {
    const p = await open('/tools/childrens-home-start-up-costs/', '2026-12-19');
    const src = await p.getAttribute('script[data-premium-src*="start-up-costs"]', 'data-premium-src');
    ok(!!src && src.startsWith('/p/js/'), 'start-up costs: calculator script is held back until unlocked');
    await p.addScriptTag({ url: src });
    const f = await p.evaluate(() => {
      const S = window.SCK_StartUp;
      return { r3: S.registration('home', 3), r4: S.registration('home', 4), rm: S.registration('multi_building', 5),
        a3: S.annual('home', 3), a5: S.annual('home', 5), a8: S.annual('home', 8), a9: S.annual('home', 9),
        m3: S.annual('multi_building', 3), m6: S.annual('multi_building', 6), m7: S.annual('multi_building', 7) };
    });
    ok(f.r3.provider === 2006 && !f.r3.manager && f.r4.provider === 3284 && f.r4.manager === 910 && f.rm.provider === 4780 && f.rm.manager === 910, 'start-up costs: Ofsted registration fees (£2,006; £3,284 + £910; £4,780 + £910)');
    ok(f.a3 === 5390 && f.a5 === 6462 && f.a8 === 8070 && f.a9 === 8267, 'start-up costs: Ofsted annual fees for homes (£5,390 + £536 a place over 3; £8,267 for 9+)');
    ok(f.m3 === 8085 && f.m6 === 9693 && f.m7 === null, 'start-up costs: multi-building annual fees, none published over 6 places');
    await p.context().close();
  }

  // ---- 17. Manager trackers (on-device; due dates from the rules each page cites) -----------------------
  {
    async function add(p, fields) {
      for (const [id, v] of Object.entries(fields)) {
        const sel = `#tr-${id}`;
        const tag = await p.$eval(sel, (e) => e.tagName);
        if (tag === 'SELECT') await p.selectOption(sel, v); else await p.fill(sel, v);
      }
      await p.click('#tr-submit');
      return (await p.textContent('#tr-table')).replace(/\s+/g, ' ');
    }
    let p = await open('/tools/supervision-and-appraisal-tracker/', '2026-12-19');
    let t = await add(p, { name: 'A Worker', last_sup: '2026-11-01', freq: '1', last_app: '2026-01-10' });
    ok(/Overdue Supervision: 1 Dec 2026/.test(t) && /In date Appraisal: 10 Jan 2027/.test(t), 'supervision: monthly supervision overdue, appraisal due 12 months after the last');
    const month = await p.evaluate(() => window.SCK_Tracker.addMonths('2026-08-31', 6));
    ok(month === '2027-02-28', 'trackers: adding months at the end of a month lands on the last day (31 Aug + 6 months = 28 Feb)');
    t = await p.evaluate(() => localStorage.getItem('sck_supervision_v1'));
    ok(/A Worker/.test(t), 'supervision: records are kept on the device');
    await p.context().close();

    p = await open('/tools/reg-44-and-45-action-tracker/', '2026-12-19');
    await add(p, { title: 'Visit November', kind: 'visit', date: '2026-11-10' });
    t = await add(p, { title: 'Visit December', kind: 'visit', date: '2026-12-12' });
    ok(/Next Reg 44 visit \(monthly\): 12 Jan 2027/.test(t) && /see the later entry/.test(t) && !/Overdue/.test(t), 'reg 44: only the latest visit sets the next monthly visit');
    t = await add(p, { title: 'Review', kind: 'review', date: '2026-12-01' });
    ok(/Send Reg 45 report to Ofsted: 29 Dec 2026/.test(t) && /Next Reg 45 review: 1 Jun 2027/.test(t), 'reg 45: report to Ofsted within 28 days; next review within 6 months');
    t = await add(p, { title: 'Fix the fire door', kind: 'action', source: 'reg44', owner: 'Manager', due: '2026-12-01', status: 'done' });
    ok(/Done Action: 1 Dec 2026/.test(t), 'reg 44/45: a done action is not shown as overdue');
    await p.context().close();

    p = await open('/tools/dbs-and-right-to-work-tracker/', '2026-12-19');
    t = await add(p, { name: 'B Worker', dbs_issued: '2024-01-15', dbs_update: 'no', dbs_recheck: '36', rtw_type: 'limited', rtw_checked: '2025-02-01', rtw_expiry: '2027-01-31' });
    ok(/Due soon DBS recheck \(your policy\): 15 Jan 2027/.test(t), 'DBS: recheck under a 3-year policy is due soon');
    ok(/Due soon Right to work follow-up check: 31 Jan 2027/.test(t), 'right to work: follow-up check due when time-limited permission ends');
    await p.context().close();
  }

  // ---- 18. Staffing and rota cost planner (2026-27: employer NI 15% over £5,000; pension 3% over £6,240) -----
  {
    const p = await open('/tools/staffing-and-rota-cost-planner/', '2026-12-19');
    let t = await submit(p, '#sp-form', '#sp-result', { '#sp-people': 6, '#sp-days': 7, '#sp-s1-rate': 12.71, '#sp-s2-rate': 12.71, '#sp-s3-rate': 13, '#sp-fte': 37.5, '#sp-pension': 3, '#sp-holiday': 'yes' });
    // Hours 2×7.5×7 + 2×7.5×7 + 10×7 = 280; pay £3,579.10; with 5.6/46.4 holiday cover £4,011.06; NI £480.97; pension £90.21; total £4,582.24.
    ok(t.includes('1 to 3') && t.includes('1 to 6') && t.includes('£4,582 a week') && t.includes('£238,276 a year'), 'staffing: ratios and weekly cost with NI, pension and holiday cover (£4,582 a week)');
    ok(t.includes('£763.71') && t.includes('313.8') && t.includes('8.4'), 'staffing: cost per person, hours with cover and FTE posts');
    t = await submit(p, '#sp-form', '#sp-result', { '#sp-s1-rate': 12 });
    ok(/below the National Living Wage of £12.71/.test(t), 'staffing: warns when a rate is below the National Living Wage');
    await p.context().close();
  }

  ok(errors.length === 0, 'no script errors' + (errors.length ? '\n  ' + errors.join('\n  ') : ''));
  await browser.close();
  server.close();
  console.log(`${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
})();
