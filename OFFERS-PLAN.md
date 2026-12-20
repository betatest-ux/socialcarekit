# Offers section (/offers/)

Offers, discounts and support for care workers, unpaid carers, foster carers
and social workers. Built 20 December 2026. The app shows it too, because the
app opens the live site.

## What's there

- `/offers/`: cards with an icon (or a picture), what you get, who can get it
  and the cost. Filters: **I am** (care worker, unpaid carer, foster carer,
  social worker) and **Type**. Featured offers come first.
- `/offers/<name>/`: one page per offer with who can get it, the cost, where
  in the UK, a button to the provider's own website, how to claim, and the
  date it was last checked.
- "Offers" in the header menu and the footer, and offers appear in site search.

## Adding or changing an offer

In the editor (`/admin/`) → **Offers** → **New offer**. Each offer is a file in
`site/src/content/offers/`. Fill in the title, one-line summary, type, who can
get it, the link and (if it has one) the closing date, untick **Draft**, and
save. It is live in a minute or two.

Or ask Claude: "check the offers and add any new ones". Claude checks each one
on the provider's website and puts the changes on a branch for you to review.

## Closing dates

An offer with a **Closing date** comes off the site by itself the day after:

1. Each build leaves it off the list, its page, search and the sitemap.
2. On pages built or saved before that day, the browser removes the card, and
   the offer's own page says "This offer has ended" instead of showing the button
   (`site/public/assets/js/site.js`).

An offer with a **Starts** date stays hidden until that day.
`tests/smoke.cjs` (section 18) checks this.

**Check again by** is a reminder for amounts that change each tax year
(Carer's Allowance, mileage rates): those offers are set to 6 April 2027.

## The offers published now (checked 20 Dec 2026 on each official site)

| Offer | For | Closes |
| --- | --- | --- |
| Blue Light Card | care workers, social workers, foster carers | — |
| Discounts for Carers | paid and unpaid carers, foster carers | — |
| CEA Card (free cinema ticket for the carer) | carers of disabled people | — |
| Max Card | foster carers, SEND families | — |
| Disabled Persons Railcard (companion third off) | carers | — |
| Carer's Allowance (£86.45 a week) | unpaid carers | check by 6 Apr 2027 |
| Carer's Credit | unpaid carers | — |
| Uniform tax relief (£125 / £80 / £60) | care workers | — |
| Mileage Allowance Relief (55p a mile, 2026/27) | home care workers, social workers | check by 6 Apr 2027 |
| Carer's leave (1 week unpaid a year) | working carers | — |
| Free flu vaccine (2026/27 season) | unpaid carers, care workers | 31 Mar 2027 |
| The Care Workers' Charity | care workers | — |
| Carers UK (free membership, helpline) | unpaid carers | — |
| Turn2us benefits calculator | everyone | — |

## Left out until they can be confirmed

These could not be checked on their own websites, so they are not on the site:

- **Health Service Discounts**: its website refused the check.
- **CarerSmart** (Carers Trust): its website refused the check.
- **Carers Card UK**: its website shows only "Coming soon".
- **Nimbus Access Card**, **National Trust Essential Companion**, **English
  Heritage companion entry**: pages moved or not found.
- **Social Workers Benevolent Trust**: website could not be reached.

## To fix elsewhere on the site

`site/src/content/rights/mileage-and-car-costs-home-care.md` still says the
approved mileage rate is 45p. GOV.UK says it is **55p** for the first 10,000
miles from the 2026 to 2027 tax year (45p before 6 April 2026).
