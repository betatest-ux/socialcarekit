// Certificates of completion: show, print and check them in the browser.
// A certificate is a token "<payload>.<signature>" made by the Worker when someone passes a
// course assessment. It lives in the link after the # (never sent to our server when a page
// loads) and in "My certificates" on the person's own device. /api/certificate/verify checks
// the signature, so an altered certificate fails.
import qrcode from 'qrcode-generator';

export interface Cert { v: number; i: string; n: string; c: string; t: string; h: number; r: string; d: string; s: number }
interface Info { title: string; version: string; outcomes: string[]; level: string; refresh?: number; standards?: string[] }

const CERTS = 'sck_certs_v1';
const SITE = 'https://socialcarekit.com';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function decode(token: string): Cert | null {
  const [p, s] = token.split('.');
  if (!p || !s) return null;
  try {
    const bin = atob(p.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
    const c = JSON.parse(json);
    return c && typeof c.n === 'string' && typeof c.c === 'string' && typeof c.i === 'string' ? c : null;
  } catch { return null; }
}

/** Pulls a token out of a pasted link, a link fragment or a bare token. */
export function tokenFrom(text: string): string {
  let t = (text || '').trim();
  const hash = t.indexOf('#');
  if (hash !== -1) t = t.slice(hash + 1);
  try { t = decodeURIComponent(t); } catch { /* keep as is */ }
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t) ? t : '';
}

export const formatId = (i: string) => 'SCK-' + (i.toUpperCase().match(/.{1,4}/g) || []).join('-');
export function formatDate(d: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : d;
}
const hours = (h: number) => `${String(h)} hour${h === 1 ? '' : 's'}`;

export async function verify(token: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const r = await fetch('/api/certificate/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }),
    });
    if (!r.ok && r.status !== 400) return { valid: false, error: 'unavailable' };
    return await r.json();
  } catch { return { valid: false, error: 'unavailable' }; }
}

/** Keeps a copy in "My certificates" on this device. */
export function remember(token: string) {
  const c = decode(token);
  if (!c) return;
  try {
    const list = JSON.parse(localStorage.getItem(CERTS) || '[]');
    const items = Array.isArray(list) ? list.filter((x) => x && x.token !== token) : [];
    items.unshift({ token, course: c.t, date: c.d, score: c.s, id: c.i, hours: c.h });
    localStorage.setItem(CERTS, JSON.stringify(items.slice(0, 200)));
  } catch { /* storage blocked */ }
}

function setText(root: Element, field: string, text: string) {
  const el = root.querySelector(`[data-f="${field}"]`);
  if (el) el.textContent = text;
}

export function renderCertificate() {
  const token = tokenFrom(location.hash);
  const cert = token ? decode(token) : null;
  const status = document.querySelector('[data-cert-status]') as HTMLElement;
  const box = document.querySelector('[data-cert]') as HTMLElement;
  if (!cert) {
    status.hidden = true;
    (document.querySelector('[data-cert-missing]') as HTMLElement).hidden = false;
    return;
  }
  let info: Record<string, Info> = {};
  try { info = JSON.parse(document.getElementById('course-info')!.textContent || '{}'); } catch { /* none */ }
  const course = info[cert.c];
  setText(box, 'name', cert.n);
  setText(box, 'course', cert.t);
  setText(box, 'date', formatDate(cert.d));
  setText(box, 'score', `${cert.s}%`);
  setText(box, 'hours', hours(cert.h));
  setText(box, 'level', course?.level || 'Awareness');
  setText(box, 'version', cert.r);
  setText(box, 'id', formatId(cert.i));
  if (course && course.version === cert.r && course.outcomes.length) {
    const out = box.querySelector('[data-f="outcomes"]') as HTMLElement;
    const p = document.createElement('p');
    p.textContent = 'Learning outcomes covered:';
    const ul = document.createElement('ul');
    for (const o of course.outcomes) { const li = document.createElement('li'); li.textContent = o; ul.appendChild(li); }
    out.append(p, ul);
    out.hidden = false;
  }
  const qr = qrcode(0, 'M');
  qr.addData(`${SITE}/verify/#${token}`);
  qr.make();
  (box.querySelector('[data-f="qr"]') as HTMLElement).innerHTML = qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
  box.hidden = false;
  document.title = `Certificate: ${cert.t}`;

  verify(token).then((res) => {
    if (res.valid) {
      status.textContent = '✓ This certificate is genuine. It has been saved in My certificates on this device.';
      status.className = 'cert-status notice notice-success';
      remember(token);
      document.querySelectorAll('[data-cert-actions]').forEach((el) => ((el as HTMLElement).hidden = false));
    } else if (res.error === 'unavailable') {
      status.textContent = "We couldn't check this certificate just now (are you offline?). You can still print it.";
      status.className = 'cert-status notice notice-warn';
      document.querySelectorAll('[data-cert-actions]').forEach((el) => ((el as HTMLElement).hidden = false));
    } else {
      status.textContent = '✗ This certificate failed the check. It may have been changed or the link is incomplete.';
      status.className = 'cert-status notice notice-danger';
      box.hidden = true;
    }
  });

  document.addEventListener('click', async (ev) => {
    const t = ev.target as HTMLElement;
    if (t.closest('[data-cert-print]')) window.print();
    if (t.closest('[data-cert-cpd]')) addToRecord(t.closest('[data-cert-cpd]') as HTMLElement, 'sck_cpd_v1', cert, course, 'cpd');
    if (t.closest('[data-cert-training]')) addToRecord(t.closest('[data-cert-training]') as HTMLElement, 'sck_my_training_v1', cert, course, 'training');
    if (t.closest('[data-cert-copy]')) {
      const link = `${SITE}/certificate/#${token}`;
      try { await navigator.clipboard.writeText(link); t.textContent = 'Link copied'; }
      catch { window.prompt('Copy this link:', link); }
    }
  });
}

