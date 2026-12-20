# Moving socialcarekit.com to Cloudflare (free)

This folder is the new site. It replaces the PHP site on IONOS:

| Before (IONOS, £9/month) | After (Cloudflare, free) |
| --- | --- |
| PHP pages built on every visit | Pages built once by Astro when you push to GitHub |
| MySQL database | Markdown and JSON files in this folder |
| Admin panel at /admin/ | Sveltia CMS at /admin/: edits the files in GitHub for you |
| Contact and newsletter stored in MySQL | Emailed to you by a small Cloudflare Worker (`worker/index.js`) |
| Page counter | Cloudflare Web Analytics (no cookies) |

Every push to the `main` branch, including every save in the editor, rebuilds
and publishes the site in about a minute.

Do the steps **in this order**. The old site keeps running until step 8, so
nobody sees a gap.

---

## 0. Before you start: save what only the old site has

The old site keeps a few things in its database that are not in GitHub. In the
old admin panel (or phpMyAdmin on IONOS), export and keep:

1. **Newsletter subscribers** (table `newsletter_subscribers`, confirmed rows only).
   You will import them into Brevo in step 5, or keep the list somewhere safe.
2. **Contact messages and error reports** you haven't dealt with yet (table `contact_messages`).
3. **Anything you changed in the old admin panel after 16 August 2026** that isn't
   in GitHub: edited articles, new templates, new acronyms, new minimum-wage rates.
   The new site was built from the GitHub copy, which matches the live site as of
   10 December 2026.

Download counts and page-view counts are not carried over.

## 1. Put the domain's DNS on Cloudflare

You need this before anything else: Cloudflare can only serve the site and send
email for a domain whose DNS it runs.

1. Cloudflare dashboard → **Add a domain** → `socialcarekit.com` → **Free** plan.
2. Cloudflare copies your current DNS records. **Check the list against IONOS**,
   especially any `MX` records (your email) and `TXT` records. Keep them all for now.
3. At IONOS, turn off **DNSSEC** if it is on, and wait 24 hours.
4. At IONOS → Domains → `socialcarekit.com` → **Nameservers**: switch to custom
   nameservers and enter the two Cloudflare gives you.
5. Wait until Cloudflare shows the domain as **Active** (usually under an hour).

The old site still loads, because the copied DNS records still point at IONOS.

## 2. Connect GitHub so pushes deploy the site

1. Cloudflare dashboard → **Workers & Pages** → **Create application** → **GitHub**.
   Allow Cloudflare to see the `betatest-ux/socialcarekit` repository.
2. Choose the repository and fill in:
   - **Project name:** `socialcarekit` (must match `name` in `wrangler.jsonc`)
   - **Production branch:** `main`
   - **Root directory:** `site`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. **Save and Deploy.** When the build finishes, open the `socialcarekit.<you>.workers.dev`
   address it shows and click around. This is the new site; your domain still shows the old one.

Pushes to other branches build a **Preview** with its own address, so you can try
changes before merging.

## 3. Form emails (contact, report an error)

Form messages are emailed to you. On the free plan Cloudflare only sends to
addresses you have verified, which is exactly what we need.

1. Dashboard → **Compute** → **Email Service** → **Email Sending** → **Onboard Domain**
   → `socialcarekit.com` → **Done**. Cloudflare adds the SPF, DKIM and bounce records itself.
2. **Email Service** → **Destination addresses** → add the inbox you want messages
   to go to, and click the link in the email Cloudflare sends you.
3. Workers & Pages → `socialcarekit` → **Settings** → **Variables and Secrets** → **Add**:
   - Type **Text**, name `FORM_TO`, value: that inbox address. **Deploy**.
4. Test: send a message from `/contact/` on the workers.dev address. It arrives
   from `forms@socialcarekit.com` with **Reply** going to the sender (if they gave an email).

`https://<your site>/api/health` shows `"email": true` once this is set up.

## 4. Point the domain at the new site (the switch-over)

1. Workers & Pages → `socialcarekit` → **Settings** → **Domains & Routes** → **Add**
   → **Custom domain** → `socialcarekit.com`. Add `www.socialcarekit.com` too.
2. Cloudflare replaces the old `A`/`CNAME` records for those names. Leave the `MX`
   and `TXT` records alone.
