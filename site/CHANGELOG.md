# Changelog

Changes to the live site (`site/`). Newest first. Each entry says what was wrong, what changed, and how it is now checked.
Legal, pay and clinical items list the primary source and the date it was checked. The full list of sources for each tool is in
`src/data/tool-reviews.json`, which is shown at the foot of each tool page.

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
