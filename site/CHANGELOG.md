# Changelog

Changes to the live site (`site/`). Newest first. Each entry says what was wrong, what changed, and how it is now checked.
Legal, pay and clinical items list the primary source and the date it was checked. The full list of sources for each tool is in
`src/data/tool-reviews.json`, which is shown at the foot of each tool page.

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
