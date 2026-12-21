# Phase 4 report: features

19 December 2026. Brief: `PHASE-4-PROPOSAL.md`. Owner's instruction: "Add all the features, brevo not setup yet so skip for now,
no embedding of tools by others at this time, let me configure and set things as premium from settings and make anything to do
with setting up children's home as premium. Ignore story builder for now too."

The details of each change, with sources, are in `CHANGELOG.md` under "Phase 4 features".

## What was checked

- **Every legal or pay figure in a new tool** was checked against its primary source on 19 December 2026:
  - GOV.UK: rates and thresholds for employers 2026-27, workplace pensions, approved mileage rates, Mileage Allowance Relief, and the
    DBS and right to work guidance;
  - legislation.gov.uk: HSCA 2008 (Regulated Activities) Regs 2014 reg 18, and Children's Homes (England) Regs 2015 regs 13, 31, 33,
    44 and 45;
  - Ofsted fees on GOV.UK;
  - the CQC assessment framework;
  - NICE NG249 and BAPEN, for the clinical tools.

  The sources are listed on each tool page and in `tool-reviews.json`.
- **Test results:**

  | Suite | Result |
  |---|---|
  | Content | 42 passed |
  | SEO | 33 passed |
  | Calculators | 94 passed |
  | Privacy audit (34 pages) | All pass: nothing typed reaches the network |
  | Accessibility (170 pages × 2 views) | 0 violations |
  | Source links | 121 of 121 open |
  | Smoke test against the Worker, with premium codes | All checks passed |

## What was fixed

- **Mileage rate on live pages.** The home care mileage guide, the home care topic and the acronym list said 45p a mile. From
  6 April 2026 it's 55p for the first 10,000 business miles. All three are corrected and listed on `/updates/`.

## What was added

1. **Premium, set from the editor** (Site settings → Premium access):
   - choose any tool or template to lock;
   - access codes are checked by the Worker, and locked files are served only with a signed key;
   - locked now: the children's home start-up cost calculator and the Young Person's Guide skeleton.
2. **Children's home start-up cost calculator** (premium). Ofsted fees are sourced. Every other cost is the user's own figure.
3. **Five pay tools:** overtime and enhanced pay, maternity and paternity pay, pension auto-enrolment, and mileage and travel.
4. **Five manager tools:**
   - supervision and appraisal tracker;
   - DBS and right to work tracker;
   - Reg 44 and 45 action tracker;
   - CQC evidence tracker;
   - staffing ratio and rota cost planner.

   The trackers keep data on the device, export CSV and calendar files, and are covered by the My Kit backup.
5. **Quick wins:** share and feedback on every tool, calendar exports from the training matrix and the CPD log, and a complete My Kit backup.
6. **Premium pack options in the editor:**
   - mark a pack as tailored, instant or subscription;
   - smaller bundles;
   - testimonials that show only with recorded permission.

   No prices, bundles or testimonials were added.

The site still promises free tools, no sign-up, works offline, and tool data stays in the browser. The one new network request is
the access code check, and only when a buyer types a code. The privacy notice says so.

## What I didn't build, and why

| Item | Reason |
|---|---|
| Newsletter automation, emailed samples | Brevo isn't set up (your instruction) |
| Embedding tools on other sites | Your instruction |
| Story Builder | Your instruction |
| Optional accounts | Not recommended in the proposal; you didn't ask for it |
| Falls risk tool | NICE NG249 rec 1.1.1: "Do not use falls risk prediction tools to predict a person's risk of falling." A score tool would go against this |
| MUST screening tool | BAPEN: free for non-commercial use only. Commercial use needs permission, a signed licence and a fee. This site sells packs, so it needs your decision and BAPEN's licence. BAPEN has its own free online calculator you could link to |
| Medication audit and MAR error checker | Clinical content needs a named clinical reviewer before publishing (brief rule 5). There's already a free MAR audit template |

## Still open, and decisions for you

1. **Set the premium secrets** in Cloudflare (`SETUP-CLOUDFLARE.md` §5d):
   - set `PREMIUM_SECRET` and `PREMIUM_CODES`, making codes with `npm run premium:code`;
   - until then, locked pages show the code box but no code works.
2. **Send codes to buyers.** Codes aren't created automatically when someone pays: you send each buyer a code. Doing it
   automatically after Stripe payment needs a Stripe webhook and new terms. That's your decision (rule 5).
3. **Terms of sale.** They don't mention access codes, instant downloads or subscriptions. Update them before:
   - you sell access to premium tools;
   - you switch any pack to instant or subscription.

   I haven't changed the terms (rule 5).
4. **Premium source files are public on GitHub.** The repository is public, and `public/files/templates/young-persons-guide-skeleton.docx`
   is in it. Only the built site locks the file, so anyone can download it from GitHub. To protect it, do one of these:
   - make the repository private (Cloudflare still deploys from it);
   - or keep premium files out of the repository and upload them another way.

   The same applies to the start-up calculator's script, although that has no value without the page.
5. **CQC framework.** CQC's own pages still show the single assessment framework, with 34 quality statements, last updated 22 May
   2025.
   - **What's changing:** CQC consulted in 2026 on separate frameworks for each sector, which would replace the quality statements.
   - **What I couldn't confirm:** from CQC's site, whether the new frameworks are live.
   - **Tracker:** the CQC evidence tracker is organised by the five key questions, which both frameworks keep.
   - **Guide:** the live guide "What CQC Looks for Under the Single Assessment Framework" needs a review once CQC confirms. I
     haven't changed it from memory.
6. **New regulatory wording on tool pages.** The tracker and planner pages summarise regulations: supervision, appraisal, Reg 44/45,
   DBS, right to work and staffing. All of it was checked against the sources above. They're published because you asked for the
   features, but please read them, as with any new legal content.
7. **Seller details** are still empty (warning since Phase 1). Fill them in before you sell.
8. **Prices for bundles and any instant or subscription packs** are yours to set in the editor.
