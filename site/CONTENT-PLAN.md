# Content plan (Phase 3)

Written 19 December 2026. This is the backlog for new content, in priority order, with the evidence for each item,
what has to be checked, and who has to approve it. It follows the brief's rule: validate each idea first, and
prioritise topics where a tool or template already exists.

**Nothing here is published until the owner approves it.** Drafts are written with `draft: true` (or kept in
`src/drafts/`). The live build leaves them out, and `npm run test:seo` fails if one gets in. To read them, run
`npm run preview:drafts` and open `dist-drafts/`. Each draft shows a "Draft: not published" banner.

## How ideas were validated

- **Search demand.** Google autocomplete (UK) for 23 topic groups, saved in `research/autocomplete-2026-12-19.json`.
  Every group showed demand: autocomplete only suggests queries that people actually type. It shows that people
  search for a topic, not how many do.
- **Search Console data.** None yet: the site isn't in Search Console (see `SEARCH-CONSOLE.md`). Once it has
  4 to 8 weeks of data, re-rank this list by impressions and by queries where we rank 8 to 20 (page 1 or 2).
  **This is the brief's second validation step, and it is still open.**
- **Tool fit.** Each item says which tool or template it supports. A guide next to a tool gets the tool's traffic
  and links, and the tool gets the guide's.

## Priority 1: guides for tools that have none

| Tool | Guide | Status | Search evidence (autocomplete) | Needs |
|---|---|---|---|---|
| Holiday accrual calculator | Holiday entitlement and holiday pay | **Draft written** (`/rights/holiday-entitlement-and-holiday-pay/`) | "holiday pay irregular hours", "holiday entitlement care worker", "12.07 holiday" | Owner approval |
| Notice & redundancy calculator | Notice periods and redundancy pay | **Draft written** (`/rights/notice-periods-and-redundancy-pay/`) | "statutory notice period uk", "redundancy pay calculator" | Owner approval |
| Notification decision tool | Regulation 40 notifications | **Draft written** (`/guides/regulation-40-notifications-childrens-homes/`) | "regulation 40 notification", "reg 40 notification timeframe", "reg 40 notification ofsted" | Owner approval; ideally a children's home registered manager to read it |
| Incident assessor | CQC statutory notifications (adult services) | Not started | "cqc notifications", "cqc statutory notifications" | Check against the CQC Regulations 2009 regs 16 to 18 and CQC guidance |
| Working time checker | 48-hour week, opting out, rest breaks | Partly covered by `/rights/rest-breaks-and-long-shifts/` and `/rights/secondary-employment-48-hour-week/` | "48 hour week opt out" | Add a worked example only |
| Training matrix | Mandatory training for care workers | Not started | "mandatory training for care workers uk" | Check against Skills for Care's core and mandatory training guide |
| CPD log | NMC revalidation for nurses in care homes | Not started | "nmc revalidation" | Check against NMC guidance |
| Body map | Using a body map for safeguarding | Not started | "body map safeguarding", "body map template" | Safeguarding lead to review |
| NEWS2 calculator | NEWS2 in care homes | Not started | "news2 care home", "news2 score of 5" | **Clinical**: needs a named clinical reviewer and owner approval before writing. Source: Royal College of Physicians NEWS2 |
| Fluid balance chart | Fluid charts and dehydration | Not started | "fluid balance chart example" | **Clinical**: as above. Sources: NICE, NHS |
| Bowel chart | Using the Bristol Stool Chart | Not started | "bristol stool chart type 6" | **Clinical**: as above |
| Repositioning chart | Repositioning and pressure ulcers | Not started | "repositioning chart for pressure ulcers" | **Clinical**: as above. Source: NICE CG179 |

## Priority 2: the April page (every year)

- **Draft written**: `/what-changed-in-april/`, at the same address every year (`src/drafts/what-changed-in-april.astro`).
- It takes its figures from `rates.json` and `pay-rules.json`, the same data the tools use, so it can't disagree
  with them. Anything not yet entered (2027 SSP, 2027-28 tax, the 2027 redundancy cap) shows "To be confirmed".
- Evidence: "minimum wage april 2027" and its variants; "statutory sick pay 2026" and its variants.
- Each year: enter the new rates in the CMS when they're confirmed in law, update the list of Employment Rights Act
  changes in the page, and re-check the sources.

## Priority 3: children's homes

| Item | Evidence | Notes |
|---|---|---|
| "How to open a children's home in England" series: registration, location assessment, Statement of Purpose, fit person interview, staffing and qualifications, start-up costs, planning permission, timelines | "how to open a children's home uk", "children's home registration ofsted" | Eight pages. Sources: Ofsted registration guidance, Children's Homes Regulations 2015 (regs 16, 28, 46 and Schedule 1), the Guide to the Children's Homes Regulations. Start-up cost figures must come from a dated, cited source or be left out. Links into the premium children's home pack |
| Regulation 44 visits explained | "regulation 44 visitor", "reg 44 visits" | Reg 44 text and the Guide |
| Regulation 45 review of quality of care | "regulation 45 report" | Reg 45 text and the Guide |
| SCCIF preparation | "sccif", "ofsted inspection children's home" | Ofsted's SCCIF children's homes guidance; dated |
| Free sample premium documents | "children's home policies and procedures template" | **Owner decision**: which documents to give away, and the licence wording |

