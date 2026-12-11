# Store listings: SocialCareKit

Copy these into App Store Connect and the Google Play Console. Character limits
are checked by `node store/check-listing.mjs`. Screenshots are in `store/screenshots/`
(regenerate with `node store/screenshots.mjs` while `npm run preview` runs in `site/`).

Avoid adding claims the site doesn't make: no "accredited", "CPD certified",
"Care Certificate", "CQC approved" or medical/diagnostic wording. The stores
(and the Advertising Standards Authority) treat those as claims you must prove.

## Shared details

- **App name:** SocialCareKit
- **Bundle / package ID:** com.socialcarekit.app
- **Primary category:** Education. **Secondary (Apple):** Productivity.
- **Price:** Free, no in-app purchases, no ads
- **Support URL:** https://socialcarekit.com/contact/
- **Marketing URL:** https://socialcarekit.com/
- **Privacy policy URL:** https://socialcarekit.com/privacy/
- **Age rating:** 4+ (Apple) / Everyone (Google). Reference material for professionals, with no user-generated content shown to others. In the questionnaires, answer "Medical/treatment information: infrequent/mild" because the guides mention medication and the charts record care.
- **Copyright (Apple):** 2026 SocialCareKit

## Apple App Store

**Subtitle** (30):
```
Tools & courses for carers
```

**Promotional text** (170, can be changed any time without review):
```
Free tools, courses and records for UK care workers. Check your pay, log your CPD, track training and keep charts, even with no signal.
```

**Keywords** (100, comma-separated, no spaces after commas):
```
care worker,carer,CPD log,training,sleep-in,NEWS2,fluid chart,payslip,social care,home care,nurse
```

**Description** (4000):
```
SocialCareKit is a free toolkit for people who work in UK social care: care workers, support workers, senior carers, nurses and managers in adult and children's services.

Everything you need on shift, in one place, and it keeps working with no signal.

MY KIT
Your own home screen: training that's due soon, your CPD hours, courses in progress, certificates, saved guides and the tools you use most. Back everything up to a single file and restore it on a new phone.

CHECK YOUR PAY AND RIGHTS
• Sleep-in pay and minimum wage checker
• Home care pay checker, including unpaid travel time
• Payslip checker for tax, National Insurance and pension
• Statutory Sick Pay, holiday, notice and redundancy calculators
• Working Time Regulations checker for your rota

RECORDS THAT STAY YOURS
• My training record, with phone reminders before courses run out
• CPD log, including a summary for NMC revalidation
• Training matrix for team leaders

CHARTS AND CARE TOOLS
• Fluid balance, repositioning and bowel charts (Bristol Stool Scale)
• NEWS2 score calculator with escalation guidance
• Body map, incident assessor and notification decision tool
• Picture cards, visual timetables and a visual timer

FREE COURSES
Short awareness courses (safeguarding adults and children, Mental Capacity Act, infection prevention and control, medication, record keeping) with a printable certificate of completion that anyone can check online.

GUIDES IN PLAIN ENGLISH
Practice guides, your rights at work, visas for overseas care workers, working in Scotland, Wales and Northern Ireland, and a glossary of 200+ care acronyms.

PRIVATE BY DESIGN
No account. What you type into a tool stays on your phone and is never sent to us. No ads and no tracking.

Guidance only: always follow your employer's policies and get professional advice for your own situation. Certificates are certificates of completion for awareness-level courses. They are not accredited qualifications and do not assess competence.
```

**What's new** (first release):
```
First release.
```

**App Review notes:**
```
No login is needed. Open the app once with a connection, then switch on Airplane Mode: My Kit, all 20 tools, the training record, CPD log, saved pages and course modules keep working. My Kit is a personal home screen (training due, CPD hours, courses, certificates, chosen tools) with backup and restore. Downloads and exports go to the native share sheet, and printing uses native printing. Training reminders: open My training record, tap "Turn on reminders" and allow notifications; the app schedules local notifications before each course is due.
```

## Google Play

**Short description** (80):
```
Free tools, courses and records for UK care workers. Works offline.
```

**Full description** (4000): use the Apple description above.

## Data safety (Google) and App Privacy (Apple)

| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes, a little (below). None is sold or used for advertising. |
| Contact form / report an error | Name, email address, message. Collected only when the person sends it; used to reply; not shared; can be deleted on request. Apple: Contact Info + Other User Content, linked to the person, not tracking. |
| Newsletter | Email address. Optional, double opt-in. Apple: Contact Info, linked, not tracking. |
| Course certificate | Name and assessment answers are sent to be marked and signed, then discarded (not stored). Google: "processed ephemerally". Apple: Name, not linked (not stored), not tracking. |
| Page counts | Cloudflare Web Analytics, anonymous page counts with no cookies or identifiers. Apple: Usage Data → Product Interaction, not linked, not tracking. Google: App activity → App interactions, Analytics, not shared. |
| Records, CPD log, charts, My Kit, training reminders | Not collected: stored and scheduled only on the device. |
| Encryption in transit | Yes (HTTPS only). |
| Account deletion | No accounts. |
| Tracking (Apple ATT) | No. |

## Screenshots

| Store | Size | Files |
|---|---|---|
| Apple iPhone 6.9" (required) | 1320 × 2868 | `screenshots/ios-6.9-*.png` |
| Google Play phone | 1080 × 2160 | `screenshots/play-phone-*.png` |
| Apple iPad 13" (the app supports iPad) | 2064 × 2752 | `screenshots/ipad-13-*.png` |
| Google Play feature graphic | 1024 × 500 | `screenshots/play-feature.png` |

Apple scales the 6.9" set down for smaller iPhones and the 13" set for smaller iPads.
