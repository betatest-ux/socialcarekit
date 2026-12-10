// Picture Cards & Visual Supports: search, build a board, print.
// Runs entirely in the browser. The board and favourites are kept in this
// device's localStorage only.
(function () {
  'use strict';

  function init() {
    var DATA = window.SCK_CARDS;
    var grid = document.getElementById('pc-grid');
    if (!DATA || !grid) return;

    var BOARD_KEY = 'sck_pc_board_v1';
    var MAX_BOARD = 60;
    var byId = {};
    DATA.cards.forEach(function (c) { byId[c.id] = c; });
    var catName = {};
    DATA.categories.forEach(function (c) { catName[c.id] = c.name; });

    var qEl = document.getElementById('pc-q');
    var catsEl = document.getElementById('pc-cats');
    var countEl = document.getElementById('pc-count');
    var boardEl = document.getElementById('pc-board');
    var boardN = document.getElementById('pc-board-n');
    var emptyEl = document.getElementById('pc-empty');
    var layoutEl = document.getElementById('pc-layout');
    var sizeEl = document.getElementById('pc-size');
    var orientEl = document.getElementById('pc-orient');
    var titleEl = document.getElementById('pc-title');
    var wordsEl = document.getElementById('pc-words');
    var cutEl = document.getElementById('pc-cutlines');
    var printArea = document.getElementById('pc-print-area');
    var dlg = document.getElementById('pc-preview-dlg');

    var Saved = window.SCKSaved || null;
    var state = { q: '', cat: 'all' };
    var board = load();

    function load() {
      try {
        var b = JSON.parse(localStorage.getItem(BOARD_KEY)) || [];
        return b.filter(function (x) { return x && byId[x.id]; }).slice(0, MAX_BOARD);
      } catch (e) { return []; }
    }
    function save() {
      try { localStorage.setItem(BOARD_KEY, JSON.stringify(board)); } catch (e) { /* storage blocked */ }
    }

    function esc(s) {
      return String(s).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    }
    function svg(card) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + card.svg + '</svg>';
    }

    // ---- Search ---------------------------------------------------------------
    function norm(s) { return String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim(); }
    function stem(w) { return w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '') : w; }
    var index = DATA.cards.map(function (c) {
      var words = norm([c.label].concat(c.tags || [], [catName[c.cat] || '']).join(' ')).split(/\s+/);
      return { card: c, words: words.map(stem), label: norm(c.label) };
    });

    function search() {
      var terms = norm(state.q).split(/\s+/).filter(Boolean).map(stem);
      var favs = state.cat === 'saved' ? savedCardIds() : null;
      var out = [];
      index.forEach(function (row) {
        var c = row.card;
        if (favs && favs.indexOf(c.id) === -1) return;
        if (!favs && state.cat !== 'all' && c.cat !== state.cat) return;
        if (terms.length) {
          var all = terms.every(function (t) {
            return row.words.some(function (w) { return w.indexOf(t) === 0; });
          });
          if (!all) return;
        }
        var score = 0;
        if (terms.length && row.label.indexOf(terms.join(' ')) === 0) score -= 2;
        else if (terms.length && row.label.indexOf(terms[0]) === 0) score -= 1;
        out.push({ c: c, score: score });
      });
      out.sort(function (a, b) { return a.score - b.score; });
      return out.map(function (x) { return x.c; });
    }

    // ---- Favourites (shared "Saved" store when available) ----------------------
    function savedCardIds() {
      if (!Saved) return [];
      return Saved.list().filter(function (i) { return i.type === 'card'; }).map(function (i) { return i.id; });
    }
    function isSaved(id) { return !!(Saved && Saved.has('card', id)); }
    function toggleSaved(card) {
      if (!Saved) return false;
      return Saved.toggle({ type: 'card', id: card.id, title: card.label + ' (picture card)', url: '/tools/picture-cards/?q=' + encodeURIComponent(card.label) });
    }

    // ---- Render library ---------------------------------------------------------
    function renderCats() {
      var html = '<button type="button" class="pc-chip" data-cat="all">All</button>';
      if (Saved) html += '<button type="button" class="pc-chip" data-cat="saved">★ Saved</button>';
      DATA.categories.forEach(function (c) {
        html += '<button type="button" class="pc-chip" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>';
      });
      catsEl.innerHTML = html;
      syncCats();
    }
    function syncCats() {
      catsEl.querySelectorAll('.pc-chip').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-cat') === state.cat ? 'true' : 'false');
      });
    }

    function renderGrid() {
      var cards = search();
      if (!cards.length) {
        grid.innerHTML = '<p class="pc-none">' + (state.cat === 'saved'
          ? 'No saved cards yet. Tap the ☆ on any card to save it here.'
          : 'No cards match “' + esc(state.q) + '”. Try a different word, or add a card and change its words on your board.') + '</p>';
      } else {
        grid.innerHTML = cards.map(function (c) {
          var saved = isSaved(c.id);
          return '<div class="pc-item">'
            + '<button type="button" class="pc-card-btn" data-add="' + esc(c.id) + '" aria-label="Add ' + esc(c.label) + ' to your board">'
            + svg(c) + '<span>' + esc(c.label) + '</span></button>'
            + (Saved ? '<button type="button" class="pc-star" data-star="' + esc(c.id) + '" aria-pressed="' + saved + '" aria-label="Save ' + esc(c.label) + '" title="Save">' + (saved ? '★' : '☆') + '</button>' : '')
            + '</div>';
        }).join('');
      }
      countEl.textContent = cards.length + ' card' + (cards.length === 1 ? '' : 's');
    }

    // ---- Board --------------------------------------------------------------------
    function renderBoard() {
      boardN.textContent = board.length;
      var jump = document.getElementById('pc-jump');
      if (jump) { jump.hidden = board.length === 0; document.getElementById('pc-jump-n').textContent = board.length; }
      emptyEl.hidden = board.length > 0;
      boardEl.innerHTML = board.map(function (item, i) {
        var c = byId[item.id];
        return '<li class="pc-board-item">'
          + '<span class="pc-board-pic">' + svg(c) + '</span>'
          + '<label class="visually-hidden" for="pc-l-' + i + '">Words for card ' + (i + 1) + '</label>'
          + '<input type="text" id="pc-l-' + i + '" data-label="' + i + '" value="' + esc(item.label) + '" maxlength="40" autocomplete="off">'
          + '<span class="pc-board-btns">'
          + '<button type="button" data-up="' + i + '" aria-label="Move ' + esc(item.label) + ' up"' + (i === 0 ? ' disabled' : '') + '>↑</button>'
          + '<button type="button" data-down="' + i + '" aria-label="Move ' + esc(item.label) + ' down"' + (i === board.length - 1 ? ' disabled' : '') + '>↓</button>'
          + '<button type="button" data-remove="' + i + '" aria-label="Remove ' + esc(item.label) + '">✕</button>'
          + '</span></li>';
      }).join('');
    }

    var live = document.createElement('p');
    live.className = 'visually-hidden';
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
    function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }

    grid.addEventListener('click', function (ev) {
      var add = ev.target.closest('[data-add]');
      var star = ev.target.closest('[data-star]');
      if (star) {
        var sc = byId[star.getAttribute('data-star')];
        var now = toggleSaved(sc);
        star.setAttribute('aria-pressed', now ? 'true' : 'false');
        star.textContent = now ? '★' : '☆';
        announce(now ? sc.label + ' saved' : sc.label + ' removed from saved');
        if (state.cat === 'saved' && !now) renderGrid();
        return;
      }
      if (add) {
        var c = byId[add.getAttribute('data-add')];
        if (board.length >= MAX_BOARD) { announce('Your board is full (' + MAX_BOARD + ' cards).'); return; }
        board.push({ id: c.id, label: c.label });
        save(); renderBoard();
        add.classList.remove('pc-added'); void add.offsetWidth; add.classList.add('pc-added');
        announce(c.label + ' added. ' + board.length + ' on your board.');
      }
    });

    boardEl.addEventListener('input', function (ev) {
      var i = ev.target.getAttribute('data-label');
      if (i === null) return;
      board[+i].label = ev.target.value;
      save();
    });
    boardEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      var i;
      if ((i = b.getAttribute('data-remove')) !== null) { board.splice(+i, 1); }
      else if ((i = b.getAttribute('data-up')) !== null && +i > 0) { board.splice(+i - 1, 0, board.splice(+i, 1)[0]); }
      else if ((i = b.getAttribute('data-down')) !== null && +i < board.length - 1) { board.splice(+i + 1, 0, board.splice(+i, 1)[0]); }
      else return;
      save(); renderBoard();
    });
    document.getElementById('pc-clear').addEventListener('click', function () {
      if (!board.length || !window.confirm('Remove all cards from your board?')) return;
      board = []; save(); renderBoard();
    });

    catsEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cat]');
      if (!b) return;
      state.cat = b.getAttribute('data-cat');
      syncCats(); renderGrid();
    });
    var t;
    qEl.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { state.q = qEl.value; if (state.q) { state.cat = 'all'; syncCats(); } renderGrid(); }, 120);
    });

    // ---- Print layouts -----------------------------------------------------------
    function syncOptions() {
      var l = layoutEl.value;
      document.getElementById('pc-size-row').hidden = l !== 'cards';
      document.getElementById('pc-orient-row').hidden = l !== 'timetable';
      document.getElementById('pc-title-row').hidden = l === 'cards' || l === 'nownext';
      if (l === 'choice' && !titleEl.value) titleEl.placeholder = 'I would like…';
      if (l === 'timetable' && !titleEl.value) titleEl.placeholder = 'e.g. My morning';
    }
    layoutEl.addEventListener('change', syncOptions);

    function cardHtml(item, extraClass) {
      var c = byId[item.id];
      return '<div class="pcp-card ' + (extraClass || '') + '">' + svg(c)
        + (wordsEl.checked ? '<span>' + esc(item.label) + '</span>' : '') + '</div>';
    }

    function buildPrint() {
      var l = layoutEl.value;
      var cls = 'pcp pcp-' + l + (cutEl.checked ? ' pcp-cut' : '');
      var title = titleEl.value.trim();
      var html;
      if (l === 'cards') {
        cls += ' pcp-' + sizeEl.value;
        html = '<div class="pcp-grid">' + board.map(function (it) { return cardHtml(it); }).join('') + '</div>';
      } else if (l === 'timetable') {
        cls += ' pcp-' + orientEl.value;
        html = (title ? '<h1 class="pcp-title">' + esc(title) + '</h1>' : '')
          + '<ol class="pcp-steps">' + board.map(function (it) {
            return '<li>' + cardHtml(it) + '<span class="pcp-done" aria-hidden="true"></span></li>';
          }).join('') + '</ol>';
      } else if (l === 'nownext') {
        var now = board[0], next = board[1];
        html = '<div class="pcp-nn"><section><h2>Now</h2>' + (now ? cardHtml(now, 'pcp-big') : '<div class="pcp-blank"></div>') + '</section>'
          + '<section><h2>Next</h2>' + (next ? cardHtml(next, 'pcp-big') : '<div class="pcp-blank"></div>') + '</section></div>';
      } else {
        html = '<h1 class="pcp-title">' + esc(title || 'I would like…') + '</h1>'
          + '<div class="pcp-choices pcp-n' + Math.min(board.length, 9) + '">' + board.slice(0, 9).map(function (it) { return cardHtml(it); }).join('') + '</div>';
      }
      return { cls: cls, html: html, landscape: l === 'nownext' || (l === 'timetable' && orientEl.value === 'across') };
    }

    function needCards() {
      var l = layoutEl.value;
      if (!board.length) { window.alert('Add some cards to your board first: tap any card in the library.'); return false; }
      if (l === 'nownext' && board.length < 2) { window.alert('A Now / Next board uses the first two cards on your board. Add one more card.'); return false; }
      return true;
    }

    var pageStyle = document.createElement('style');
    document.head.appendChild(pageStyle);

    document.getElementById('pc-print').addEventListener('click', function () {
      if (!needCards()) return;
      var p = buildPrint();
      printArea.className = 'pc-print-area ' + p.cls;
      printArea.innerHTML = p.html;
      pageStyle.textContent = '@page { size: A4 ' + (p.landscape ? 'landscape' : 'portrait') + '; margin: 10mm; }';
      document.body.appendChild(printArea);
      document.body.classList.add('pc-printing');
      window.print();
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('pc-printing'); });

    document.getElementById('pc-preview').addEventListener('click', function () {
      if (!needCards()) return;
      var p = buildPrint();
      var body = document.getElementById('pc-preview-body');
      body.innerHTML = '<div class="pc-sheet' + (p.landscape ? ' pc-sheet-land' : '') + '"><div class="' + p.cls + '">' + p.html + '</div></div>';
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
    document.getElementById('pc-prev-close').addEventListener('click', function () {
      if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
    });

    // ---- Start ------------------------------------------------------------------------
    var params = new URLSearchParams(location.search);
    if (params.get('q')) { qEl.value = params.get('q'); state.q = qEl.value; }
    if (params.get('cat') && (catName[params.get('cat')] || params.get('cat') === 'saved')) state.cat = params.get('cat');
    renderCats(); renderGrid(); renderBoard(); syncOptions();
    if (Saved) Saved.onChange(function () { if (state.cat === 'saved') renderGrid(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
