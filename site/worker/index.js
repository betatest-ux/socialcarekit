/**
 * SocialCareKit Worker: the only server-side code on the site.
 *
 * Every page is a static file (built by Astro). This Worker runs only for /api/*
 * (see run_worker_first in wrangler.jsonc) and handles the three public forms:
 *
 *   POST /api/contact       contact form          → email to FORM_TO
 *   POST /api/report-error  "report an error" form → email to FORM_TO
 *   POST /api/newsletter    newsletter sign-up     → Brevo double opt-in, or email to FORM_TO
 *   POST /api/premium-enquiry  document pack enquiry           → email to FORM_TO
 *   POST /api/premium-order    document pack tailoring details → email to FORM_TO
 *   GET  /api/health        quick check that the Worker is up
 *   GET  /api/auth          editor "Sign In with GitHub": sends you to GitHub
 *   GET  /api/callback      GitHub sends you back here; the token goes to the editor
 *   POST /api/certificate         marks a course assessment; on a pass returns a signed certificate
 *   POST /api/certificate/verify  checks a certificate's signature
 *
 * Nothing is stored here. Settings live in wrangler.jsonc ("vars") and, for the
 * Brevo key and the GitHub sign-in app, in secrets set in the Cloudflare dashboard
 * (BREVO_API_KEY, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, CERT_SECRET).
 */

const MIN_FILL_MS = 3000; // forms sent faster than this after the page loaded are treated as bots
const RETURNS = ['/contact/', '/story-builder/'];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');

    if (path === '/api/health') {
      return json({ ok: true, email: Boolean(env.EMAIL && env.FORM_TO), newsletter: newsletterMode(env), certificates: Boolean(env.CERT_SECRET), premium: premiumReady(env) });
    }
    if (path === '/api/premium/unlock') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      if (!sameOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      return premiumUnlock(request, env);
    }
    if (path === '/api/premium/check') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      if (!sameOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      return premiumCheck(request, env);
    }
    if (url.pathname.startsWith(PREMIUM_PREFIX)) return premiumFile(request, env, url);
    // The course answer key is only for this Worker (read through env.ASSETS below).
    if (path === ANSWER_KEY_PATH) return new Response('Not found', { status: 404 });
    if (path === '/api/certificate' || path === '/api/certificate/verify') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      if (!sameOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      return path === '/api/certificate' ? issueCertificate(request, env) : verifyCertificate(request, env);
    }
    if (path === '/api/auth') return githubAuth(request, env, url);
    if (path === '/api/callback') return githubCallback(request, env, url);
    const handler = {
      '/api/contact': contact,
      '/api/report-error': reportError,
      '/api/newsletter': newsletter,
      '/api/premium-enquiry': premiumEnquiry,
      '/api/premium-order': premiumOrder,
    }[path];
    if (!handler) {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
    }
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    }
    if (!sameOrigin(request, url)) {
      return new Response('Forbidden', { status: 403 });
    }
    let form;
    try {
      form = await request.formData();
    } catch {
      return new Response('Bad request', { status: 400 });
    }
    return handler(form, env, url, ctx);
  },
};

// ---- Course certificates ----
//
// The assessment page sends the chosen answers; we mark them against the answer key that
// the build writes to /course-answer-key.json (public requests for it get a 404 above).
// On a pass we return a certificate token: the certificate's details as base64url JSON,
// then an HMAC-SHA256 signature made with the CERT_SECRET secret. Nothing is stored:
// the token itself is the certificate, and only this Worker can make a valid signature.

const ANSWER_KEY_PATH = '/course-answer-key.json';
let answerKey = null; // cached for the life of this Worker instance

async function courseKey(env) {
  if (answerKey) return answerKey;
  const res = await env.ASSETS.fetch(new Request('https://assets.local' + ANSWER_KEY_PATH));
  if (!res.ok) throw new Error('answer key missing');
  answerKey = await res.json();
  return answerKey;
}

