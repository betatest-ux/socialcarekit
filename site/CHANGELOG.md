# Changelog

Changes to the live site (`site/`). Newest first. Each entry says what was wrong, what changed, and how it is now checked.
Legal, pay and clinical items list the primary source and the date it was checked. The full list of sources for each tool is in
`src/data/tool-reviews.json`, which is shown at the foot of each tool page.

## 19 December 2026: Phase 4 features

Full report: `PHASE-4-REPORT.md`. Done at the owner's request: "Add all the features". Skipped on the owner's instruction: newsletter
automation (Brevo isn't set up), letting others embed tools, and the Story Builder.

### Correction to a live page: approved mileage rate (checked 19 December 2026)
- **Was wrong:** the home care mileage page, the home care topic and the AMAP acronym entry gave 45p a mile for the first 10,000
  business miles. From 6 April 2026 the rate is **55p**. It stays 25p after 10,000 miles, 24p for motorcycles and 20p for bicycles.
- **Fixed:** the FAQ, table and worked example (6,000 miles at 25p: £1,800 short, £360 relief at 20%), plus a link to the new
  mileage calculator. Listed on `/updates/`.
- Sources: gov.uk/tax-relief-for-employees/vehicles-you-use-for-work; gov.uk/expenses-and-benefits-business-travel-mileage/rules-for-tax;
  gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027.
- **Now checked:** the rates are in `pay-rules.json → mileage`, editable in the CMS. The calculator tests cover both tax years.

### Premium tools and templates, set in the editor
- **What it does:** Settings → Premium access lists which tools and templates are locked. Locked pages stay public, so search
  engines and visitors can still find them. The tool's script and the template file are moved under `/p/` at build time.
- **Access:** the Worker serves `/p/` files only with a signed unlock key. Buyers type their access code once. The code is checked
  by `POST /api/premium/unlock` against the `PREMIUM_CODES` secret, and the key is kept in the browser for a year.
- **Locked now:** the new children's home start-up cost calculator and the Young Person's Guide skeleton. These are the
  children's-home set-up items. The Statement of Purpose skeleton stays free: it's the CQC (adult services) version.
- **Counts:** free counts no longer include premium items. Premium items show a "Premium" badge.
- **Privacy:** the privacy notice says the access code is sent to be checked. Nothing typed into a tool is sent.
- **How it's checked:**
  - Content checks: every premium item exists, every tool can be chosen in the editor, and every premium page is locked in the build.
  - Smoke test (§12c): locked until a code is entered, the script returns 403 without a key, a wrong code is refused, and
    unlocking works and is remembered.
  - Privacy audit: the unlock form is the only form that sends anything.

### New free tools
Each new tool lists its sources and review date (`tool-reviews.json`) and has FAQs, related links and nation coverage. Nothing typed
leaves the device. Tests are in `tests/calculators.cjs` (94 checks in all).

| Tool | Checked against (19 December 2026) |
|---|---|
| Overtime and enhanced pay calculator | NMW Regulations 2015 reg 10; NMW rates (GOV.UK) |
| Maternity and paternity pay calculator | GOV.UK SMP/SPP: £194.32 a week, lower earnings limit £129 |
| Pension auto-enrolment checker | GOV.UK workplace pensions: £10,000 trigger, £6,240 to £50,270 qualifying earnings, 3% employer and 8% total |
| Mileage and travel calculator | GOV.UK approved mileage rates and Mileage Allowance Relief |
| Supervision and appraisal tracker | HSCA 2008 (Regulated Activities) Regs 2014 reg 18; Children's Homes (England) Regs 2015 reg 33(4) (yearly appraisal) |
| DBS and right to work tracker | DBS guidance for employers (no official expiry date); DBS Update Service; Home Office right to work guide (follow-up checks) |
| Reg 44 and Reg 45 action tracker | Children's Homes (England) Regs 2015 regs 44 (monthly visits) and 45 (6-monthly review, report to Ofsted within 28 days) |
| CQC evidence tracker | CQC assessment framework (five key questions); see the report about the framework changing |
| Staffing ratio and rota cost planner | Employer NI 15% over £5,000 (GOV.UK 2026-27 rates); HSCA reg 18; Children's Homes Regs reg 13(2)(d) |

The four trackers share one engine (`tracker.js`, `Tracker.astro`). It provides a CSV export and import, a calendar (.ics) export, a
"Delete all" button, and soonest-first sorting. Each tracker's records are covered by the My Kit backup.

### New premium tool
- **Children's home start-up cost calculator.** The Ofsted registration and annual fees are from GOV.UK, effective 1 April 2026, in
  `ofsted-fees.json`. Every other amount is entered by the user: the tool sets no default costs.

### Quick wins
- **Every tool page:** "Share this tool" (native share or copy link) and "Was this right for you?". The "No" answer opens the
  report-an-error form for that tool. No tracking was added.
- **Calendar files:** from the training matrix (renewal dates) and the CPD log (NMC revalidation date).
- **My Kit backup:** now covers everything the tools keep on the device. A content check enforces this.

### Premium pack options in the editor (no prices or wording added)
- **How it's sold:** each pack can be marked tailored, instant download or yearly subscription. The price label and delivery line
  follow the setting.
- **Smaller packs (bundles):** shown only once a bundle has an ID, a name and a price. Bundles can be chosen on the order form,
  and the Worker accepts `bundle-…` values.
- **Testimonials:** shown only when the quote, the name, the permission box and the permission date are all filled in. A content
  check fails if a testimonial without permission appears on the page. None have been added.

### New data, editable in the CMS
- `pay-rules.json`:
  - `statutory_parental`;
  - `mileage`;
  - employer NI rate, secondary threshold (£5,000) and Employment Allowance (£10,500) for 2026-27.

## 19 December 2026: Phase 3 first batch published

The owner approved all four drafts, and they're now published:
- `/rights/holiday-entitlement-and-holiday-pay/`
- `/rights/notice-periods-and-redundancy-pay/`
- `/guides/regulation-40-notifications-childrens-homes/`
- `/what-changed-in-april/` (moved from `src/drafts/` to `src/pages/`)

How they're linked:
- Each is linked from its tool's "Free tools for this" list (`related.json`). The Regulation 40 guide is linked from both
  the notification decision tool and the incident assessor.
- The holiday and notice pages are in the Pay topic hub.
- The April page is linked from the Pay hub and `/updates/`.

Each has a shorter search title in `seo.json`; the page headings are unchanged. All checks pass on 160 pages.

## 19 December 2026: Phase 3 content (first batch, unpublished)

Full report: `PHASE-3-REPORT.md`. Backlog and calendar: `CONTENT-PLAN.md`.

### Legal corrections to live pages (checked 19 December 2026)
- **Resignation and constructive dismissal.** The unfair dismissal qualifying period is now given correctly: six months if
  your employment ends on or after 1 January 2027, two years before then.
  - Sources: Employment Rights Act 2025 s25 (legislation.gov.uk/ukpga/2025/36/section/25); SI 2026/559 regs 3 and 4; the GOV.UK
    timeline update of 18 December 2026.
- **Zero-hours contracts.** The page no longer gives a start date for guaranteed hours and shift cancellation pay. GOV.UK
  says timing will be set after consultation.
- **Flexible working.** The changes are now expected from October 2027, per the GOV.UK timeline.
- Both are listed on `/updates/` (`legal-updates.json`), with sources.

### Every page: review date and "report an error"
- Guides, rights pages and templates show "Next review due" and a "Report an error on this page" link. Courses
  show the link. The link opens the form with the page address filled in. The Worker accepts only our own guide,
  rights, template, course or topic addresses and adds the address to the email. The smoke test checks this, including
  that an outside address is ignored.
- The review date is the page's `review_due`, or 12 months after it was last reviewed or updated (`src/lib/review-dates.ts`).
- `npm run test:content` now fails if any guide, rights page, course or template is overdue for review. It warns one
  month ahead and counts pages with no named reviewer. It runs on every change and on the 1st of each month.
  To see what will fall due, run `TODAY=2027-04-01 npm run test:content`.

### Drafts
- Drafts (`draft: true`, or pages in `src/drafts/`) are left out of the live build. `npm run preview:drafts`
  builds everything into `dist-drafts/`, with a "Draft: not published" banner and noindex on each draft.
- New check (`test:seo`): no page with the draft banner, and no page from `src/drafts/`, is in the live build.
- `tests/a11y.cjs` can now check a preview build: `A11Y_DIST=dist-drafts A11Y_PAGES=/a/,/b/`.
- Four drafts, unpublished until approved:
  - `/rights/holiday-entitlement-and-holiday-pay/`. Checked against the Working Time Regulations 1998 regs 13, 13A,
    15B, 15F, 16 and 16A on legislation.gov.uk, and GOV.UK holiday entitlement.
  - `/rights/notice-periods-and-redundancy-pay/`. Checked against ERA 1996 ss86, 155 and 162 on legislation.gov.uk,
    the GOV.UK redundancy guide (notice, pay, the £751 and £783 caps, consultation, the trial period, time off), and `pay-rules.json`.
  - `/guides/regulation-40-notifications-childrens-homes/`. Checked against the Children's Homes (England)
    Regulations 2015, regs 2, 35 and 40, on legislation.gov.uk, and Ofsted's "Tell Ofsted about a serious incident"
    guidance (timescales, form contents, the phone line).
  - `/what-changed-in-april/`. It sits at the same address every year, and its figures come from `rates.json` and
    `pay-rules.json`. 2027 SSP, 2027-28 tax and the 2027 redundancy cap show "To be confirmed" until entered. The
    Employment Rights Act items match the GOV.UK timeline update of 18 December 2026.
- Two new verified source links (GOV.UK redundancy guide; Ofsted serious incident guidance). 102 sources now open.

### UK nations
- The tool register (`tool-reviews.json`) now records, for each tool, whether it works in England, Wales, Scotland and
  Northern Ireland ("Yes", "Own rules" or "No"). The value is editable in the CMS.
- The Wales, Scotland and Northern Ireland topic page shows this as a table of every tool. A content check makes sure every
  tool has all four values and appears in the table.

### Research and planning
- `research/autocomplete-2026-12-19.json`: Google autocomplete (UK) results for 23 topic groups.
- `CONTENT-PLAN.md`: prioritised backlog, tool-gap analysis, approvals needed, and a content calendar of checked dates.

## 19 December 2026: Phase 2 SEO foundations

Full report: `PHASE-2-REPORT.md`. New build check: `npm run test:seo` (31 checks, run in CI).

### Indexing, titles and descriptions
- Checked all 156 indexable pages:
  - none is marked noindex
  - every utility page (My Kit, Saved, My settings, search, certificates) is noindex and left out of the sitemap
  - all titles and descriptions are unique
- Nine tool titles now lead with the words people search for. For example, "Sleep-in Pay Calculator & NMW Checker" (was "Sleep-in Pay & Minimum Wage Checker"), "Statutory Sick Pay (SSP) Calculator" (no longer carries a year that goes out of date), and "Ofsted Reg 40 & CQC Notification Checker". The page headings are unchanged.
- Course module titles now use the same pattern as the rest of the site (`TITLES.md`).

### Structured data
- Breadcrumbs: the current page no longer has `"item": null`, which validators flag.
- Articles:
  - The image is now the page's own share image.
  - The author is a named person when one is set (Data → People); otherwise it is the organisation.
  - A named reviewer is given as `reviewedBy` with `lastReviewed`.
- Product (document pack): adds an image, a category and a seller. Availability follows whether sales are switched on.
- Course: the provider now references the Organization.
- The Story Builder FAQ markup didn't match the answers on the page. Both now come from one list.
- The build now checks every page's structured data, including that each FAQ question and answer is visible on the page.

### Share images
- Every indexable page has its own 1200×630 image, drawn at build time from its title, with a section label (`src/og/`). There are 156 images. Hidden pages keep the site-wide image.
- New build-only dependency: `@resvg/resvg-js`. Nothing new is loaded by visitors' browsers.

### Internal linking
- `src/data/related.json` (CMS: Related links) links each tool to its guides, rights pages, templates and courses. Each of those pages now shows "Free tools for this", linking back. The build fails if a link is missing in either direction.
- Checked:
  - topic hubs each link to 6 or more pages
  - there are no orphan pages
  - listings use plain links
  - no links point to filtered URLs, and every page is its own canonical
  - every tool page's explanation and FAQs are in the served HTML (250+ words)

### Trust signals
- 173 of the 186 legislation and guidance citations on guides and rights pages now link to the official text (`src/data/source-links.json`, 74 sources, each opened and its title matched on 19 Dec 2026). Every guide and rights page now links to at least one official source.
- New pages:
  - `/editorial-policy/`: sources, review cycles, corrections, independence.
  - `/updates/`: legal and rate updates, built from the same rate data the tools use, plus logged corrections.
  - Both are linked from the footer and the About page.
- The About page now covers how content is checked, how the site is paid for, and privacy. Named authors and reviewers appear there once added.
- Articles show "Written by" and "Reviewed by" with qualifications when the owner adds real people. None have been added.
- `tests/check-sources.mjs` now also checks the source links and the update sources (97 in total), with retries for slow servers.

## 19 December 2026: Phase 1 go-live work

### Tool accuracy (brief 1.1)

All tool figures were re-checked against the primary source on 19 Dec 2026. The rates in `rates.json` and `pay-rules.json` were already correct, so none changed. That check covered:
NMW from April 2026 and April 2027, tax, NI and Scottish bands for 2026-27, SSP of £123.25 or 80%, and redundancy caps of £751 for GB and £783 for NI under SI 2026/310.
The proposed 2027-28 SSP figure was **not** added because it is not yet final.

| Tool | Problem | Fix | Source (checked 19 Dec 2026) |
|---|---|---|---|
| Working-time checker | The night-work average divided by 7 days, ignoring the weekly rest reference period | The divisor is now 7 minus the weekly rest days, per reg 6(5) | legislation.gov.uk/uksi/1998/1833/regulation/6 |
| Working-time checker | The rest-break test used the shift span, not the hours worked | Uses hours worked (reg 12) | …/regulation/12 |
| Working-time checker | Opt-out notice wording was incomplete | Now says at least 7 days, and the agreed notice can't be more than 3 months (reg 5) | …/regulation/5 |
| Holiday calculator | Irregular-hours rounding wasn't explained | Adds the reg 15B(5) rounding note | …/regulation/15B |
| Notification tool | Several outcomes cited the wrong paragraph or listed the wrong people to tell | Reg 40(1), 40(3), 40(4)(a), (b) and (e) for children's homes, and CQC regs 16 and 18(2)(g) and 18(4A)–(4B), all re-done from the legislation. Every outcome now says "If in doubt, notify" | legislation.gov.uk/uksi/2015/541/regulation/40, /uksi/2009/3112/regulation/16 and 18 |
| Incident assessor | Restraint follow-up times were wrong | Reg 35(3): talk to the user and sign within 48 hours; talk to the child within 5 days | legislation.gov.uk/uksi/2015/541/regulation/35 |
| Incident assessor | Police involvement was not always marked notifiable | Now always notifiable (reg 40(4)(b) and CQC 18(2)(f)) | as above |
| NEWS2 | No attribution | RCP attribution and a link to the official chart | rcp.ac.uk NEWS2 page |
| Bowel chart | The scale had no credit, and the page claimed it was "in our own words" | Credits Lewis & Heaton 1997, and says the descriptions are "adapted from the published scale" | |
| All tools | Review dates were hand-typed in each page | One register, `src/data/tool-reviews.json` (CMS-editable), drives "Last reviewed", sources, "Where this applies" and the sitemap `lastmod` | |

Checks added:
- `tests/calculators.cjs`: 63 known-answer checks at fixed dates, covering every pay tool, NEWS2 bands, every notification path, and the April 2027 rate switch.
- `tests/content-checks.mjs`: fails the build if a tool review is overdue, a tool has no register entry, or a rate is more than 13 months old.
- `tests/check-sources.mjs`: opens every source URL. It runs monthly in CI, and it found one dead gov.uk link, which was replaced.

### Privacy (brief 1.2)

- Each tool page was audited by typing a marker value into every field and watching the network. No tool data leaves the browser, no third-party requests are made, and no cookies are set. That audit is now `tests/privacy-audit.cjs`.
- The privacy notice now says correctly that search words go in the page address, so they reach Cloudflare's logs. It lists Cloudflare, Stripe and Brevo as processors, and takes the controller's details from the seller details.
- My Kit has a **Delete everything on this device** button for shared work computers. The training matrix warns about shared devices.
- The worker no longer logs form subjects or Brevo response bodies.

### Forms (brief 1.3 / 1.6)

- Before this change, forms said "thank you" even when the message couldn't be sent. On the live site `FORM_TO` isn't set, so every message was being lost. Each form now shows "Sorry, that didn't send" (`?failed=1`) and gives the contact email.
- When newsletter sign-ups fall back to email, the page now says "request received" rather than "subscribed".
- Status notices are announced to screen readers and take focus.
- Sign-up text links to the privacy notice.

### Counts and claims (observed issues)

- Counts in titles, descriptions and the CMS now come from the content, through `{tools}`, `{templates}` and similar placeholders in `src/lib/counts.ts`. "Ten free tools" and "30+ templates" no longer drift. The content check fails if a number is typed into `seo.json`.
- The "Picked for you" heading no longer appears for visitors who have no picks.
- Premium copy no longer says the documents are guaranteed to pass registration.
- Course pages say "covers some of the topics in", not "maps to", and carry an awareness-level note.

### Licensing (brief 1.4)

- All 31 template files had a person's name in their author metadata. The author is now "SocialCareKit", and the generator script sets it.

### Technical (brief 1.6)

- `/sitemap.xml` returned 404. It is now written alongside `sitemap-index.xml`, and both are in robots.txt.
- Added an HSTS header.
- Titles follow one pattern (`TITLES.md`), checked by the content tests.
- Accessibility: axe found three serious problems: the visual-timer label, focus on scroll regions, and dark-mode contrast on the rota and premium pages. All three are fixed. All 153 pages now pass WCAG 2.2 AA automated checks in light and dark. The new `/accessibility/` statement lists the problems still known.
- New CI workflow, `.github/workflows/site.yml`: build, content, calculator, privacy and accessibility tests on every change, plus a monthly source check and a performance budget.
- `SETUP-CLOUDFLARE.md` has new section 6b, covering the dashboard settings that code can't change.
