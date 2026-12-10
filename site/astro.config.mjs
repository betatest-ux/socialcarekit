import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { checkRedirects, redirectLines } from './src/lib/redirects.mjs';

// Pages that should not be in the sitemap (they are noindex too).
const NOINDEX = ['/saved/', '/search/', '/admin/', '/404/', '/newsletter/'];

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
    sitemap({ filter: (page) => !NOINDEX.some((p) => new URL(page).pathname.startsWith(p)) }),
    templateDownloads(),
  ],
});