async function issueCertificate(request, env) {
  if (!env.CERT_SECRET) return json({ error: 'not-configured' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad-request' }, 400); }
  const slug = typeof body?.course === 'string' ? body.course : '';
  let key;
  try { key = await courseKey(env); } catch { return json({ error: 'unavailable' }, 503); }
  const course = Object.prototype.hasOwnProperty.call(key, slug) ? key[slug] : null;
  if (!course) return json({ error: 'bad-request' }, 400);
  const answers = Array.isArray(body.answers) ? body.answers : [];
  if (answers.length !== course.answers.length) return json({ error: 'course-changed' }, 409);
  const name = cleanName(body.name);
  if (!name) return json({ error: 'name' }, 400);

  const correct = course.answers.reduce((n, right, i) => n + (answers[i] === right ? 1 : 0), 0);
  const total = course.answers.length;
  const score = Math.floor((correct / total) * 100);
  if (score < course.pass_mark) return json({ passed: false, score, correct, total, pass_mark: course.pass_mark });

  const id = [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const cert = { v: 1, i: id, n: name, c: slug, t: course.title, h: course.hours, r: course.version, d: new Date().toISOString().slice(0, 10), s: score };
  const payload = b64url(new TextEncoder().encode(JSON.stringify(cert)));
  const sig = await hmac(env.CERT_SECRET, payload);
  return json({ passed: true, score, correct, total, token: `${payload}.${b64url(sig)}` });
}

async function verifyCertificate(request, env) {
  if (!env.CERT_SECRET) return json({ valid: false, error: 'unavailable' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ valid: false, error: 'bad-request' }, 400); }
  const token = typeof body?.token === 'string' ? body.token : '';
  const m = /^([A-Za-z0-9_-]{10,2000})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return json({ valid: false });
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.CERT_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let sig;
  try { sig = fromB64url(m[2]); } catch { return json({ valid: false }); }
  const valid = await crypto.subtle.verify('HMAC', key, sig, new TextEncoder().encode(m[1]));
  return json({ valid });
}

/** Letters (any language), spaces, hyphens, apostrophes and full stops; 2 to 70 characters. */
function cleanName(v) {
  if (typeof v !== 'string') return '';
  const s = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 70) return '';
  return /^[\p{L}\p{M}][\p{L}\p{M} '’.-]*$/u.test(s) ? s : '';
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
}

function b64url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// ---- Premium tools and templates ----
//
// Which tools and templates are premium is set in the editor (Data → Premium access). The build moves
// their files under /p/ (see premiumFiles() in astro.config.mjs), which only this Worker serves.
// A buyer types the access code they were sent; the codes are the PREMIUM_CODES secret (one or more,
// separated by commas or new lines), so a code can be added or withdrawn in the dashboard at any time.
// A valid code gets a signed token, kept on the buyer's device, that opens /p/ files for a year.
// The code and token are the only things sent; nothing typed into a tool is.

const PREMIUM_PREFIX = '/p/';
const PREMIUM_DAYS = 365;

function premiumReady(env) {
  return Boolean(env.PREMIUM_SECRET && premiumCodes(env).length);
}
function premiumCodes(env) {
  return String(env.PREMIUM_CODES || '').split(/[\s,]+/).map((c) => c.trim().toUpperCase()).filter((c) => c.length >= 8);
}
async function codeId(code) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim().toUpperCase())));
  return Array.from(d.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
async function premiumToken(env, id, exp) {
  return `${id}.${exp}.${b64url(await hmac(env.PREMIUM_SECRET, `premium:${id}.${exp}`))}`;
}
/** True when the token was signed here, hasn't expired, and its code is still in PREMIUM_CODES. */
async function validPremiumToken(env, token) {
  const m = /^([0-9a-f]{16})\.(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(String(token || ''));
  if (!m || !premiumReady(env) || Number(m[2]) < Date.now() / 1000) return false;
  if ((await premiumToken(env, m[1], m[2])) !== token) return false;
  const ids = await Promise.all(premiumCodes(env).map(codeId));
  return ids.includes(m[1]);
}
async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}
async function premiumUnlock(request, env) {
  if (!premiumReady(env)) return json({ ok: false, error: 'not-set-up' }, 503);
  const body = await readJson(request);
  const code = String(body?.code || '').trim().toUpperCase().slice(0, 64);
  if (!code || !premiumCodes(env).includes(code)) return json({ ok: false, error: 'wrong-code' }, 400);
  const exp = String(Math.floor(Date.now() / 1000) + PREMIUM_DAYS * 86400);
  return json({ ok: true, token: await premiumToken(env, await codeId(code), exp), expires: Number(exp) });
}
async function premiumCheck(request, env) {
  const body = await readJson(request);
  return json({ ok: await validPremiumToken(env, body?.token) });
}
async function premiumFile(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  if (!(await validPremiumToken(env, url.searchParams.get('t')))) {
    return new Response('This is part of the premium pack. Unlock it with your access code at /premium/unlock/.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  const res = await env.ASSETS.fetch(new Request(new URL(url.pathname, url.origin), { method: request.method }));
  if (!res.ok) return new Response('Not found', { status: 404 });
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'private, max-age=86400');
  headers.set('X-Robots-Tag', 'noindex');
  if (!/\.js$/.test(url.pathname)) headers.set('Content-Disposition', `attachment; filename="${url.pathname.split('/').pop()}"`);
  return new Response(res.body, { status: 200, headers });
}

// ---- Editor sign-in with GitHub (the protocol Sveltia CMS and Decap CMS use) ----
//
// The editor opens /api/auth in a pop-up. We send the person to GitHub with a random
// state value, also kept in a short-lived cookie. GitHub returns to /api/callback with
// a code; we check the state, swap the code for a token, and hand the token to the
// editor window with postMessage. The token is never stored here. Only people with
// write access to the repository can then change anything.

const CSRF_COOKIE = 'sck-cms-csrf';

function githubAuth(request, env, url) {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return signInResult({ error: 'GitHub sign-in is not set up yet. Use "Sign In Using Access Token" instead.', errorCode: 'MISCONFIGURED' });
  }
  const provider = url.searchParams.get('provider');
  if (provider !== 'github') return signInResult({ error: 'Only GitHub is supported.', errorCode: 'UNSUPPORTED_BACKEND' });
  const csrf = crypto.randomUUID().replaceAll('-', '');
  // No redirect_uri: GitHub then returns to the app's own "Authorization callback
  // URL", so a small difference there (www, a slash at the end) can't break sign-in.
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    scope: 'repo,user',
    state: `github_${csrf}`,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://github.com/login/oauth/authorize?${params}`,
      'Set-Cookie': `${CSRF_COOKIE}=${csrf}; HttpOnly; Secure; SameSite=Lax; Path=/api/;${cookieDomain(url)} Max-Age=600`,
      'Cache-Control': 'no-store',
    },
  });
}

