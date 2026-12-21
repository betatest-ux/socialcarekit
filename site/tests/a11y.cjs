/**
 * Automated accessibility audit (axe-core, WCAG 2.0/2.1/2.2 A and AA rules) of the built site,
 * in light and dark mode, on a phone-sized and a desktop screen.
 *
 *   npm run build && npm run test:a11y          # key pages
 *   A11Y_ALL=1 npm run test:a11y                # every page in the sitemap
 *
 * Fails on any "critical" or "serious" violation. Automated tools find roughly a third of
 * WCAG problems: keyboard and screen-reader checks by a person are still needed (GO-LIVE-REPORT.md).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

// A11Y_DIST=dist-drafts A11Y_PAGES=/a/,/b/ checks draft pages from a preview build.
const DIST = path.resolve(__dirname, '..', process.env.A11Y_DIST || 'dist');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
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

const KEY_PAGES = ['/', '/tools/', '/tools/sleep-in-pay-checker/', '/tools/body-map/', '/tools/visual-timer/', '/tools/news2-calculator/',
  '/tools/fluid-balance-chart/', '/tools/training-matrix/', '/tools/notification-decision-tool/', '/tools/shift-rota/', '/tools/picture-cards/',
  '/templates/', '/templates/daily-log-template/', '/guides/', '/rights/', '/courses/', '/premium/', '/premium/terms/', '/contact/',
  '/my-kit/', '/my-settings/', '/privacy/', '/accessibility/', '/story-builder/', '/search/?q=sleep'];

(async () => {
  const server = await serve();
  const BASE = `http://127.0.0.1:${server.address().port}`;
  let pages = process.env.A11Y_PAGES ? process.env.A11Y_PAGES.split(',') : KEY_PAGES;
  if (process.env.A11Y_ALL) {
    const sm = fs.readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8');
    pages = [...sm.matchAll(/<loc>https:\/\/socialcarekit\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
  }
  pages = pages.filter((u) => fs.existsSync(path.join(DIST, u.split('?')[0], 'index.html')));
  const browser = await chromium.launch();
  const found = new Map(); // rule id → { impact, help, pages:Set, sample }
  const runs = [
    { name: 'phone, light', viewport: { width: 390, height: 844 }, scheme: 'light' },
    { name: 'desktop, dark', viewport: { width: 1280, height: 900 }, scheme: 'dark' },
  ];
  for (const run of runs) {
    const ctx = await browser.newContext({ viewport: run.viewport, colorScheme: run.scheme, reducedMotion: 'reduce' });
    await ctx.addInitScript((scheme) => { try { localStorage.setItem('sck_prefs_seen_v1', '1'); localStorage.setItem('sck_scheme_v1', scheme); } catch (e) {} }, run.scheme);
    const page = await ctx.newPage();
    for (const u of pages) {
      await page.goto(BASE + u, { waitUntil: 'load' });
      await page.waitForTimeout(150);
      await page.addScriptTag({ content: AXE });
      const res = await page.evaluate(async () => window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        resultTypes: ['violations'],
      }));
      for (const v of res.violations) {
        const e = found.get(v.id) || { impact: v.impact, help: v.help, pages: new Set(), sample: v.nodes[0]?.target?.join(' ') + ' — ' + (v.nodes[0]?.failureSummary || '').split('\n').slice(0, 2).join(' ') };
        e.pages.add(`${u} (${run.name})`);
        found.set(v.id, e);
      }
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
  const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
  const list = [...found.entries()].sort((a, b) => order[a[1].impact] - order[b[1].impact]);
  for (const [id, e] of list) {
    console.log(`${e.impact.toUpperCase().padEnd(9)} ${id}: ${e.help} — ${e.pages.size} page views`);
    console.log(`          e.g. ${[...e.pages].slice(0, 3).join(', ')}`);
    console.log(`          ${e.sample}`);
  }
  const blocking = list.filter(([, e]) => e.impact === 'critical' || e.impact === 'serious');
  console.log(`${pages.length} pages × ${runs.length} views: ${list.length} rule(s) with violations, ${blocking.length} critical or serious`);
  process.exit(blocking.length ? 1 : 0);
})();
