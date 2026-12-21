# Phase 3 report: content (first batch)

Date: 19 December 2026. Branch: `claude/hopeful-meitner-37i934`. Each change is listed in `CHANGELOG.md`; the backlog,
evidence and calendar are in `CONTENT-PLAN.md`.

**Status: the first batch is done. Update, same day: you approved the four drafts, and they are published and linked (see `CHANGELOG.md`).** Phase 3 is a rolling programme, not a single
release. This batch covers:
- the content-operations machinery;
- three legal corrections to live pages;
- four new drafts, waiting for your approval;
- the UK nations tool table;
- the plan for the rest.

The brief says not to publish new legal or clinical content without your approval, so every new page is a draft.
Phase 4 has not started.

## What was checked, and the result

| Brief item | Result | Kept right by |
|---|---|---|
| Validate ideas before writing | Google autocomplete (UK) for 23 topic groups: every one shows search demand (`research/`). **Search Console data isn't available yet** (needs your account; see `SEARCH-CONSOLE.md`) | Re-rank `CONTENT-PLAN.md` when 4 to 8 weeks of data are in |
| A guide for every tool that lacks one | 10 tools had no dedicated guide. Three drafts written (holiday, notice and redundancy, regulation 40). The four clinical tools (NEWS2, fluid, bowel, repositioning) are planned but **not written**: they need a clinical reviewer | `CONTENT-PLAN.md` priority 1 |
| "What changed in April" at the same address each year | Draft at `/what-changed-in-april/`. It reads the same data the tools use, so it can't disagree with them. Figures not yet in law show "To be confirmed" | `test:content` fails when rates are more than 13 months old |
| Children's homes, adult care, workforce | Regulation 40 guide drafted. The rest are planned with sources and evidence. The existing CQC framework, quality standards, visa, zero-hours and whistleblowing pages already cover part of this | `CONTENT-PLAN.md` priorities 3 to 5 |
| Employment Rights Act changes as they come in | Checked every live page that mentions them against legislation.gov.uk and the GOV.UK timeline (18 December 2026). **Three pages were wrong or out of date and are fixed** (below) | Calendar in `CONTENT-PLAN.md`; review dates |
| UK nations: each tool labelled for where it applies | Every tool already said where it applies. Now every tool also has a structured England / Wales / Scotland / Northern Ireland value. These are shown as a table on the UK nations topic page | `test:content` checks every tool has all four values and is in the table |
| Content calendar | Built from checked dates (GOV.UK timeline, rates data, review dates). Items that are only "usually" are marked as such | `CONTENT-PLAN.md` |
| Review date, reviewer, sources and "report an error" on every page, with an automated job that flags anything overdue | Review date: yes, on every guide, rights page and template. Sources: yes, since Phase 2. "Report an error": yes, on every guide, rights page, template and course, and it carries the page address. Overdue job: yes. **Reviewer: the field is there, but no names have been added** | `test:content` §8, on every change and monthly. GitHub emails you when the monthly run fails |

### Legal corrections to live pages (already in the live content once this branch is merged)

1. **Resignation and constructive dismissal:** the page said you need **two years'** service to claim unfair dismissal.
   For employment ending on or after **1 January 2027**, it's **six months** (Employment Rights Act 2025 s25; SI 2026/559).
2. **Zero-hours contracts:** the page gave a start date for guaranteed hours and shift cancellation pay. There isn't
   one yet: GOV.UK says timing will follow consultation.
3. **Flexible working:** the changes are now expected from **October 2027**.

### Test results on the final build

- content checks: 35 passed (was 31)
- SEO checks: 33 passed (was 31)
- calculators: 63 passed
- privacy audit: no data sent, no third parties, no cookies
- accessibility: all 156 pages in light and dark mode, 0 violations. The 4 drafts and the nations table were also checked: 0 violations
- smoke test against the Worker: 101 passed (was 98)
- sources: 102 of 102 open

The site's promises are unchanged:
- it's free;
- there's no sign-up;
- it works offline;
- no tool data leaves the browser.

The "report an error" link only sends the page address, and only when someone chooses to send the form.

## Needs your decision

1. **Approve, change or reject each draft** (rule 5: new legal content). To read them, run `npm run preview:drafts`
   and then `npx serve dist-drafts`:
   - `/rights/holiday-entitlement-and-holiday-pay/`
   - `/rights/notice-periods-and-redundancy-pay/`
   - `/guides/regulation-40-notifications-childrens-homes/`. Ideally a children's home registered manager reads this one too.
   - `/what-changed-in-april/`

   To publish an article draft, set `draft: false` in the CMS. To publish the April page, move
   `src/drafts/what-changed-in-april.astro` to `src/pages/`. When you approve one, I'll also link it from the
   matching tool (`related.json`) and topic hub.
2. **A named clinical reviewer** for the NEWS2, fluid, bowel and repositioning guides. I won't write those without one.
3. **The adult-services premium pack.** The brief says to raise it with you before building. Evidence of demand:
   "care home policies and procedures" and similar searches. Say whether you want it, and at what price.
4. **Free sample premium documents** as lead-ins for the children's home pack: which ones, and under what licence wording.
5. **The Fair Pay Agreement page** says negotiations start from April 2027 and the first agreement comes in 2028 to 2029.
   I couldn't verify these dates on GOV.UK, and they were on the page before this work. Should I verify them, soften
   them, or take them out until a tracker is built?

## What you need to do

1. **Search Console** (carried over from Phase 2): verify the site and take the baseline. The content plan should be
   re-ranked by real search data once there is some.
2. **Named reviewers**: add real people in CMS → People and pick a reviewer on each page. All 50 guides and rights
   pages have none. This is the biggest remaining trust gap.
3. **Each April and autumn**: enter the new rates in the CMS with their start date once they're confirmed in law.
   The tools, `/updates/` and the April page all update from that one entry.

## Coming up (from the calendar)

- **1 January 2027:** the six-month unfair dismissal rule starts. The pages are already updated.
- **11 March 2027:** three visa pages are due for review. The monthly check will fail from then if they aren't reviewed.
- **1 and 6 April 2027:** new rates.
  - The minimum wage is already entered.
  - SSP, tax and the redundancy cap are still to come.
- **19 June 2027:** pay, legal and clinical tools are due for their 6-monthly review.

## Still open

- Nine tool guides are still to write: five non-clinical and four clinical. Also still to write:
  - the children's home series (8 pages);
  - reg 44 and reg 45;
  - SCCIF;
  - CQC quality statement checklists;
  - the registered manager guides;
  - Care Certificate and careers;
  - pages for each nation's regulators.

  All are in `CONTENT-PLAN.md` with the source to check against.
- Some official sites (gov.scot, Social Care Wales) block automated checks, so content about them needs checking by hand.
- Carried over from earlier phases:
  - the body map can't be used by keyboard alone;
  - the CSP still allows inline scripts;
  - no manual screen-reader test has been done.