async function githubCallback(request, env, url) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state') || '';
  const cookie = (request.headers.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(CSRF_COOKIE + '='));
  const expected = cookie ? cookie.slice(CSRF_COOKIE.length + 1) : '';
  if (!code || !expected || state !== `github_${expected}`) {
    return signInResult({ error: 'Sign-in could not be checked. Close this window and try again.', errorCode: 'CSRF_DETECTED', url });
  }
  let token = '';
  let detail = '';
  try {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'socialcarekit-cms-auth' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
    });
    const data = await res.json();
    token = data.access_token || '';
    detail = data.error_description || data.error || '';
  } catch (e) {
    detail = String(e);
  }
  if (!token) return signInResult({ error: `GitHub did not give a token. ${detail}`.trim(), errorCode: 'TOKEN_REQUEST_FAILED', url });
  return signInResult({ token, url });
}

/** Share the sign-in cookie between socialcarekit.com and www, in case GitHub returns to the other one. */
function cookieDomain(url) {
  return /(^|\.)socialcarekit\.com$/.test(url.hostname) ? ' Domain=socialcarekit.com;' : '';
}

/** The pop-up page that passes the result back to the editor window, then closes. */
function signInResult({ token, error, errorCode, url }) {
  const state = error ? 'error' : 'success';
  const content = error ? { provider: 'github', error, errorCode } : { provider: 'github', token };
  const message = JSON.stringify(`authorization:github:${state}:${JSON.stringify(content)}`).replace(/</g, '\\u003c');
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Signing in…</title>
<body><p>${error ? escapeHtml(error) : 'Signed in. You can close this window.'}</p><script>
(function () {
  // The token only goes to this site's own pages (with or without www).
  var ok = function (o) { return o === location.origin || o === 'https://socialcarekit.com' || o === 'https://www.socialcarekit.com'; };
  window.addEventListener('message', function (e) {
    if (!ok(e.origin) || e.data !== 'authorizing:github') return;
    window.opener && window.opener.postMessage(${message}, e.origin);
  });
  window.opener && window.opener.postMessage('authorizing:github', '*');
})();
</script></body></html>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': `${CSRF_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/api/;${url ? cookieDomain(url) : ''} Max-Age=0`,
    },
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ---- Handlers ---------------------------------------------------------------

