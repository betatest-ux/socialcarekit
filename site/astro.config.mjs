import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { checkRedirects, redirectLines } from './src/lib/redirects.mjs';
import { ogPng, kickerFor, footerFor } from './src/og/render.mjs';
import { premiumAccess, gateHtml } from './src/lib/premium-access.mjs';

// Pages that should not be in the sitemap (they are noindex too).
const NOINDEX = ['/premium/thank-you/', '/premium/unlock/', '/saved/', '/my-kit/', '/offline/', '/search/', '/admin/', '/404/', '/newsletter/', '/certificate/', '/verify/', '/course-answer-key', '/my-settings/'];

const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')); } catch { return null; } };
const frontmatter = (file) => {
  const m = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
};
const fmValue = (fm, key) => (fm.match(new RegExp(`^${key}:\\s*["']?([^"'\\n]+)`, 'm')) || [])[1]?.trim();

// Pages hidden from search engines by the editor: SEO settings "noindex" and custom pages.
const editorNoindex = new Set(
  (readJson('src/data/seo.json') || []).filter((e) => e && e.noindex && e.path).map((e) => {
    let p = String(e.path).trim();
    if (!p.startsWith('/')) p = '/' + p;
    return p.endsWith('/') ? p : p + '/';
  }),
);
const contentDir = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
for (const f of contentDir('src/content/pages').filter((f) => f.endsWith('.md'))) {
  if (fmValue(frontmatter(path.join('src/content/pages', f)), 'noindex') === 'true') editorNoindex.add(`/${f.slice(0, -3)}/`);
}

// "Last modified" dates for the sitemap, so search engines re-crawl what changed.
const lastmod = new Map();
for (const section of ['guides', 'rights', 'topics']) {
  for (const f of contentDir(`src/content/${section}`).filter((f) => f.endsWith('.md'))) {
    const fm = frontmatter(path.join(`src/content/${section}`, f));
    const d = fmValue(fm, 'updated') || fmValue(fm, 'published');
    if (d && !Number.isNaN(Date.parse(d))) lastmod.set(`/${section}/${f.slice(0, -3)}/`, new Date(d).toISOString());
  }
}
for (const f of contentDir('src/content/courses').filter((f) => f.endsWith('.md'))) {
  const d = fmValue(frontmatter(path.join('src/content/courses', f)), 'last_reviewed');
  if (d && !Number.isNaN(Date.parse(d))) lastmod.set(`/courses/${f.slice(0, -3)}/`, new Date(d).toISOString());
}
for (const f of contentDir('src/content/templates').filter((f) => f.endsWith('.json'))) {
  const t = readJson(path.join('src/content/templates', f));
  if (t?.last_reviewed && !Number.isNaN(Date.parse(t.last_reviewed))) lastmod.set(`/templates/${f.slice(0, -5)}/`, new Date(t.last_reviewed).toISOString());
}

// Tool pages: the date in the review register (src/data/tool-reviews.json).
for (const r of readJson('src/data/tool-reviews.json')?.tools || []) {
  if (r?.slug && r.reviewed && !Number.isNaN(Date.parse(r.reviewed))) lastmod.set(`/tools/${r.slug}/`, new Date(r.reviewed).toISOString());
}

/**
 * The sitemap integration writes sitemap-index.xml. Many tools and people look for /sitemap.xml,
 * so the same index is also published there (robots.txt lists both).
 */
/**
 * Share images: every page whose og:image points at /og/… (Base.astro sets that for indexable
 * pages) gets a 1200×630 PNG drawn from its title (src/og/render.mjs).
 */