3. Visit `https://socialcarekit.com`. If you still see the old site, wait a few
   minutes or try a private window.

Every old address works on the new site: same page URLs, and `/download/<template>/`
links still download the file.

## 5. Newsletter (optional, free with Brevo)

Without this, each sign-up is emailed to you (`FORM_TO`) to add by hand.
With Brevo, people get a confirmation email and are added to your list when they
click it (double opt-in), and every email you send has an unsubscribe link.

1. Make a free account at brevo.com and add `socialcarekit.com` as a sender domain
   (Brevo shows DNS records to add in Cloudflare → DNS).
2. **Contacts → Lists**: make two lists, e.g. *Newsletter* and *Story Builder launch*.
   Note each list's ID number. Import the subscribers you exported in step 0.
3. **Templates**: create a *Double opt-in* template (Brevo has a ready-made one). Note its ID.
4. **SMTP & API → API keys**: create a key.
5. In the Worker's **Variables and Secrets** add:
   - `BREVO_API_KEY`: type **Secret**, the key from step 4
   - `BREVO_LIST_GENERAL`: the *Newsletter* list ID
   - `BREVO_LIST_STORYBUILDER`: the *Story Builder* list ID
   - `BREVO_DOI_TEMPLATE_ID`: the template ID
6. `/api/health` now shows `"newsletter": "brevo"`. After confirming, people land on
   `/newsletter/confirmed/`.

## 5b. Course certificates (needed for the free courses)

The Worker signs each certificate so anyone can check it is genuine at `/verify/`.
It needs one secret, set once and **never changed**: changing it makes every
certificate already issued show as "not genuine".

1. Make a long random string, at least 40 characters. On a Mac or Linux:
   `openssl rand -base64 48`. A password manager's generator works too.
2. In the Worker's **Variables and Secrets** add `CERT_SECRET`: type **Secret**, that string.
3. Keep a copy somewhere safe (a password manager). Don't put it in GitHub or email.
4. `/api/health` now shows `"certificates": true`. Until it does, people can take the
   courses but pressing **Get my certificate** shows an error.

Nothing about the learner is stored on the server. The name, course, date and score
travel inside the certificate link itself; the learner's copy is saved on their device
under **Saved → My certificates**.

## 5c. Selling the document pack (Stripe)

The paid **Children's Home Document Pack** is at `/premium/`. Everything on it (prices,
what each pack includes, the full contents list, questions, and the seller details in
the terms of sale) is in the editor under **Site settings → Premium document pack**.
The document counts on the page are worked out from the contents list, so add or remove
documents there and every number updates.

Until a pack has a Stripe link, its button says **Order** and opens the enquiry form, so
the page works before Stripe is set up. Enquiries and order details are emailed to
`FORM_TO` (step 3), with Reply going to the buyer.

