// SocialCareKit — global behaviour (nav toggle, filter chips). Vanilla JS.
(function () {
  'use strict';

  // Site notice with a "show until" date: hide it from the day after, without a rebuild.
  var banner = document.querySelector('[data-banner-until]');
  if (banner) {
    var d = new Date();
    var today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (banner.getAttribute('data-banner-until') < today) banner.hidden = true;
  }

  // Offers with a start or closing date (/offers/): taken off the list on the day, and the
  // offer's own page says it has ended, even on a page built or cached before that day.
  var d2 = new Date();
  var day = d2.getFullYear() + '-' + String(d2.getMonth() + 1).padStart(2, '0') + '-' + String(d2.getDate()).padStart(2, '0');
  document.querySelectorAll('[data-expires],[data-starts]').forEach(function (el) {
    var closed = (el.getAttribute('data-expires') || '9999') < day || (el.getAttribute('data-starts') || '') > day;
    if (!closed) return;
    if (el.hasAttribute('data-offer-page')) {
      var ended = el.querySelector('[data-offer-ended]');
      var cta = el.querySelector('[data-offer-cta]');
      if (ended) ended.hidden = false;
      if (cta) cta.hidden = true;
    } else {
      el.remove();
    }
  });

  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Generic filter chips: buttons with [data-filter-group][data-filter-value]
  // filter elements carrying [data-filter-tags] (space-separated values).
  document.querySelectorAll('[data-filter-bar]').forEach(function (bar) {
    var state = {};
    bar.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-filter-value]');
      if (!btn) return;
      var group = btn.getAttribute('data-filter-group');
      state[group] = btn.getAttribute('data-filter-value');
      bar.querySelectorAll('[data-filter-group="' + group + '"]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      var items = document.querySelectorAll(bar.getAttribute('data-filter-bar'));
      items.forEach(function (item) {
        var tags = (item.getAttribute('data-filter-tags') || '').split(/\s+/);
        var show = Object.keys(state).every(function (g) {
          return state[g] === 'all' || tags.indexOf(state[g]) !== -1;
        });
        item.hidden = !show;
      });
      var live = document.getElementById(bar.getAttribute('data-filter-live') || '');
      if (live) {
        var visible = 0;
        items.forEach(function (i) { if (!i.hidden) visible++; });
        live.textContent = visible + ' result' + (visible === 1 ? '' : 's') + ' shown';
      }
    });
  });
  // Header search: type-ahead suggestions from the built search index (search.js; combobox pattern).
  var hq = document.getElementById('header-q');
  if (hq && window.fetch && window.Promise) {
    var form = hq.form;
    var list = document.createElement('ul');
    list.id = 'header-suggest';
    list.className = 'suggest-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Suggestions');
    list.hidden = true;
    form.appendChild(list);
    hq.setAttribute('role', 'combobox');
    hq.setAttribute('aria-autocomplete', 'list');
    hq.setAttribute('aria-controls', list.id);
    hq.setAttribute('aria-expanded', 'false');
    hq.setAttribute('autocomplete', 'off');

    var timer = null, active = -1, lastQ = '', seq = 0, cache = {};
    var escH = function (t) {
      return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    };
    var close = function () {
      list.hidden = true; active = -1;
      hq.setAttribute('aria-expanded', 'false');
      hq.removeAttribute('aria-activedescendant');
    };
    var options = function () { return list.querySelectorAll('[role="option"]'); };
    var setActive = function (i) {
      var opts = options();
      if (!opts.length) return;
      active = (i + opts.length) % opts.length;
      opts.forEach(function (o, n) { o.setAttribute('aria-selected', n === active ? 'true' : 'false'); });
      hq.setAttribute('aria-activedescendant', opts[active].id);
    };
    var show = function (q, items) {
      if (q !== hq.value.trim()) return;
      var html = items.map(function (it, i) {
        var url = String(it.url || '');
        if (url.charAt(0) !== '/' || url.charAt(1) === '/') return '';
        return '<li role="option" id="sg-' + i + '" aria-selected="false"><a href="' + escH(url) + '" tabindex="-1">'
          + '<small>' + escH(it.kind) + '</small>' + escH(it.title) + '</a></li>';
      }).join('');
      html += '<li role="option" id="sg-all" class="suggest-all" aria-selected="false"><a href="/search/?q='
        + encodeURIComponent(q) + '" tabindex="-1">See all results for “' + escH(q) + '”</a></li>';
      list.innerHTML = html;
      list.hidden = false; active = -1;
      hq.setAttribute('aria-expanded', 'true');
    };
    var lookup = function () {
      var q = hq.value.trim();
      if (q.length < 2) { close(); lastQ = ''; return; }
      if (q === lastQ && !list.hidden) return;
      lastQ = q;
      if (cache[q]) { show(q, cache[q]); return; }
      var mine = ++seq;
      if (!window.SCKSearch) return;
      window.SCKSearch.suggest(q)
        .then(function (items) {
          if (!Array.isArray(items)) items = [];
          cache[q] = items;
          if (mine === seq) show(q, items);
        })
        .catch(function () { /* suggestions are optional */ });
    };
    hq.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(lookup, 180); });
    hq.addEventListener('keydown', function (ev) {
      if (list.hidden) { if (ev.key === 'ArrowDown') { lookup(); } return; }
      if (ev.key === 'ArrowDown') { ev.preventDefault(); setActive(active + 1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive(active - 1); }
      else if (ev.key === 'Escape') { close(); }
      else if (ev.key === 'Enter' && active >= 0) {
        ev.preventDefault();
        var a = options()[active].querySelector('a');
        if (a) window.location.href = a.getAttribute('href');
      }
    });
    hq.addEventListener('blur', function () { setTimeout(close, 150); });
    list.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
  }
})();

