// The premium Children's Home Document Pack (src/data/premium.json, edited under
// Settings → Premium document pack). Counts are worked out from the contents list,
// so the numbers on the page always match the list.
import premium from '../data/premium.json';

export type TierId = 'essentials' | 'complete' | 'bespoke';
export type Doc = { title: string; desc?: string; format?: string; count?: number };
export type Group = { name: string; tier: string; docs: Doc[] };
export type Section = { id: string; name: string; intro?: string; groups: Group[] };
export type Tier = (typeof premium.tiers)[number];

export const PREMIUM = premium;
export const sections = premium.sections as Section[];
export const tiers = premium.tiers as Tier[];

/** Tiers in order; a group marked "essentials" is in every tier, "complete" in Complete and Bespoke. */
const ORDER: TierId[] = ['essentials', 'complete', 'bespoke'];
export const tierRank = (t: string) => Math.max(0, ORDER.indexOf(t as TierId));
export const inTier = (groupTier: string, tier: string) => tierRank(groupTier) <= tierRank(tier);
export const tierName = (id: string) => tiers.find((t) => t.id === id)?.name ?? id;

export const docCount = (d: Doc) => (d.count && d.count > 0 ? d.count : 1);
export const groupCount = (g: Group) => g.docs.reduce((n, d) => n + docCount(d), 0);
export const sectionCount = (s: Section, tier: string = 'bespoke') =>
  s.groups.filter((g) => inTier(g.tier, tier)).reduce((n, g) => n + groupCount(g), 0);
export const totalCount = (tier: string = 'bespoke') => sections.reduce((n, s) => n + sectionCount(s, tier), 0);
/** Documents in the "Policies" section, for the headline numbers. */
export const policyCount = () => sectionCount(sections.find((s) => s.id === 'policies') ?? { id: '', name: '', groups: [] });

export const formatLabel = (f?: string) => (f === 'xlsx' ? 'Excel' : f === 'pdf' ? 'PDF' : 'Word');
export const price = (n: number) => '£' + Number(n).toLocaleString('en-GB', { maximumFractionDigits: 0 });

/** A Stripe Payment Link (or any https link) for the tier, or '' if none is set yet. */
export function buyLink(t: Tier): string {
  const u = (t.stripe_link || '').trim();
  return /^https:\/\/[^\s"<>]+$/.test(u) ? u : '';
}
