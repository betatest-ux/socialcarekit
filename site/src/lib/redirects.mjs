/**
 * Redirects edited in the CMS (src/data/redirects.json), checked and turned into
 * _redirects lines at build time. Bad entries are skipped, not fatal, so one typo
 * in the editor can't stop the whole site publishing; /admin/report/ lists them.
 *
 * Plain JS (not TS) because astro.config.mjs imports it too.
 */
const RESERVED = ['/api/', '/admin/', '/assets/', '/files/', '/_astro/'];

/** @returns {{ok: {from:string,to:string,status:number}[], problems: {entry:object, reason:string}[]}} */
export function checkRedirects(entries) {
  const ok = [];
  const problems = [];
  const seen = new Set();
  for (const entry of Array.isArray(entries) ? entries : []) {
    const from = String(entry?.from ?? '').trim();
    const to = String(entry?.to ?? '').trim();
    const status = Number(entry?.status) === 302 ? 302 : 301;
    let reason = '';
    if (!from.startsWith('/') || from.startsWith('//')) reason = 'The old address must start with / (for example /old-page/).';
    else if (/[\s*:?#]/.test(from)) reason = 'The old address can’t contain spaces, *, :, ? or #.';
    else if (RESERVED.some((r) => from === r.slice(0, -1) || from.startsWith(r))) reason = `Addresses under ${RESERVED.join(', ')} can’t be redirected.`;
    else if (!(to.startsWith('/') && !to.startsWith('//')) && !/^https:\/\/[^\s]+$/.test(to)) reason = 'The new address must start with / or https://.';
    else if (/\s/.test(to)) reason = 'The new address can’t contain spaces.';
    else if (from === to) reason = 'The old and new addresses are the same.';
    else if (from.length > 900 || to.length > 900) reason = 'Address too long.';
    const key = from.replace(/\/+$/, '') || '/';
    if (!reason && seen.has(key)) reason = 'This old address is listed twice; only the first one is used.';
    if (reason) { problems.push({ entry, reason }); continue; }
    seen.add(key);
    ok.push({ from, to, status });
  }
  return { ok, problems };
}

/** _redirects lines: each redirect matches with and without the trailing slash. */
export function redirectLines(ok) {
  const lines = [];
  for (const r of ok) {
    const bare = r.from.replace(/\/+$/, '') || '/';
    const variants = bare === '/' ? ['/'] : [bare, bare + '/'];
    for (const v of variants) lines.push(`${v} ${r.to} ${r.status}`);
  }
  return lines;
}
