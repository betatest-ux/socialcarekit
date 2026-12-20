# Plan: "Offers & deals" section for care workers and carers

Status: plan only, nothing built yet. Written 20 December 2026.

## 1. What it is

A new section at **/offers/** on socialcarekit.com, which the app shows too.
It lists discounts, referral bonuses, free entitlements and support for:

- **paid care workers** (adult social care, home care, children's homes, supported living)
- **social workers and council care staff**
- **foster carers**
- **unpaid / family carers**

Each offer is a simple card: a picture, a title, one line on what you get, who
can get it, what it costs, the closing date (if any), and a **Get this offer**
button that goes to the external site. Filters at the top: *I am a…* (care
worker / social worker / foster carer / unpaid carer) and *category*.

## 2. How it fits the current site

The site is static (Astro), deploys to Cloudflare on every push to `main`,
and is edited in Sveltia CMS at `/admin/`. The app opens the live site, so
**anything added to /offers/ shows in the app straight away, with no app
update**. External links already open in the phone's browser.

### Data: one file per offer

New content collection `site/src/content/offers/*.md`, editable in the CMS
like guides. Fields:

| Field | Example | Notes |
| --- | --- | --- |
| `title` | Blue Light Card | |
| `provider` | Blue Light Card | |
| `headline` | Discounts at 18,000+ brands | the one line on the card |
| `category` | discount-card | discount-card, shopping, food, travel, days-out, money, energy, phones-tech, wellbeing, training, grants-support, entitlements |
| `audience` | [care-worker, social-worker, foster-carer] | drives the "I am a…" filter |
| `nations` | [] | empty = whole UK (reuses existing field) |
| `cost` | £4.99 for 2 years | free text |
| `eligibility` | Staff at a CQC/CIW/CI/RQIA-registered provider… | short, plain English |
| `how_to_claim` | markdown body | steps, proof needed |
| `image` | /files/offers/blue-light-card.png | uploaded in the CMS |
| `url` | https://… | the normal link |
| `referral_url` | https://… | optional: **your** affiliate / referral link. Used instead of `url` when set |
| `code` | KEYWORKER10 | optional discount code, with a copy button |
| `starts` / `expires` | 2027-01-31 | `expires` empty = ongoing |
| `verified_on` | 2026-12-20 | last time someone checked it still works |
| `featured` | true | pinned to the top / homepage |
| `monetised` | true | shows the "we may earn" label and adds `rel="sponsored"` |
| `draft` | false | |

### Pages and placement

- `/offers/` — the list, with filters, featured offers first, then newest.
- `/offers/{slug}/` — a detail page per offer (good for Google: people search
  "discounts for care workers", "blue light card for carers").
- **Header nav:** add "Offers" (`src/data/navigation.json`).
- **Homepage + My Kit:** a small "Deals for you" strip showing 3 featured offers
  that match the setting the person chose in My settings (the site already
  stores this, see `src/lib/audience.ts`).
- **Newsletter:** "Deal of the month" item (Brevo is already wired up).
- `/offers/how-we-make-money/` — the disclosure page (see section 5).

### Pictures

Use the logo or banner that each affiliate programme gives you (you are
licensed to use those). Where there is no affiliate pack, use a category
illustration instead of the brand's logo, drawn in the same style as the
site's own icons, so we don't use trademarks without permission.

## 3. Expired offers disappear automatically

Because the site is static, an expired offer could stay on a page until the
next deploy. Three layers stop that:

1. **At build time** offers past `expires` are left out of every page,
   the sitemap and search. The file stays in GitHub (history), hidden.
2. **In the browser** each card carries `data-expires`; a few lines of
   script hide any card whose date has passed, even on a cached page or
   in the app offline.
3. **Daily rebuild at 00:05** via a Cloudflare cron trigger on the existing
   Worker that calls a Workers Builds deploy hook. So a "closing 31 Jan"
   offer is gone from the HTML by 1 Feb.

Plus a **"Closing soon"** badge for offers ending within 7 days (drives
clicks), and the `/go/` link of an expired offer sends people to /offers/
with "This offer has ended" instead of a dead page.

### Stale-offer checks

- A nightly link checker (GitHub Action) visits every offer URL and opens
  an issue listing any that 404 or redirect to a home page.
- Any offer with `verified_on` older than 90 days shows in the CMS under a
  "Needs checking" filter, and the build prints a warning.

## 4. Keeping it updated: three levels

**A. You, in the editor (works from day one).** `/admin/` → Offers → New.
Fill the form, upload a picture, save. Live in about a minute.

**B. Me (Claude), when you ask.** Say "update the offers" and I research
current deals, check every existing one, add new files, mark ended ones, and
push to a branch so you can review before it goes live.

**C. Me, on a schedule.** I can set up a monthly scheduled task that does
level B by itself and leaves the changes on a branch for you to approve with
one click. Nothing goes live without your OK; deals change often and a wrong
"free" claim costs trust.

**D. Later: affiliate feeds.** Once you're approved on Awin (section 5), a
nightly script can pull the voucher/promotion feed for the programmes you've
joined, keep only key-worker / carer offers, and write them into the
collection as `auto: true` offers, each with the feed's end date. You'd still
see them in the CMS and could untick any you don't want.

## 5. Making money from it

### Ways to earn, best first

1. **Affiliate networks (the main earner).** Join **Awin** and **Webgains** as a
   publisher (free). Blue Light Card works with Awin, Webgains and others;
   Health Service Discounts and Discounts for Carers are sister schemes. You
   apply to each brand's programme; once approved, you get tracked links and
   earn a commission on sign-ups or sales. Rates are only visible after you
   log in as a publisher, so I could not confirm them. Also apply to
   retailers that already run key-worker deals (uniform/shoe suppliers,
   phone networks, gyms, meal kits, travel).
2. **Your own refer-a-friend codes.** E.g. Octopus Energy (£50 credit each),
   Chase (£50), Monzo, cashback sites (TopCashback/Quidco pay a referral bonus).
   **Read each scheme's terms first:** many say referral links are for friends
   and family only and must not be posted on commercial websites or ads, and
   break that and they can cancel your rewards or close the account. Use the
   ones that allow public sharing; for the rest, use the brand's affiliate
   programme instead.
3. **Click tracking that you control.** Every button goes through
   `/go/{slug}` on the existing Worker. It counts clicks (no cookies, fits the
   site's privacy promise), lets you swap a referral link in one place, and
   handles expired offers. You then see which deals earn.
4. **Paid featured listings (once traffic grows).** Care-sector businesses
   (uniforms, training providers, care recruitment, payroll apps) pay a flat
   monthly fee for a "Featured" spot, clearly labelled "Sponsored".
5. **Newsletter "Deal of the month"** with your affiliate link.

### Rules you must follow

- **Label it.** UK advertising rules (ASA/CAP code) and the CMA require
  affiliate and sponsored links to be clearly labelled. Each monetised card
  shows "We may earn from this link" and the link gets `rel="sponsored"`;
  plus a plain page explaining how the section is funded, linked from the
  footer and the existing disclaimer.
- **No credit, loans, investments, crypto or gambling.** Promoting credit
  and investments is a regulated financial promotion. Stick to current
  accounts, energy, cashback and discounts. Gambling doesn't belong on a care
  worker site anyway.
- **Never rank by commission alone.** Free official entitlements (section 6,
  "Money you may be owed") always sit alongside paid deals. That is what makes
  people trust the page and come back.
- **App stores:** linking out to discount sites is allowed in both stores;
  keep labelling the same in the app.

## 6. Starter list of offers to research and add

Checked against public sources on 20 Dec 2026. **Confirm each price and
condition on the provider's own site before publishing** (sources disagreed
on some prices, noted below).

### Discount cards and schemes

| Offer | Who | Cost | Earn from it? |
| --- | --- | --- | --- |
| **Blue Light Card** — discounts at 18,000+ brands | Staff of providers registered with CQC, Care Inspectorate Wales, Care Inspectorate Scotland or RQIA; social workers; foster carers; volunteers; retired staff with 4+ years' service | £4.99 for 2 years | Its refer-a-friend is only a prize draw entry. Ask its partnerships team / check Awin and Webgains for a publisher programme to promote sign-ups |
| **Health Service Discounts** — 1,500+ deals | NHS and healthcare staff, includes social care workers | Free | Sister scheme of Discounts for Carers; ask about an affiliate programme |
| **Discounts for Carers** | Paid and unpaid carers | Free | As above |
| **CarerSmart** (Carers Trust partner) | Unpaid carers | Free | No (charity) |
| **Carers Card UK** — discounts, emergency contact card | Paid and unpaid carers | £8–£10 for 2 years (sources differ) | Ask |
| **CEA Card** — a free cinema ticket for the carer | Carers of disabled people aged 8+ who get DLA, PIP, AA or AFIP | About £6 a year | No |
| **Max Card** — days-out discounts | Foster families and families of children with additional needs | Free via many councils | No (fits the children's services audience) |
| **Free carer tickets** at theatres, attractions, concerts | Carers accompanying a disabled person | Free, venue by venue | No; good guide content |

### Money you may be owed (free, no affiliate, high value)

These are the trust-builders; most fit the existing "Your rights" section,
and each card links to the right guide or tool on the site.

- **Uniform/laundry tax relief** (HMRC flat-rate expenses) if you wash your
  own uniform; claimable for up to 4 past years.
- **Mileage Allowance Relief** for home care workers using their own car when
  the employer pays less than 45p a mile. Links to the Home care pay checker.
- **Carer's Allowance and Carer's Credit** for unpaid carers (link to
  gov.uk for current rates and earnings limit).
- **Council Tax discounts** for some carers (link to the local council finder).
- **Free flu vaccine** for frontline social care staff (check this winter's
  eligibility on NHS.uk).
- **The Care Workers' Charity** grants for care workers in financial hardship
  (already mentioned in the burnout guide).
- **Learning and Development Support Scheme** (England) funded training for
  care staff, via employers: check whether it runs in 2027.

### Referral and sign-up bonuses (check public-sharing terms first)

| Offer | Reward found (mid-2026 sources) |
| --- | --- |
| Octopus Energy | £50 bill credit each |
| Chase current account | up to £50 |
| Monzo | £5–£50 (sources differ) |
| TopCashback / Quidco | referral bonus; also stack cashback with Blue Light Card |

### Categories to fill next (via Blue Light Card / affiliate networks)

Food and coffee on shift, work shoes and uniforms, phone and SIM deals,
car insurance and breakdown cover (home care drivers), gyms, holidays,
childcare, glasses, and wellbeing apps.

## 7. Build order

| Phase | What | Effort |
| --- | --- | --- |
| **1. Launch** | Offers collection + CMS form, /offers/ list and detail pages, filters, expiry hiding, disclosure page, nav link, 15–20 hand-checked offers | 1–2 days of build work |
| **2. Freshness** | Daily rebuild cron, link checker, "needs checking" view, "Closing soon" badge | ½ day |
| **3. Money** | `/go/` click tracking in the Worker, join Awin + Webgains, swap in approved links, homepage / My Kit strip, newsletter slot | ½ day of build work + waiting for approvals |
| **4. Automation** | Monthly Claude update task (review before live); Awin feed import once approved | ½–1 day |
| **5. Sponsors** | Featured paid listings once traffic justifies it | later |

### What I need from you

1. Go ahead to build phase 1 on this branch.
2. Sign up to Awin and Webgains as a publisher (needs your details, so you do
   this), and tell me which programmes approve you.
3. Your own refer-a-friend links that you're happy to publish, once you've
   checked their terms allow it.
4. Whether you want the monthly automatic update task (level C).

## Sources

- Blue Light Card eligible professions: https://www.bluelightcard.co.uk/en/eligible-professions
- Blue Light Card for social care workers: https://www.bluelightcard.co.uk/en/discounts-for-social-care-workers
- Blue Light Card for retired social care workers (price): https://www.bluelightcard.co.uk/en/discounts-for-retired-social-care-workers
- Blue Light Card refer-a-friend prize draw terms: https://www.bluelightcard.co.uk/en/refer-a-friend-prize-draw-ts-and-cs
- Blue Light Card on Webgains: https://www.webgains.com/public/en/bluelightcard
- Blue Light Card affiliate networks (AU site): https://www.bluelightcard.com.au/en/local-businesses
- Which? discount card comparison: https://www.which.co.uk/news/article/new-discount-app-launched-for-teachers-how-does-it-compare-aYUcH7Q7mJoE
- Hounslow carers discount sheet (Oct 2026): https://content.govdelivery.com/attachments/UKHOUNSLOW/2026/10/20/file_attachments/3824139/Adult%20Social%20Care%20Carers%20Discount%20Information%20Sheet%20with%20details%20of%20discounts_concessions_how%20to%20save%20money%20for%20unpaid%20carers%2020.10.26%20.pdf
- Solihull offers for care workers: https://www.solihull.gov.uk/adult-social-care/adult-social-care-commissioning/offers-support-and-discounts-care-workers
- Carers First, discounts for carers: https://www.carersfirst.org.uk/help-and-advice/topics/discounts-for-carers/
- PSPA carer cards handout: https://www.pspassociation.org.uk/wp-content/uploads/2025/08/PSPA-Handout-Carers-Cards-Passports.docx
- MoneySavingExpert NHS discounts: https://www.moneysavingexpert.com/deals/nhs-discounts-and-freebies/
- Refer-a-friend round-ups: https://coolcuration.com/best-referral-offers-uk-2026 , https://scrimpr.co.uk/refer-a-friend-offers/ , https://www.finder.com/uk/best-banking-offers
