import data from '../data/faqs.json';
import { tools } from './tools';
import { SITE, faqSchema } from './util';

export interface Faq { question: string; answer: string }

/** FAQs for a tool, edited in the editor under "Tool FAQs" (src/data/faqs.json). */
export function toolFaqList(slug: string): Faq[] {
  const entry = (data as { tool: string; questions?: Faq[] }[]).find((d) => d.tool === slug);
  return (entry?.questions ?? []).filter((q) => q.question?.trim() && q.answer?.trim());
}

/**
 * Structured data for a tool page: the tool itself (a free web app) and its FAQs.
 * The FAQs are also shown on the page (ToolFooter), as Google requires.
 */
export function toolSchema(slug: string): object[] {
  const t = tools[slug];
  const out: object[] = [];
  if (t) {
    out.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: t.title,
      description: t.blurb,
      url: `${SITE}/tools/${slug}/`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (runs in a web browser)',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
      publisher: { '@type': 'Organization', name: 'SocialCareKit', url: SITE + '/' },
    });
  }
  const faqs = toolFaqList(slug);
  if (faqs.length) out.push(faqSchema(faqs.map((f) => ({ q: f.question, a: f.answer }))));
  return out;
}

