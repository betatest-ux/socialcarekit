import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { checkRedirects, redirectLines } from './src/lib/redirects.mjs';

// Pages that should not be in the sitemap (they are noindex too).
const NOINDEX = ['/saved/', '/search/', '/admin/', '/404/', '/newsletter/', '/certificate/', '/verify/', '/course-answer-key'];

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
    templateDownloads(),
  ],
});
