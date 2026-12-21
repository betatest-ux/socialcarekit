# Phase 1 report: launch blockers

Date: 19 December 2026. Branch: `claude/hopeful-meitner-37i934`. Details of every change are in `CHANGELOG.md`.

**Status: the code work for Phase 1 is done. Launch still depends on the owner items below; the first three in particular.**
As the brief requires, Phase 3 has not been started; it waits for your sign-off on Phase 1.

## Inventory

- **Stack:** Astro 7 static site in `site/`, with tools as plain browser scripts in `public/assets/js/tools/`. The old PHP app (`app/`, `public/`) is no longer used.
- **Hosting and deploy:** a Cloudflare Worker with static assets. A push to `main` builds and deploys. The Worker only handles `/api/*`: forms (sent through Cloudflare Email), the Brevo newsletter, signed certificates, and CMS login.
- **Content model:** Sveltia CMS at `/admin/` commits to GitHub. Content collections: guides, rights, templates, topics, courses and pages. Data files: `rates.json`, `pay-rules.json`, `premium.json`, `seo.json` and the new `tool-reviews.json`.
- **Counts:** these were previously typed by hand. They are now computed at build time (`src/lib/counts.ts`).
- **Review dates:** these were previously typed into each tool page. They now come from `tool-reviews.json`, along with the sources and dates checked.
- **Tests:** before this work there was a smoke test only. There are now six suites (listed below), run in GitHub Actions.

## What was checked, and the result

| Check | Result |
|---|---|
| Smoke test (98 checks: forms, offline, my kit, settings) | pass |
| Calculator known-answer tests (63) | pass |
| Content checks (31: reviews, rates, sitemap, titles, links, counts) | pass, with a warning that the seller details are empty |
| Privacy audit (24 tool and kit pages) | no data sent, no third parties, no cookies |
| Accessibility (all 153 pages, light and dark, WCAG 2.2 AA, axe) | 0 violations |
| Performance on a mid-range phone over 4G | LCP 0.8–1.2 s, CLS 0, 144–189 KB per page |
| Source links (26) | all open |
| Every pay, tax, NI, SSP, redundancy and NMW figure against gov.uk and legislation.gov.uk | all correct, none changed |
| Notification and incident tools against the Children's Homes Regs 2015 and CQC Regs 2009 | several errors found and fixed |
| Working Time Regs 5, 6, 12 and 15B | three errors found and fixed |
| 31 template downloads (Word, LibreOffice, python-docx) | all open; author metadata fixed |

## Must be done before launch (owner, in the Cloudflare dashboard)

1. **Set `FORM_TO`** (step 3 of `SETUP-CLOUDFLARE.md`). Today `https://socialcarekit.com/api/health` shows `"email": false`, so contact, error-report and order messages are **being lost**. The forms now admit the failure rather than saying "thank you", but they still won't reach you.
2. **Set `CERT_SECRET`** (step 5b). Course certificates fail without it.
3. **Fill in the seller details** in the CMS (Premium → Seller): legal name, address, email. The privacy notice and terms use them to name the data controller. They are blank now, which is not compliant for selling or for UK GDPR. Also check whether you need to **register with the ICO** (ico.org.uk/fee).
4. **Always Use HTTPS** and a **www → socialcarekit.com redirect** (section 6b). At the moment, `http://` and `www.` serve duplicate copies of the site.
5. Optional but recommended (also section 6b):
   - a rate limit on `/api/`
   - an uptime monitor on `/api/health`
   - submit `sitemap.xml` in Google Search Console and Bing

## Needs an owner decision

I did not change these because the brief says to ask first.

- **NEWS2 licence:** RCP's terms ask for the chart to be reproduced unmodified and in colour. The tool shows its own table and links to the official chart. Options: ask RCP for permission, or replace the table with the link only.
- **Bristol Stool Scale:** permission from the rights holder for the adapted descriptions. They are credited now.
- **Terms of sale:** the Bespoke tier promises 12 months of updates, but the terms don't mention them. The terms also give no remedy if a document is delivered late. Changing terms is your call.
- **Repositioning chart:** it offers a 6-hourly option. NICE suggests at least every 4 hours for high-risk adults, and more often for children. There is also no note on checking darker skin tones. Adding this would be new clinical content, which needs your approval.
- **Fluid chart:** its warning thresholds don't come from NICE. Keep them, with the existing "tell the nurse" note, or remove them.
- **Incident assessor:** two pieces of wording go beyond the regulations. "Tell the social worker within 24h" is not in reg 35. "Call 999 for every death" doesn't fit expected end-of-life deaths. Changing either is clinical or regulatory wording.
- **Courses:** `reviewed_by` is blank on every course. Who should be named as reviewer?
- **Premium documents:** the files themselves are not in this repository, so I could not check them against the sales page.
- **Story Builder** ("coming soon") is in the navigation. Keep or hide it?

## Still open (no decision needed; next work)

- The body map can't be used by keyboard alone (WCAG 2.1.1). The accessibility statement says so and gives a workaround.
- A manual screen-reader and keyboard test has not been done; automated checks only.
- The Content Security Policy still allows inline scripts. Fixing this needs a small refactor.
- Two minor calculation edge cases:
  - The holiday calculator leaves out the leaving day when it works out the part year.
  - The notice calculator applies contractual notice to the employee.
- The Phase 2 (SEO) items that overlapped Phase 1 are done: sitemap, titles, descriptions and canonicals. The rest of Phase 2 has not been started.

## How to keep it right

- Each tool page shows its review date and sources. The CI build fails once a review is overdue (6 months for pay, legal and clinical tools; 12 months for the rest) or a rate is more than 13 months old.
- To update a rate or review: CMS → Data → Pay rates / Tool reviews. Record the source URL and the date you checked it.
- The source links are checked monthly, and the workflow can also be started by hand.
