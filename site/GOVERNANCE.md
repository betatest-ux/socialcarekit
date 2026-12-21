# Keeping SocialCareKit accurate: governance calendar

What to check, when, and how. Most checks run by themselves on GitHub. This page says what they cover, and what still
needs a person.

Rules that always apply:
- **Change legal, pay, clinical or regulatory content only after checking the primary source.** That means legislation.gov.uk,
  GOV.UK, Ofsted, CQC, Acas, HMRC, NICE or the Royal College of Physicians. Record the address and the date you checked it.
- **Keep the core promises:** free tools, no sign-up, works offline, and nothing typed into a tool leaves the browser.

## What runs by itself

| When | What | Where to see it |
|---|---|---|
| Every change pushed | Build, then the checks below | GitHub → Actions → "Site checks". A failure emails whoever pushed |
| 1st of each month | The same checks, plus the extra monthly ones below | Same workflow. The run summary shows the governance report |
| Monthly | Dependency update pull requests | GitHub → Pull requests, labelled `dependencies` |
| Every 3 hours, once switched on | Uptime: home page, a tool, the updates feed and `/api/health` | GitHub → Actions → "Uptime". Switch it on with the repository variable `SITE_URL` |

Every run checks:
- **content:** links, sitemap, review dates, April rates, and that the source register is up to date;
- **SEO;**
- **calculators**, against worked examples;
- **privacy:** nothing typed into a tool leaves the browser;
- **accessibility:** every page.

The monthly run also:
- opens every official source in `SOURCE-REGISTER.md`, a broken-link crawl of everything the site relies on (`npm run test:sources`);
- runs `npm audit`;
- writes the governance report.

GitHub turns off scheduled workflows in a repository with no activity for 60 days. If the monthly run stops appearing,
open Actions and press "Enable workflow".

## Monthly (about 30 minutes, first week of the month)

1. Open the latest monthly "Site checks" run and read the **governance report** in its summary, or run `npm run governance`. It lists:
   - reviews due in the next 90 days, and any overdue;
   - whether next April's rates are in;
   - sources with old check dates.
2. **Any failure in that run:**
   - **Source no longer opens:** find the page's new address, re-check every page and tool that `SOURCE-REGISTER.md` lists
     against it, then update the address and the "checked" date in the data file.
   - **"Open these by hand" list:** open those addresses in a browser. These are sites that refuse automated checks.
   - **Overdue review:** see "Reviewing a page or tool" below.
3. **Search Console:** follow `SEARCH-CONSOLE.md` §3 (coverage, Core Web Vitals, manual actions).
4. **Cloudflare:**
   - **Worker logs** (Workers & Pages → socialcarekit → Logs): look for errors on `/api/` routes. Logs are switched on in `wrangler.jsonc`.
   - **Forms:** confirm the form emails arrived (contact, report an error, premium enquiries).
5. **Dependency pull requests:** merge once their "Site checks" run is green. Security fixes first.
   - **Known advisory (December 2026):** moderate advisories in `css-what`, used by Astro through `svgo` at build time only. The
     only fix offered downgrades Astro. Leave it until Astro ships a fix.
6. **Error reports:** read everything that came in through "Report an error". Fix it using "When something is wrong" below.

## Quarterly (about half a day: January, April, July, October)

1. **Accuracy review of the tools and the most-read pages:**
   - **Tools:** all of them.
   - **Most-read guides and rights pages:** the top 10 in Cloudflare Web Analytics (last 90 days).
   - **How:**
     - open each source listed at the foot of the page, and check every figure and rule against it;
     - run the tool with the worked examples in `tests/calculators.cjs`;
     - then follow "Reviewing a page or tool".
2. **Accessibility regression:**
   - The full automated run is part of every CI run.
   - Also test by hand with a keyboard and a screen reader on one tool, one guide and the premium page.
   - Record any issue in `CHANGELOG.md` and fix it.
3. **Key legislation without a link:**
   - These are listed at the end of `SOURCE-REGISTER.md`.
   - Add a Source link (editor: Site settings → Source links) for any that have an official page.
4. **Premium:**
   - check that the codes in `PREMIUM_CODES` are still the ones you've sent out;
   - make test purchases through the enquiry and order journeys.

## Each April, and whenever the law changes

The yearly rates change in April. The governance report shows whether they're in. A content check fails if a usual change
date is more than a week past and there's no new entry.

