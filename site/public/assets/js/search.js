/**
 * Site search, run in the browser against /search-index.json (built with the site).
 * Same kinds, limits and ordering rules as the old PHP search:
 *   SCKSearch.lookup(q, limits, titlesOnly) -> Promise<[{kind,title,url,snippet}]>
 *   SCKSearch.suggest(q) -> Promise<[{kind,title,url}]>   (header type-ahead, max 8)
 * On /search/ it also fills in the results list.
 */
(function () {
  'use strict';
  var indexPromise = null;
  function load() {
    if (!indexPromise) {
      indexPromise = fetch('/search-index.json', { headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); })
        .catch(function (e) { indexPromise = null; throw e; });
    }
    return indexPromise;
  }
  function has(hay, q) { return String(hay || '').toLowerCase().indexOf(q) !== -1; }
  function starts(hay, q) { return String(hay || '').toLowerCase().indexOf(q) === 0; }
  function words(q) {
    return q.split(/[^a-z0-9']+/).filter(function (w) { return w.length >= 2; });
  }
  function count(hay, w) {
    var n = 0, i = 0;
    hay = String(hay || '').toLowerCase();
    while ((i = hay.indexOf(w, i)) !== -1) { n++; i += w.length; }
    return n;
  }
  /** Word-match score: title counts most, then summary, then body. */
  function score(item, ws, fields) {
    var s = 0;
    ws.forEach(function (w) {
      s += count(item.t, w) * 5 + count(item.s, w) * 2 + (fields.x ? count(item.x, w) : 0);
    });
    return s;
  }
  function ranked(list, q, titlesOnly, prefixFirst) {
    var ws = words(q);
    var out = [];
    list.forEach(function (item) {
      var inTitle = has(item.t, q);
      var sc = titlesOnly ? 0 : score(item, ws, { x: true });
      // Content for the person's own setting ranks higher; other settings and countries lower (prefs.js).
      var rel = window.SCKPrefs ? window.SCKPrefs.rank(item.a, item.n) : 1;
      if (sc) sc = sc * (rel >= 2 ? 1.6 : rel < 1 ? 0.6 : 1);
      if (inTitle || sc > 0) out.push({ item: item, inTitle: inTitle, pre: starts(item.t, q), sc: sc, rel: rel });
    });
    out.sort(function (a, b) {
      if (prefixFirst && a.pre !== b.pre) return a.pre ? -1 : 1;
      if (a.inTitle !== b.inTitle) return a.inTitle ? -1 : 1;
      if (b.sc !== a.sc) return b.sc - a.sc;
      if (b.rel !== a.rel) return b.rel - a.rel;
      return a.item.t.localeCompare(b.item.t, 'en', { sensitivity: 'base' });
    });
    return out.map(function (o) { return o.item; });
  }

  function run(idx, q, limits, titlesOnly) {
    var ql = q.toLowerCase();
    var results = [];
    Object.keys(limits).forEach(function (kind) {
      var limit = Math.max(1, Math.min(50, limits[kind] | 0));
      if (kind === 'tools') {
        idx.tools.forEach(function (t) {
          if (has(titlesOnly ? t.t : t.t + ' ' + t.s, ql) && limit-- > 0) {
            results.push({ kind: 'Tool', title: t.t, url: t.u, snippet: t.s });
          }
        });
      } else if (kind === 'articles') {
        ranked(idx.articles, ql, titlesOnly, titlesOnly).slice(0, limit).forEach(function (a) {
          results.push({ kind: a.k, title: a.t, url: a.u, snippet: a.s });
        });
      } else if (kind === 'templates') {
        ranked(idx.templates, ql, titlesOnly, false).slice(0, limit).forEach(function (t) {
          results.push({ kind: 'Template', title: t.t, url: t.u, snippet: t.s });
        });
      } else if (kind === 'acronyms') {
        idx.acronyms
          .filter(function (a) { return (titlesOnly ? starts(a.a, ql) : has(a.a, ql)) || has(a.f, ql); })
          .sort(function (x, y) {
            var px = starts(x.a, ql), py = starts(y.a, ql);
            return px !== py ? (px ? -1 : 1) : x.a.localeCompare(y.a, 'en', { sensitivity: 'base' });
          })
          .slice(0, limit)
          .forEach(function (a) {
            results.push({ kind: 'Acronym', title: a.a + ' — ' + a.f, url: '/tools/acronym-decoder/?q=' + encodeURIComponent(a.a), snippet: a.m });
          });
      } else if (kind === 'cards') {
        idx.cards.forEach(function (c) {
          if (has(titlesOnly ? c.l : c.l + ' ' + c.g, ql) && limit-- > 0) {
            results.push({ kind: 'Picture card', title: c.l, url: '/tools/picture-cards/?q=' + encodeURIComponent(c.l), snippet: 'Printable picture card.' });
          }
        });
      }
    });
    return results;
  }

  var SCKSearch = {
    lookup: function (q, limits, titlesOnly) {
      return load().then(function (idx) { return run(idx, q, limits, !!titlesOnly); });
    },
    suggest: function (q) {
      q = String(q || '').trim();
      if (q.length < 2 || q.length > 80) return Promise.resolve([]);
      return SCKSearch.lookup(q, { tools: 3, articles: 4, templates: 3, cards: 2, acronyms: 2 }, true)
        .then(function (r) { return r.slice(0, 8); });
    },
  };
  window.SCKSearch = SCKSearch;

  // The /search/ page.
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function trim(s, n) { s = String(s || ''); var a = Array.from(s); return a.length <= n ? s : a.slice(0, n - 1).join('') + '…'; }
  document.addEventListener('DOMContentLoaded', function () {
    var out = document.getElementById('search-results');
    if (!out) return;
    var q = (new URLSearchParams(window.location.search).get('q') || '').trim();
    var input = document.getElementById('search-q');
    if (input) input.value = q;
    if (q) document.title = 'Search: ' + q + ' — SocialCareKit';
    if (q === '') return;
    var render = function (results) {
      var html = '<p class="meta-line" aria-live="polite">' + results.length + ' result' + (results.length === 1 ? '' : 's') + ' for “' + esc(q) + '”</p>';
      if (!results.length) {
        html += '<p>Nothing matched. Try a shorter word, or browse the <a href="/tools/">tools</a>, <a href="/templates/">templates</a> and <a href="/guides/">guides</a> — and if you expected to find something, <a href="/contact/">tell us</a>: no-result searches literally shape what we build next.</p>';
      }
      results.forEach(function (r) {
        html += '<article class="search-result"><span class="search-kind">' + esc(r.kind) + '</span>'
          + '<h2><a href="' + esc(r.url) + '">' + esc(r.title) + '</a></h2>'
          + '<p>' + esc(trim(r.snippet, 220)) + '</p></article>';
      });
      out.innerHTML = html;
    };
    if (q.length < 2) { render([]); return; }
    SCKSearch.lookup(q, { articles: 15, templates: 10, acronyms: 8, tools: 10, cards: 12 })
      .then(render)
      .catch(function () { out.innerHTML = '<p class="notice notice-warn">Search could not load. Check your connection and try again.</p>'; });
  });
})();
