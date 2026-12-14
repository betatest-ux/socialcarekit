// Checks training reminders (site/public/assets/js/app-bridge.js) in a real browser
// against a running copy of the site, with the phone's notification plugin mocked.
//
//   cd site && npm run preview        # in another terminal
//   node tests/reminders-check.mjs [http://localhost:8787]
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let playwright;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/usr/lib/node_modules/playwright']) {
  try { playwright = require(p); break; } catch { /* try next */ }
}
if (!playwright) { console.error('Playwright not found: npm i -D playwright'); process.exit(1); }

const BASE = (process.argv[2] || 'http://localhost:8787').replace(/\/+$/, '');
const RECORD = `${BASE}/tools/my-training-record/`;
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`); if (!cond) failures++; };

const iso = (d) => d.toISOString().slice(0, 10);
const daysFromNow = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const monthsAgo = (m, extraDays = 0) => { const d = new Date(); d.setMonth(d.getMonth() - m); d.setDate(d.getDate() + extraDays); return iso(d); };
const SEED = [
  { id: 'soon', course: 'Moving and handling', done: monthsAgo(12, 45), every: 12, provider: '', hours: 0 },   // due in ~45 days
  { id: 'later', course: 'Fire safety', done: monthsAgo(1), every: 12, provider: '', hours: 0 },              // due in ~11 months
  { id: 'late', course: 'First aid', done: monthsAgo(40), every: 36, provider: '', hours: 0 },                 // out of date
  { id: 'once', course: 'Induction', done: monthsAgo(6), every: 0, provider: '', hours: 0 },                  // one-off
];

// A stand-in for @capacitor/local-notifications that keeps the state in sessionStorage across page loads.
function mock(grant) {
  const st = () => JSON.parse(sessionStorage.getItem('__ln') || '{"pending":[],"scheduleCalls":0,"asked":0}');
  const put = (v) => sessionStorage.setItem('__ln', JSON.stringify(v));
  window.__ln = st;
  window.__lnListeners = {};
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    Plugins: {
      LocalNotifications: {
        checkPermissions: () => Promise.resolve({ display: st().granted ? 'granted' : 'prompt' }),
        requestPermissions: () => { const v = st(); v.asked++; v.granted = grant; put(v); return Promise.resolve({ display: grant ? 'granted' : 'denied' }); },
        schedule: ({ notifications }) => { const v = st(); v.scheduleCalls++; v.pending = v.pending.concat(notifications.map((n) => ({ id: n.id, title: n.title, body: n.body, at: new Date(n.schedule.at).toISOString(), extra: n.extra }))); put(v); return Promise.resolve({}); },
        getPending: () => Promise.resolve({ notifications: st().pending }),
        cancel: ({ notifications }) => { const v = st(); const ids = notifications.map((n) => n.id); v.pending = v.pending.filter((n) => !ids.includes(n.id)); put(v); return Promise.resolve(); },
        addListener: (name, fn) => { window.__lnListeners[name] = fn; return Promise.resolve({ remove() {} }); },
      },
    },
  };
}

const browser = await playwright.chromium.launch();

console.log('In a browser (not the app)');
{
  const page = await browser.newPage();
  await page.goto(RECORD);
  ok(await page.locator('[data-app-reminders]').isHidden(), 'reminder controls stay hidden outside the app');
  await page.close();
}

console.log('In the app');
{
  const ctx = await browser.newContext({ locale: 'en-GB', timezoneId: 'Europe/London' });
  await ctx.addInitScript(mock, true);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(RECORD);
  await page.evaluate((s) => { localStorage.setItem('sck_my_training_v1', JSON.stringify(s)); }, SEED);
  await page.reload();
  const box = page.locator('[data-app-reminders]').first();
  ok(await box.isVisible() && /Turn on reminders/.test(await box.textContent()), 'controls show "Turn on reminders"');
  ok((await page.evaluate(() => window.__ln().scheduleCalls)) === 0, 'nothing is scheduled until reminders are turned on');

  await page.click('[data-rem-on]');
  await page.waitForFunction(() => window.__ln().pending.length > 0, null, { timeout: 5000 }).catch(() => {});
  let st = await page.evaluate(() => window.__ln());
  ok(st.asked === 1, 'asks for permission to send notifications');
  ok(st.pending.length === 4, `4 reminders: 30 days before and on the day, for the 2 courses still in date (got ${st.pending.length})`);
  const soon = st.pending.filter((n) => /Moving and handling/.test(n.body));
  ok(soon.length === 2 && soon.some((n) => n.title === 'Training due soon') && soon.some((n) => n.title === 'Training due today'), 'a "due soon" and a "due today" reminder for each course');
  const londonHour = (d) => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: 'numeric', hourCycle: 'h23' }).format(new Date(d));
  ok(st.pending.every((n) => londonHour(n.at) === 9 && new Date(n.at) > new Date()), 'reminders are at 9am UK time (summer and winter) and in the future');
  ok(!st.pending.some((n) => /First aid|Induction/.test(n.body)), 'no reminders for out-of-date or one-off training');
  ok(st.pending.every((n) => n.extra && n.extra.url === '/tools/my-training-record/'), 'each reminder opens the training record');
  ok(/4 reminders set/.test(await box.textContent()), 'controls say how many reminders are set');

  // 60 days before: the "before" reminder for the course due in ~45 days is already past.
  await page.selectOption('[data-rem-days]', '60');
  await page.waitForTimeout(400);
  st = await page.evaluate(() => window.__ln());
  ok(st.pending.length === 3, `changing to 60 days replaces the reminders (got ${st.pending.length})`);

  // Reloading with nothing changed doesn't reschedule.
  const calls = st.scheduleCalls;
  await page.reload();
  await page.waitForTimeout(400);
  ok((await page.evaluate(() => window.__ln().scheduleCalls)) === calls, 'reloading with no changes leaves the reminders alone');

  // Adding a course updates the reminders straight away.
  await page.fill('#tr-course', 'Safeguarding adults');
  await page.fill('#tr-done', iso(daysFromNow(-10)));
  await page.selectOption('#tr-every', '12');
  await page.click('#tr-save');
  await page.waitForTimeout(500);
  st = await page.evaluate(() => window.__ln());
  ok(st.pending.length === 5 && st.pending.some((n) => /Safeguarding adults/.test(n.body)), 'adding a course schedules its reminders');

  // Tapping a reminder from another page opens the record.
  await page.goto(`${BASE}/my-kit/`);
  ok(await page.locator('[data-app-reminders]').first().isVisible(), 'My Kit shows the reminder controls too');
  await page.evaluate(() => window.__lnListeners.localNotificationActionPerformed({ notification: { extra: { url: '/tools/my-training-record/' } } }));
  await page.waitForURL(/my-training-record/, { timeout: 5000 }).catch(() => {});
  ok(/my-training-record/.test(page.url()), 'tapping a reminder opens the training record');

  await page.click('[data-rem-off]');
  await page.waitForTimeout(400);
  ok((await page.evaluate(() => window.__ln().pending.length)) === 0, 'turning reminders off cancels them all');
  ok(errors.length === 0, `no script errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

