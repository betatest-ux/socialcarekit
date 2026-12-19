// Share images (Open Graph / Twitter cards): one 1200×630 PNG per indexable page, drawn at build
// time from the page's title. Fonts are static instances of the site's own open-licence fonts
// (SIL OFL: Plus Jakarta Sans, Inter) kept in src/og/fonts, so the result is the same on any build
// machine. metrics.json holds their character widths, for wrapping the title.
import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const here = path.dirname(new URL(import.meta.url).pathname);
const FONTS = ['heading-800', 'body-500', 'body-700'].map((f) => path.join(here, 'fonts', `${f}.ttf`));
const METRICS = JSON.parse(fs.readFileSync(path.join(here, 'metrics.json'), 'utf8'));

const W = 1200, H = 630, PAD = 90;
const BG = '#0f5257', ACCENT = '#f4a259', SOFT = '#cfe3e4';

/** Width of a string in pixels at a font size, from the font's own advance widths. */
export function textWidth(s, font, size) {
  const m = METRICS[font];
  let units = 0;
  for (const ch of s) units += m.w[ch] ?? m.w['n'];
  return (units / m.upm) * size;
}

/** Greedy word wrap; the last line ends in an ellipsis if the text does not fit. */
export function wrap(text, font, size, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (textWidth(next, font, size) <= maxWidth || !line) { line = next; continue; }
    lines.push(line);
    line = words[i];
    if (lines.length === maxLines) { line = ''; lines[maxLines - 1] = ellipsis(lines[maxLines - 1] + ' ' + words.slice(i).join(' '), font, size, maxWidth); break; }
  }
  if (line) lines.push(line);
  return lines;
}

function ellipsis(s, font, size, maxWidth) {
  let out = s;
  while (out.length > 1 && textWidth(out + '…', font, size) > maxWidth) out = out.replace(/\s*\S+$/, '') || out.slice(0, -1);
  return out + '…';
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Title size: as large as fits in three lines, from 76px down to 52px. */
function fitTitle(title) {
  const maxWidth = W - PAD * 2;
  for (const size of [76, 68, 60, 52]) {
    const lines = wrap(title, 'heading-800', size, maxWidth, 3);
    if (lines.length <= 3 && !lines[lines.length - 1].endsWith('…')) return { size, lines };
  }
  return { size: 52, lines: wrap(title, 'heading-800', 52, maxWidth, 3) };
}

/**
 * @param {{ kicker: string, title: string, footer?: string }} p
 * kicker: the section, e.g. "Free tool"; footer: a short line under the title, e.g. "UK care staff".
 */
export function ogSvg({ kicker, title, footer = 'Free · no sign-up · works offline' }) {
  const { size, lines } = fitTitle(title);
  const lh = Math.round(size * 1.14);
  const blockH = lines.length * lh;
  // Title block sits in the middle band, between the brand row and the footer row.
  const top = 200 + Math.max(0, (270 - blockH) / 2) + size * 0.8;
  const titleSvg = lines.map((l, i) => `<text x="${PAD}" y="${Math.round(top + i * lh)}" font-family="Plus Jakarta Sans" font-weight="800" font-size="${size}" fill="#ffffff">${esc(l)}</text>`).join('');
  const kickerW = Math.ceil(textWidth(kicker.toUpperCase(), 'body-700', 24) + 1.5 * (kicker.length - 1)) + 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${BG}"/>
<rect y="${H - 14}" width="${W}" height="14" fill="${ACCENT}"/>
<g transform="translate(${PAD} 70) scale(1.94)"><rect width="34" height="34" rx="8" fill="#ffffff"/><path d="M17 8c-3 3.2-7 3.8-7 8.2 0 4.8 3.4 8.3 7 9.8 3.6-1.5 7-5 7-9.8C24 11.8 20 11.2 17 8z" fill="${ACCENT}"/><circle cx="17" cy="17" r="3" fill="${BG}"/></g>
<text x="${PAD + 88}" y="118" font-family="Plus Jakarta Sans" font-weight="800" font-size="44" fill="#ffffff">SocialCare<tspan fill="${ACCENT}">Kit</tspan></text>
<rect x="${W - PAD - kickerW}" y="80" width="${kickerW}" height="48" rx="24" fill="${ACCENT}"/>
<text x="${W - PAD - kickerW / 2}" y="113" text-anchor="middle" font-family="Inter" font-weight="700" font-size="24" letter-spacing="1.5" fill="${BG}">${esc(kicker.toUpperCase())}</text>
${titleSvg}
<text x="${PAD}" y="${H - 64}" font-family="Inter" font-weight="500" font-size="28" fill="${SOFT}">${esc(footer)}</text>
<text x="${W - PAD}" y="${H - 64}" text-anchor="end" font-family="Inter" font-weight="700" font-size="28" fill="#ffffff">socialcarekit.com</text>
</svg>`;
}

export function ogPng(p) {
  const svg = ogSvg(p);
  const r = new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Inter' } });
  return r.render().asPng();
}

/** Section label for a page path. */
export function kickerFor(urlPath) {
  const seg = urlPath.split('/').filter(Boolean);
  const first = seg[0] ?? '';
  const deep = seg.length > 1;
  switch (first) {
    case 'tools': return deep ? 'Free tool' : 'Free tools';
    case 'templates': return deep ? 'Free template' : 'Templates';
    case 'guides': return deep ? 'Practice guide' : 'Guides';
    case 'rights': return deep ? 'Your rights' : 'Your rights';
    case 'courses': return deep ? (seg.length > 2 ? 'Course module' : 'Free course') : 'Free courses';
    case 'topics': return 'Topic';
    case 'premium': return 'Document pack';
    case '': return 'UK social care';
    default: return 'SocialCareKit';
  }
}


/** The line under the title. The document pack is paid for, so it doesn't say "free". */
export function footerFor(urlPath) {
  if (urlPath.startsWith('/premium/')) return "For children's homes in England";
  if (urlPath.startsWith('/courses/')) return 'Free · no sign-up · certificate';
  if (urlPath.startsWith('/templates/')) return 'Free download · no sign-up';
  if (/^\/(guides|rights|topics)\//.test(urlPath)) return 'Free · no sign-up · plain English';
  return 'Free · no sign-up · works offline';
}
