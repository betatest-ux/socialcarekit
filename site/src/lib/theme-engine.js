/**
 * Theme engine: turns the editor's theme settings (src/data/theme.json) into CSS custom properties
 * for light and dark mode. Used when the site is built (Base.astro) and, in the browser, by the
 * theme playground at /admin/theme/, so both always agree.
 *
 * Every colour the editor picks is checked for contrast (WCAG AA, 4.5:1 for text). A colour that
 * would be hard to read is darkened or lightened just enough, and a warning says so.
 */

/** Ready-made palettes. "teal" is the original SocialCareKit colours. */
export const PRESETS = {
  teal: { label: 'Teal & amber (original SocialCareKit colours)', primary: '#0f5257', accent: '#f4a259' },
  ocean: { label: 'Ocean blue & sunshine', primary: '#1d4e89', accent: '#f6c445' },
  forest: { label: 'Forest green & honey', primary: '#245c3c', accent: '#eaa63a' },
  heather: { label: 'Heather purple & coral', primary: '#5a3d8a', accent: '#f4896b' },
  midnight: { label: 'Midnight navy & mint', primary: '#1e2b4a', accent: '#3ccfb4' },
  berry: { label: 'Berry & blush', primary: '#8a2c55', accent: '#f7b49c' },
  slate: { label: 'Slate & marigold', primary: '#334155', accent: '#f5a524' },
};

/** Fonts served from /assets/fonts/ (Google Fonts, hosted here so no visitor details go to Google). */
export const FONTS = {
  'plus-jakarta-sans': { label: 'Plus Jakarta Sans', family: 'Plus Jakarta Sans', weight: '200 800' },
  inter: { label: 'Inter', family: 'Inter', weight: '100 900' },
  'atkinson-hyperlegible-next': { label: 'Atkinson Hyperlegible Next (designed for low vision)', family: 'Atkinson Hyperlegible Next', weight: '200 800' },
  'dm-sans': { label: 'DM Sans', family: 'DM Sans', weight: '100 1000' },
  figtree: { label: 'Figtree', family: 'Figtree', weight: '300 900' },
  lexend: { label: 'Lexend (designed for easier reading)', family: 'Lexend', weight: '100 900' },
  manrope: { label: 'Manrope', family: 'Manrope', weight: '200 800' },
  nunito: { label: 'Nunito (rounded)', family: 'Nunito', weight: '200 1000' },
  outfit: { label: 'Outfit', family: 'Outfit', weight: '100 900' },
  'source-sans-3': { label: 'Source Sans 3', family: 'Source Sans 3', weight: '200 900' },
  system: { label: 'Device font (fastest)', family: null, weight: null },
};

export const DEFAULT_THEME = {
  design: 'modern',
  palette: 'teal',
  custom: { primary: '#0f5257', accent: '#f4a259', background: '#f6f9f9', text: '#1c2b2d' },
  heading_font: 'plus-jakarta-sans',
  body_font: 'inter',
  dark_mode: 'auto',
  animation: 'rich',
};

const SYSTEM_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// ---------------------------------------------------------------- colour maths
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

