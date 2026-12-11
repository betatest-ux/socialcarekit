#!/usr/bin/env node
// Checks the store text in listing.md against each store's character limits.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const md = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'listing.md'), 'utf8');
const block = (label) => {
  const m = md.match(new RegExp(`\\*\\*${label}:?\\*\\*[^\\n]*\\n\`\`\`\\n([\\s\\S]*?)\\n\`\`\``));
  if (!m) throw new Error(`No block for ${label}`);
  return m[1];
};
const limits = [['Subtitle', 30], ['Promotional text', 170], ['Keywords', 100], ['Description', 4000], ['App Review notes', 4000], ['Short description', 80]];
let bad = 0;
for (const [label, max] of limits) {
  const n = [...block(label)].length;
  const okay = n <= max;
  if (!okay) bad++;
  console.log(`${okay ? '✓' : '✗'} ${label}: ${n}/${max}`);
}
const banned = /\b(accredited qualification|CPD[- ]certified|CQC[- ]approved|Care Certificate)\b/gi;
const desc = block('Description');
const hits = (desc.match(banned) || []).filter((h) => !/not accredited qualifications/i.test(desc.slice(desc.indexOf(h) - 20, desc.indexOf(h) + 40)));
if (hits.length) { bad++; console.log('✗ claims to check:', hits.join(', ')); }
process.exit(bad ? 1 : 0);
