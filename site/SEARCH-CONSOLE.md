# Search Console: setup, baseline and monthly review

The brief asks for a baseline **before** any Phase 3 content changes, then a monthly review.
Only the owner can do the setup steps, because they need your Google and Microsoft accounts.

## 1. Verify the site (once, about 15 minutes)

**Google Search Console** (search.google.com/search-console):
1. Add a property. Choose **Domain** and type `socialcarekit.com`.
2. Google gives you a TXT record. In Cloudflare, go to **DNS** → **Records** → **Add record**, choose type TXT, name `@`, and paste the value. Verification usually takes a few minutes.
   - Alternative: choose **URL prefix** instead and the HTML tag method. Paste only the `content="…"` value into the CMS under **Site settings → Search & sharing → Google Search Console verification code**, then publish.
3. Open **Sitemaps** and submit `https://socialcarekit.com/sitemap.xml`.

**Bing Webmaster Tools** (bing.com/webmasters): choose **Import from Google Search Console**. If you'd rather not, use the meta tag and paste its value into the CMS under **Search & sharing → Bing Webmaster Tools verification code**. Then submit the same sitemap.

## 2. Baseline (record it on the day you verify, and again 28 days later)

Google needs a few days to collect data, so take the first full reading 28 days after verifying. Phase 3 content work should start after that reading.

| Measure | Where in Search Console | Baseline (date: ____) |
|---|---|---|
| Pages submitted in the sitemap | Sitemaps → sitemap.xml → Discovered pages | 156 expected (19 Dec 2026 build) |
| Pages indexed | Indexing → Pages → Indexed | |
| Pages not indexed, and the main reasons | Indexing → Pages → Why pages aren't indexed | |
| Clicks, last 28 days | Performance → Search results | |
| Impressions, last 28 days | Performance → Search results | |
| Average position | Performance → Search results | |
| Top 20 queries (export) | Performance → Queries → Export | attach the CSV |
| Top 20 pages (export) | Performance → Pages → Export | attach the CSV |
| Core Web Vitals: poor or needs-improvement URLs | Experience → Core Web Vitals (mobile) | |
| Rich results detected | Enhancements: Breadcrumbs, FAQ, Courses, Products | |

Save the exports in a dated folder, for example `seo-baseline/2027-01-…/`. They contain search terms and no personal data.

What the site should look like to Google today. The build checks these every time; see `npm run test:seo`.

- 156 indexable pages in the sitemap; utility pages (My Kit, Saved, My settings, Search, certificate pages) are marked noindex and left out of the sitemap.
- Every page has a unique title, a unique description, a canonical URL and its own share image.
- Structured data:
  - Organization and WebSite (with search) on the home page
  - breadcrumbs on every other page
  - Article on all 50 guides and rights pages
  - WebApplication on all 21 tools
  - Course on all 6 courses
  - Product on the document pack
  - FAQ markup only where the questions are visible on the page

## 3. Monthly review (about 20 minutes, first week of each month)

1. **Indexing → Pages.** Has the indexed count dropped? Is any new "not indexed" reason affecting tools or guides?
2. **Performance, last 28 days compared with the previous 28 days.** Note clicks, impressions and position. Look for queries with many impressions and a low click rate (under 2%): their title or description may not match what people are searching for. Change it under SEO settings, keeping to `TITLES.md`.
3. **Queries we don't have a page for.** Note them as Phase 3 content ideas. Don't write legal or clinical content without the owner's approval and a primary source.
4. **Enhancements.** Fix any new errors. The build checks should already stop most of them.
5. Record the figures in the table below.

| Month | Indexed | Clicks (28d) | Impressions (28d) | Avg position | Notes |
|---|---|---|---|---|---|
| | | | | | |