console.log('Shift reminders (Shift Rota)');
{
  const ctx = await browser.newContext({ locale: 'en-GB', timezoneId: 'Europe/London' });
  await ctx.addInitScript(mock, true);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept()); // "fill your rota automatically?"
  await page.goto(RECORD);
  await page.evaluate((s) => { localStorage.setItem('sck_my_training_v1', JSON.stringify(s)); }, SEED);
  await page.reload();
  await page.click('[data-rem-on]');
  await page.waitForFunction(() => window.__ln().pending.length === 4, null, { timeout: 5000 }).catch(() => {});

  await page.goto(`${BASE}/tools/shift-rota/`);
  ok(await page.locator('#ro-app').isVisible() && await page.locator('#ro-web').isHidden(), 'the rota shows phone reminder controls, not browser ones');
  await page.click('[data-preset="four"]');
  await page.click('#ro-pat-save');
  await page.click('#ro-app-btn');
  await page.waitForFunction(() => window.__ln().pending.some((n) => n.extra.url === '/tools/shift-rota/'), null, { timeout: 5000 }).catch(() => {});
  let st = await page.evaluate(() => window.__ln());
  const shifts = st.pending.filter((n) => n.extra.url === '/tools/shift-rota/');
  ok(shifts.length > 0 && st.pending.length === shifts.length + 4, `shift reminders sit alongside the training ones (${shifts.length} + ${st.pending.length - shifts.length})`);
  ok(st.pending.length <= 60, 'within the iOS limit');
  const rota = await page.evaluate(() => JSON.parse(localStorage.getItem('sck_rota_v1')));
  const first = rota.shifts.find((s) => new Date(`${s.date}T${s.start}:00`).getTime() - 3600000 > Date.now());
  ok(shifts.some((n) => new Date(n.at).getTime() === new Date(`${first.date}T${first.start}:00`).getTime() - 3600000), 'a reminder 1 hour before the next shift');

  await page.click('#ro-app-btn');
  await page.waitForTimeout(500);
  st = await page.evaluate(() => window.__ln());
  ok(st.pending.length === 4 && st.pending.every((n) => n.extra.url === '/tools/my-training-record/'), 'turning shift reminders off keeps the training reminders');
  ok(errors.length === 0, `no script errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

console.log('Permission refused');
{
  const ctx = await browser.newContext();
  await ctx.addInitScript(mock, false);
  const page = await ctx.newPage();
  await page.goto(RECORD);
  await page.click('[data-rem-on]');
  await page.waitForTimeout(400);
  ok(/turned off for SocialCareKit/.test(await page.textContent('[data-rem-msg]')), "explains how to allow notifications in the phone's Settings");
  ok((await page.evaluate(() => window.__ln().pending.length)) === 0, 'nothing is scheduled');
  await ctx.close();
}

await browser.close();
console.log(failures ? `${failures} check(s) failed` : 'All checks passed');
process.exit(failures ? 1 : 0);