async function contact(form, env, url) {
  const message = field(form, 'message', 5000);
  if (looksLikeSpam(form)) return back(url, '/contact/?sent=1'); // drop silently
  if (!message) return back(url, '/contact/');
  const name = field(form, 'name', 120);
  const email = validEmail(field(form, 'email', 190));
  const subject = field(form, 'subject', 255);
  const sent = await notify(env, {
    subject: `Contact form: ${subject || '(no subject)'}`,
    replyTo: email,
    lines: [
      ['Name', name || '(not given)'],
      ['Email', email || '(not given)'],
      ['Subject', subject || '(none)'],
      ['Timing check', timingNote(form)],
    ],
    message,
  });
  return back(url, sent ? '/contact/?sent=1' : '/contact/?failed=1');
}

async function reportError(form, env, url) {
  const message = field(form, 'message', 5000);
  if (looksLikeSpam(form)) return back(url, '/report-error/?sent=1');
  if (!message) return back(url, '/report-error/');
  const email = validEmail(field(form, 'email', 190));
  const tool = field(form, 'tool', 255);
  const pageRaw = field(form, 'page', 200);
  const page = /^\/(guides|rights|templates|courses|topics)\/[a-z0-9-]+\/$/.test(pageRaw) ? pageRaw : '';
  const sent = await notify(env, {
    subject: `Error report: ${tool || 'not specified'}`,
    replyTo: email,
    lines: [
      ['Tool or page', tool || '(not chosen)'],
      ...(page ? [['Page', page]] : []),
      ['Email', email || '(not given)'],
      ['Timing check', timingNote(form)],
    ],
    message,
  });
  return back(url, sent ? '/report-error/?sent=1' : '/report-error/?failed=1');
}

async function newsletter(form, env, url) {
  const ret = RETURNS.includes(form.get('return')) ? form.get('return') : '/contact/';
  if (looksLikeSpam(form)) return back(url, ret + '?subscribed=1');
  const email = validEmail(field(form, 'email', 190));
  if (!email) return back(url, ret);
  const list = form.get('list') === 'storybuilder' ? 'storybuilder' : 'general';

  if (newsletterMode(env) === 'brevo') {
    // Brevo sends the confirmation email and only adds the contact once they click it.
    const listId = Number(list === 'storybuilder' ? env.BREVO_LIST_STORYBUILDER : env.BREVO_LIST_GENERAL);
    const res = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email,
        includeListIds: [listId],
        templateId: Number(env.BREVO_DOI_TEMPLATE_ID),
        redirectionUrl: `${url.origin}/newsletter/confirmed/`,
      }),
    });
    if (res.ok) return back(url, ret + '?subscribed=1');
    console.error('Brevo sign-up failed', res.status); // not the response body: it can echo the email address
    // Fall through: let the owner know so the sign-up isn't lost.
  }

  const sent = await notify(env, {
    subject: `Newsletter sign-up (${list})`,
    replyTo: email,
    lines: [
      ['Email', email],
      ['List', list === 'storybuilder' ? 'Visual Story Builder launch list' : 'General newsletter'],
      ['Note', 'Not confirmed yet. Brevo is not set up, so add this person by hand once they confirm they want to join.'],
    ],
    message: '',
  });
  // No confirmation email has gone out in this case, so the page must not say one has:
  // ?requested=1 says the owner will confirm by email before adding them.
  return back(url, ret + (sent ? '?requested=1' : '?failed=1'));
}

