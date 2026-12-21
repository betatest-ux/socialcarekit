# Page title patterns

Every page title ends with ` — SocialCareKit`, added by `src/layouts/Base.astro`. Only the
home page, whose title starts with the brand, is left alone. Aim for 30–60 characters in total
(the editor checklist at `/admin/report/` flags anything outside that).

| Content type | Pattern | Example |
|---|---|---|
| Home page | `SocialCareKit — <what the site is>` | SocialCareKit — Free Tools & Templates for UK Care Staff |
| Tool | The search term first, naming what it is (calculator, checker, chart, template…). Set under SEO settings; the page's H1 keeps the tool's name | Sleep-in Pay Calculator & NMW Checker — SocialCareKit |
| Template | `<Name>: Free Template`, else `Free <Name> Template`, else `<Name> Template` when long | Daily Log: Free Template — SocialCareKit |
| Guide / rights article | `<Article title>` | Sleep-in Pay Explained — SocialCareKit |
| Course | `<Course title>: free online course`; module: `<Module>: <Course title>`, else `<Module>: Free Course`; assessment: `Final Assessment: <Course title>` | Final Assessment: Safeguarding Adults Awareness — SocialCareKit |
| Topic hub | `<Topic>` | Home Care — SocialCareKit |
| Listing pages | `Free <things> for <audience>` | Free interactive tools for social care staff — SocialCareKit |
| Utility pages | Plain name, `noindex` | My Kit — SocialCareKit |

Editor overrides (SEO settings) follow the same rule: don't type the brand, it is added.

The build checks (`npm run test:seo`) fail if two pages share a title or description, or a tool title doesn't say what the tool is.
