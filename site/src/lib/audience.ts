/**
 * Who a piece of content is for: care settings and UK nations. Content with no
 * settings is for everyone. Tags may name a setting ("home-care") or a group
 * ("adults", "children"). The browser (prefs.js) uses the expanded lists to put
 * a person's own setting first; nothing about the person leaves their device.
 */
import audience from '../data/audience.json';

export const SETTINGS = audience.settings;
export const NATIONS = audience.nations;
const GROUPS = audience.groups as Record<string, unknown>;
const SETTING_IDS = new Set(SETTINGS.map((s) => s.id));
const NATION_IDS = new Set(NATIONS.map((n) => n.id));

/** Expand group names into setting ids; unknown names are dropped. */
export function expandSettings(tags: string[] = []): string[] {
  const out = new Set<string>();
  for (const t of tags) {
    if (t in GROUPS) SETTINGS.filter((s) => s.group === t).forEach((s) => out.add(s.id));
    else if (SETTING_IDS.has(t)) out.add(t);
  }
  return [...out];
}

export function cleanNations(tags: string[] = []): string[] {
  return tags.filter((t) => NATION_IDS.has(t));
}

type TemplateAud = { regulator: string; settings?: string[]; nations?: string[] };

/**
 * Templates: the regulator decides the settings unless the entry names its own.
 * Countries: the entry's own list if it has one; otherwise CQC and Ofsted templates
 * (and any narrowed to settings) are England, and "both" templates apply UK-wide.
 */
export function templateAudience(d: TemplateAud) {
  const own = cleanNations(d.nations ?? []);
  const settings = d.settings?.length ? expandSettings(d.settings)
    : d.regulator === 'cqc' ? expandSettings(['adults'])
    : d.regulator === 'ofsted' ? expandSettings(['children'])
    : [];
  const fallback = d.regulator === 'both' && !d.settings?.length ? [] : ['england'];
  return { settings, nations: own.length ? own : fallback };
}

/** data-aud / data-nat attributes for a card or page. */
export function audAttrs(settings: string[] = [], nations: string[] = []) {
  return { 'data-aud': expandSettings(settings).join(' '), 'data-nat': cleanNations(nations).join(' ') };
}

/** "Home care" / "Children's homes and fostering..." for page labels. */
export function settingNames(settings: string[] = []): string {
  const names = expandSettings(settings).map((id) => SETTINGS.find((s) => s.id === id)!.short);
  if (!names.length) return '';
  const s = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function templateAttrs(d: TemplateAud) {
  const a = templateAudience(d);
  return audAttrs(a.settings, a.nations);
}
