# Phase 4 proposal: feature roadmap

Date: 19 December 2026. Branch: `claude/hopeful-meitner-37i934`.

The brief says to propose each feature to the owner with its effort and impact **before building**, so **nothing in
this document has been built yet**. For each item it gives:
- what already exists (checked in the code today);
- what the work would be, how much effort, and the likely impact;
- any decision the working rules say you must make first.

Every proposal keeps the site's promises:
- free;
- no sign-up;
- works offline;
- tool data never leaves the browser.

Where an item would send anything to a server, add a third party, or change prices, it's marked **Your decision**.

**Effort:**
- **S**: under a day
- **M**: 1 to 3 days
- **L**: 1 to 2 weeks
- **XL**: more than 2 weeks

All estimates include tests, and checking any figures against primary sources.

**Impact:**
- **High**: brings people back, or is searched for a lot
- **Medium**: useful to a clear group
- **Low**: nice to have

## Recommended first batch

If you approve these seven, I'd build them in this order. Together they're about 2 weeks of work.

| # | Item | Effort | Impact | Decision needed |
|---|---|---|---|---|
| 1 | Close two gaps in My Kit backup | S | Medium | None |
| 2 | Share a tool (copy link, phone share sheet) | S | Medium | None |
| 3 | Newsletter: law-change alerts, sign-up where people need them | M | High | Yes: 4 small choices (A1) |
| 4 | Overtime and enhanced-rate calculator | M | High | None beyond approval |
| 5 | Maternity and paternity pay calculator | M | High | None beyond approval |
| 6 | Pension auto-enrolment checker | S to M | Medium | None beyond approval |
| 7 | Children's home start-up cost and fee calculator (leads into the premium pack) | M | High for sales | Yes: which cost figures to use (C6) |

## A. Quick wins

### A1. Newsletter with law-change alerts
- **Exists:**
  - Sign-up is on `/contact/` and `/story-builder/` only.
  - The Worker uses Brevo double opt-in when Brevo is configured; otherwise it emails you the sign-up to add by hand.
  - Brevo handles unsubscribes, and the privacy notice already covers it.
  - There are no alerts yet.
- **Proposal:**
  - Add a short sign-up box to `/updates/`, `/what-changed-in-april/`, the pay and rights tools, and the rights index.
  - Offer two lists: "Law and pay changes" (a few emails a year) and "Children's homes".
  - Write a sending checklist into the content calendar: send an alert when rates are confirmed, each April, and when an Employment Rights Act change starts.
  - Add a smoke test for the sign-up.
- **Effort:** M. **Impact:** High. With no accounts, this is the main way to bring people back.
- **Your decision:**
  1. Is Brevo set up in Cloudflare (`BREVO_API_KEY`, template, list IDs)? If not, sign-ups arrive by email.
  2. Do you want one list or two?
  3. Who writes and sends each alert? I can draft them; you send them.
  4. Should the box sit on tool pages? It only sends the email address someone types into the box, never tool data.

### A2. Per-tool feedback ("Was this right for you?")
- **Exists:**
  - Every tool links to "Report an error in this tool", and `/updates/` is the public changelog (Phase 2).
- **Proposal, option a** (S):
  - Yes/No buttons. "No" opens the report form with the tool filled in; "Yes" does nothing except say thanks.
  - Nothing is sent unless the person sends the form.
- **Proposal, option b** (M):
  - Count yes/no anonymously in Cloudflare (Workers Analytics Engine or D1).
  - A click would be sent to our own server, so the privacy notice would need a line about it.
- **Impact:** Medium. It finds wrong answers faster.
- **Your decision:** a or b. I recommend **a**; it needs no privacy change.

### A3. Share and embed tools
- **Exists:**
  - Nothing. Embedding is blocked on purpose: `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`.
- **Share** (S, recommended):
  - Add a "Copy link" button and the phone's own share sheet, plus a "Link to this tool" snippet for employers, unions and trainers.
  - No third-party buttons or scripts.
- **Embed** (M):
  - Add an `/embed/<tool>/` version of the pay calculators, allowed inside other sites, with a link back.
  - Tool data still stays in the visitor's browser, but in another site's page. Some browsers then won't keep saved data between visits.
  - It also widens the security headers for those pages only.
- **Impact:** Share: Medium. Embed: Medium to High for links from unions and trainers.
- **Your decision:** embedding changes the security headers. Share first, embed later?

### A4. Calendar export
- **Exists:**
  - Shift rota: export the month or all shifts (.ics).
  - My training record: a reminder file for each course, plus phone reminders in the app.
- **Missing:**
  - The training matrix: a manager's export of team expiry dates.
  - The CPD log: an NMC revalidation date reminder.
- **Effort:** S each. **Impact:** Low to Medium.

