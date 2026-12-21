// Premium tools and templates (which ones is set in the editor: Data → Premium access).
// A buyer types their access code once; the Worker checks it and returns a signed token that is kept on
// this device (localStorage, and in My Kit backups) and opens the premium files for a year.
// Only the code and the token are ever sent. Nothing typed into a tool is.
(function () {
  'use strict';
  var KEY = 'sck_premium_v1';

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); return v && v.token && v.expires * 1000 > Date.now() ? v : null; } catch (e) { return null; }
  }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  function withToken(src, token) { return src + (src.indexOf('?') === -1 ? '?' : '&') + 't=' + encodeURIComponent(token); }

  /** Loads the premium scripts one after another, in page order. */
  function loadScripts(token, list, i) {
    if (i >= list.length) { document.dispatchEvent(new CustomEvent('sck:premium-ready')); return; }
    var s = document.createElement('script');
    s.src = withToken(list[i].getAttribute('data-premium-src'), token);
    s.onload = function () { loadScripts(token, list, i + 1); };
    s.onerror = function () { showError('The premium tool didn\u2019t load. Check you\u2019re online and try again. If it keeps happening, your access code may have been withdrawn: contact us.'); };
    document.body.appendChild(s);
  }
  function showError(msg) {
    var gates = document.querySelectorAll('[data-premium-gate]');
    for (var i = 0; i < gates.length; i++) {
      gates[i].hidden = false;
      var st = gates[i].querySelector('[data-premium-status]');
      if (st) st.textContent = msg;
    }
  }

  var unlocked = false;
  function unlock(state) {
    if (unlocked) return;
    unlocked = true;
    var i;
    var gates = document.querySelectorAll('[data-premium-gate]');
    for (i = 0; i < gates.length; i++) gates[i].hidden = true;
    var content = document.querySelectorAll('[data-premium-content]');
    for (i = 0; i < content.length; i++) content[i].hidden = false;
    var links = document.querySelectorAll('[data-premium-href]');
    for (i = 0; i < links.length; i++) { links[i].href = withToken(links[i].getAttribute('data-premium-href'), state.token); links[i].hidden = false; }
    var done = document.querySelectorAll('[data-premium-unlocked]');
    for (i = 0; i < done.length; i++) done[i].hidden = false;
    loadScripts(state.token, Array.prototype.slice.call(document.querySelectorAll('script[data-premium-src]')), 0);
  }

  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { j.status = r.status; return j; }); });
  }

  function wire(form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = form.querySelector('input[name="code"]');
      var status = form.querySelector('[data-premium-status]');
      var code = (input.value || '').trim();
      if (!code) { status.textContent = 'Type the access code from your order email.'; input.focus(); return; }
      status.textContent = 'Checking\u2026';
      post('/api/premium/unlock', { code: code }).then(function (r) {
        if (r.ok && r.token) {
          save({ token: r.token, expires: r.expires });
          status.textContent = 'Unlocked on this device.';
          if (form.hasAttribute('data-premium-standalone')) { document.dispatchEvent(new CustomEvent('sck:premium-ready')); return; }
          unlock({ token: r.token });
        } else if (r.error === 'not-set-up') {
          status.textContent = 'Premium access isn\u2019t switched on yet. Please contact us and we\u2019ll sort it out.';
        } else {
          status.textContent = 'That code didn\u2019t work. Check it against your order email (it isn\u2019t case-sensitive), or contact us.';
        }
      }).catch(function () { status.textContent = 'You need to be online to unlock. Once unlocked, it keeps working on this device.'; });
    });
  }

  var forms = document.querySelectorAll('form[data-premium-form]');
  for (var f = 0; f < forms.length; f++) wire(forms[f]);

  var state = load();
  if (!state) { clear(); return; }
  if (document.querySelector('[data-premium-gate]')) unlock(state);
  // Check in the background that the code hasn't been withdrawn.
  if (navigator.onLine !== false) {
    post('/api/premium/check', { token: state.token }).then(function (r) {
      if (r.status === 200 && r.ok === false) { clear(); location.reload(); }
    }).catch(function () { /* offline: keep working */ });
  }
})();
