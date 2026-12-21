// SocialCareKit "My Kit": a home screen built from what is already stored on
// this device by the other tools. It reads localStorage only, and the backup
// file is made in the browser. Nothing is sent to our servers.
(function () {
  'use strict';
  var R = window.SCKRecords;
  var data = {};
  try { data = JSON.parse(document.getElementById('kit-data').textContent); } catch (e) { /* page data missing */ }
  var $ = function (id) { return document.getElementById(id); };
  var KIT = 'sck_kit_v1';
  // Everything My Kit backs up. Only these keys are ever restored.
  var BACKUP_KEYS = ['sck_scheme_v1', 'sck_my_training_v1', 'sck_rota_v1', 'sck_cpd_v1', 'sck_cpd_prefs_v1', 'sck_certs_v1', 'sck_cert_name', 'sck_courses_v1',
    'sck_saved_v1', 'sck_kit_v1', 'sck-training-matrix-v1', 'sck_pc_board_v1', 'sck_prefs_v1', 'sck_reminders_v1', 'sck_vt_recent_v1',
    'sck_premium_v1', 'sck_startup_v1', 'sck_supervision_v1', 'sck_dbs_rtw_v1', 'sck_reg4445_v1', 'sck_cqc_evidence_v1', 'sck_staffing_v1'];
  // tests/content-checks.mjs fails if a tool saves under a key that isn't listed here (or in its "not backed up" list).

  function load(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeUrl(u) { return typeof u === 'string' && u.charAt(0) === '/' && u.charAt(1) !== '/' ? u : '/'; }
  function kit() { var k = load(KIT, {}); return k && typeof k === 'object' ? k : {}; }
  function saveKit(k) { try { localStorage.setItem(KIT, JSON.stringify(k)); } catch (e) { /* storage blocked */ } }
  function hours(n) { return (Math.round(n * 10) / 10).toString(); }

  // ---- Training coming up -------------------------------------------------
  function renderDue() {
    var items = arr(load('sck_my_training_v1', []));
    var today = R.today();
    var rows = items.filter(function (it) { return it && it.every && /^\d{4}-\d{2}-\d{2}$/.test(it.done); }).map(function (it) {
      var due = R.addMonths(it.done, +it.every);
      return { course: it.course, due: due, left: R.daysBetween(today, due) };
    }).filter(function (r) { return r.left <= 60; }).sort(function (a, b) { return a.left - b.left; });
    $('kit-due').innerHTML = rows.slice(0, 6).map(function (r) {
      var cls = r.left < 0 ? 'kit-due-late' : 'kit-due-soon';
      var label = r.left < 0 ? 'Out of date since ' + R.ukDate(r.due) : r.left === 0 ? 'Due today' : 'Due in ' + r.left + ' day' + (r.left === 1 ? '' : 's') + ' (' + R.ukDate(r.due) + ')';
      return '<li class="' + cls + '"><strong>' + esc(r.course) + '</strong><span>' + esc(label) + '</span></li>';
    }).join('');
    $('kit-due-none').hidden = items.length > 0;
    $('kit-due-empty').hidden = !(items.length > 0 && rows.length === 0);
  }

  // ---- Shifts coming up (Shift Rota, rota-core.js) --------------------------
  function renderRota() {
    var K = window.SCKRota;
    if (!K) return;
    var d = K.load();
    var next = K.upcoming(d, 4);
    $('kit-rota').innerHTML = next.map(function (s) {
      return '<li class="kit-shift rota-c-' + esc(s.colour) + '"><strong>' + esc(s.name) + '</strong><span>' + esc(K.dayLabel(s.date)) + ', ' + esc(s.start) + '–' + esc(s.end) + '</span></li>';
    }).join('');
    $('kit-rota-none').hidden = d.shifts.length > 0 || d.patterns.length > 0;
    $('kit-rota-empty').hidden = !(d.shifts.length > 0 || d.patterns.length > 0) || next.length > 0;
  }

  // ---- Numbers --------------------------------------------------------------
  function renderStats() {
    var since = R.addMonths(R.today(), -12);
    var cpd = arr(load('sck_cpd_v1', [])).reduce(function (n, it) { return n + (it && it.date >= since ? +it.hours || 0 : 0); }, 0);
    $('kit-cpd').textContent = hours(cpd);
    $('kit-certs').textContent = String(arr(load('sck_certs_v1', [])).length);
    $('kit-saved').textContent = String(arr(load('sck_saved_v1', [])).length);
  }

  // ---- Tools ----------------------------------------------------------------
  var known = data.tools || {};
  function pins() {
    var k = kit();
    var p = Array.isArray(k.pins) ? k.pins : (data.pins || []);
    return p.filter(function (s) { return Object.prototype.hasOwnProperty.call(known, s); });
  }
  function renderTools() {
    var box = $('kit-tools');
    var p = pins();
    box.querySelectorAll('[data-tool]').forEach(function (a) { a.hidden = true; });
    p.forEach(function (slug) {
      var a = box.querySelector('[data-tool="' + slug + '"]');
      if (a) { a.hidden = false; box.appendChild(a); }
    });
    $('kit-pick').querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = p.indexOf(c.value) !== -1; });
    var recent = arr(kit().recent).filter(function (r) { return r && known[r.slug] && p.indexOf(r.slug) === -1; }).slice(0, 5);
    $('kit-recent-box').hidden = recent.length === 0;
    $('kit-recent').innerHTML = recent.map(function (r) { return '<li><a href="/tools/' + esc(r.slug) + '/">' + esc(known[r.slug]) + '</a></li>'; }).join('');
  }
  $('kit-edit').addEventListener('click', function () {
    var open = $('kit-pick').hidden;
    $('kit-pick').hidden = !open;
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $('kit-pick').addEventListener('change', function (ev) {
    if (!ev.target.matches('input[type=checkbox]')) return;
    var p = pins();
    var slug = ev.target.value;
    if (ev.target.checked) { if (p.indexOf(slug) === -1) p.push(slug); } else p = p.filter(function (s) { return s !== slug; });
    var k = kit(); k.pins = p; saveKit(k);
    renderTools();
  });
  $('kit-pick-done').addEventListener('click', function () { $('kit-pick').hidden = true; $('kit-edit').setAttribute('aria-expanded', 'false'); $('kit-edit').focus(); });

  // ---- Courses and certificates --------------------------------------------
  function renderLearning() {
    var courses = data.courses || {};
    var prog = load('sck_courses_v1', {}) || {};
    var certs = arr(load('sck_certs_v1', []));
    var passed = {};
    certs.forEach(function (c) { if (c && c.course) passed[c.course] = true; });
    var inProgress = Object.keys(courses).filter(function (id) {
      var m = (prog[id] && prog[id].m) || {};
      return Object.keys(m).length > 0 && !passed[courses[id].t];
    });
    $('kit-courses').textContent = String(inProgress.length);
    $('kit-learn').innerHTML = inProgress.map(function (id) {
      var c = courses[id], done = 0, m = prog[id].m || {};
      for (var i = 1; i <= c.n; i++) if (m['module-' + i]) done++;
      var next = done >= c.n ? c.u + 'assessment/' : c.u + 'module-' + (done + 1) + '/';
      return '<li><a href="' + esc(safeUrl(next)) + '">' + esc(c.t) + '</a><span>' + done + ' of ' + c.n + ' modules' + (done >= c.n ? ' · take the assessment' : '') + '</span></li>';
    }).join('');
    var valid = certs.filter(function (c) { return c && typeof c.token === 'string' && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(c.token); });
    $('kit-cert-list').innerHTML = valid.slice(0, 4).map(function (c) {
      return '<li><a href="/certificate/#' + esc(c.token) + '">🎓 ' + esc(c.course || 'Certificate') + '</a><span>' + esc(R.ukDate(c.date)) + '</span></li>';
    }).join('');
    $('kit-learn-none').hidden = inProgress.length > 0 || valid.length > 0;
  }

  // ---- Saved ----------------------------------------------------------------
  function renderSaved() {
    var items = arr(load('sck_saved_v1', [])).filter(function (it) { return it && it.type !== 'card'; });
    $('kit-saved-list').innerHTML = items.slice(0, 6).map(function (it) {
      return '<li><a href="' + esc(safeUrl(it.url)) + '">' + esc(it.title || it.url) + '</a></li>';
    }).join('');
    $('kit-saved-none').hidden = items.length > 0;
  }

  // ---- Backup and restore ---------------------------------------------------
  $('kit-backup').addEventListener('click', function () {
    var out = {};
    BACKUP_KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v != null) out[k] = v; });
    R.download('socialcarekit-my-kit-' + R.today() + '.json',
      JSON.stringify({ kind: 'sck-my-kit', version: 1, saved: new Date().toISOString(), data: out }, null, 2), 'application/json');
  });
  $('kit-restore').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var b;
      try { b = JSON.parse(r.result); } catch (e) { b = null; }
      if (!b || b.kind !== 'sck-my-kit' || !b.data || typeof b.data !== 'object') { window.alert("That file isn't a My Kit backup."); return; }
      var keys = Object.keys(b.data).filter(function (k) { return BACKUP_KEYS.indexOf(k) !== -1 && typeof b.data[k] === 'string'; });
      for (var i = 0; i < keys.length; i++) { try { JSON.parse(b.data[keys[i]]); } catch (e) { if (keys[i] !== 'sck_cert_name') { window.alert('That backup file is damaged.'); return; } } }
      var when = b.saved ? new Date(b.saved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'an unknown date';
      if (!window.confirm('Restore the backup from ' + when + '? It replaces what My Kit holds on this device now.')) return;
      try { keys.forEach(function (k) { localStorage.setItem(k, b.data[k]); }); }
      catch (e) { window.alert("Your browser didn't let us save the backup."); return; }
      $('kit-backup-note').textContent = 'Backup restored.';
      renderAll();
      if (window.SCKReminders) window.SCKReminders.sync();
    };
    r.readAsText(f);
  });

  // ---- Delete everything kept on this device ---------------------------------
  // Removes every SocialCareKit key (sck_… and sck-…) from this browser's storage. Nothing is
  // held anywhere else, so this is all of it.
  $('kit-delete-all').addEventListener('click', function () {
    if (!window.confirm('Delete everything SocialCareKit keeps on this device? This removes your training record, shift rota, CPD log, training matrix, certificates, course progress, saved items and settings. It cannot be undone, so download a backup first if you want to keep anything.')) return;
    var gone = [];
    for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (/^sck[_-]/.test(k)) gone.push(k); }
    gone.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    try { for (var j = sessionStorage.length - 1; j >= 0; j--) { var s = sessionStorage.key(j); if (/^sck[_-]/.test(s)) sessionStorage.removeItem(s); } } catch (e) {}
    if (window.SCKReminders) { try { window.SCKReminders.sync(); } catch (e) {} }
    // Don't show the first-visit card again straight away.
    try { localStorage.setItem('sck_prefs_seen_v1', '1'); } catch (e) {}
    $('kit-delete-note').textContent = 'Done: everything SocialCareKit kept on this device has been deleted.';
    renderAll();
  });

  // ---- Install and offline status ------------------------------------------
  var inApp = document.documentElement.classList.contains('in-app');
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var deferred = null;
  function showInstall() {
    if (inApp || standalone || kit().installDismissed) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (deferred) { $('kit-install').hidden = false; $('kit-install-btn').hidden = false; }
    else if (ios) { $('kit-install').hidden = false; $('kit-install-ios').hidden = false; }
  }
  window.addEventListener('beforeinstallprompt', function (ev) { ev.preventDefault(); deferred = ev; showInstall(); });
  $('kit-install-btn').addEventListener('click', function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function () { deferred = null; $('kit-install').hidden = true; }).catch(function () {});
  });
  $('kit-install-later').addEventListener('click', function () { var k = kit(); k.installDismissed = true; saveKit(k); $('kit-install').hidden = true; });

  function offlineStatus() {
    var el = $('kit-status');
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready.then(function () {
      el.hidden = false;
      el.textContent = navigator.onLine ? '✓ Ready to use offline' : 'Offline: your tools and records still work';
    }).catch(function () {});
  }
  window.addEventListener('online', offlineStatus);
  window.addEventListener('offline', offlineStatus);

  function renderAll() { renderDue(); renderRota(); renderStats(); renderTools(); renderLearning(); renderSaved(); }
  window.addEventListener('storage', renderAll);
  renderAll();
  document.addEventListener('DOMContentLoaded', renderRota); // rota-core.js loads after this file
  showInstall();
  offlineStatus();
})();
