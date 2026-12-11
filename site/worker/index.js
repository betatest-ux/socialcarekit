/**
 * SocialCareKit Worker: the only server-side code on the site.
 *
 * Every page is a static file (built by Astro). This Worker runs only for /api/*
 * (see run_worker_first in wrangler.jsonc) and handles the three public forms:
 *
 *   POST /api/contact       contact form          → email to FORM_TO
 *   POST /api/report-error  "report an error" form → email to FORM_TO
 *   POST /api/newsletter    newsletter sign-up     → Brevo double opt-in, or email to FORM_TO
 *   GET  /api/health        quick check that the Worker is up
 *   GET  /api/auth          editor "Sign In with GitHub": sends you to GitHub
 *   GET  /api/callback      GitHub sends you back here; the token goes to the editor
 *
 * Nothing is stored here. Settings live in wrangler.jsonc ("vars") and, for the
 * Brevo key and the GitHub sign-in app, in secrets set in the Cloudflare dashboard
 * (BREVO_API_KEY, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET).
 */

const MIN_FILL_MS = 3000; // forms sent faster than this after the page loaded are treated as bots
const RETURNS = ['/contact/', '/story-builder/'];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');

    if (path === '/api/health') {
      return json({ ok: true, email: Boolean(env.EMAIL && env.FORM_TO), newsletter: newsletterMode(env) });
    }
    if (path === '/api/auth') return githubAuth(request, env, url);
    if (path === '/api/callback') return githubCallback(request, env, url);
    const handler = { '/api/contact': contact, '/api/report-error': reportError, '/api/newsletter': newsletter }[path];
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
  await notify(env, {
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
  return back(url, '/contact/?sent=1');
}

async function reportError(form, env, url) {
  const message = field(form, 'message', 5000);
  if (looksLikeSpam(form)) return back(url, '/report-error/?sent=1');
  if (!message) return back(url, '/report-error/');
  const email = validEmail(field(form, 'email', 190));
  const tool = field(form, 'tool', 255);
  await notify(env, {
    subject: `Error report: ${tool || 'not specified'}`,
    replyTo: email,
    lines: [
      ['Tool or page', tool || '(not chosen)'],
      ['Email', email || '(not given)'],
      ['Timing check', timingNote(form)],
    ],
    message,
  });
  return back(url, '/report-error/?sent=1');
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
    console.error('Brevo sign-up failed', res.status, await res.text().catch(() => ''));
    // Fall through: let the owner know so the sign-up isn't lost.
  }

  await notify(env, {
    subject: `Newsletter sign-up (${list})`,
    replyTo: email,
    lines: [
      ['Email', email],
      ['List', list === 'storybuilder' ? 'Visual Story Builder launch list' : 'General newsletter'],
      ['Note', 'Not confirmed yet. Brevo is not set up, so add this person by hand once they confirm they want to join.'],
    ],
    message: '',
  });
  return back(url, ret + '?subscribed=1');
}

// ---- Helpers ----------------------------------------------------------------

function newsletterMode(env) {
  return env.BREVO_API_KEY && env.BREVO_DOI_TEMPLATE_ID && env.BREVO_LIST_GENERAL ? 'brevo' : 'email';
}

/** Sends a plain-text email to the site owner through Cloudflare Email Service. */
async function notify(env, { subject, replyTo, lines, message }) {
  const body = lines.map(([k, v]) => `${k}: ${v}`).join('\n') + (message ? `\n\n${message}\n` : '\n');
  if (!env.EMAIL || !env.FORM_TO) {
    console.error('Form email not sent: EMAIL binding or FORM_TO is missing.', subject);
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

function json(data) {
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
