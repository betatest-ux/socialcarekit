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

/** Templates: the regulator decides the settings (and England) unless the entry names its own. */
export function templateAudience(regulator: string, settings: string[] = []) {
  if (settings.length) return { settings: expandSettings(settings), nations: ['england'] };
  if (regulator === 'cqc') return { settings: expandSettings(['adults']), nations: ['england'] };
  if (regulator === 'ofsted') return { settings: expandSettings(['children']), nations: ['england'] };
  return { settings: [], nations: [] };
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

export function templateAttrs(regulator: string, settings: string[] = []) {
  const a = templateAudience(regulator, settings);
  return audAttrs(a.settings, a.nations);
}
