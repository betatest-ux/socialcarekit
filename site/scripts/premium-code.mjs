// Makes new premium access codes to send to buyers: npm run premium:code [how many]
// Add each code to the PREMIUM_CODES secret in Cloudflare (Worker → Settings → Variables and Secrets),
// separated by commas. To withdraw a code, remove it from that list.
import crypto from 'node:crypto';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I, which are easy to mistype
const n = Math.max(1, Math.min(50, parseInt(process.argv[2] || '1', 10) || 1));
for (let i = 0; i < n; i++) {
  const bytes = crypto.randomBytes(12);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  console.log(`SCK-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`);
}
