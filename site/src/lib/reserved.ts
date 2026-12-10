import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Top-level addresses the site already uses. A custom page with one of these names
 * would never be shown, so it is skipped and listed on the editor checklist.
 */
export function reservedSlugs(): Set<string> {
  const names = new Set(['api', 'admin', 'assets', 'files', '_astro', 'download', 'health', 'sitemap-index.xml', 'sitemap-0.xml', 'rss.xml', 'robots.txt']);
  for (const f of readdirSync(resolve('src/pages'), { withFileTypes: true })) {
    const n = f.name.replace(/\.(astro|ts|js|md)$/, '');
    if (!n.startsWith('[') && n !== 'index') names.add(n.replace(/\.json$/, ''));
  }
  return names;
}

export const validSlug = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
