/**
 * Search-engine checks on the built site (dist/). No browser or server needed.
 *
 *   npm run build && npm run test:seo
 *
 * Covers what the brief's Phase 2 asks for and a person can't eyeball across 150 pages:
 * unique titles and descriptions, a share image per page, valid structured data (and FAQ
 * markup only where the questions are visible), the main copy in the HTML rather than added
 * by script, plain-link listings, and tools linked to and from their guides and templates.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE = 'https://socialcarekit.com';

let failures = 0, passes = 0, warnings = 0;
const ok = (cond, label, detail = []) => {
  if (cond) passes++; else failures++;
  if (!cond || process.env.VERBOSE) console.log(`${cond ? 'pass' : 'FAIL'}  ${label}${!cond && detail.length ? '\n  ' + detail.slice(0, 25).join('\n  ') + (detail.length > 25 ? `\n  …and ${detail.length - 25} more` : '') : ''}`);
};
const warn = (cond, label, detail = []) => {
  if (cond) return;
  warnings++;
  console.log(`warn  ${label}${detail.length ? '\n  ' + detail.slice(0, 25).join('\n  ') : ''}`);
};

if (!fs.existsSync(path.join(DIST, 'sitemap-0.xml'))) { console.error('Build the site first: npm run build'); process.exit(2); }

const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const fileFor = (u) => path.join(DIST, u, u.endsWith('/') ? 'index.html' : '');
const meta = (html, re) => decode((html.match(re) || [])[1] || '');
/** Visible text: no scripts, styles, templates or tags. */
const visible = (html) => decode(html.replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const norm = (s) => decode(String(s)).replace(/<[^>]+>/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();

const urls = [...fs.readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ''));
const pages = urls.map((u) => {
  const html = fs.readFileSync(fileFor(u), 'utf8');
  return {
    url: u,
    html,
    title: meta(html, /<title>([^<]*)<\/title>/),
    description: meta(html, /<meta name="description" content="([^"]*)"/),
    robots: meta(html, /<meta name="robots" content="([^"]*)"/),
    ogImage: meta(html, /<meta property="og:image" content="([^"]*)"/),
    ld: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return { '@type': 'INVALID JSON' }; } }),
  };
});
ok(pages.length > 100, `sitemap lists ${pages.length} pages`);

// ---- 1. Indexing ------------------------------------------------------------------------
ok(pages.every((p) => !/noindex/.test(p.robots)), 'no page in the sitemap is marked noindex', pages.filter((p) => /noindex/.test(p.robots)).map((p) => p.url));

// ---- 2. Titles and descriptions ------------------------------------------------------------
{
  const dupes = (key) => {
    const seen = new Map();
    for (const p of pages) seen.set(p[key], [...(seen.get(p[key]) || []), p.url]);
    return [...seen.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => `"${k}": ${v.join(', ')}`);
  };
  ok(dupes('title').length === 0, 'every page title is unique', dupes('title'));
  ok(dupes('description').length === 0, 'every meta description is unique', dupes('description'));
  const noDesc = pages.filter((p) => p.description.length < 70).map((p) => `${p.url} (${p.description.length})`);
  ok(noDesc.length === 0, 'every page has a meta description of at least 70 characters', noDesc);
  const long = pages.filter((p) => p.description.length > 165).map((p) => `${p.url} (${p.description.length})`);
  warn(long.length === 0, 'meta descriptions over 165 characters (search engines cut them short)', long);
  const longT = pages.filter((p) => p.title.length > 65).map((p) => `${p.url} (${p.title.length}): ${p.title}`);
  warn(longT.length === 0, 'titles over 65 characters (search engines cut them short)', longT);
  // Tool titles lead with the words people search for.
  const toolWords = /calculator|checker|chart|template|tracker|log|record|timer|cards|decoder|assessor|rota|matrix|map/i;
  const vague = pages.filter((p) => /^\/tools\/[^/]+\/$/.test(p.url) && !toolWords.test(p.title.replace(/ — SocialCareKit$/, ''))).map((p) => `${p.url}: ${p.title}`);
  ok(vague.length === 0, 'every tool title names what it is (calculator, checker, chart, template…)', vague);
}