/**
 * Copies a passed course into the CPD Log or My Training Record (both kept on this device,
 * see /tools/cpd-log/ and /tools/my-training-record/). The certificate ID is kept with the entry
 * so the same certificate isn't added twice.
 */
function addToRecord(btn: HTMLElement, key: string, cert: Cert, course: Info | undefined, kind: 'cpd' | 'training') {
  const ref = `Certificate ${formatId(cert.i)}`;
  let items: Record<string, unknown>[] = [];
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(v)) items = v; } catch { /* start fresh */ }
  const already = items.some((x) => (kind === 'cpd' ? x.evidence : x.provider) && String(kind === 'cpd' ? x.evidence : x.provider).includes(formatId(cert.i)));
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  if (!already) {
    items.push(kind === 'cpd'
      ? { id, title: cert.t.slice(0, 120), date: cert.d, hours: cert.h, type: 'E-learning', provider: 'SocialCareKit', part: false,
          learned: '', change: '', standard: (course?.standards?.[0] || '').slice(0, 120), evidence: ref }
      : { id, course: cert.t.slice(0, 100), done: cert.d, every: course?.refresh ?? 12, provider: `SocialCareKit online (${ref})`.slice(0, 80), hours: cert.h });
    try { localStorage.setItem(key, JSON.stringify(items)); } catch { btn.textContent = "Couldn't save on this device"; return; }
    // In the app, update phone reminders for the new training record entry.
    (window as unknown as { SCKReminders?: { sync: () => unknown } }).SCKReminders?.sync();
  }
  const link = document.createElement('a');
  link.href = kind === 'cpd' ? '/tools/cpd-log/' : '/tools/my-training-record/';
  link.className = btn.className;
  link.textContent = already ? (kind === 'cpd' ? 'Already in your CPD log: open it' : 'Already in your training record: open it') : (kind === 'cpd' ? '✓ Added: open your CPD log' : '✓ Added: open your training record');
  btn.replaceWith(link);
}

export function verifyPage() {
  const form = document.querySelector('[data-verify-form]') as HTMLFormElement;
  const input = document.getElementById('verify-link') as HTMLInputElement;
  const out = document.querySelector('[data-verify-result]') as HTMLElement;

  async function check(token: string) {
    out.hidden = false;
    out.className = 'tool-result';
    out.textContent = 'Checking…';
    const cert = token ? decode(token) : null;
    if (!cert) return show(false, "That doesn't look like a SocialCareKit certificate link. Copy the whole link, including everything after the #.");
    const res = await verify(token);
    if (res.error === 'unavailable') return show(false, "We couldn't reach the checking service. Please try again in a moment.", 'warn');
    if (!res.valid) return show(false, 'This certificate is NOT genuine: its signature does not match. It may have been altered, or the link was not copied in full.');
    out.className = 'tool-result pass';
    out.innerHTML = '';
    const h = document.createElement('h2'); h.textContent = '✓ Genuine SocialCareKit certificate';
    const dl = document.createElement('dl'); dl.className = 'verify-facts';
    const rows: [string, string][] = [['Name', cert.n], ['Course', `${cert.t} (version ${cert.r})`], ['Completed', formatDate(cert.d)],
      ['Assessment score', `${cert.s}%`], ['Suggested CPD time', hours(cert.h)], ['Certificate ID', formatId(cert.i)]];
    for (const [k, v] of rows) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); }
    const a = document.createElement('a'); a.href = `/certificate/#${token}`; a.textContent = 'View the certificate';
    const p = document.createElement('p'); p.append(a);
    out.append(h, dl, p);
    out.focus();
  }
  function show(ok: boolean, msg: string, kind = 'fail') {
    out.className = `tool-result ${ok ? 'pass' : kind}`;
    out.textContent = msg;
    out.focus();
  }
  form.addEventListener('submit', (ev) => { ev.preventDefault(); check(tokenFrom(input.value)); });
  const fromLink = tokenFrom(location.hash);
  if (fromLink) { input.value = `${SITE}/verify/#${fromLink}`; check(fromLink); }
}
