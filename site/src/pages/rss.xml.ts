import type { APIRoute } from 'astro';
import { allArticles, SECTION_TITLES, type Section } from '../lib/content';
import { SITE } from '../lib/util';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] as string);

/** RSS feed of published guides and rights articles, newest first. */
export const GET: APIRoute = async () => {
  const items = (await allArticles())
    .map((a) => ({ a, date: a.data.updated ?? a.data.published }))
    .sort((x, y) => (y.date?.getTime() ?? 0) - (x.date?.getTime() ?? 0))
    .slice(0, 50);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>SocialCareKit guides</title>
<link>${SITE}/</link>
<atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
<description>Plain-English practice guides and staff rights articles for the UK social care workforce.</description>
<language>en-gb</language>
${items.map(({ a, date }) => {
  const url = `${SITE}/${a.collection}/${a.id}/`;
  return `<item><title>${esc(a.data.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><category>${esc(SECTION_TITLES[a.collection as Section])}</category><description>${esc(a.data.meta_description || a.data.summary || '')}</description>${date ? `<pubDate>${date.toUTCString()}</pubDate>` : ''}</item>`;
}).join('\n')}
</channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
