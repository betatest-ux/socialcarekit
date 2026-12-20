// Legal and rate updates, newest first: shared by /updates/ and its RSS feed (/updates/rss.xml).
// Rate changes come from the same data the tools use (rates.json, pay-rules.json), so they can't fall behind
// the tools; other changes are entered under Data → Legal updates (legal-updates.json).
import rates from '../data/rates.json';
import pay from '../data/pay-rules.json';
import manual from '../data/legal-updates.json';
import { formatDate } from './util';

export interface Item { date: string; title: string; summary: string; pages?: string[]; sources?: { title: string; url: string }[]; kind: string }
/** Anchor for an update on /updates/, also used by the RSS feed. */
export const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const gbp = (n: number) => `£${n.toFixed(2)}`;
export function updateItems(): Item[] {
const today = new Date().toISOString().slice(0, 10);
const items: Item[] = [];

// Minimum wage: one entry per start date.
const byDate = new Map<string, typeof rates.nmw>();
for (const r of rates.nmw) byDate.set(r.effective_from, [...(byDate.get(r.effective_from) ?? []), r]);
for (const [date, list] of byDate) items.push({
  date, kind: 'Rates',
  title: `Minimum wage rates ${date > today ? 'from' : 'from'} ${formatDate(new Date(date))}`,
  summary: list.map((r) => `${r.label}: ${gbp(r.hourly_rate)} an hour`).join('; ') + '. The pay tools use these from that date.',
  pages: ['/tools/sleep-in-pay-checker/', '/tools/home-care-pay-checker/'],
  sources: [{ title: 'National Minimum Wage and National Living Wage rates (GOV.UK)', url: 'https://www.gov.uk/national-minimum-wage-rates' }],
});
for (const s of pay.ssp) items.push({
  date: s.starts, kind: 'Rates', title: `Statutory Sick Pay from ${formatDate(new Date(s.starts))}`,
  summary: s.earnings_percent ? `${gbp(s.weekly_rate)} a week, or ${s.earnings_percent}% of average weekly earnings if that is lower.` : `${gbp(s.weekly_rate)} a week for those earning at least ${gbp(s.lower_earnings_limit)} a week.`,
  pages: ['/tools/sick-pay-calculator/', '/tools/payslip-checker/'],
  sources: [{ title: 'Statutory Sick Pay (GOV.UK)', url: 'https://www.gov.uk/statutory-sick-pay' }],
});
for (const c of pay.redundancy_cap) items.push({
  date: c.starts, kind: 'Rates', title: `Redundancy pay: weekly pay limit from ${formatDate(new Date(c.starts))}`,
  summary: `Statutory redundancy pay counts weekly pay up to ${gbp(c.great_britain)} in Great Britain and ${gbp(c.northern_ireland)} in Northern Ireland.`,
  pages: ['/tools/notice-and-redundancy-calculator/'],
  sources: [{ title: 'Redundancy pay (GOV.UK)', url: 'https://www.gov.uk/redundancy-your-rights/redundancy-pay' }],
});
for (const t of pay.tax_years) items.push({
  date: t.starts, kind: 'Rates', title: `Income tax and National Insurance for ${t.year}`,
  summary: `Personal allowance £${t.personal_allowance.toLocaleString('en-GB')}. The payslip checker uses the ${t.year} bands for England, Wales, Northern Ireland and Scotland from ${formatDate(new Date(t.starts))}.`,
  pages: ['/tools/payslip-checker/'],
  sources: [{ title: 'Income Tax rates and Personal Allowances (GOV.UK)', url: 'https://www.gov.uk/income-tax-rates' }],
});
for (const r of pay.statutory_parental) items.push({
  date: r.starts, kind: 'Rates', title: `Statutory maternity and paternity pay from ${formatDate(new Date(r.starts))}`,
  summary: `${gbp(r.weekly_rate)} a week, or 90% of average weekly earnings if that is lower, for those earning at least ${gbp(r.lower_earnings_limit)} a week.`,
  pages: ['/tools/maternity-and-paternity-pay-calculator/'],
  sources: [{ title: 'Statutory Maternity Pay (GOV.UK)', url: 'https://www.gov.uk/maternity-pay-leave/pay' }],
});
for (const m of pay.mileage) items.push({
  date: m.starts, kind: 'Rates', title: `Approved mileage rates from ${formatDate(new Date(m.starts))}`,
  summary: `Cars and vans ${Math.round(m.car_first_10000 * 100)}p a mile for the first 10,000 business miles, then ${Math.round(m.car_after_10000 * 100)}p. Motorcycles ${Math.round(m.motorcycle * 100)}p, bicycles ${Math.round(m.bicycle * 100)}p.`,
  pages: ['/tools/mileage-and-travel-calculator/'],
  sources: [{ title: 'Tax relief for vehicles you use for work (GOV.UK)', url: 'https://www.gov.uk/tax-relief-for-employees/vehicles-you-use-for-work' }],
});
for (const u of (manual as { updates: Omit<Item, 'kind'>[] }).updates) items.push({ ...u, kind: 'Tool correction' });
items.sort((a, b) => b.date.localeCompare(a.date));
return items;
}
