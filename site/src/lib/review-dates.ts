/**
 * When each guide, rights page, template and course is next due for review. An explicit
 * "Review due" date wins; otherwise it is 12 months after the last review or update.
 * tests/content-checks.mjs uses the same rule and fails the build once a date has passed;
 * the monthly CI run is the automated job that flags anything overdue.
 */
export const DEFAULT_REVIEW_MONTHS = 12;

export function reviewDueDate(d: { review_due?: Date; last_reviewed?: Date; updated?: Date; published?: Date }): Date | undefined {
  if (d.review_due) return d.review_due;
  const base = d.last_reviewed ?? d.updated ?? d.published;
  if (!base) return undefined;
  const x = new Date(base);
  x.setUTCMonth(x.getUTCMonth() + DEFAULT_REVIEW_MONTHS);
  return x;
}
