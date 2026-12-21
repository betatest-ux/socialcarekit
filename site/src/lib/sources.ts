import data from '../data/source-links.json';

/**
 * Official addresses for the legislation and guidance that articles cite under "Key legislation
 * & guidance" (editor: Data → Source links). An entry that starts with a name here is shown as a
 * link to it, e.g. "Care Act 2014, sections 42 to 46" links to the Care Act 2014. The longest
 * matching name wins. tests/check-sources.mjs opens every address monthly.
 */
export interface SourceLink { name: string; url: string; checked?: string }
const links = ((data as { links: SourceLink[] }).links ?? []).filter((l) => l.name && /^https:\/\//.test(l.url))
  .sort((a, b) => b.name.length - a.name.length);

export function sourceFor(citation: string): SourceLink | undefined {
  const c = citation.trim().toLowerCase();
  return links.find((l) => c.startsWith(l.name.toLowerCase()));
}
export const allSourceLinks = () => links;
