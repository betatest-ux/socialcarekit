import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Pages that should not be in the sitemap (they are noindex too).
const NOINDEX = ['/saved/', '/search/', '/admin/', '/404/', '/newsletter/'];

/**
 * Writes dist/_redirects after each build: /download/<slug>/ sends people to the
 * template's file, so download links from the old site keep working.
 */
function templateDownloads() {
  return {
    name: 'template-downloads',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const src = path.resolve('src/content/templates');
        const lines = ['# Generated at build time from src/content/templates. Do not edit.'];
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
