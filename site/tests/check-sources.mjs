/**
 * Checks every primary source the site cites still opens:
 *   - the tools' sources (src/data/tool-reviews.json)
 *   - the legislation and guidance that guides link to (src/data/source-links.json)
 *   - the sources on the legal updates page (src/data/legal-updates.json)
 * Needs the internet, so it runs monthly in CI (.github/workflows/site.yml) and on demand:
 *   npm run test:sources
 * A failure means a gov.uk or legislation page has moved: find the new page, re-check the
 * content against it and update the data file. legislation.gov.uk is often slow, so a server
 * error or timeout is tried again before it counts as a failure.
 */
import fs from 'node:fs';
const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const urls = new Map();
const add = (url, where) => urls.set(url, [...(urls.get(url) || []), where]);
for (const r of read('tool-reviews.json').tools) for (const s of r.sources || []) add(s.url, `tool ${r.slug}`);
for (const l of read('source-links.json').links) add(l.url, `source "${l.name}"`);
for (const u of read('legal-updates.json').updates) for (const s of u.sources || []) add(s.url, `update ${u.date}`);

async function status(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; link-check)' }, signal: AbortSignal.timeout(45000) });
      if (res.status < 500 || attempt === 3) return res.status;
    } catch (e) { if (attempt === 3) return e.name; }
    await new Promise((r) => setTimeout(r, 5000 * attempt));
  }
}

const list = [...urls.entries()];
const results = new Array(list.length);
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < list.length) { const i = next++; results[i] = await status(list[i][0]); }
}));
let bad = 0;
list.forEach(([url, where], i) => {
  const good = results[i] === 200;
  if (!good) bad++;
  if (!good || process.env.VERBOSE) console.log(`${good ? 'ok  ' : 'FAIL'} ${results[i]} ${url} (${[...new Set(where)].join(', ')})`);
});
console.log(`${list.length - bad} of ${list.length} sources open`);
process.exit(bad ? 1 : 0);
