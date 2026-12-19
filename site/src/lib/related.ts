import data from '../data/related.json';
import { tools } from './tools';
import { articles, templates } from './content';
import { courses } from './courses';

/**
 * Links between each tool and its guides, rights pages, templates and courses, both ways.
 * Edited in the editor under "Data → Related links" (src/data/related.json); tests/seo-checks.mjs
 * fails the build if a link is missing in either direction or names a page that doesn't exist.
 */
export type Kind = 'guides' | 'rights' | 'templates' | 'courses';
interface Entry { tool: string; guides?: string[]; rights?: string[]; templates?: string[]; courses?: string[] }
export interface Link { title: string; url: string; kind: string }

const entries = (data as { tools: Entry[] }).tools;
const KIND_LABEL: Record<Kind, string> = { guides: 'guide', rights: 'your rights', templates: 'template', courses: 'free course' };

async function titles(): Promise<Map<string, string>> {
  const m = new Map<string, string>();
  for (const s of ['guides', 'rights'] as const) for (const a of await articles(s)) m.set(`/${s}/${a.id}/`, a.data.title);
  for (const t of await templates()) m.set(`/templates/${t.id}/`, t.data.title);
  for (const c of await courses()) m.set(`/courses/${c.id}/`, c.data.title);
  return m;
}

/** A tool's guides, rights pages, templates and courses, in that order. Unknown or draft pages are skipped. */
export async function relatedForTool(slug: string): Promise<Link[]> {
  const e = entries.find((x) => x.tool === slug);
  if (!e) return [];
  const t = await titles();
  const out: Link[] = [];
  for (const kind of ['guides', 'rights', 'templates', 'courses'] as Kind[]) {
    for (const s of e[kind] ?? []) {
      const url = `/${kind}/${s}/`;
      if (t.has(url)) out.push({ title: t.get(url)!, url, kind: KIND_LABEL[kind] });
    }
  }
  return out;
}

/** The tools that list this guide, rights page, template or course: the link back. */
export function toolsFor(kind: Kind, slug: string): Link[] {
  return entries
    .filter((e) => (e[kind] ?? []).includes(slug) && tools[e.tool])
    .map((e) => ({ title: tools[e.tool].title, url: `/tools/${e.tool}/`, kind: 'free tool' }));
}
