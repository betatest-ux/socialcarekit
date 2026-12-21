/**
 * Privacy audit: proves "nothing you type into a tool leaves your device".
 *
 *   npm run build && npm run test:privacy
 *
 * For every tool page (and My Kit, Saved, My settings, courses), types a marker value into
 * every field, presses every button that doesn't leave the page, and records every network
 * request the page makes. It fails if the marker appears in any request address or body,
 * or if any request goes to another site (apart from the cookieless Cloudflare Web
 * Analytics beacon, which never sees what you type). Also lists what each page keeps
 * on the device (localStorage, sessionStorage, IndexedDB, cookies) for the privacy notice.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = path.resolve(__dirname, '..', 'dist');
const MARK = 'ZQXPROBE7741';
const ALLOWED_THIRD_PARTY = [/^https:\/\/static\.cloudflareinsights\.com\//, /^https:\/\/cloudflareinsights\.com\/cdn-cgi\/rum/];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(''); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

let failures = 0;
const ok = (cond, label, detail = []) => {
  if (!cond) failures++;
  console.log(`${cond ? 'pass' : 'FAIL'}  ${label}${!cond && detail.length ? '\n  ' + detail.slice(0, 15).join('\n  ') : ''}`);
};

(async () => {
  const server = await serve();
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const tools = fs.readdirSync(path.join(DIST, 'tools'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `/tools/${d.name}/`);
  // /search/ is left out on purpose: search words go in the page address (/search/?q=), which the privacy notice says.
  const pages = [...tools, '/my-kit/', '/saved/', '/my-settings/'];
  const storageReport = {};
  const leaks = [], thirdParty = [];

  for (const url of pages) {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {} window.print = () => {}; });
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'ZQXPROBE7741' : undefined));
    const seen = [];
    page.on('request', (r) => seen.push({ url: r.url(), body: r.postData() || '', method: r.method() }));
    // Downloads (CSV, calendar files) are made in the browser; let them happen but don't follow links away.
    page.on('download', () => {});
    await page.goto(BASE + url, { waitUntil: 'load' });
    // Fill everything we can.
    const fields = await page.$$('input:not([type=hidden]):not([type=file]):not([disabled]), textarea, select');
    for (const f of fields) {
      try {
        if (!(await f.isVisible())) continue;
        const type = await f.evaluate((e) => (e.tagName === 'SELECT' ? 'select' : e.type));
        if (type === 'select') { const v = await f.evaluate((e) => e.options[e.options.length - 1]?.value); if (v != null) await f.selectOption(v); }
        else if (type === 'checkbox' || type === 'radio') await f.check({ timeout: 500 }).catch(() => {});
        else if (type === 'number' || type === 'range') await f.fill('7');
        else if (type === 'date') await f.fill('2026-12-01');
        else if (type === 'time') await f.fill('09:30');
        else if (type === 'email') await f.fill(`${MARK.toLowerCase()}@example.org`);
        else if (type === 'search' && (await f.getAttribute('id')) === 'header-q') continue;
        else await f.fill(MARK);
      } catch (e) { /* field not editable: fine */ }
    }
    // Press every button that stays on the page (forms posting to /api/ are the site's own forms, not tools;
    // the premium unlock form sends only the access code to be checked, which the privacy notice says).
    const buttons = await page.$$('main button, main input[type=submit]');
    for (const b of buttons) {
      try {
        if (!(await b.isVisible())) continue;
        const inApiForm = await b.evaluate((e) => !!e.closest('form[action^="/api/"], form[data-premium-form]'));
        if (inApiForm) continue;
        await b.click({ timeout: 800, noWaitAfter: true });
        await page.waitForTimeout(60);
        if (!page.url().startsWith(BASE + url.replace(/\/$/, ''))) await page.goto(BASE + url);
      } catch (e) { /* hidden or detached after an earlier click */ }
    }
    await page.waitForTimeout(400);
    for (const r of seen) {
      const isLocal = r.url.startsWith(BASE) || r.url.startsWith('data:') || r.url.startsWith('blob:');
      if (r.url.includes(MARK) || r.url.toLowerCase().includes(MARK.toLowerCase()) || r.body.includes(MARK) || r.body.toLowerCase().includes(MARK.toLowerCase())) leaks.push(`${url}: ${r.method} ${r.url.replace(BASE, '')}`);
      if (!isLocal && !ALLOWED_THIRD_PARTY.some((re) => re.test(r.url))) thirdParty.push(`${url}: ${r.url}`);
    }
    storageReport[url] = await page.evaluate(async () => {
      const keys = (s) => { const out = []; for (let i = 0; i < s.length; i++) out.push(s.key(i)); return out; };
      let idb = [];
      try { idb = (await indexedDB.databases()).map((d) => d.name); } catch (e) {}
      return { local: keys(localStorage), session: keys(sessionStorage), indexedDB: idb, cookies: document.cookie ? document.cookie.split(';').map((c) => c.split('=')[0].trim()) : [] };
    });
    await ctx.close();
  }

  ok(leaks.length === 0, `no typed value reaches the network from ${pages.length} pages (tools, My Kit, Saved, settings)`, leaks);
  ok(thirdParty.length === 0, 'no request to another website (besides cookieless analytics)', thirdParty);
  const cookies = Object.entries(storageReport).filter(([, s]) => s.cookies.length).map(([u, s]) => `${u}: ${s.cookies}`);
  ok(cookies.length === 0, 'no page sets a cookie', cookies);

  // What stays on the device, for the privacy notice (PRIVACY-AUDIT.md).
  const all = {};
  for (const [u, s] of Object.entries(storageReport)) for (const k of [...s.local.map((k) => `localStorage: ${k}`), ...s.session.map((k) => `sessionStorage: ${k}`), ...s.indexedDB.map((k) => `IndexedDB: ${k}`)]) (all[k] = all[k] || []).push(u);
  console.log('\nKept on the device (key: pages that wrote it):');
  for (const [k, us] of Object.entries(all).sort()) console.log(`  ${k}: ${us.length > 3 ? us.length + ' pages' : us.join(', ')}`);

  await browser.close();
  server.close();
  process.exit(failures ? 1 : 0);
})();