function shareImages() {
  return {
    name: 'share-images',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
        const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
          .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        let n = 0;
        const t0 = Date.now();
        for (const f of walk(out).filter((f) => f.endsWith('.html'))) {
          const html = fs.readFileSync(f, 'utf8');
          const img = html.match(/<meta property="og:image" content="https:\/\/socialcarekit\.com(\/og\/[^"]+\.png)"/);
          if (!img) continue;
          const title = decode((html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || '');
          const rel = path.relative(out, path.dirname(f)).split(path.sep).join('/');
          const page = rel ? `/${rel}/` : '/';
          const target = path.join(out, img[1]);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, ogPng({ kicker: kickerFor(page), title: title.replace(/^SocialCareKit\s*[—|-]\s*/, ''), footer: footerFor(page) }));
          n++;
        }
        console.log(`[share-images] ${n} images in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      },
    },
  };
}

function sitemapAlias() {
  return {
    name: 'sitemap-alias',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const index = path.join(out, 'sitemap-index.xml');
        if (!fs.existsSync(index)) throw new Error('[sitemap-alias] sitemap-index.xml was not built');
        fs.copyFileSync(index, path.join(out, 'sitemap.xml'));
        console.log('[sitemap-alias] sitemap.xml written');
      },
    },
  };
}

// Sections of the old PHP admin panel (app/Controllers/Admin), all replaced by /admin/.
const OLD_ADMIN = ['2fa', 'acronyms', 'articles', 'audit', 'backup', 'documents', 'forgot', 'inbox', 'logout', 'logs',
  'newsletter', 'rates', 'redirects', 'reset', 'review-queue', 'robots', 'searches', 'seo-check', 'seo', 'site',
  'sitemap', 'templates', 'users'];

/**
 * Writes dist/_redirects after each build: the editor's redirects, then /download/<slug>/ sends people to the
 * template's file, so download links from the old site keep working.
 */
function templateDownloads() {
  return {
    name: 'template-downloads',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const src = path.resolve('src/content/templates');
        const lines = ['# Generated at build time. Do not edit: change Redirects in the editor (/admin/).'];
        // Editor redirects first: on Cloudflare the first matching line wins.
        const { ok, problems } = checkRedirects(JSON.parse(fs.readFileSync(path.resolve('src/data/redirects.json'), 'utf8')));
        for (const p of problems) console.warn(`[redirects] skipped ${JSON.stringify(p.entry)}: ${p.reason}`);
        lines.push(...redirectLines(ok));
        for (const name of fs.readdirSync(src).filter((f) => f.endsWith('.json')).sort()) {
          const t = JSON.parse(fs.readFileSync(path.join(src, name), 'utf8'));
          if (t.draft) continue;
          const slug = name.replace(/\.json$/, '');
          // Premium templates: the old download address goes to the template page, which has the unlock box.
          if (premiumAccess().templates.includes(slug)) { lines.push(`/download/${slug}/ /templates/${slug}/ 302`, `/download/${slug} /templates/${slug}/ 302`); continue; }
          const file = encodeURI(decodeURI(t.file));
          lines.push(`/download/${slug}/ ${file} 302`, `/download/${slug} ${file} 302`);
        }
        // Old PHP-only addresses.
        lines.push('/search/suggest/ /search/ 302', '/health/ /api/health 302');
        // The old PHP admin panel. Bookmarks and browser autocomplete still send people
        // there; send them to the new editor instead (/admin/login/ is a page of its own,
        // public/admin/login/index.html, which also clears the browser's saved copies).
        for (const old of OLD_ADMIN) {
          const to = ['review-queue', 'seo-check'].includes(old) ? '/admin/report/' : '/admin/';
          lines.push(`/admin/${old} ${to} 301`, `/admin/${old}/* ${to} 301`);
        }
        fs.writeFileSync(path.join(out, '_redirects'), lines.join('\n') + '\n');
      },
    },
  };
}

/**
 * Writes dist/sw.js from src/sw/sw.template.js after each build, with the list of files to store
 * for offline use and a version that changes whenever any of them changes (so phones pick up the
 * new service worker straight away).
 */
/**
 * Adds ?v=<content hash> to every /assets/*.js and /assets/*.css link in the built pages.
 * Phones, browsers and the app keep those files for a while (see public/_headers); the
 * fingerprint changes whenever a file changes, so a new page always gets the matching new file.
 */
function assetVersions() {
  return {
    name: 'asset-versions',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const hashes = new Map();
        const versionOf = (u) => {
          if (!hashes.has(u)) {
            const f = path.join(out, u);
            hashes.set(u, fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 10) : null);
          }
          return hashes.get(u);
        };
        const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
        let pages = 0;
        for (const f of walk(out).filter((f) => f.endsWith('.html'))) {
          const html = fs.readFileSync(f, 'utf8');
          const next = html.replace(/((?:src|href)=")(\/assets\/[^"?#]+\.(?:js|css))"/g, (m, a, u) => {
            const v = versionOf(u);
            return v ? `${a}${u}?v=${v}"` : m;
          });
          if (next !== html) { fs.writeFileSync(f, next); pages++; }
        }
        console.log(`[asset-versions] ${hashes.size} files fingerprinted in ${pages} pages`);
      },
    },
  };
}