// ---- Premium document pack (/premium/) ----
//
// Nothing is stored: both forms are emailed to FORM_TO, with Reply-To set to the buyer.
// Card payments happen on Stripe's own checkout page (Payment Links); Stripe sends the
// buyer to /premium/thank-you/, whose form is premiumOrder below.

const PREMIUM_TIERS = { essentials: 'Essentials', complete: 'Complete', bespoke: 'Bespoke' };
// Smaller bundles from premium.json → bundles are sent as "bundle-<id>".
const tierLabel = (v) => PREMIUM_TIERS[v] || (/^bundle-[a-z0-9-]{1,40}$/.test(v) ? `Bundle: ${v.slice(7)}` : '(not chosen)');

async function premiumEnquiry(form, env, url) {
  const done = '/premium/?sent=1#enquire';
  if (looksLikeSpam(form)) return back(url, done);
  const email = validEmail(field(form, 'email', 190));
  const name = field(form, 'name', 120);
  if (!email || !name) return back(url, '/premium/#enquire');
  const wants = [form.get('sample') === 'yes' && 'a sample document', form.get('invoice') === 'yes' && 'to pay by invoice'].filter(Boolean);
  const tier = tierLabel(field(form, 'tier', 50));
  const sent = await notify(env, {
    subject: `Document pack enquiry: ${tier}${wants.length ? ` (wants ${wants.join(' and ')})` : ''}`,
    replyTo: email,
    lines: [
      ['Name', name],
      ['Email', email],
      ['Organisation', field(form, 'organisation', 190) || '(not given)'],
      ['Phone', field(form, 'phone', 40) || '(not given)'],
      ['Pack', tier],
      ['Stage', field(form, 'stage', 120) || '(not given)'],
      ['Sample document', form.get('sample') === 'yes' ? 'Yes, please send one' : 'No'],
      ['Pay by invoice', form.get('invoice') === 'yes' ? 'Yes' : 'No'],
      ['Timing check', timingNote(form)],
    ],
    message: field(form, 'message', 4000),
  });
  return back(url, sent ? done : '/premium/?failed=1#enquire');
}

const ORDER_FIELDS = [
  ['Your order', [['receipt', 'Stripe receipt number', 60], ['session_id', 'Stripe checkout reference', 260]]],
  ['About you', [['name', 'Name', 120], ['role', 'Role', 120], ['email', 'Email', 190], ['phone', 'Phone', 40]]],
  ['Company', [['company', 'Legal name', 190], ['company_number', 'Company number', 20], ['brand_name', 'Name on documents', 190],
    ['website_url', 'Website', 190], ['office', 'Registered office', 300], ['colours', 'Brand colours', 120], ['doc_contact', 'Contact details for documents', 190]]],
  ['Home', [['home_name', 'Home name', 120], ['homes', 'Homes using the pack', 20], ['beds', 'Beds', 20], ['ages', 'Age range', 40],
    ['needs', 'Children cared for', 1000], ['local_authority', 'Host local authority', 120], ['registration', 'Registration status', 60]]],
  ['Team and approach', [['ri_name', 'Responsible Individual', 120], ['rm_name', 'Registered Manager', 120], ['staffing', 'Staffing pattern', 300],
    ['therapeutic_model', 'Therapeutic model', 190], ['pi_model', 'Physical intervention model', 120], ['recording_system', 'Recording system', 120]]],
];

