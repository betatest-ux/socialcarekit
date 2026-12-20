import { getCollection, type CollectionEntry } from 'astro:content';

export type Offer = CollectionEntry<'offers'>;

export const OFFER_CATEGORY_LABELS: Record<string, string> = {
  'discount-card': 'Discount cards',
  'days-out': 'Days out',
  travel: 'Travel',
  money: 'Benefits and money',
  tax: 'Tax relief',
  'work-rights': 'Work rights',
  health: 'Health',
  support: 'Support and grants',
};

export const OFFER_AUDIENCE_LABELS: Record<string, string> = {
  'care-worker': 'Care workers',
  'unpaid-carer': 'Unpaid carers',
  'foster-carer': 'Foster carers',
  'social-worker': 'Social workers',
};

/** The picture shown when an offer has no image of its own (names from Icon.astro). */
export const OFFER_CATEGORY_ICONS: Record<string, string> = {
  'discount-card': 'star',
  'days-out': 'calendar',
  travel: 'car',
  money: 'pound',
  tax: 'pound',
  'work-rights': 'book',
  health: 'heart',
  support: 'person',
};

/** "2026-12-20": a date as the UTC calendar day, the same form site.js compares in the browser. */
export const ymd = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : '');

/** True while the offer is open: started (or no start date) and not past its closing date. */
export function isLive(o: Offer, today = ymd(new Date())): boolean {
  const { starts, expires } = o.data;
  return !(starts && ymd(starts) > today) && !(expires && ymd(expires) < today);
}

/** Published offers that are open today: featured first, then by order, then title. */
export async function offers(): Promise<Offer[]> {
  const all = await getCollection('offers', (e) => !e.data.draft);
  return all
    .filter((o) => isLive(o))
    .sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || a.data.order - b.data.order
      || a.data.title.localeCompare(b.data.title, 'en', { sensitivity: 'base' }));
}

/** Who an offer is for, as a readable list: "Care workers and unpaid carers". */
export function audienceText(list: string[]): string {
  const names = list.map((a, i) => (i ? (OFFER_AUDIENCE_LABELS[a] ?? a).toLowerCase() : OFFER_AUDIENCE_LABELS[a] ?? a));
  if (!names.length) return 'Everyone';
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
}

/** data-* attributes the browser uses to hide an offer on its start and closing dates (site.js). */
export const dateAttrs = (o: Offer) => ({
  ...(o.data.starts ? { 'data-starts': ymd(o.data.starts) } : {}),
  ...(o.data.expires ? { 'data-expires': ymd(o.data.expires) } : {}),
});
