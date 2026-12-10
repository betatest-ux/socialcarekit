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
 *
 * Nothing is stored here. Settings live in wrangler.jsonc ("vars") and, for the
 * Brevo key, in a secret set in the Cloudflare dashboard (BREVO_API_KEY).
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
