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
