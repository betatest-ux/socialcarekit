/**
 * Premium document pack page (/premium/): search and filter the contents list,
 * open every folder, print the list, and pre-fill the enquiry form from
 * ?tier=… or ?pay=invoice (and the "Ask a question" buttons).
 * The page works without this script: every folder can still be opened by hand.
 */
(function () {
  'use strict';
  var tools = document.querySelector('[data-pm-tools]');
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-pm-section]'));
  var live = document.getElementById('pm-live');
  var none = document.querySelector('[data-pm-none]');
  var q = document.getElementById('pm-q');
  var expandBtn = document.querySelector('[data-pm-expand]');
  var tier = 'bespoke';
  var RANK = { essentials: 0, complete: 1, bespoke: 2 };

  // ---- Enquiry form pre-fill ----
  var select = document.getElementById('pe-tier') || document.querySelector('[data-tier-select]');
  var invoice = document.getElementById('pe-invoice');
  // Stripe's checkout reference on the thank-you page (?session_id=cs_…), sent with the details form.
  var session = document.querySelector('[data-session]');
  var sid = new URLSearchParams(location.search).get('session_id');
  if (session && sid && /^cs_[A-Za-z0-9_]{6,250}$/.test(sid)) session.value = sid;
  function prefill(value) {
    if (!value) return;
    if (value === 'invoice') { if (invoice) invoice.checked = true; return; }
    if (select) Array.prototype.forEach.call(select.options, function (o) { o.selected = o.value === value; });
  }
  var params = new URLSearchParams(location.search);
  prefill(params.get('tier'));
  if (params.get('pay') === 'invoice') prefill('invoice');
  document.querySelectorAll('[data-enquire]').forEach(function (a) {
    a.addEventListener('click', function () { prefill(a.getAttribute('data-enquire')); });
  });

  if (!tools || !sections.length) return;
  tools.hidden = false;

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Keep each document's original text so search highlights can be undone.
  var docs = Array.prototype.slice.call(document.querySelectorAll('[data-pm-doc]'));
  docs.forEach(function (li) {
    li._parts = Array.prototype.slice.call(li.querySelectorAll('strong, .pm-doc-desc')).map(function (el) { return [el, el.textContent]; });
  });

  function highlight(li, words) {
    li._parts.forEach(function (p) {
      var text = p[1];
      if (!words.length) { p[0].textContent = text; return; }
      var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
      p[0].innerHTML = esc(text).replace(re, '<mark>$1</mark>');
    });
  }

  function apply() {
    var words = (q.value || '').toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    var shownDocs = 0;
    sections.forEach(function (sec) {
      var secCount = 0;
      sec.querySelectorAll('[data-pm-group]').forEach(function (g) {
        var tierOk = RANK[g.getAttribute('data-tier')] <= RANK[tier];
        var groupCount = 0;
        g.querySelectorAll('[data-pm-doc]').forEach(function (li) {
          var hay = li.getAttribute('data-search');
          var match = tierOk && words.every(function (w) { return hay.indexOf(w) !== -1; });
          li.hidden = !match;
          highlight(li, match ? words : []);
          if (match) { var m = li.querySelector('.pm-multi'); groupCount += m ? parseInt(m.textContent, 10) || 1 : 1; }
        });
        g.hidden = groupCount === 0;
        var gc = g.querySelector('[data-pm-gcount]');
        if (gc) gc.textContent = String(groupCount);
        secCount += groupCount;
      });
      sec.hidden = secCount === 0;
      var c = sec.querySelector('[data-pm-count]');
      if (c) c.textContent = secCount === 1 ? '1 document' : secCount + ' documents';
      if (words.length && secCount) sec.open = true;
      shownDocs += secCount;
    });
    none.hidden = shownDocs !== 0;
    var filtered = words.length || tier !== 'bespoke';
    live.textContent = filtered ? (shownDocs === 1 ? '1 document' : shownDocs + ' documents') + (tier === 'essentials' ? ' in Essentials' : '') + (words.length ? ' match "' + q.value.trim() + '"' : '') : '';
    syncExpand();
  }

  var timer;
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(apply, 120); });

  document.querySelectorAll('[data-pm-tier]').forEach(function (b) {
    b.addEventListener('click', function () {
      tier = b.getAttribute('data-pm-tier');
      document.querySelectorAll('[data-pm-tier]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      apply();
    });
  });

  function allOpen() { return sections.every(function (s) { return s.hidden || s.open; }); }
  function syncExpand() { if (expandBtn) expandBtn.textContent = allOpen() ? 'Close all folders' : 'Open all folders'; }
  if (expandBtn) {
    expandBtn.addEventListener('click', function () {
      var open = !allOpen();
      sections.forEach(function (s) { s.open = open; });
      syncExpand();
    });
  }
  sections.forEach(function (s) { s.addEventListener('toggle', syncExpand); });

  // Jump links open the folder they point to.
  document.querySelectorAll('.pm-jump a').forEach(function (a) {
    a.addEventListener('click', function () {
      var target = document.querySelector(a.getAttribute('href'));
      if (target) target.open = true;
    });
  });
  if (/^#sec-/.test(location.hash)) { var t = document.querySelector(location.hash); if (t) t.open = true; }

  // Print the whole list: open every folder first, then put them back.
  var before = null;
  window.addEventListener('beforeprint', function () {
    before = sections.map(function (s) { return s.open; });
    sections.forEach(function (s) { s.open = true; });
  });
  window.addEventListener('afterprint', function () {
    if (before) sections.forEach(function (s, i) { s.open = before[i]; });
    before = null;
  });
  var printBtn = document.querySelector('[data-pm-print]');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  syncExpand();
})();