async function premiumOrder(form, env, url) {
  const done = '/premium/thank-you/?sent=1';
  if (looksLikeSpam(form)) return back(url, done);
  const email = validEmail(field(form, 'email', 190));
  const name = field(form, 'name', 120);
  const company = field(form, 'company', 190);
  const tierId = field(form, 'tier', 50);
  if (!email || !name || !company || tierLabel(tierId) === '(not chosen)') return back(url, '/premium/thank-you/');
  const lines = [['Pack', tierLabel(tierId)]];
  for (const [heading, fields] of ORDER_FIELDS) {
    lines.push(['', ''], [`== ${heading}`, '']);
    for (const [key, label, max] of fields) {
      const v = key === 'email' ? email : field(form, key, max).replace(/\n+/g, ' / ');
      lines.push([label, v || '-']);
    }
  }
  lines.push(['', ''], ['Timing check', timingNote(form)]);
  const sent = await notify(env, {
    subject: `Document pack order: ${tierLabel(tierId)} for ${company}`,
    replyTo: email,
    lines,
    message: field(form, 'message', 4000),
  });
  // Keep the pack and checkout reference so the buyer can send the form again.
  const again = new URLSearchParams({ failed: '1', tier: tierId });
  const sid = field(form, 'session_id', 260);
  if (sid) again.set('session_id', sid);
  return back(url, sent ? done : `/premium/thank-you/?${again}`);
}

// ---- Helpers ----------------------------------------------------------------

function newsletterMode(env) {
  return env.BREVO_API_KEY && env.BREVO_DOI_TEMPLATE_ID && env.BREVO_LIST_GENERAL ? 'brevo' : 'email';
}

/** Sends a plain-text email to the site owner through Cloudflare Email Service. */
async function notify(env, { subject, replyTo, lines, message }) {
  const body = lines.map(([k, v]) => (k ? (v ? `${k}: ${v}` : k) : '')).join('\n') + (message ? `\n\n${message}\n` : '\n');
  if (!env.EMAIL || !env.FORM_TO) {
    // Log the kind of form only: the subject can hold a name or company (Workers logs are kept by Cloudflare).
    console.error('Form email not sent: EMAIL binding or FORM_TO is missing.', subject.split(':')[0]);
    return false;
  }
  try {
    await env.EMAIL.send({
      to: env.FORM_TO,
      from: { name: 'SocialCareKit website', email: env.FORM_FROM },
      subject: `[SocialCareKit] ${subject}`.slice(0, 200),
      text: body,
      ...(replyTo ? { replyTo } : {}),
    });
    return true;
  } catch (err) {
    console.error('Form email failed', err && (err.code || err.message));
    return false;
  }
}

function field(form, name, max) {
  const v = form.get(name);
  return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '';
}

function validEmail(s) {
  return /^[^\s@<>"]{1,64}@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(s) ? s : '';
}

/** Honeypot field filled in, or sent too quickly after the page loaded. */
function looksLikeSpam(form) {
  if (field(form, 'website', 500)) return true;
  const elapsed = Number(form.get('_elapsed'));
  return form.get('_elapsed') !== null && form.get('_elapsed') !== '' && elapsed < MIN_FILL_MS;
}

function timingNote(form) {
  const v = form.get('_elapsed');
  return v ? `filled in over ${Math.round(Number(v) / 1000)} seconds` : 'not checked (JavaScript was off)';
}

/** Blocks other websites posting into the forms. */
function sameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  if (origin) return origin === url.origin;
  const referer = request.headers.get('Referer');
  return !referer || new URL(referer).origin === url.origin;
}

function back(url, to) {
  return new Response(null, { status: 303, headers: { Location: new URL(to, url.origin).toString(), 'Cache-Control': 'no-store' } });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
