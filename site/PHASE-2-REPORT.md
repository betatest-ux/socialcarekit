# Phase 2 report: SEO foundations

Date: 19 December 2026. Branch: `claude/hopeful-meitner-37i934`. Each change is listed in `CHANGELOG.md`.

**Status: the code work for Phase 2 is done.** The rest needs your Google and Microsoft accounts, or your decisions; see below. Phase 3 has not started. The brief asks for a Search Console baseline before content changes, so Phase 3 should wait for that reading.

## What was checked, and the result

| Brief item | Result | Kept right by |
|---|---|---|
| Indexing | 156 pages in the sitemap; none marked noindex. Utility pages are noindex and left out of the sitemap. `sitemap.xml` and robots.txt fixed in Phase 1 | `test:seo` §1, `test:content` |
| Titles and descriptions | All unique. 9 tool titles rewritten to lead with the search term. Course module titles made consistent | `test:seo` §2; patterns in `TITLES.md` |
| Structured data | 11 types across 156 pages. 3 problems fixed: null breadcrumb item; Story Builder FAQ markup that didn't match the page; Article image. Product, Course and Article details completed | `test:seo` §4 checks every page |
| Trust signals | Linked sources on every guide; editorial policy; legal updates log; fuller About page; author and reviewer support (no names added) | `test:seo` §8; `test:sources` monthly |
| Social sharing | Own share image per page (156) plus Open Graph and Twitter/X card tags | `test:seo` §3 |
| Internal linking | Tools ↔ guides, rights pages, templates and courses, both ways; topic hubs; no orphans | `test:seo` §7 |
| Content in the served HTML | All 21 tool pages have their explanation and FAQs in the HTML as served (250+ words) | `test:seo` §5 |
| Crawlable listings | Templates, guides, rights, tools and courses use plain links; no filtered-URL links; self-canonicals | `test:seo` §6 |
| Search Console baseline | Can't be done from here: it needs your account. Setup steps and a baseline template are in `SEARCH-CONSOLE.md` | Monthly review in the same file |
| Links and mentions | Target list and three draft messages in `OUTREACH.md`. **Nothing sent** | Tracking table in the same file |

All other suites still pass on the final build:
- content checks: 31
- calculators: 63
- privacy audit: no data sent, no third parties, no cookies
- accessibility: all 156 pages in light and dark mode, 0 violations
- smoke test: 98
- sources: 97 of 97 open

## What you need to do

1. **Verify the site in Google Search Console and Bing, and submit the sitemap.** Then record the baseline 28 days later, before Phase 3 content changes start (`SEARCH-CONSOLE.md`).
2. **Add named authors and reviewers** (CMS → People), then pick them on each guide (Written by / Reviewed by) and course. Only real people with real qualifications. This is the biggest remaining trust gap for pay, legal and clinical content, and I could not supply it.
3. **Review and send the outreach** (`OUTREACH.md`). Check each organisation's contact route first, and finish the launch items in `GO-LIVE-REPORT.md` before sending.

## Needs your decision or confirmation

- **Editorial policy wording** (`/editorial-policy/`). It describes what the site does: sources, review cycles and automatic checks. It also commits you to two things: checking every error report against the source, and logging corrections on `/updates/`. Please confirm you're happy to commit to those, or tell me what to change.
- **About page:** "built and maintained by people with direct experience of the UK social care sector" was already on the page. I kept it, but I can't verify it. Please confirm it, or I'll remove it.
- **Tool rich results:** Google only shows the "software app" rich result with ratings or reviews. The tools have none, and I haven't invented any. The markup is still valid.
- **Product rich results:** Google may ask for a returns policy for the document pack. That depends on the open terms-of-sale decision from Phase 1, so I left it out.
- **13 citations have no link.** They are mostly guidance documents with no stable official address, older court cases, and sites that block automated checks (gov.scot, Social Care Wales, NHS England). They are still listed, just not linked. You can add addresses in CMS → Source links.

## New things to know

- **Share images** are drawn when the site is built (`src/og/`). This uses one new **build-time** library, `@resvg/resvg-js`, and the site's own open-licence fonts. Nothing new runs in visitors' browsers, so there is no third-party script or tracker. The images add about 7 MB to the deployed files.
- **New CMS entries:**
  - People
  - Source links
  - Legal updates and corrections
  - Related links (tools ↔ guides, templates, courses)
  - Written by / Reviewed by / Reviewed on fields on guides and rights pages
- **New pages:** `/editorial-policy/` and `/updates/`, linked from the footer. The updates page adds rate changes automatically, from the same data the tools use.

## Still open

- The body map can't be used by keyboard alone.
- The CSP still allows inline scripts.
- There are two minor calculation edge cases.
- No manual screen-reader test has been done.

All four were carried over from Phase 1.