// ---- 3. Share images ------------------------------------------------------------------
{
  const bad = pages.filter((p) => !p.ogImage.startsWith(SITE + '/og/') || !fs.existsSync(path.join(DIST, p.ogImage.replace(SITE, '')))).map((p) => `${p.url}: ${p.ogImage}`);
  ok(bad.length === 0, 'every indexable page has its own share image, and the file exists', bad);
  const png = pages.map((p) => p.ogImage.replace(SITE, '')).filter((f) => fs.existsSync(path.join(DIST, f)))
    .filter((f) => { const b = fs.readFileSync(path.join(DIST, f)); return b.readUInt32BE(16) !== 1200 || b.readUInt32BE(20) !== 630; });
  ok(png.length === 0, 'share images are 1200×630', png);
  ok(pages.every((p) => /<meta name="twitter:card" content="summary_large_image">/.test(p.html)), 'every page has a large Twitter/X card');
}

// ---- 4. Structured data -------------------------------------------------------------------
{
  const problems = [];
  const need = (p, o, keys) => { for (const k of keys) if (o[k] === undefined || o[k] === '' || o[k] === null || (Array.isArray(o[k]) && !o[k].length)) problems.push(`${p.url}: ${o['@type']} has no ${k}`); };
  const abs = (p, o, k, v) => { if (v !== undefined && !/^https:\/\//.test(String(v))) problems.push(`${p.url}: ${o['@type']}.${k} is not an absolute URL (${v})`); };
  const types = new Map();
  for (const p of pages) {
    const text = norm(visible(p.html));
    for (const o of p.ld) {
      const t = o['@type'];
      types.set(t, (types.get(t) || 0) + 1);
      if (o['@context'] !== 'https://schema.org') problems.push(`${p.url}: ${t} has no schema.org context`);
      switch (t) {
        case 'INVALID JSON': problems.push(`${p.url}: structured data is not valid JSON`); break;
        case 'BreadcrumbList':
          o.itemListElement.forEach((li, i) => {
            if (li.position !== i + 1) problems.push(`${p.url}: breadcrumb positions out of order`);
            if (i < o.itemListElement.length - 1 && !li.item) problems.push(`${p.url}: breadcrumb "${li.name}" has no link`);
            if (li.item === null) problems.push(`${p.url}: breadcrumb item is null`);
            abs(p, o, 'item', li.item);
          });
          break;
        case 'Article':
          need(p, o, ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image', 'description']);
          if (o.headline && o.headline.length > 110) problems.push(`${p.url}: Article headline over 110 characters`);
          abs(p, o, 'image', o.image);
          if (o.image && !fs.existsSync(path.join(DIST, String(o.image).replace(SITE, '')))) problems.push(`${p.url}: Article image missing`);
          if (o.dateModified && o.datePublished && o.dateModified < o.datePublished) problems.push(`${p.url}: modified before published`);
          break;
        case 'FAQPage':
          for (const q of o.mainEntity || []) {
            if (!text.includes(norm(q.name))) problems.push(`${p.url}: FAQ question not visible on the page: "${q.name}"`);
            if (!text.includes(norm(q.acceptedAnswer?.text).slice(0, 80))) problems.push(`${p.url}: FAQ answer not visible on the page: "${q.name}"`);
          }
          if (!(o.mainEntity || []).length) problems.push(`${p.url}: FAQPage with no questions`);
          break;
        case 'Course':
          need(p, o, ['name', 'description', 'provider', 'offers', 'hasCourseInstance']);
          break;
        case 'Product':
          need(p, o, ['name', 'description', 'image', 'offers', 'brand']);
          for (const off of o.offers || []) { if (!(Number(off.price) > 0) || off.priceCurrency !== 'GBP') problems.push(`${p.url}: Offer "${off.name}" has no GBP price`); }
          break;
        case 'WebApplication':
          need(p, o, ['name', 'description', 'url', 'applicationCategory', 'offers']);
          abs(p, o, 'url', o.url);
          break;
        case 'DigitalDocument':
          need(p, o, ['name', 'description', 'url', 'encodingFormat']);
          break;
        case 'Organization':
          need(p, o, ['name', 'url', 'logo']);
          break;
        case 'WebSite':
          need(p, o, ['name', 'url']);
          if (o.potentialAction && !/\{search_term_string\}/.test(o.potentialAction.target)) problems.push(`${p.url}: search action has no {search_term_string}`);
          break;
        case 'CollectionPage': case 'WebPage': case 'ItemList': case 'AboutPage': case 'Person':
          need(p, o, ['name']);
          break;
        default:
          problems.push(`${p.url}: unexpected structured data type ${t}`);
      }
    }
  }
  ok(problems.length === 0, 'structured data is valid and complete (Article, Course, Product, FAQ, breadcrumbs…)', problems);
  const needType = (re, type) => pages.filter((p) => re.test(p.url) && !p.ld.some((o) => o['@type'] === type)).map((p) => p.url);
  ok(needType(/^\/(guides|rights)\/[^/]+\/$/, 'Article').length === 0, 'every guide and rights page has Article markup', needType(/^\/(guides|rights)\/[^/]+\/$/, 'Article'));
  ok(needType(/^\/tools\/[^/]+\/$/, 'WebApplication').length === 0, 'every tool has WebApplication markup', needType(/^\/tools\/[^/]+\/$/, 'WebApplication'));
  ok(needType(/^\/courses\/[^/]+\/$/, 'Course').length === 0, 'every course has Course markup', needType(/^\/courses\/[^/]+\/$/, 'Course'));
  ok(needType(/^\/$/, 'WebSite').length === 0 && needType(/^\/$/, 'Organization').length === 0, 'home page has Organization and WebSite (with search) markup');
  const noCrumbs = pages.filter((p) => p.url !== '/' && !p.ld.some((o) => o['@type'] === 'BreadcrumbList')).map((p) => p.url);
  ok(noCrumbs.length === 0, 'every page except home has breadcrumbs', noCrumbs);
  if (process.env.VERBOSE) console.log('      types:', [...types.entries()].map(([k, v]) => `${k} ${v}`).join(', '));
}

// ---- 5. Copy is in the HTML, not added by script ----------------------------------------
{
  // Each tool page must carry its explanation and FAQs in the HTML as served, so search engines
  // (and people with scripts off) see them. A tool's own interface may be built by script.
  const thin = pages.filter((p) => /^\/tools\/[^/]+\/$/.test(p.url)).map((p) => {
    const main = (p.html.match(/<main[\s\S]*<\/main>/) || [p.html])[0];
    return { url: p.url, words: visible(main).split(' ').filter((w) => /[a-z]/i.test(w)).length, faq: /class="faq-item"|<details/.test(main) };
  }).filter((t) => t.words < 250 || !t.faq).map((t) => `${t.url}: ${t.words} words${t.faq ? '' : ', no FAQs'} in the served HTML`);
  ok(thin.length === 0, 'every tool page has its explanation and FAQs in the served HTML (250+ words)', thin);
}

// ---- 6. Listings are plain links, filters don't make new URLs ----------------------------
{
  const lists = { '/templates/': /^\/templates\/[^/]+\/$/, '/guides/': /^\/guides\/[^/]+\/$/, '/rights/': /^\/rights\/[^/]+\/$/, '/tools/': /^\/tools\/[^/]+\/$/, '/courses/': /^\/courses\/[^/]+\/$/ };
  const missing = [];
  for (const [list, re] of Object.entries(lists)) {
    const html = fs.readFileSync(fileFor(list), 'utf8');
    const hrefs = new Set([...html.matchAll(/<a\b[^>]*\bhref="([^"#?]+)"/g)].map((m) => m[1]));
    for (const u of urls.filter((u) => re.test(u))) if (!hrefs.has(u)) missing.push(`${list} has no plain link to ${u}`);
  }
  ok(missing.length === 0, 'every listing page links to all of its items with plain <a href> links', missing);
  const qLinks = pages.flatMap((p) => [...p.html.matchAll(/<a\b[^>]*\bhref="(\/(?:templates|guides|rights|tools)\/\?[^"]*)"/g)].map((m) => `${p.url} → ${m[1]}`));
  ok(qLinks.length === 0, 'no links to filtered listing URLs (which would be duplicates)', qLinks);
  const canon = pages.filter((p) => meta(p.html, /<link rel="canonical" href="([^"]*)"/) !== SITE + p.url).map((p) => p.url);
  ok(canon.length === 0, 'every page is its own canonical (so ?filter= views fold into it)', canon);
}

// ---- 7. Internal linking ---------------------------------------------------------------
{
  // src/data/related.json: for each tool, its guides, rights pages, templates and courses.
  // Every link must exist on the tool page and back again on each linked page.
  const rel = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/related.json'), 'utf8')).tools;
  const toolUrls = urls.filter((u) => /^\/tools\/[^/]+\/$/.test(u));
  const hrefsOf = (u) => new Set([...fs.readFileSync(fileFor(u), 'utf8').matchAll(/href="([^"#?]+)"/g)].map((m) => m[1]));
  const noEntry = toolUrls.filter((u) => !rel.some((r) => `/tools/${r.tool}/` === u));
  ok(noEntry.length === 0, 'every tool has an entry in src/data/related.json', noEntry);
  const sparse = rel.filter((r) => (r.guides?.length || 0) + (r.rights?.length || 0) + (r.templates?.length || 0) + (r.courses?.length || 0) === 0).map((r) => r.tool);
  ok(sparse.length === 0, 'every tool is linked to at least one guide, rights page, template or course', sparse);
  const forward = [], back = [], dead = [];
  for (const r of rel) {
    const toolUrl = `/tools/${r.tool}/`;
    if (!fs.existsSync(fileFor(toolUrl))) { dead.push(toolUrl); continue; }
    const fromTool = hrefsOf(toolUrl);
    const targets = [
      ...(r.guides || []).map((s) => `/guides/${s}/`), ...(r.rights || []).map((s) => `/rights/${s}/`),
      ...(r.templates || []).map((s) => `/templates/${s}/`), ...(r.courses || []).map((s) => `/courses/${s}/`),
    ];
    for (const t of targets) {
      if (!fs.existsSync(fileFor(t))) { dead.push(`${toolUrl} → ${t}`); continue; }
      if (!fromTool.has(t)) forward.push(`${toolUrl} does not link to ${t}`);
      if (!hrefsOf(t).has(toolUrl)) back.push(`${t} does not link back to ${toolUrl}`);
    }
  }
  ok(dead.length === 0, 'related.json names only pages that exist', dead);
  ok(forward.length === 0, 'each tool links to its related guides, rights pages, templates and courses', forward);
  ok(back.length === 0, 'each related page links back to the tool', back);
  // Topic hubs link out to at least six pages each.
  const hubs = urls.filter((u) => /^\/topics\/[^/]+\/$/.test(u)).filter((u) => [...hrefsOf(u)].filter((h) => /^\/(guides|rights|tools|templates|courses)\/[^/]+\/$/.test(h)).length < 6);
  ok(hubs.length === 0, 'every topic hub links to at least six guides, tools or templates', hubs);
  // No indexable page is an orphan: something other than the sitemap links to it.
  const linked = new Set(pages.flatMap((p) => [...hrefsOf(p.url)].filter((h) => h !== p.url)));
  const orphans = urls.filter((u) => u !== '/' && !linked.has(u));
  ok(orphans.length === 0, 'no orphan pages (every page is linked from another page)', orphans);
}

// ---- 8. Trust signals --------------------------------------------------------------------
{
  const arts = pages.filter((p) => /^\/(guides|rights)\/[^/]+\/$/.test(p.url));
  const noSrc = arts.filter((p) => !/<div class="legislation-list">[\s\S]*?<li><a href="https:\/\//.test(p.html)).map((p) => p.url);
  ok(noSrc.length === 0, 'every guide and rights page links to at least one official source', noSrc);
  for (const u of ['/editorial-policy/', '/updates/', '/about/']) ok(urls.includes(u), `${u} is published and in the sitemap`);
  const footer = fs.readFileSync(fileFor('/'), 'utf8');
  ok(footer.includes('href="/editorial-policy/"') && footer.includes('href="/updates/"'), 'the footer links to the editorial policy and legal updates');
}

// ---- 9. Drafts stay out of the live build ------------------------------------------------
{
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const leaked = walk(DIST).filter((f) => f.endsWith('.html') && fs.readFileSync(f, 'utf8').includes('draft-banner')).map((f) => '/' + path.relative(DIST, f));
  ok(leaked.length === 0, 'no draft page is in the live build', leaked);
  const draftRoutes = fs.existsSync(path.join(ROOT, 'src/drafts')) ? fs.readdirSync(path.join(ROOT, 'src/drafts')).filter((f) => f.endsWith('.astro')).map((f) => `/${f.slice(0, -6)}/`) : [];
  const built = draftRoutes.filter((u) => fs.existsSync(fileFor(u)));
  ok(built.length === 0, 'pages in src/drafts are not built without PREVIEW_DRAFTS', built);
}

console.log(`\n${passes} passed, ${failures} failed${warnings ? `, ${warnings} warnings` : ''}`);
process.exit(failures ? 1 : 0);