export function parseHex(hex) {
  let h = String(hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');

function rgbToHsl([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToRgb([h, s, l]) {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}
const hsl = (h, s, l) => toHex(hslToRgb([h, clamp(s), clamp(l)]));
const hslOf = (hex) => rgbToHsl(parseHex(hex));

function luminance(hex) {
  return parseHex(hex)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
export function mix(a, b, t) {
  const A = parseHex(a), B = parseHex(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}
/** Moves a colour's lightness (keeping its hue) until it reaches the contrast asked for against `bg`. */
function fitContrast(hex, bg, ratio, direction) {
  if (contrast(hex, bg) >= ratio) return hex;
  const [h, s, l] = hslOf(hex);
  const dir = direction ?? (luminance(bg) > 0.4 ? -1 : 1);
  for (let step = 1; step <= 100; step++) {
    const c = hsl(h, s, l + dir * step * 0.01);
    if (contrast(c, bg) >= ratio) return c;
  }
  return dir < 0 ? '#000000' : '#ffffff';
}
/** The lightest version of a colour that white text can still sit on. */
function lightestForWhiteText(hex, ratio = 4.6) {
  const [h, s, l] = hslOf(hex);
  let best = fitContrast(hex, '#ffffff', ratio, -1);
  for (let L = hslOf(best)[2]; L <= 0.6; L += 0.01) {
    const c = hsl(h, s, L);
    if (contrast(c, '#ffffff') >= ratio) best = c; else break;
  }
  return best;
}
const rgbTriple = (hex) => parseHex(hex).map((v) => Math.round(v * 255)).join(' ');

// ---------------------------------------------------------------- theme
/** Fills gaps in the editor's settings with the defaults. */
export function normaliseTheme(t = {}) {
  const out = { ...DEFAULT_THEME, ...t, custom: { ...DEFAULT_THEME.custom, ...(t.custom || {}) } };
  if (!['modern', 'classic'].includes(out.design)) out.design = 'modern';
  if (out.palette !== 'custom' && !PRESETS[out.palette]) out.palette = 'teal';
  if (!FONTS[out.heading_font]) out.heading_font = DEFAULT_THEME.heading_font;
  if (!FONTS[out.body_font]) out.body_font = DEFAULT_THEME.body_font;
  if (!['auto', 'off'].includes(out.dark_mode)) out.dark_mode = 'auto';
  if (!['rich', 'subtle', 'none'].includes(out.animation)) out.animation = 'rich';
  return out;
}

/**
 * Works out every colour token. Returns { light, dark, warnings }.
 * light/dark are maps of CSS custom property name (without "--") to value.
 */
export function buildPalette(theme) {
  const t = normaliseTheme(theme);
  const warnings = [];
  const preset = t.palette === 'custom' ? null : PRESETS[t.palette];
  const pick = (v, fallback, name) => {
    if (parseHex(v)) return '#' + String(v).trim().replace(/^#/, '').toLowerCase().replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3');
    if (v) warnings.push(`${name} "${v}" is not a colour code like #0f5257, so the default was used.`);
    return fallback;
  };
  const rawPrimary = preset ? preset.primary : pick(t.custom.primary, PRESETS.teal.primary, 'Main colour');
  const accent = preset ? preset.accent : pick(t.custom.accent, PRESETS.teal.accent, 'Accent colour');
  const [h, s] = hslOf(rawPrimary);
  const sat = Math.min(s, 0.6);

  // Page background and text (custom palettes can set their own).
  let bg = mix(rawPrimary, '#ffffff', 0.965);
  let ink = hsl(h, Math.min(sat, 0.3), 0.14);
  if (!preset) {
    const b = pick(t.custom.background, '', 'Page background');
    if (b) {
      if (luminance(b) < 0.75) warnings.push(`Page background ${b} is too dark for the light theme, so a lighter one was used. Dark mode has its own colours.`);
      else bg = b;
    }
    const tx = pick(t.custom.text, '', 'Text colour');
    if (tx) ink = tx;
  }
  const surface = luminance(bg) > 0.97 ? mix(rawPrimary, '#ffffff', 0.985) : '#ffffff';
  const fittedInk = fitContrast(ink, bg, 7);
  if (fittedInk !== ink) warnings.push(`Text colour ${ink} was darkened to ${fittedInk} so it is easy to read.`);
  ink = fittedInk;

  const primary = fitContrast(rawPrimary, bg, 4.6, -1);
  if (primary !== rawPrimary) warnings.push(`Main colour ${rawPrimary} was darkened to ${primary} so text and links in it are easy to read.`);
  const [, , pl] = hslOf(primary);
  const primaryDark = hsl(h, s, Math.max(0.07, pl - 0.09));
  const onAccent = contrast(mix(accent, '#000000', 0.8), accent) >= 4.5 ? mix(accent, '#000000', 0.8) : (contrast('#000000', accent) >= contrast('#ffffff', accent) ? '#000000' : '#ffffff');
  if (contrast(onAccent, accent) < 4.5) warnings.push(`Accent colour ${accent} is a middle tone: neither dark nor white text reads well on it. Try a lighter or darker accent.`);
  const accentText = fitContrast(accent, surface, 4.6, -1);

  const light = {
    'c-primary': primary,
    'c-primary-strong': primary,
    'c-primary-dark': primaryDark,
    'c-primary-ink': primaryDark,
    'c-primary-tint': mix(primary, '#ffffff', 0.88),
    'c-primary-soft': mix(primary, '#ffffff', 0.94),
    'c-on-primary': '#ffffff',
    'c-accent': accent,
    'c-accent-dark': hsl(...hslOf(accent).slice(0, 2), Math.max(0.2, hslOf(accent)[2] - 0.18)),
    'c-accent-text': accentText,
    'c-accent-tint': mix(accent, '#ffffff', 0.84),
    'c-on-accent': onAccent,
    'c-ink': ink,
    'c-ink-soft': fitContrast(hsl(h, Math.min(sat, 0.14), 0.34), mix(primary, '#ffffff', 0.9), 4.6, -1),
    'c-line': hsl(h, Math.min(sat, 0.18), 0.86),
    'c-line-strong': hsl(h, Math.min(sat, 0.14), 0.42),
    'c-bg': bg,
    'c-bg-soft': mix(primary, '#ffffff', 0.93),
    'c-surface': surface,
    'c-surface-2': mix(primary, surface, 0.97),
    'c-paper': '#ffffff',
    'c-paper-primary': primary,
    'c-paper-ink': ink,
    'c-header': primaryDark,
    'c-header-2': primary,
    'c-footer': hsl(h, s, Math.max(0.06, pl - 0.12)),
    'c-hero-1': hsl(h, s, Math.max(0.06, pl - 0.11)),
    'c-hero-2': primary,
    'c-glow-1': accent,
    'c-glow-2': hsl(h, Math.min(1, s + 0.1), Math.min(0.62, pl + 0.28)),
    'shadow-rgb': rgbTriple(hsl(h, sat, 0.18)),
    'rag-red': '#b10e1e', 'rag-red-bg': '#fbe9eb',
    'rag-amber': '#8a5700', 'rag-amber-bg': '#fdf3df',
    'rag-green': '#106934', 'rag-green-bg': '#e7f3ec',
    'tag-ofsted': '#3f3376', 'tag-ofsted-bg': '#e8e5f5',
    'tag-cqc': '#174a7c', 'tag-cqc-bg': '#e3eef8',
  };

  // Dark mode: deep backgrounds in the main colour's hue, light text, colours lifted so they read.
  const dsat = Math.min(s, 0.45);
  const dBg = hsl(h, dsat * 0.55, 0.075);
  const dSurface = hsl(h, dsat * 0.5, 0.115);
  const dPrimary = fitContrast(hsl(h, Math.min(1, s + 0.05), 0.55), dSurface, 5.5, 1);
  const dStrong = lightestForWhiteText(rawPrimary);
  const dAccent = fitContrast(accent, dSurface, 5, 1);
  const dark = {
    'c-primary': dPrimary,
    'c-primary-strong': dStrong,
    'c-primary-dark': hsl(...hslOf(dStrong).slice(0, 2), Math.max(0.1, hslOf(dStrong)[2] - 0.07)),
    'c-primary-ink': fitContrast(hsl(h, Math.min(1, s), 0.78), hsl(h, dsat * 0.7, 0.18), 6, 1),
    'c-primary-tint': hsl(h, dsat * 0.7, 0.18),
    'c-primary-soft': hsl(h, dsat * 0.6, 0.135),
    'c-on-primary': '#ffffff',
    'c-accent': dAccent,
    'c-accent-dark': hsl(...hslOf(dAccent).slice(0, 2), Math.min(0.85, hslOf(dAccent)[2] + 0.1)),
    'c-accent-text': dAccent,
    'c-accent-tint': mix(accent, dSurface, 0.82),
    'c-on-accent': contrast('#111111', dAccent) >= 4.5 ? '#111111' : '#ffffff',
    'c-ink': hsl(h, 0.12, 0.93),
    'c-ink-soft': hsl(h, 0.1, 0.74),
    'c-line': hsl(h, dsat * 0.45, 0.23),
    'c-line-strong': hsl(h, 0.12, 0.6),
    'c-bg': dBg,
    'c-bg-soft': hsl(h, dsat * 0.55, 0.095),
    'c-surface': dSurface,
    'c-surface-2': hsl(h, dsat * 0.5, 0.145),
    'c-paper': '#ffffff',
    'c-paper-primary': primary,
    'c-paper-ink': ink,
    'c-header': hsl(h, dsat * 0.6, 0.09),
    'c-header-2': hsl(h, dsat * 0.6, 0.13),
    'c-footer': hsl(h, dsat * 0.55, 0.06),
    'c-hero-1': hsl(h, dsat * 0.7, 0.08),
    'c-hero-2': hsl(h, Math.min(1, s), 0.2),
    'c-glow-1': mix(accent, dBg, 0.25),
    'c-glow-2': hsl(h, Math.min(1, s + 0.1), 0.42),
    'shadow-rgb': '0 0 0',
    'rag-red': '#ff9a9a', 'rag-red-bg': '#3b1518',
    'rag-amber': '#f5c86b', 'rag-amber-bg': '#33270c',
    'rag-green': '#86dca5', 'rag-green-bg': '#0f2e1c',
    'tag-ofsted': '#c9bff5', 'tag-ofsted-bg': '#2a2446',
    'tag-cqc': '#a9cdf2', 'tag-cqc-bg': '#14283d',
  };
  return { light, dark, warnings, primary, accent };
}

const fontStack = (id) => (FONTS[id]?.family ? `"${FONTS[id].family}", ${SYSTEM_STACK}` : SYSTEM_STACK);

/** The fonts the theme uses, for @font-face and <link rel="preload">. */
export function themeFonts(theme) {
  const t = normaliseTheme(theme);
  return [...new Set([t.heading_font, t.body_font])].filter((id) => FONTS[id]?.family)
    .map((id) => ({ id, family: FONTS[id].family, weight: FONTS[id].weight, url: `/assets/fonts/${id}.woff2` }));
}

const block = (vars) => Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';');

/** The CSS for the <style> in every page's <head>. */
export function themeCss(theme) {
  const t = normaliseTheme(theme);
  const { light, dark } = buildPalette(t);
  const fonts = themeFonts(t).map((f) =>
    `@font-face{font-family:"${f.family}";src:url(${f.url}) format("woff2");font-weight:${f.weight};font-style:normal;font-display:swap;` +
    'unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}').join('');
  const type = `--font:${fontStack(t.body_font)};--font-head:${fontStack(t.heading_font)}`;
  let css = `${fonts}:root{${block(light)};${type};color-scheme:light}`;
  if (t.dark_mode === 'auto') {
    css += `@media screen and (prefers-color-scheme:dark){:root:not([data-scheme=light]){${block(dark)};color-scheme:dark}}`;
    css += `@media screen{:root[data-scheme=dark]{${block(dark)};color-scheme:dark}}`;
  }
  return css;
}
