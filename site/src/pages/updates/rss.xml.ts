import type { APIRoute } from 'astro';
import { updateItems, slug } from '../../lib/updates';
import { SITE } from '../../lib/util';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] as string);

/**
 * RSS feed of legal and rate updates (the /updates/ page), so people can follow law and rate changes in any
 * feed reader without signing up. Entries dated in the future (announced rates) are included: their title says "from".
 */
export const GET: APIRoute = async () => {
  const items = updateItems().slice(0, 40);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>SocialCareKit legal and rate updates</title>
<link>${SITE}/updates/</link>
<atom:link href="${SITE}/updates/rss.xml" rel="self" type="application/rss+xml"/>
<description>Changes to the law and rates that SocialCareKit's free tools use, and corrections we have made, with official sources.</description>
<language>en-gb</language>
${items.map((u) => {
  const link = `${SITE}/updates/#u-${u.date}-${slug(u.title)}`;
  const sources = (u.sources || []).map((s) => `${s.title}: ${s.url}`).join('; ');
  return `<item><title>${esc(u.title)}</title><link>${link}</link><guid isPermaLink="false">${esc(`${u.date}-${slug(u.title)}`)}</guid><category>${esc(u.kind)}</category><description>${esc(u.summary + (sources ? ` Source: ${sources}` : ''))}</description><pubDate>${new Date(u.date + 'T00:00:00Z').toUTCString()}</pubDate></item>`;
}).join('\n')}
</channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
