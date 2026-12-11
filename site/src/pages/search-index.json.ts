import fs from 'node:fs';
import path from 'node:path';
import acronyms from '../data/acronyms.json';
import { tools } from '../lib/tools';
import { allArticles, templates, topics } from '../lib/content';
import { courses } from '../lib/courses';

/** Plain text from Markdown, good enough for matching words. */
function plain(md = ''): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`|\\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Everything the site search and the header suggestions look through (search.js). */
export async function GET() {
  const cardsFile = fs.readFileSync(path.join(process.cwd(), 'public/assets/js/tools/picture-cards-data.js'), 'utf8');
  const cardsData = JSON.parse(cardsFile.slice(cardsFile.indexOf('{'), cardsFile.lastIndexOf('}') + 1));
  const index = {
    tools: Object.entries(tools).map(([slug, t]) => ({ t: t.title, s: t.blurb, u: `/tools/${slug}/` })),
    // Topic hubs are searched with the articles, listed first so a topic search shows the hub.
    articles: [...(await topics()).map((t) => ({ k: 'Topic', t: t.data.title, s: t.data.summary, u: `/topics/${t.id}/`, x: plain(t.body) })),
      ...(await courses()).map((c) => ({ k: 'Free course', t: c.data.title, s: c.data.summary, u: `/courses/${c.id}/`, x: plain([c.body, ...c.data.outcomes, ...c.data.modules.map((m) => m.title + ' ' + m.body)].join(' ')) })), ...(await allArticles()).map((a) => ({
      k: a.collection === 'guides' ? 'Guide' : 'Your rights',
      t: a.data.title,
      s: a.data.summary,
      u: `/${a.collection}/${a.id}/`,
      x: plain(a.body),
    }))],
    templates: (await templates())
      .sort((a, b) => a.data.title.localeCompare(b.data.title, 'en', { sensitivity: 'base' }))
      .map((t) => ({ t: t.data.title, s: t.data.description, u: `/templates/${t.id}/` })),
    acronyms: [...acronyms]
      .sort((x, y) => x.acronym.localeCompare(y.acronym, 'en', { sensitivity: 'base' }))
      .map((a) => ({ a: a.acronym, f: a.full_term, m: a.meaning })),
    cards: (cardsData.cards || []).map((c: { label: string; tags?: string[] }) => ({ l: c.label, g: (c.tags || []).join(' ') })),
  };
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
