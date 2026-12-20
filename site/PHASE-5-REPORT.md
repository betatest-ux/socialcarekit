# Phase 5 report: ongoing governance

20 December 2026. Brief, Phase 5:
- **Monthly:** Search Console review, broken-link crawl, uptime and error review, dependency and security updates.
- **Quarterly:** accuracy review and accessibility regression.
- **Annually and on any law change:** rates, tests, review dates, changelog and subscribers.
- **Always:** a register of every legal and clinical source, with the pages and tools that depend on it.

The procedures are in `GOVERNANCE.md`, and the change details in `CHANGELOG.md`.

## What was checked

| Check | Result |
|---|---|
| Content | 45 passed |
| SEO | 33 passed |
| Calculators | 94 passed |
| Privacy audit | Nothing typed leaves the browser |
| Accessibility (170 pages × 2 views) | 0 violations |
| Smoke test against the Worker | All checks passed |
| Sources (163) | 161 open. SSSC and RQIA refuse automated checks and are listed to open by hand. One broken link was found and fixed |
| `npm audit` | 4 moderate, 0 high or critical. See "Still open" |

## What was fixed
- **Broken HMRC "490: employee travel" link on the live mileage page.** It now points to the current GOV.UK collection page.

## What was added

| Brief item | Now |
|---|---|
| Register of every legal and clinical source and what depends on it | `SOURCE-REGISTER.md`, generated (`npm run sources:register`). A content check stops it going out of date |
| Monthly broken-link crawl | `test:sources` opens all 163 official sources monthly in CI |
| Monthly dependency and security updates | Dependabot pull requests monthly, plus a monthly `npm audit` in CI |
| Monthly uptime and error review | Optional uptime workflow (switch on with `SITE_URL`). Worker logs were already on. The by-hand steps are in `GOVERNANCE.md` |
| Monthly Search Console review | Already in `SEARCH-CONSOLE.md` §3, and on the monthly list |
| Quarterly accuracy review | `npm run governance` lists what's due. `GOVERNANCE.md` says how to review |
| Quarterly accessibility regression | The full automated run is on every push. A by-hand keyboard and screen reader check is on the quarterly list |
| Annual rates and law changes | Content check for April figures, governance report table, and a step-by-step April procedure |
| Notify subscribers | `/updates/rss.xml` now. The newsletter step is in the April procedure, for when Brevo is set up |

## Still open, and decisions for you

1. **Rates for April 2027.**
   - **In:** the National Living Wage (£13.21 from 1 April 2027).
   - **Proposed but not final:** GOV.UK's "Proposed benefit and pension rates 2027 to 2028" (11 November 2026) gives:
     - SSP £127.55 a week;
     - SMP and SPP £201.11 a week;
     - earnings threshold £133.

     I haven't added these: they're proposals until Parliament approves the uprating order, usually in February or March.
   - **Not yet added:** tax and NI thresholds for 2027-28, the redundancy cap, and Ofsted fees.
   - The governance report shows these as "Not yet". The content checks will fail from mid-April 2027 if they're still missing.
2. **Switch on the uptime check:** add the repository variable `SITE_URL` once the domain points at Cloudflare.
3. **Dependabot will open pull requests** on this repository each month. Merge them when the checks are green.
4. **`css-what` advisory (moderate, build time only).**
   - **Fix offered:** a downgrade of Astro.
   - **What I did:** left it; nothing in it runs on the live site.
   - **Next step:** re-check when Astro updates.
5. **13 key legislation citations have no link.** They're listed in `SOURCE-REGISTER.md`. Some are case law or documents
   without one official page. An editor can add Source links where there is one.
6. **48 sources linked in page text have no recorded check date.** They're opened monthly, but nobody has recorded checking
   their content. They'll get dates as pages come up for review.
7. **Still open from earlier phases:**
   - seller details;
   - named reviewers;
   - terms of sale for premium access;
   - the public repository exposing the premium template file (Phase 4 report, item 4);
   - the CQC framework guide review.
