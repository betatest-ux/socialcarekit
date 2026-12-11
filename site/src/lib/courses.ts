import { getCollection, type CollectionEntry } from 'astro:content';
import { marked } from 'marked';
import { crc32 } from './util';

export type Course = CollectionEntry<'courses'>;
interface Q { question: string; answers: { text: string; correct: boolean }[]; explanation?: string }

/** Published courses, in the editor's chosen order, then by title. */
export async function courses(): Promise<Course[]> {
  const all = await getCollection('courses', (c) => !c.data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

/** Stable answer shuffle (the same one the guide quizzes use), with the index of the right answer. */
export function shuffle(q: Q) {
  const options = [...q.answers].sort((x, y) => crc32(q.question + x.text) - crc32(q.question + y.text));
  return { question: q.question, explanation: q.explanation || '', options: options.map((o) => o.text), right: options.findIndex((o) => o.correct) };
}

export const moduleSlug = (i: number) => `module-${i + 1}`;
export const courseUrl = (c: Course) => `/courses/${c.id}/`;

/** Module text is Markdown written in the editor. */
export function md(s: string): string {
  return marked.parse(s || '', { async: false, gfm: true }) as string;
}

/** "1.5 hours", "45 minutes" */
export function duration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} minutes`;
  return `${String(hours).replace(/\.0$/, '')} hour${hours === 1 ? '' : 's'}`;
}

/** ISO 8601 duration for structured data: 1.5 → PT1H30M. */
export function isoDuration(hours: number): string {
  const m = Math.round(hours * 60);
  return `PT${Math.floor(m / 60) ? Math.floor(m / 60) + 'H' : ''}${m % 60 ? (m % 60) + 'M' : ''}`;
}

/** The facts a certificate shows that aren't inside the signed token. */
export function certificateInfo(list: Course[]) {
  return Object.fromEntries(list.map((c) => [c.id, {
    title: c.data.title, version: c.data.version, outcomes: c.data.outcomes, level: c.data.level,
    reviewed_by: c.data.reviewed_by, reviewer_role: c.data.reviewer_role, refresh: c.data.refresh_months, standards: c.data.standards,
  }]));
}

/** The first title that fits the 60-character limit once " — SocialCareKit" is added. */
export function fitTitle(...options: string[]): string {
  return options.find((t) => t.length + 16 <= 60) ?? options[options.length - 1];
}

/** A 120–160 character description from Markdown: whole sentences where possible. */
export function excerpt(markdown: string, fallback: string): string {
  const text = (markdown || '')
    .replace(/^\s*(#+|>|\||[-*]\s|\d+\.\s).*$/gm, (l) => (l.trim().startsWith('|') || /^#+/.test(l.trim()) ? '' : l.replace(/^\s*(>|[-*]|\d+\.)\s*/, '')))
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  let out = '';
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    if ((out + ' ' + s).trim().length > 160) break;
    out = (out + ' ' + s).trim();
  }
  if (out.length >= 120) return out;
  const cut = text.slice(0, 157).replace(/\s+\S*$/, '');
  return cut.length >= 120 ? cut + '…' : fallback;
}