const theme = readJson('src/data/theme.json');
function serviceWorker() {
  return {
    name: 'service-worker',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const exists = (u) => fs.existsSync(path.join(out, u.endsWith('/') ? u + 'index.html' : u));
        const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
        const rel = (f) => '/' + path.relative(out, f).split(path.sep).join('/');
        const pageOf = (f) => rel(f).replace(/index\.html$/, '');

        const core = ['/offline/', '/my-kit/', '/assets/css/site.css', '/assets/js/site.js', '/assets/js/saved.js',
          '/assets/js/search.js', '/assets/js/app-bridge.js', '/assets/js/my-kit.js', '/manifest.webmanifest'];
        const pages = ['/', '/tools/', '/saved/', '/courses/', '/topics/', '/search/'];
        // Every tool page, and each course's intro and modules (not the assessment, which needs the network).
        for (const f of walk(path.join(out, 'tools')).filter((f) => f.endsWith('index.html'))) pages.push(pageOf(f));
        for (const f of walk(path.join(out, 'courses')).filter((f) => f.endsWith('index.html') && !/assessment/.test(f))) pages.push(pageOf(f));
        const files = [
          ...walk(path.join(out, 'assets/js')).filter((f) => f.endsWith('.js')).map(rel),
          ...walk(path.join(out, '_astro')).filter((f) => /\.(js|css)$/.test(f)).map(rel),
          '/search-index.json', '/assets/img/favicon.svg', '/assets/img/logo.png', '/assets/img/icon-180.png',
          '/assets/img/icon-192.png', '/assets/img/icon-512.png',
          // The theme's stylesheet and fonts (src/data/theme.json), so pages look right offline.
          '/assets/css/site-classic.css',
          ...[...new Set([theme?.heading_font, theme?.body_font])].filter(Boolean).map((f) => `/assets/fonts/${f}.woff2`),
        ];
        const missing = core.filter((u) => !exists(u));
        if (missing.length) throw new Error(`[service-worker] missing core files: ${missing.join(', ')}`);
        const extra = [...new Set([...pages, ...files])].filter((u) => !core.includes(u) && exists(u)).sort();

        const hash = crypto.createHash('sha256');
        for (const u of [...core, ...extra]) hash.update(u).update(fs.readFileSync(path.join(out, u.endsWith('/') ? u + 'index.html' : u)));
        const version = hash.digest('hex').slice(0, 12);
        const tpl = fs.readFileSync(path.resolve('src/sw/sw.template.js'), 'utf8');
        const js = tpl.replace("'__VERSION__'", JSON.stringify(version)).replace('__CORE__', JSON.stringify(core)).replace('__EXTRA__', JSON.stringify(extra));
        fs.writeFileSync(path.join(out, 'sw.js'), js);
        console.log(`[service-worker] sw.js ${version}: ${core.length} core + ${extra.length} offline files`);
      },
    },
  };
}

/**
 * Premium tools and templates (src/data/premium-access.json, Data → Premium access in the editor).
 * After the build:
 *  - each premium template's file moves from /files/templates/ to /p/files/;
 *  - each premium tool page gets the unlock box, its tool panel is hidden until unlocked, and scripts that
 *    only premium pages use move from /assets/js/tools/ to /p/js/ and load once the page is unlocked.
 * Only the Worker serves /p/, and only with a valid unlock token (worker/index.js), so nothing premium
 * can be downloaded from the public files.
 */