| Rates | File (editor: Site settings) | Usual date | Primary source |
|---|---|---|---|
| National Minimum Wage and National Living Wage | `rates.json → nmw` | 1 April | gov.uk/national-minimum-wage-rates |
| Tax, NI, pension and employer NI thresholds | `pay-rules.json → tax_years` | 6 April | gov.uk "Rates and thresholds for employers" for the year |
| Statutory Sick Pay | `pay-rules.json → ssp` | 6 April | gov.uk "Benefit and pension rates" for the year |
| Statutory maternity and paternity pay | `pay-rules.json → statutory_parental` | Early April (5 April in 2026) | Same |
| Redundancy pay weekly cap | `pay-rules.json → redundancy_cap` | 6 April | The Employment Rights (Increase of Limits) Order for the year (legislation.gov.uk) |
| Approved mileage rates | `pay-rules.json → mileage` | 6 April, when changed | gov.uk "Rates and thresholds for employers" |
| Ofsted children's home fees | `ofsted-fees.json` | 1 April | GOV.UK Ofsted registration and annual fees pages |

Steps:
1. **When rates are announced** (usually October to March):
   - Add a new entry with its start date. Don't overwrite the old one: the tools pick the rate by date, so past dates still work.
   - Record the source and the date checked.
   - If a figure doesn't change, still add an entry for the new year. That's the record that someone checked.
   - Proposed rates (for example "Proposed benefit and pension rates") aren't final until Parliament approves the uprating
     order. Add them once it is made, usually February or March.
2. Run `npm run build`, `npm run test:calculators`, `npm run test:content` and `npm run sources:register`.
   - Add a calculator test for the new year with a worked example from the source.
3. **Rate changes on `/updates/`** are added automatically from the data. A correction or legal change that isn't a rate goes in
   Site settings → Legal updates and corrections, with sources.
4. Update every page that quotes the figure in its text:
   - search the content for the old figure, such as `194.32`, and check `/what-changed-in-april/`;
   - update their "updated" date.
5. Add a dated entry to `CHANGELOG.md`.
6. **Tell people.** The `/updates/rss.xml` feed updates itself. Once the newsletter (Brevo) is set up, also send subscribers a
   short note with a link to `/updates/`.

**A law change outside April** follows the same steps:
- find every page and tool affected using `SOURCE-REGISTER.md`, searching for the act or regulation;
- re-check each one;
- record the change on `/updates/` and in the changelog.

## Reviewing a page or tool

1. Open every source the page relies on. For tools, these are at the foot of the page; for guides, under "Key legislation".
2. Check each figure, date and rule against the source. Fix anything that's wrong, using "When something is wrong" below.
3. **Record the review:**
   - **Tools:** Site settings → Tool reviews & sources: set "reviewed" to today and update each source's "checked" date.
   - **Guides, rights pages, templates and courses:** set "Last reviewed" (and "Reviewed by" once named reviewers are set up).
   - **Source links:** update the "checked" date in Site settings → Source links.
4. Run `npm run sources:register` and commit `SOURCE-REGISTER.md` with the change. The content checks fail if you forget.

## When something is wrong

1. Check it against the primary source.
2. Fix the page or data.
3. If it could have affected what someone was paid or did:
   - add an entry to Site settings → Legal updates and corrections saying what was wrong and what changed;
   - add the same to `CHANGELOG.md`.
4. Add a test or check so it can't come back. For a calculator, add the case to `tests/calculators.cjs`.
5. If a release breaks the site, roll it back (SETUP-CLOUDFLARE.md §6b), then fix.

## Clinical content

Clinical tools and guides (NEWS2, fluid balance, medication, infection control) need a named clinical reviewer before anything
new is published or a rule changes.
- Licences and rules checked so far: NEWS2 is attributed to the Royal College of Physicians.
- **MUST:** BAPEN requires a licence for commercial use.
- **Falls risk tools:** NICE NG249 recommends against using them to predict falls.
- Check these again when the source is updated.

## Files

| File | What |
|---|---|
| `SOURCE-REGISTER.md` | Every official source and what depends on it (generated: `npm run sources:register`) |
| `scripts/governance-report.mjs` | The monthly report (`npm run governance`) |
| `CHANGELOG.md` | Every change to legal, pay or clinical content, with sources |
| `src/data/tool-reviews.json` | Each tool's review date, cycle, sources and nations |
| `src/data/legal-updates.json` | Entries on `/updates/` and in its RSS feed |
| `SEARCH-CONSOLE.md` | Search Console checks |
| `SETUP-CLOUDFLARE.md` | Hosting, secrets, forms, premium codes, rollback |