The quality standards are already covered by `/guides/childrens-homes-quality-standards/`.

## Priority 4: adult social care

| Item | Evidence | Notes |
|---|---|---|
| Evidence checklists for each CQC quality statement | "cqc quality statements examples", "cqc quality statements safe" | Extends `/guides/cqc-single-assessment-framework/`. Source: CQC website. CQC has been revising the framework, so check what is current before writing |
| Registered manager guides: registration, fit person interview, notifications, audits | "cqc registered manager interview questions", "cqc registered manager fit person interview" | Source: CQC |
| Adult-services premium pack | "care home policies and procedures" | **Owner decision before any work** (the brief says to raise it first) |

## Priority 5: workforce and rights

| Item | Evidence | Notes |
|---|---|---|
| Fair Pay Agreement tracker | "fair pay agreement social care" | The existing page says negotiations start from April 2027 and the first agreement comes in 2028 to 2029. **Not yet verified.** Verify against GOV.UK before building a tracker. The GOV.UK timeline says the Adult Social Care Negotiating Body is set up by January 2027 |
| Overseas workers: sponsorship changes, switching employer, licence revoked | "care worker visa changes 2026", "health and care worker visa change employer" | Pages exist; review against the current Immigration Rules and Home Office guidance (they're due by 11 March 2027) |
| Care Certificate standards, Level 2 to 5 routes, interview questions, careers | "care certificate standards", "care certificate standards 16" | Source: Skills for Care. Links into the courses |
| Shift cancellation pay, guaranteed hours | "shift cancellation pay", "do you get paid for a cancelled shift" | No start date yet: GOV.UK says timing will be set after consultation. Write when the regulations are published |
| Employment Rights Act changes as they come in | "employment rights act 2025 changes" | See the calendar below |

## Priority 6: UK nations

- **Done:** the Wales, Scotland and Northern Ireland topic page now has a table of every tool against each nation,
  from the tool register (`nations` in `tool-reviews.json`, editable in the CMS). Every tool page already says
  where it applies. A build check makes sure every tool has a value for each nation.
- **Next:** pages for each nation's regulator and registration body (Care Inspectorate Wales, Care Inspectorate
  Scotland, RQIA; Social Care Wales, SSSC, NISCC), key law and pay differences. The current nation guides cover
  workforce registration. Some official sites blocked our checker (see `PHASE-2-REPORT.md`), so check those by hand.
- Northern Ireland holiday, SSP and working-time rules: the tools say "own rules, check nidirect". A short
  NI page for each would close that gap.

## Content calendar

Dates checked on 19 December 2026 against the GOV.UK Employment Rights Act timeline update (18 December 2026)
and the rates in `rates.json`. "Usually" items are patterns from past years, not confirmed dates: confirm each one when it's announced.

| When | What | Action |
|---|---|---|
| 1 January 2027 | Unfair dismissal: six-month qualifying period; duty to tell workers they can join a union; tipping changes | Rights pages already updated where they mention it. Add a short legal update when it starts |
| By January 2027 | Adult Social Care Negotiating Body set up | Update the Fair Pay Agreement page (verify first) |
| 31 January 2027 | Non-disclosure agreements | Legal update |
| March 2027 | Fire and rehire | Legal update; check the disciplinary and grievance pages |
| 11 March 2027 | Three visa pages due for review | Review against the Immigration Rules |
| 1 April 2027 | New minimum wage rates (already in the tools) | Publish the April page if approved; check the sleep-in and home care pay pages |
| 6 April 2027 | New tax year, SSP and redundancy cap | Enter the confirmed figures in the CMS; the April page fills in by itself |
| April 2027 | Bereavement leave including pregnancy loss; collective redundancy threshold; blacklisting; gender and menopause action plans | Write rights pages when the regulations are published |
| 30 April 2027 | Mileage page due for review | Review |
| 19 June 2027 | The three new drafts are due for their first review (if published) | Review |
| Every 6 months (next 19 June 2027) | Pay, legal and clinical tools are due for review | The monthly CI run fails if any is overdue |
| October 2027 | Flexible working; pregnancy and new mother dismissal protections | Update `/rights/flexible-working-requests/` |
| Usually autumn | Budget and Low Pay Commission recommendation for the next April | Add next year's rates to the CMS with their start date once confirmed |
| December 2027 | Umbrella company regulation | Update `/rights/agency-workers-rights-in-care/` |
| Not yet set | Guaranteed hours, shift notice and cancellation pay | Write when timing is announced |

## How content is kept current

- Every guide, rights page, course and template has a review date (its `review_due`, or 12 months after it was
  last reviewed or updated). The page shows "Next review due" and a "Report an error on this page" link that
  fills in the page address on the form.
- `npm run test:content` fails when anything is overdue and warns a month ahead. It runs on every change and on
  the 1st of each month (`.github/workflows/site.yml`). GitHub emails the repository owner when the scheduled run fails.
- It also fails when the minimum wage, tax, SSP or redundancy figures are more than 13 months old, or a tool's
  review is overdue.
- Still missing: a **named reviewer** on each page. Add people in the CMS (Data → People) and pick a reviewer on each page.