function premiumFiles() {
  return {
    name: 'premium-files',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const access = premiumAccess();
        const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
        const pDir = path.join(out, 'p');
        // Templates.
        for (const slug of access.templates) {
          const src = path.resolve('src/content/templates', `${slug}.json`);
          if (!fs.existsSync(src)) throw new Error(`[premium-files] premium template "${slug}" does not exist`);
          const file = decodeURI(JSON.parse(fs.readFileSync(src, 'utf8')).file);
          const from = path.join(out, file);
          if (!fs.existsSync(from)) throw new Error(`[premium-files] ${file} not found for premium template "${slug}"`);
          fs.mkdirSync(path.join(pDir, 'files'), { recursive: true });
          fs.renameSync(from, path.join(pDir, 'files', path.basename(file)));
        }
        // Tools.
        const html = walk(out).filter((f) => f.endsWith('.html'));
        const premiumPages = new Set(access.tools.map((slug) => {
          const f = path.join(out, 'tools', slug, 'index.html');
          if (!fs.existsSync(f)) throw new Error(`[premium-files] premium tool "${slug}" has no page`);
          return f;
        }));
        const toolScript = /<script\b[^>]*\bsrc="(\/assets\/js\/tools\/[a-z0-9-]+\.js)(?:\?v=[0-9a-f]+)?"[^>]*><\/script>/g;
        const usedElsewhere = new Set(html.filter((f) => !premiumPages.has(f)).flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(toolScript)].map((m) => m[1])));
        const moved = new Set();
        const gateJs = '/assets/js/premium-gate.js';
        const gateV = crypto.createHash('sha256').update(fs.readFileSync(path.join(out, gateJs))).digest('hex').slice(0, 10);
        for (const f of premiumPages) {
          let page = fs.readFileSync(f, 'utf8');
          page = page.replace(toolScript, (tag, src) => {
            if (usedElsewhere.has(src)) return tag;
            moved.add(src);
            return `<script type="text/plain" data-premium-src="/p/js/${path.basename(src)}"></script>`;
          });
          if (!page.includes('class="tool-panel"')) throw new Error(`[premium-files] ${path.relative(out, f)} has no tool panel to lock`);
          page = page.replace('<div class="tool-panel"', `${gateHtml()}<div class="tool-panel" data-premium-content hidden`);
          page = page.replace('</body>', `<script src="${gateJs}?v=${gateV}" defer></script></body>`);
          fs.writeFileSync(f, page);
        }
        for (const src of moved) {
          fs.mkdirSync(path.join(pDir, 'js'), { recursive: true });
          fs.renameSync(path.join(out, src), path.join(pDir, 'js', path.basename(src)));
        }
        console.log(`[premium-files] ${access.tools.length} premium tool(s), ${moved.size} script(s) and ${access.templates.length} template file(s) moved under /p/`);
      },
    },
  };
}

/**
 * Draft pages that aren't articles (src/drafts/*.astro) are only built for draft previews
 * (PREVIEW_DRAFTS=1). To publish one, after owner approval, move it into src/pages.
 */
function draftPages() {
  return {
    name: 'draft-pages',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        if (process.env.PREVIEW_DRAFTS !== '1') return;
        for (const f of contentDir('src/drafts').filter((f) => f.endsWith('.astro'))) {
          injectRoute({ pattern: `/${f.slice(0, -6)}`, entrypoint: `./src/drafts/${f}` });
        }
      },
    },
  };
}

export default defineConfig({
  site: 'https://socialcarekit.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  compressHTML: true,
  // Keep straight quotes in articles, as written.
  markdown: { smartypants: false },
  integrations: [
    sitemap({
      filter: (page) => {
        const p = new URL(page).pathname;
        return !NOINDEX.some((n) => p.startsWith(n)) && !editorNoindex.has(p) && !/^\/courses\/[^/]+\/assessment\/$/.test(p);
      },
      serialize: (item) => {
        const d = lastmod.get(new URL(item.url).pathname);
        return d ? { ...item, lastmod: d } : item;
      },
    }),
    draftPages(),
    sitemapAlias(),
    shareImages(),
    templateDownloads(),
    assetVersions(),
    premiumFiles(),
    serviceWorker(),
  ],
});
