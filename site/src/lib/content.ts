import { getCollection, type CollectionEntry } from 'astro:content';

export type Section = 'guides' | 'rights';
export type Article = CollectionEntry<'guides'> | CollectionEntry<'rights'>;

export const SECTION_TITLES: Record<Section, string> = { guides: 'Practice guides', rights: 'Staff rights & career' };

const byTitle = (a: { data: { title: string } }, b: { data: { title: string } }) =>
  a.data.title.localeCompare(b.data.title, 'en', { sensitivity: 'base' });

/**
 * Draft preview: PREVIEW_DRAFTS=1 npm run build (or npm run preview:drafts) builds drafts too,
 * each with a "Draft: not published" banner and noindex, so the owner can read them before
 * approving. Never set it on the production build.
 */
export const PREVIEW_DRAFTS = process.env.PREVIEW_DRAFTS === '1';

/** Published articles of one section, ordered by title. Drafts never reach the built site. */
export async function articles(section: Section): Promise<Article[]> {
  const all = await getCollection(section, (e) => PREVIEW_DRAFTS || !e.data.draft);
  return all.sort(byTitle);
}

export async function allArticles(): Promise<Article[]> {
  return [...(await articles('guides')), ...(await articles('rights'))];
}

export async function templates() {
  const all = await getCollection('templates', (e) => !e.data.draft);
  return all.sort((a, b) => {
    // The PHP site sorted by the regulator enum's order: ofsted, cqc, both.
    const order = ['ofsted', 'cqc', 'both'];
    const r = order.indexOf(a.data.regulator) - order.indexOf(b.data.regulator);
    return r !== 0 ? r : byTitle(a, b);
  });
}

/** Custom pages from the editor that can be published: not drafts, valid and unused names. */
export async function customPages() {
  const { reservedSlugs, validSlug } = await import('./reserved');
  const reserved = reservedSlugs();
  const all = await getCollection('pages', (p) => !p.data.draft);
  return all.filter((p) => validSlug(p.id) && !reserved.has(p.id));
}

/** Published topic hubs, in the editor's chosen order, then by title. */
export async function topics() {
  const all = await getCollection('topics', (e) => !e.data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || byTitle(a, b));
}
