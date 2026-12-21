// The tool review register (src/data/tool-reviews.json): last review date, review cycle,
// where each tool applies and the primary sources it relies on.
import reviews from '../data/tool-reviews.json';

export interface ToolReview {
  slug: string;
  reviewed: string;
  review_every_months: number;
  scope: string;
  sources: { title: string; url: string; checked?: string }[];
}

// Edited in the browser editor under Settings → Tool reviews & sources.
export const toolReviews: Record<string, ToolReview> = Object.fromEntries(
  ((reviews as { tools: ToolReview[] }).tools || []).filter((r) => r && r.slug).map((r) => [r.slug, { ...r, sources: r.sources || [] }]),
);
export const toolReview = (slug: string): ToolReview | undefined => toolReviews[slug];

/** The date the next review is due (YYYY-MM-DD). */
export function reviewDue(r: ToolReview): string {
  const d = new Date(r.reviewed + 'T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + (r.review_every_months || 12));
  return d.toISOString().slice(0, 10);
}