// ---- Offline and the app (see src/sw/sw.template.js) ----------------------
// Registers the service worker, keeps pages saved with ☆ Save for offline
// reading, remembers recently used tools for My Kit, and says when a page is
// an offline copy. All on this device; nothing is sent anywhere.
(function () {
  'use strict';
  var KIT = 'sck_kit_v1';
  function readKit() { try { var v = JSON.parse(localStorage.getItem(KIT)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function writeKit(v) { try { localStorage.setItem(KIT, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }

  // Recently used tools.
  var m = location.pathname.match(/^\/tools\/([a-z0-9-]+)\/$/);
  if (m) {
    var kit = readKit();
    var h1 = document.querySelector('h1');
    var recent = (Array.isArray(kit.recent) ? kit.recent : []).filter(function (r) { return r && r.slug !== m[1]; });
    recent.unshift({ slug: m[1], title: (h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim().slice(0, 100), at: new Date().toISOString().slice(0, 10) });
    kit.recent = recent.slice(0, 8);
    writeKit(kit);
  }

  // Offline notice.
  function offlineNotice() {
    var el = document.getElementById('offline-note');
    if (navigator.onLine) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div');
    el.id = 'offline-note';
    el.className = 'offline-note';
    el.setAttribute('role', 'status');
    el.innerHTML = "You're offline. Tools and saved pages still work. <a href=\"/offline/\">What's available</a>";
    document.body.insertBefore(el, document.body.firstChild);
  }
  window.addEventListener('online', offlineNotice);
  window.addEventListener('offline', offlineNotice);
  offlineNotice();

  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () { /* offline support is optional */ });
  });

  // Keep pages saved with ☆ Save for offline reading.
  function send(msg) {
    navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage(msg); }).catch(function () {});
  }
  function urls() {
    var out = {};
    if (window.SCKSaved) window.SCKSaved.list().forEach(function (it) { if (it.url && it.url !== '/') out[it.url] = true; });
    return out;
  }
  function watchSaved() {
    if (!window.SCKSaved) return;
    var before = urls();
    window.SCKSaved.onChange(function () {
      var now = urls();
      Object.keys(now).forEach(function (u) { if (!before[u]) send({ type: 'save', url: u }); });
      Object.keys(before).forEach(function (u) { if (!now[u]) send({ type: 'unsave', url: u }); });
      before = now;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchSaved);
  else watchSaved();
})();

// ---- Wide tables scroll sideways in their own box on small screens ---------
// Tools draw some tables after the page loads (charts, records), so new tables
// are wrapped as they appear.
(function () {
  'use strict';
  var main = document.getElementById('main') || document.querySelector('main');
  if (!main) return;
  function wrap(root) {
    var tables = root.tagName === 'TABLE' ? [root] : root.querySelectorAll ? root.querySelectorAll('table') : [];
    for (var i = 0; i < tables.length; i++) {
      var t = tables[i], parent = t.parentNode;
      if (!parent || (parent.classList && parent.classList.contains('table-scroll'))) continue;
      var box = document.createElement('div');
      box.className = 'table-scroll';
      // A scrollable box must be reachable by keyboard (WCAG 2.1.1): focusable, with a name.
      box.setAttribute('tabindex', '0');
      box.setAttribute('role', 'region');
      var cap = t.querySelector('caption');
      box.setAttribute('aria-label', cap ? cap.textContent.trim() : 'Table (scrolls sideways)');
      parent.insertBefore(box, t);
      box.appendChild(t);
    }
  }
  wrap(main);
  if ('MutationObserver' in window) {
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) {
        var n = list[i].addedNodes[j];
        if (n.nodeType === 1 && (n.tagName === 'TABLE' || n.querySelector && n.querySelector('table'))) wrap(n);
      }
    }).observe(main, { childList: true, subtree: true });
  }
})();
