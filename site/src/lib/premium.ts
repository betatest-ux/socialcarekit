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
export function buyLink(t: { stripe_link?: string }): string {
  const u = (t.stripe_link || '').trim();
  return /^https:\/\/[^\s"<>]+$/.test(u) ? u : '';
}

/** How a pack or bundle is sold: tailored and sent later (the default), an instant download, or a yearly subscription. */
export type Kind = 'tailored' | 'instant' | 'subscription';
export const kindOf = (t: { kind?: string }): Kind => (t.kind === 'instant' || t.kind === 'subscription' ? t.kind : 'tailored');
export const pricePer = (t: { kind?: string }) => (kindOf(t) === 'subscription' ? 'a year' : 'one-off');
export function deliveryLine(t: { kind?: string; delivery_days?: number }) {
  const k = kindOf(t);
  if (k === 'instant') return 'Download straight after payment, with an access code';
  if (k === 'subscription') return 'Renews each year until you cancel';
  return `Ready within ${t.delivery_days || 10} working days of your details`;
}

export type Bundle = { id: string; name: string; price: number; tagline?: string; includes?: string[]; kind?: string; delivery_days?: number; stripe_link?: string };
/** Smaller bundles, shown only once they have a name, an ID and a price. */
export const bundles = ((premium as { bundles?: Bundle[] }).bundles || []).filter((b) => b && b.id && b.name && b.price > 0);

export type Testimonial = { quote: string; name: string; role?: string; organisation?: string; permission?: boolean; permission_date?: string };
/** Testimonials from real customers, shown only when the quote, the name and written permission are all recorded. */
export const testimonials = ((premium as { testimonials?: Testimonial[] }).testimonials || [])
  .filter((t) => t && t.quote?.trim() && t.name?.trim() && t.permission === true && t.permission_date);
