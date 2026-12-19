/**
 * Lab performance check: Largest Contentful Paint, layout shift and page weight for key page
 * types on a throttled mid-range phone (4× CPU slowdown, ~4G: 1.6 Mbps down, 150 ms latency).
 *   npm run build && node tests/perf.cjs
 * Budgets: LCP under 2.5 s, CLS under 0.1, under 350 KB transferred on first load.
 * Real-user figures (Core Web Vitals) come from Search Console once the site has traffic.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { chromium, devices } = require('playwright');
const DIST = path.resolve(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const PAGES = ['/', '/tools/sleep-in-pay-checker/', '/templates/daily-log-template/', '/premium/', '/tools/picture-cards/'];
const BUDGET = { lcp: 2500, cls: 0.1, kb: 350 };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(''); }
  const type = TYPES[path.extname(f)] || 'application/octet-stream';
  const body = fs.readFileSync(f);
  // Cloudflare compresses text; do the same so sizes are realistic.
  if (/text|javascript|json|svg|manifest/.test(type)) { res.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'br' }); return res.end(zlib.brotliCompressSync(body)); }
  res.writeHead(200, { 'Content-Type': type }); res.end(body);
});

server.listen(0, '127.0.0.1', async () => {
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  let fails = 0;
  for (const u of PAGES) {
    const ctx = await browser.newContext({ ...devices['Moto G4'] });
    await ctx.addInitScript(() => {
      try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {}
      window.__lcp = 0; window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let bytes = 0;
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    await page.goto(BASE + u, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const { lcp, cls } = await page.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls }));
    const kb = Math.round(bytes / 1024);
    const ok = lcp < BUDGET.lcp && cls < BUDGET.cls && kb < BUDGET.kb;
    if (!ok) fails++;
    console.log(`${ok ? 'pass' : 'FAIL'}  ${u.padEnd(34)} LCP ${(lcp / 1000).toFixed(2)} s   CLS ${cls.toFixed(3)}   ${kb} KB`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
