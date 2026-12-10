import overrides from '../data/seo.json';
import { SITE } from './util';

export interface SeoOverride {
  path: string;
  title?: string;
  description?: string;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  canonical?: string;
  noindex?: boolean;
}

/** Same form as Astro.url.pathname on this site: leading and trailing slash. */
export function normalisePath(p: string): string {
  let s = String(p || '').trim().replace(/[?#].*$/, '');
  if (s.startsWith(SITE)) s = s.slice(SITE.length);
  if (!s.startsWith('/')) s = '/' + s;
  if (!s.endsWith('/') && !/\.[a-z0-9]+$/i.test(s)) s += '/';
  return s.replace(/\/{2,}/g, '/');
}

const byPath = new Map<string, SeoOverride>();
for (const o of (overrides as SeoOverride[]) || []) {
  if (o && o.path && !byPath.has(normalisePath(o.path))) byPath.set(normalisePath(o.path), o);
}

/** The editor's SEO settings for a page, if any (blank fields mean "keep the page's own"). */
export function seoFor(pathname: string): SeoOverride | undefined {
  return byPath.get(normalisePath(pathname));
}

export function absoluteUrl(u: string): string {
  return u.startsWith('/') ? SITE + u : u;
}

export const allOverrides = () => [...byPath.entries()];
