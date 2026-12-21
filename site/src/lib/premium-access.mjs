// Premium access: which tools and templates are premium (src/data/premium-access.json, editable in the
// CMS under Data → Premium access), and the "locked" box shown in their place until a buyer unlocks them.
// Used by the pages and by the premiumFiles() build step in astro.config.mjs, so the two always agree.
import fs from 'node:fs';
import path from 'node:path';

export function premiumAccess() {
  const d = JSON.parse(fs.readFileSync(path.resolve('src/data/premium-access.json'), 'utf8'));
  return { tools: d.tools || [], templates: d.templates || [], locked_heading: d.locked_heading || 'Premium', locked_text: d.locked_text || '' };
}
export const isPremiumTool = (slug) => premiumAccess().tools.includes(slug);
export const isPremiumTemplate = (slug) => premiumAccess().templates.includes(slug);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The locked box with the access-code form. `id` keeps the label/input pair unique on the page. */
export function gateHtml({ heading, text, id = 'premium-code', standalone = false } = {}) {
  const a = premiumAccess();
  return `<div class="premium-gate notice" data-premium-gate>
<h2 class="premium-gate-title">${esc(heading || a.locked_heading)}</h2>
<p>${esc(text || a.locked_text)}</p>
<form class="premium-unlock-form" data-premium-form${standalone ? ' data-premium-standalone' : ''} novalidate>
<label for="${id}">Access code</label>
<div class="premium-unlock-row"><input id="${id}" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="64"><button type="submit" class="btn btn-primary">Unlock</button></div>
<p class="form-hint" data-premium-status role="status" aria-live="polite"></p>
</form>
<p><a href="/premium/">See what's in the Children's Home Document Pack</a></p>
</div>`;
}
