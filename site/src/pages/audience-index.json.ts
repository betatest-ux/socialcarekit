import { tools } from '../lib/tools';
import { allArticles, templates, topics } from '../lib/content';
import { courses } from '../lib/courses';
import { expandSettings, cleanNations, templateAudience } from '../lib/audience';

/**
 * Content written for particular settings or UK countries, for "Picked for you"
 * on the home page and My Kit (prefs.js). Content for everyone is left out.
 */
export async function GET() {
  const items: { k: string; t: string; s: string; u: string; a: string[]; n: string[] }[] = [];
  const add = (k: string, t: string, s: string, u: string, settings: string[] = [], nations: string[] = []) => {
    const a = expandSettings(settings);
    const n = cleanNations(nations);
    if (a.length || n.length) items.push({ k, t, s: s.length > 160 ? s.slice(0, 157).replace(/\s+\S*$/, '') + '…' : s, u, a, n });
  };
  for (const [slug, x] of Object.entries(tools)) add('Tool', x.title, x.blurb, `/tools/${slug}/`, x.settings, x.nations);
  for (const g of await allArticles()) add(g.collection === 'guides' ? 'Guide' : 'Your rights', g.data.title, g.data.summary, `/${g.collection}/${g.id}/`, g.data.settings, g.data.nations);
  for (const c of await courses()) add('Free course', c.data.title, c.data.summary, `/courses/${c.id}/`, c.data.settings, c.data.nations);
  for (const t of await topics()) add('Topic', t.data.title, t.data.summary, `/topics/${t.id}/`, t.data.settings, t.data.nations);
  for (const t of await templates()) {
    const au = templateAudience(t.data.regulator, t.data.settings);
    add('Template', t.data.title, t.data.description, `/templates/${t.id}/`, au.settings, au.nations);
  }
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
