export const SITE = 'https://socialcarekit.com';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "16 August 2026", like PHP date('j F Y'). Dates are treated as UTC calendar dates. */
export function formatDate(d?: Date | string | null): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function isoDate(d?: Date | null): string | null {
  return d ? d.toISOString().replace('.000Z', '+00:00') : null;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export const numberWord = (n: number) => WORDS[n] ?? String(n);
export const ucfirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Like PHP mb_strimwidth($s, 0, $width, '…'). */
export function trimWidth(s: string, width: number): string {
  const chars = Array.from(s || '');
  return chars.length <= width ? s || '' : chars.slice(0, width - 1).join('') + '…';
}

/** Meta description of at most `max` characters, cut at a word boundary. */
export function metaDescription(s: string, max = 158): string {
  const text = String(s || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return (at > 80 ? cut.slice(0, at) : cut).replace(/[\s,;:.\u2014-]+$/, '') + '…';
}

/** PHP-compatible crc32, used for the stable quiz answer shuffle. */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(str: string): number {
  const bytes = new TextEncoder().encode(str);
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function faqSchema(pairs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pairs.map((p) => ({ '@type': 'Question', name: p.q, acceptedAnswer: { '@type': 'Answer', text: p.a } })),
  };
}

export const regulatorLabel = (r: string) => (r === 'both' ? 'Ofsted + CQC' : r.toUpperCase());

export const TEMPLATE_CATEGORIES: Record<string, string> = {
  'care-planning': 'Care planning', safeguarding: 'Safeguarding', medication: 'Medication',
  'hr-staffing': 'HR & staffing', 'quality-audit': 'Quality & audit', recording: 'Recording',
};

/** Shuffle that is the same on every build for the same seed (replaces ORDER BY RAND()). */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rand = () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
  return items.map((o) => ({ o, k: rand() })).sort((x, y) => x.k - y.k).map((x) => x.o);
}
