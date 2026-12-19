/**
 * Checks every primary source the tools rely on (src/data/tool-reviews.json) still opens.
 * Needs the internet, so it runs monthly in CI (.github/workflows/site.yml) and on demand:
 *   npm run test:sources
 * A failure means a gov.uk or legislation page has moved: find the new page, re-check the
 * tool against it and update the register.
 */
import fs from 'node:fs';
const reviews = JSON.parse(fs.readFileSync(new URL('../src/data/tool-reviews.json', import.meta.url), 'utf8'));
const urls = new Map();
for (const r of reviews.tools) {
  const slug = r.slug;
  for (const s of r.sources || []) urls.set(s.url, [...(urls.get(s.url) || []), slug]);
}
let bad = 0;
for (const [url, tools] of urls) {
  let status = 0;
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; link-check)' }, signal: AbortSignal.timeout(20000) });
    status = res.status;
  } catch (e) { status = e.name; }
  const good = status === 200;
  if (!good) bad++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${status} ${url} (${tools.join(', ')})`);
}
console.log(`${urls.size - bad} of ${urls.size} sources open`);
process.exit(bad ? 1 : 0);