1. **Seller details first.** In the editor fill in **Seller details**: your legal name (or
   your company's), a postal address and an order email. The law expects a business selling
   online to show these, and they appear in the terms of sale at `/premium/terms/`.
2. **Make a Stripe account** at stripe.com (UK). Finish the business verification and add
   the bank account for payouts. Under **Settings → Customer emails**, turn on
   **Successful payments** so buyers get a receipt.
3. **Make one Payment Link per pack.** Stripe dashboard → **Payment Links → New**:
   - Product: e.g. "Children's Home Document Pack: Complete", **one-off** price £850 (no tax).
   - **Add custom field** → Text → "Organisation name".
   - **After payment** → **Don't show confirmation page** → redirect to:
     `https://socialcarekit.com/premium/thank-you/?tier=complete&session_id={CHECKOUT_SESSION_ID}`
     (use `tier=essentials` and `tier=bespoke` for the other two links; type
     `{CHECKOUT_SESSION_ID}` exactly as shown and Stripe fills it in).
   - Create the link and copy its `https://buy.stripe.com/…` address.
4. **Try it in test mode first.** Make the links with Stripe's **Test mode** switched on, paste
   them into the editor, and buy each pack with card `4242 4242 4242 4242` (any future date,
   any CVC). You should land on the thank-you page, and its form should email you the order
   with the `cs_test_…` reference. Then make the real (live mode) links and paste those in.
5. **Paste each link** into the editor: **Premium document pack → Packs and prices →** the
   pack → **Stripe Payment Link**. Publish. The button changes to **Buy {pack} · £{price}**.

**When an order arrives** you get two emails: Stripe's payment notice and the order details
from the thank-you page. Match them with the checkout reference (`cs_…`): search for it in
Stripe → **Payments**. If someone pays but doesn't send the form, email them the link
`https://socialcarekit.com/premium/thank-you/?tier=complete`.

**Invoices:** for "pay by invoice" enquiries, send a Stripe invoice (**Invoices → New**)
or your own, and start the work when it is paid.

**VAT:** the page and terms say no VAT is charged. If you register for VAT (it's compulsory
once your taxable turnover passes the threshold, £90,000 a year at the time of writing), change the prices,
the "no VAT" wording in **Questions**, and the terms (`src/pages/premium/terms.astro`).

**To stop selling** for a while, untick **On sale**: the promo boxes disappear, search
engines are told not to list the page, and it says the pack isn't on sale.

## 5d. Premium tools and templates (access codes)

Some tools and templates can be locked so only buyers can use them. Today that's the children's home start-up cost calculator
and the Young Person's Guide skeleton template. Change the list in the editor: **Site settings → Premium access**.

1. Make a long random secret (at least 16 characters) and add it in Cloudflare: **Workers & Pages → socialcarekit → Settings →
   Variables and Secrets → Add → Secret**, name `PREMIUM_SECRET`. Don't change it later: that signs everyone out.
2. Make access codes on your computer with `npm run premium:code 5` (five codes). Add a secret named `PREMIUM_CODES` with the codes
   separated by commas. To add or withdraw a code, edit that list.
3. Send a buyer their code. They type it once on any locked page, or at `/premium/unlock/`, and the browser remembers it for a year.
4. Check `https://socialcarekit.com/api/health` shows `"premium":true`.

Until both secrets are set, locked pages show the code box but no code works. The locked files are never public: the site only
serves them with a valid unlock key.

## 6. The editor at /admin/

Open `https://socialcarekit.com/admin/`. You can edit guides, rights articles,
templates (including uploading the Word file), acronyms, the home page text, the
site-wide banner, minimum-wage and working-time figures, redirects and per-page SEO
settings. Each **Save** is a
commit to GitHub, and the site updates about a minute later.

**Signing in (simplest):** click **Sign In Using Access Token**. The box links to
GitHub with the right permissions ticked; create the token, paste it in. Only
someone with write access to the repository can sign in.

**"Sign In with GitHub" button (one-time setup, about 5 minutes).** The site's own
Worker handles this login (`/api/auth`), so there is nothing extra to deploy:

1. On GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Application name: `SocialCareKit editor`
   - Homepage URL: `https://socialcarekit.com`
   - Authorization callback URL: `https://socialcarekit.com/api/callback`
2. Click **Register application**, copy the **Client ID**, then
   **Generate a new client secret** and copy it.
3. Cloudflare dashboard → **Workers & Pages → socialcarekit → Settings →
   Variables and Secrets → Add**, type **Secret**:
   - `GITHUB_CLIENT_ID` = the Client ID
   - `GITHUB_CLIENT_SECRET` = the client secret
4. Open `https://socialcarekit.com/admin/` and click **Sign In with GitHub**.

Until this is done, the button shows "GitHub sign-in is not set up yet": use
**Sign In Using Access Token** instead. Either way, only GitHub accounts with write
access to the repository can change anything.

**Optional: lock /admin/ down further.** Dashboard → **Zero Trust** → **Access** →
**Applications** → add a *Self-hosted* app for `socialcarekit.com/admin/*` that only
lets in your email address (free for up to 50 people). Not required: without a
GitHub login that can write to the repository, nobody can change anything.

**New guides start as drafts.** Untick **Draft** to publish. The 15 guides and
rights articles written in pull request #2 are drafts until you review them.

**Redirects:** under **Redirects**, add an old address (`/old-guide/`) and where it
should go (`/guides/new-guide/` or a full `https://` address), permanent (301) or
temporary (302). It works with or without the slash at the end. Addresses under
`/api/`, `/admin/`, `/assets/` and `/files/` can't be redirected. An entry with a
mistake is skipped rather than stopping the site from publishing.

**SEO settings:** under **SEO settings**, add a page address (`/guides/supervision/`,
or `/` for the home page) and fill in only what you want to change: title,
description, the title, description and image used when the page is shared, or the
canonical address. Empty fields keep the page's own. Tick **Hide this page from
search engines** to keep a page out of Google and the sitemap.

**Pages:** under **Pages**, create a new page (for example "Training offers"). It
goes live at `/training-offers/` once you untick **Draft**. You can hide it from
search engines or add it to the footer. A name the site already uses (such as
`about`) is skipped and shown on the checklist.

**FAQs:** **Tool FAQs** holds the questions shown at the bottom of each tool page.
Guides and rights articles have an optional **Frequently asked questions** list.
Both are shown on the page and given to Google as FAQ structured data.

**Menus, footer and notice:** **Site settings → Menus & footer** edits the main
menu, both footer link lists and the footer text. **Site settings → Home page &
banner** sets the site-wide notice: its text, a link, red or amber, and an optional
**Show notice until** date after which it disappears by itself.

**Theme, colours & fonts:** **Site settings → Theme, colours & fonts** sets the
look of the whole site: a ready-made colour palette or your own colours, the
heading and body fonts, dark mode, and how much animation there is. Try them first
on real pages at **/admin/theme/** (the theme playground): nothing changes for
visitors until you pick the same settings in the editor and publish. Colours that
would be hard to read are adjusted automatically, and the playground shows what
changed. **To go back to the original design**, set **Design** to **Classic** and
publish: the original stylesheet is kept unchanged as `site-classic.css`. The code
as it was before the new theme is commit `91eef39` on `main`.

**Search & sharing:** **Site settings → Search & sharing** sets the default image
used when pages are shared, your social media profiles (so Google links them to the
site), and verification codes for Google Search Console and Bing Webmaster Tools.

**Editor checklist:** `https://socialcarekit.com/admin/report/` lists:
- guides, rights articles and templates whose **Review due** date has passed (red)
  or is within 30 days (amber);
- SEO checks for each published article and page: title 30–60 characters including
  " — SocialCareKit", description 120–160, no second H1, alt text on images, and
  2 or more links to other pages on the site;
- minimum-wage bands with no new rate for more than 13 months;
- broken links to pages on this site, from articles, pages, menus, the notice and
  redirects;
- pages, redirects and SEO settings that were skipped, and why.

It updates each time the site republishes; the red and amber colours are worked
out from today's date when you open it. It isn't in the sitemap and tells search
engines not to index it.

**Getting found on Google (do once):**
1. Go to Google Search Console (search.google.com/search-console), add the
   **Domain** property `socialcarekit.com`, and verify it. Choose Cloudflare when
   asked for your DNS provider and it adds the record for you.
2. In Search Console, open **Sitemaps** and submit `sitemap.xml` (the same list is also at `sitemap-index.xml`; either works).
3. Do the same at Bing Webmaster Tools (bing.com/webmasters): it can import the site
   from Search Console in one click.

**Minimum wage:** add next April's rates as soon as they are announced, with their
start date. The Sleep-in Pay Checker and Home Care Pay Checker switch to them on that date by itself.

**Tax, NI, sick pay and redundancy:** every April, open **Settings → Tax, NI, sick pay &
redundancy** and add the new tax year (6 April), the new SSP rate and the new redundancy
cap, each with its start date. The Payslip Checker, Statutory Sick Pay Calculator and
Notice & Redundancy Pay Calculator use them from that day. Until a new tax year is added,
the Payslip Checker keeps using the latest one it has.

## 6b. HTTPS, one address, form limits and rolling back (do once, about 10 minutes)

Pages are served straight from Cloudflare's file store without running the Worker, so these
are dashboard settings rather than code. Without the first two, `http://socialcarekit.com` and
`www.socialcarekit.com` show a second, separate copy of the site.

1. **Always use HTTPS:** Cloudflare dashboard → `socialcarekit.com` → **SSL/TLS** → **Edge Certificates** →
   turn on **Always Use HTTPS**. Check: `http://socialcarekit.com/` should now go to `https://`.
   (The site already sends an HSTS header, so browsers remember to use HTTPS.)
2. **One address (www → socialcarekit.com):** **Rules** → **Redirect Rules** → **Create rule** → template
   **Redirect from WWW to root**, status **301**, keep the path and query string. Check:
   `https://www.socialcarekit.com/tools/` should go to `https://socialcarekit.com/tools/`.
3. **Limit form spam:** **Security** → **WAF** → **Rate limiting rules** → **Create rule** (one rule is free):
   when *URI Path starts with* `/api/` and *Request Method* equals `POST`, allow **10 requests per
   10 seconds** per IP, then **Block** for 10 seconds. The forms already have a hidden spam trap and timing check.
4. **Uptime alert:** a free monitor such as UptimeRobot or Better Stack, checking
   `https://socialcarekit.com/api/health` every 5 minutes and alerting you by email if it isn't `"ok":true`.
   (Adding one is your choice: it is a third-party service, but it only visits the site, it adds nothing to the pages.)
5. **Rolling back a bad release:** Workers & Pages → `socialcarekit` → **Deployments** → pick the last good
   version → **Rollback**. Or revert the commit in GitHub, which republishes in about a minute. All content
   lives in GitHub, so the repository is the backup.

**Check the forms really reach you.** Open `https://socialcarekit.com/api/health`: `"email": true` means
form messages are delivered (step 3 above). If it says `false`, messages are **not** delivered, and the
forms now say "Sorry, that didn't send" rather than "thank you". The same page shows
`"certificates": true` once `CERT_SECRET` is set (step 5b).

## 7. Page-view statistics

Dashboard → **Web Analytics** → **Add a site** → choose `socialcarekit.com` → **Done**.
Cloudflare adds the counter to every page itself. No cookies, so no cookie banner.

## 8. Move the domain off IONOS, then cancel IONOS

Only do this once the new site has been running happily for a few days.

**Email first.** If you have mailboxes at IONOS (e.g. `you@socialcarekit.com`),
cancelling IONOS deletes them. Before cancelling:

- Copy any mail you want to keep (Thunderbird or Outlook can download it).
- Choose where mail goes next:
  - **Free, receive only:** Cloudflare **Email Routing** forwards `you@socialcarekit.com`
    to your Gmail/Outlook. Replies come from your Gmail address.
  - **Send and receive as you@socialcarekit.com:** a paid mailbox (e.g. Zoho Mail
    Lite, Google Workspace or Microsoft 365, from about £1–£6 a month), or keep only
    the IONOS mail package if it is cheaper than the hosting.
- Update the `MX` records in Cloudflare DNS to the new provider and test.

**Then transfer the domain** (it must have been registered or transferred more than 60 days ago):

1. At IONOS: unlock the domain (turn off transfer lock) and request the **auth code**.
2. Cloudflare → **Domain Registration** → **Transfer Domains** → select `socialcarekit.com`
   → enter the auth code → pay. Cloudflare charges the registry price with no markup
   (about $10–11 a year for .com), and this adds a year to the registration.
3. Approve the transfer if IONOS emails you about it. It usually completes within 5 days.

**Then cancel IONOS hosting** once the transfer shows **Active** in Cloudflare.

## Working on the site on your computer

```bash
cd site
npm install
npm run dev            # http://localhost:4321, live reload (forms don't work here)
npm run preview        # builds and runs the real Worker at http://localhost:8787
npm test               # browser checks; needs `npm run preview` running in another terminal
```

For certificates to work locally, create `site/.dev.vars` (it is git-ignored) with a
line `CERT_SECRET=any-test-value`. Never use the live secret there.

Content lives in:

- `src/content/guides/*.md`, `src/content/rights/*.md`: articles (Markdown, with the quiz in the header)
- `src/content/templates/*.json` + `public/files/templates/`: the template library
- `src/content/topics/*.md`: topic hubs
- `src/content/courses/*.md`: free courses (modules, knowledge checks and the final
  assessment). If you change the assessment questions, raise the course `version`.
- `src/data/acronyms.json`, `src/data/rates.json`, `src/data/settings.json`
- `public/assets/`: CSS, JavaScript and images (same files as the PHP site)

`scripts/import-from-seed.mjs` did the one-off conversion from the PHP site's seed
files. Don't run it again: it would overwrite edits made since.

## Limits on the free plan

- 100,000 requests a day to the Worker. Pages and files don't count; only the
  forms do (`/api/*`).
- Up to 20,000 files, each under 25 MB. Large videos or PDFs belong elsewhere.
- 3,000 build minutes a month. A build takes under a minute.
