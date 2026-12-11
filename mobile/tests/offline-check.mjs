// Checks www/offline.html in a real browser with ALL network blocked:
//  1. every bundled tool opens and runs without errors;
//  2. the sleep-in checker calculates a result offline;
//  3. inside the app (mocked native layer), files a tool makes go to the share
//     sheet and window.print() goes to the native print plugin.
// Run: npm test   (needs Playwright; preinstalled in the cloud dev container)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/usr/lib/node_modules/playwright']) {
  try { playwright = require(p); break; } catch { /* try next */ }
}
if (!playwright) { console.error('Playwright not found: npm i -D playwright'); process.exit(1); }

const file = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'www', 'offline.html');
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`); if (!cond) failures++; };

const browser = await playwright.chromium.launch();

async function openPage(withNative) {
  const ctx = await browser.newContext({ offline: true });
  await ctx.route(/^https?:/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (withNative) {
    await page.addInitScript(() => {
      if (window !== window.top) return; // the app injects Capacitor into the top page only
      window.__calls = [];
      const rec = (name) => (args) => { window.__calls.push([name, args]); return Promise.resolve({ uri: 'file:///cache/x' }); };
      window.Capacitor = {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        Plugins: {
          Filesystem: { writeFile: rec('Filesystem.writeFile') },
          Share: { share: rec('Share.share') },
          Browser: { open: rec('Browser.open') },
          SCKPrint: { print: rec('SCKPrint.print') },
        },
      };
    });
  }
  await page.goto(file);
  return { ctx, page, errors };
}

console.log('Offline screen');
{
  const { ctx, page, errors } = await openPage(false);
  const tools = await page.locator('.tool').count();
  ok(tools >= 8, `lists ${tools} tools`);
  for (let i = 0; i < tools; i++) {
    const title = await page.locator('.tool strong').nth(i).textContent();
    await page.locator('.tool').nth(i).click();
    const frame = page.frameLocator('#frame');
    await frame.locator('main').waitFor();
    const text = (await frame.locator('main').innerText()).trim();
    ok(text.length > 100, `${title} opens (${text.length} chars)`);
    await page.locator('#back').click();
    await page.locator('#viewer:not(.open)').waitFor({ state: 'attached' });
  }
  // Functional check: sleep-in pay calculation offline.
  await page.locator('.tool', { hasText: 'Sleep-in' }).click();
  const f = page.frameLocator('#frame');
  await f.locator('#si-rate').fill('12.21');
  await f.locator('#si-hours').fill('37.5');
  await f.locator('#si-shifts').fill('2');
  await f.locator('#si-flat').fill('50');
  await f.locator('#sleepin-form [type=submit]').first().click();
  const result = (await f.locator('#si-result').innerText()).trim();
  ok(result.length > 20, `sleep-in checker calculates offline: "${result.slice(0, 60).replace(/\s+/g, ' ')}…"`);
  ok(errors.length === 0, `no script errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

console.log('Native bridge (mocked app)');
{
  const { ctx, page, errors } = await openPage(true);
  // The record tools that export CSV files aren't in the offline screen, so make a file the same
  // way they do (a Blob in a download link) inside an offline tool and check where it goes.
  await page.locator('.tool', { hasText: 'Fluid Balance' }).click();
  await page.frameLocator('#frame').locator('main').waitFor();
  const frame = page.frames().find((fr) => fr !== page.mainFrame());
  await frame.evaluate(() => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['a,b\r\n1,2'], { type: 'text/csv' }));
    a.download = 'export-test.csv';
    document.body.appendChild(a); a.click(); URL.revokeObjectURL(a.href);
  });
  await page.waitForFunction(() => window.__calls.some((c) => c[0] === 'Share.share'), null, { timeout: 5000 }).catch(() => {});
  const calls = await page.evaluate(() => window.__calls);
  const write = calls.find((c) => c[0] === 'Filesystem.writeFile');
  ok(write && write[1].path === 'export-test.csv' && write[1].directory === 'CACHE', 'a file made by a tool is written to the app cache');
  ok(calls.some((c) => c[0] === 'Share.share'), 'the file opens the share sheet');

  await page.locator('#back').click();
  await page.locator('.tool', { hasText: 'Body Map' }).click();
  await page.frameLocator('#frame').locator('#bm-print').click();
  const calls2 = await page.evaluate(() => window.__calls);
  ok(calls2.some((c) => c[0] === 'SCKPrint.print'), 'body map Print uses native printing');
  ok(errors.length === 0, `no script errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

await browser.close();
console.log(failures ? `${failures} check(s) failed` : 'All checks passed');
process.exit(failures ? 1 : 0);
