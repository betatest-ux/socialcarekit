#!/usr/bin/env node
// Builds www/offline.html: the screen the app shows when socialcarekit.com
// can't be reached. It captures every tool from the tools index of a running
// copy of the site, inlining CSS and JS so each tool works with no network.
//
//   node scripts/build-offline.mjs                    # from https://socialcarekit.com
//   node scripts/build-offline.mjs http://localhost:8080   # from the Docker test site
//
// Run it before every app release (npm run build does), so the offline pay
// rates match the site's admin panel.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const source = (process.argv[2] || 'https://socialcarekit.com').replace(/\/+$/, '');
const LIVE = 'https://socialcarekit.com';

async function get(path) {
  const res = await fetch(source + path, { headers: { 'User-Agent': 'SocialCareKitApp-build/1.0' } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  // Pages link scripts and styles with ?v=<fingerprint>; the offline screen stores them inline, so drop it.
  return (await res.text()).replace(/(\/assets\/[^"?#]+\.(?:js|css))\?v=[0-9a-f]+/g, '$1');
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const strip = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

// ---- Tool list from /tools/ ---------------------------------------------------
const index = await get('/tools/');
const cards = [...index.matchAll(/<a class="card-wrap" href="(\/tools\/[^"]+\/)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
  path: m[1],
  icon: (m[2].match(/<div class="card-icon">([\s\S]*?)<\/div>/) || [, ''])[1].trim(),
  title: strip((m[2].match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [, ''])[1]),
  summary: strip((m[2].match(/<p>([\s\S]*?)<\/p>/) || [, ''])[1]),
}));
if (!cards.length) throw new Error('No tools found on /tools/ — has the page markup changed?');

const assetCache = new Map();
const asset = async (p) => {
  if (!assetCache.has(p)) assetCache.set(p, await get(p));
  return assetCache.get(p);
};
// The stylesheet the site uses (Modern, or Classic if the editor switched back) and the theme colours from the page head.
const sheet = (index.match(/<link rel="stylesheet" href="(\/assets\/css\/[^"]+\.css)"/) || [, '/assets/css/site.css'])[1];
const themeStyle = ((index.match(/<style id="sck-theme">([\s\S]*?)<\/style>/) || [, ''])[1])
  .replace(/@font-face\{[^}]*\}/g, ''); // fonts are not stored in the offline screen: the device font is used
const css = (await asset(sheet)) + themeStyle.replace(/@media \(prefers-reduced-motion:no-preference\)\{@view-transition\{navigation:auto\}\}/, '');
const safeScript = (js) => js.replace(/<\/script/gi, '<\\/script');

// Inside the offline screen the page has no site header, and links to other
// pages need the network, so they open the live site in the main view.
const offlineCss = `
  body { padding-bottom: env(safe-area-inset-bottom); }
  .breadcrumbs, .tool-share, [data-online-only] { display: none !important; }
`;

// Tools that keep a personal record are left out: this screen has its own storage, separate from
// the site's, so a record typed here would not appear in the app once it is back online. In the app
// they work offline anyway, through the site's service worker, once the app has been opened online.
const RECORD_TOOLS = ['/tools/my-training-record/', '/tools/cpd-log/', '/tools/training-matrix/', '/tools/shift-rota/'];

// CSS and scripts shared by every tool are stored once and put back when a tool opens (<!--S0--> etc.).
const shared = [];
const share = (chunk) => {
  let i = shared.indexOf(chunk);
  if (i === -1) { shared.push(chunk); i = shared.length - 1; }
  return `<!--S${i}-->`;
};

const tools = [];
for (const card of cards) {
  if (RECORD_TOOLS.includes(card.path)) { console.log(`  – ${card.title} (record tool: not in the offline screen)`); continue; }
  const page = await get(card.path);
  const bodyClass = (page.match(/<body class="([^"]*)"/) || [, ''])[1];
  let main = (page.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [, ''])[1];
  if (!main) throw new Error(`${card.path}: no <main> found`);

  // Inline scripts that set data for the tool (e.g. window.SCK_NMW_RATES).
  const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  // External scripts: the tool's own JS, then the shared site + app bridge.
  const srcs = [...page.matchAll(/<script src="(\/assets\/js\/[^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
  // saved.js must run before the tool scripts (they read window.SCKSaved).
  if (!srcs.includes('/assets/js/saved.js')) srcs.unshift('/assets/js/saved.js');
  for (const s of ['/assets/js/site.js', '/assets/js/app-bridge.js']) if (!srcs.includes(s)) srcs.push(s);
  const scripts = [];
  for (const s of srcs) {
    try { scripts.push(await asset(s)); }
    catch (e) { if (s.endsWith('app-bridge.js') || s.endsWith('saved.js')) scripts.push(await readFile(join(root, '..', 'public', s), 'utf8')); else throw e; }
  }

  main = main
    .replace(/href="\/(?!\/)/g, `target="_top" href="${LIVE}/`)
    .replace(/<form\b[^>]*action="\/[^"]*"[\s\S]*?<\/form>/g, ''); // forms need the server

  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width, initial-scale=1">`
    + `<title>${card.title.replace(/</g, '&lt;')}</title>`
    + share(`<style>${css}</style><style>${offlineCss}</style>`) + `</head>`
    + `<body class="${bodyClass}"><main id="main">${main}</main>`
    + inline.map((js) => `<script>${safeScript(js)}</script>`).join('')
    + scripts.map((js) => share(`<script>${safeScript(js)}</script>`)).join('')
    + `</body></html>`;

  tools.push({ path: card.path, title: card.title, summary: card.summary, icon: card.icon, html });
  console.log(`  ✓ ${card.title} (${Math.round(html.length / 1024)} KB)`);
}

const builtAt = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const bundle = JSON.stringify({ builtAt, source: source === LIVE ? LIVE : 'local build', shared, tools })
  .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const template = await readFile(join(root, 'src', 'offline.template.html'), 'utf8');
const out = template.replace(/\/\*__BUNDLE__\*\/[\s\S]*?\/\*__END__\*\//, () => bundle);
await mkdir(join(root, 'www'), { recursive: true });
await writeFile(join(root, 'www', 'offline.html'), out);
console.log(`Wrote www/offline.html: ${tools.length} tools, ${Math.round(out.length / 1024)} KB, from ${source}`);