### A5. Backup and restore to a file
- **Exists:** My Kit has a backup to a file and a restore, covering 13 kinds of saved data.
- **Gaps found:**
  - Phone reminder settings (`sck_reminders_v1`) aren't in the backup.
  - Visual timer recent timers (`sck_vt_recent_v1`) aren't in the backup.
  - Nothing checks that new storage is added to the backup.
- **Proposal:**
  - Add both.
  - Add a test that fails if any tool saves data the backup doesn't cover.
- **Effort:** S. **Impact:** Medium. People lose data when they change phone.

## B. New tools

Each pay or legal tool would be checked against GOV.UK and legislation.gov.uk, tested against official worked
examples where they exist, added to the tool register with sources and a review date, and given a guide and FAQs.

| Tool | Effort | Impact | Evidence and notes |
|---|---|---|---|
| Overtime and enhanced-rate calculator (nights, weekends, bank holidays; checks the average hourly pay doesn't fall below the minimum wage) | M | High | Common payslip question; reuses the minimum wage rules in the sleep-in and home care checkers |
| Maternity and paternity pay calculator (SMP, SPP, qualifying dates) | M | High | Needs the SMP and SPP rates added to `pay-rules.json` from GOV.UK; it would show "to be confirmed" the same way |
| Pension auto-enrolment checker | S to M | Medium | The thresholds are already in `pay-rules.json` and used by the payslip checker |
| Mileage and travel-time calculator | M | High for home care | Partly covered by the home care pay checker and the mileage guide. HMRC approved mileage rates must be verified |
| Staffing ratio and rota cost planner (managers) | L | Medium | No legal ratios for most adult services; must say so clearly. Uses minimum wage data for on-costs |
| Supervision and appraisal scheduler | M | Medium | Builds on the training matrix; stays on the device; calendar export |
| DBS and right-to-work renewal tracker | M | Medium | Right-to-work rules must be checked against Home Office guidance; stays on the device |
| Reg 44 and Reg 45 action tracker | M | Medium | Children's homes; pairs with the planned reg 44 and 45 guides |
| CQC evidence tracker by quality statement | L | High for managers | CQC has been revising the framework; check what is current first |
| Medication audit and MAR error checker | L | Medium | **Clinical:** needs a named clinical reviewer |
| Falls risk and MUST screening aids | M each | Medium | **Licence:** MUST is owned by BAPEN, and falls tools vary. Check the licence before building. **Clinical:** needs a reviewer |
| Children's home start-up cost and fee calculator | M | High for premium sales | See C6 |

## C. Premium growth

**Your decision** on all of these, because they involve prices or terms (rule 5).

| # | Item | Effort | Impact | Notes |
|---|---|---|---|---|
| C1 | Instant download of an untailored pack at a lower price | M to L | High | Needs a delivery method that doesn't expose files (e.g. signed, expiring download links from the Worker), Stripe set up, and new terms of sale wording. Phase 1's open item on seller details still applies |
| C2 | Sample documents for an email address | S to M | Medium | The premium form already has a "send me a sample" tick box, handled by hand. Automating it would use Brevo, which is already used for the newsletter. Which documents? |
| C3 | Annual update subscription for existing buyers | M | Medium | Recurring payments through Stripe; needs terms and a list of what changed each year |
| C4 | Testimonials and case studies | S | Medium | Only from real customers who agree in writing. I won't write any |
| C5 | Smaller bundles (policies only, registration only) | S | Medium | Mostly content in `premium.json`; prices are yours |
| C6 | Start-up cost and fee calculator | M | High | Every default figure (rent, staffing, Ofsted fees) needs a dated, cited source, or must be left for the user to enter. Ofsted registration fees can be checked on GOV.UK |

## D. Story Builder

- **Exists:** a launch list sign-up and a description page with placeholder screenshots. No app is built.
- **Proposal:** a written launch spec before any build, covering:
  - **Scope:** template stories, editing, A4 and A5 print.
  - **Pricing:** your decision.
  - **Image licensing:** symbols and illustrations need a licence that allows printing and sharing.
  - **Data handling:** photos of children are processed and stored only on the device, never uploaded. The page doesn't say this yet; it should, before launch.
  - **A progress email** to the launch list.
- **Effort:** S for the spec; XL to build. **Impact:** depends on your plans.

## E. Optional accounts

- **Recommendation:** not now.
- Cross-device sync is the only reason for accounts. My Kit backup and restore already covers moving to a new phone, and accounts would be the first time any tool data could leave the device.
- If you want sync later: make it optional, end-to-end encrypted (the server can't read it), and separate from the free tools.
- **Effort:** XL.

## What I need from you

1. Which items to build. The recommended first batch is above; you can add, remove or reorder.
2. The four newsletter choices in A1.
3. Feedback option a or b (A2), and whether to allow embedding (A3).
4. Premium items (C1 to C6): which ones you want, and the prices.
5. Whether you want a Story Builder spec now.
