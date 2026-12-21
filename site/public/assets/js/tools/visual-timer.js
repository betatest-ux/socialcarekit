// Visual Timer / Now-and-Next board — client-side, offline-capable (PWA).
// Pictures come from the shared picture-card library (picture-cards-data.js).
(function () {
  'use strict';
  var setup = document.getElementById('vt-setup');
  if (!setup) return;

  var LIB = window.SCK_CARDS || { categories: [], cards: [] };
  var byId = {};
  LIB.cards.forEach(function (c) { byId[c.id] = c; });
  var catName = {};
  LIB.categories.forEach(function (c) { catName[c.id] = c.name; });
  var FALLBACK = '<circle cx="32" cy="32" r="22" fill="#e6f0f0" stroke="#0f5257" stroke-width="3"/>';

  function iconSvg(id, big) {
    var c = byId[id];
    return '<svg viewBox="0 0 64 64" ' + (big ? '' : 'width="52" height="52"') + ' aria-hidden="true">' + (c ? c.svg : FALLBACK) + '</svg>';
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---- Choosing pictures -----------------------------------------------------
  // Only picture ids are remembered (recently used), never labels or names.
  var RECENT_KEY = 'sck_vt_recent_v1';
  var chosen = { now: 'play', next: 'tidy-up' };
  var autoLabel = { now: 'Play time', next: 'Tidy up' };
  var active = 'now';
  var view = { cat: 'transitions', q: '' };
  var recent = [];
  try { recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(function (id) { return byId[id]; }); } catch (e) { recent = []; }
  if (recent.length) view.cat = 'recent';

  var labelEl = { now: document.getElementById('vt-now-label'), next: document.getElementById('vt-next-label') };
  var pickBtn = { now: document.getElementById('vt-pick-now'), next: document.getElementById('vt-pick-next') };
  var grid = document.getElementById('vt-icons');
  var catsEl = document.getElementById('vt-cats');
  var searchEl = document.getElementById('vt-search');
  var countEl = document.getElementById('vt-count');

  function rememberRecent(id) {
    recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, 18);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) { /* storage full or blocked: fine */ }
  }

  function renderSlots() {
    ['now', 'next'].forEach(function (slot) {
      // The picture's name is hidden text inside the button, so the accessible name is the visible
      // text plus the picture ("NOW Play Choosing"), rather than an aria-label that hides the visible words.
      var name = byId[chosen[slot]] ? byId[chosen[slot]].label : 'no picture';
      document.getElementById('vt-' + slot + '-preview').innerHTML = iconSvg(chosen[slot], true) + '<span class="visually-hidden"> ' + escapeHtml(name) + ' </span>';
      pickBtn[slot].setAttribute('aria-pressed', active === slot ? 'true' : 'false');
      pickBtn[slot].querySelector('.vt-slot-hint').textContent = active === slot ? 'Choosing' : 'Tap to choose';
      pickBtn[slot].removeAttribute('aria-label');
    });
  }

  function renderCats() {
    var list = [];
    if (recent.length) list.push(['recent', 'Recently used']);
    // Transition and calming pictures first: they are what a Now/Next board needs most.
    var first = ['transitions', 'calm'];
    LIB.categories.filter(function (c) { return first.indexOf(c.id) !== -1; })
      .concat(LIB.categories.filter(function (c) { return first.indexOf(c.id) === -1; }))
      .forEach(function (c) { list.push([c.id, c.name]); });
    list.push(['all', 'All pictures']);
    catsEl.innerHTML = list.map(function (c) {
      var on = !view.q && view.cat === c[0];
      return '<button type="button" data-cat="' + c[0] + '" aria-pressed="' + on + '">' + escapeHtml(c[1]) + '</button>';
    }).join('');
  }

  function matches(c, words) {
    var hay = (c.label + ' ' + c.tags.join(' ') + ' ' + c.id.replace(/-/g, ' ') + ' ' + (catName[c.cat] || '')).toLowerCase();
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function currentCards() {
    if (view.q) {
      var words = view.q.toLowerCase().split(/\s+/).filter(Boolean);
      return LIB.cards.filter(function (c) { return matches(c, words); });
    }
    if (view.cat === 'recent') return recent.map(function (id) { return byId[id]; });
    if (view.cat === 'all') return LIB.cards;
    return LIB.cards.filter(function (c) { return c.cat === view.cat; });
  }

  function renderGrid() {
    var cards = currentCards();
    grid.innerHTML = cards.map(function (c) {
      return '<button type="button" role="option" data-id="' + c.id + '" aria-selected="' + (chosen[active] === c.id) + '">' +
        iconSvg(c.id) + '<span class="vt-icon-name">' + escapeHtml(c.label) + '</span></button>';
    }).join('');
    var where = view.q ? 'matching “' + view.q + '”' : (view.cat === 'recent' ? 'used recently' : view.cat === 'all' ? 'in all categories' : 'in ' + (catName[view.cat] || ''));
    countEl.textContent = cards.length ? cards.length + (cards.length === 1 ? ' picture ' : ' pictures ') + where + '.' :
      'No pictures ' + where + '. Try a shorter word, or pick a category.';
  }

  function setActive(slot) {
    active = slot;
    renderSlots();
    renderGrid();
  }

  function choose(id) {
    var card = byId[id];
    if (!card) return;
    chosen[active] = id;
    var input = labelEl[active];
    // Fill the words in unless the carer has typed their own.
    if (!input.value.trim() || input.value === autoLabel[active]) {
      input.value = card.label;
      autoLabel[active] = card.label;
    }
    rememberRecent(id);
    // After choosing NOW, move straight on to NEXT.
    if (active === 'now') active = 'next';
    renderSlots();
    renderCats();
    renderGrid();
  }

  pickBtn.now.addEventListener('click', function () { setActive('now'); });
  pickBtn.next.addEventListener('click', function () { setActive('next'); });
  catsEl.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-cat]');
    if (!b) return;
    view.cat = b.getAttribute('data-cat');
    view.q = '';
    searchEl.value = '';
    renderCats();
    renderGrid();
    grid.scrollTop = 0;
  });
  var searchTimer = null;
  searchEl.addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      view.q = searchEl.value.trim();
      renderCats();
      renderGrid();
      grid.scrollTop = 0;
    }, 120);
  });
  grid.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-id]');
    if (b) choose(b.getAttribute('data-id'));
  });

  var params = new URLSearchParams(location.search);
  if (params.get('cat') && (catName[params.get('cat')] || params.get('cat') === 'all')) view.cat = params.get('cat');
  renderSlots();
  renderCats();
  renderGrid();

  // ---- Board & timer -------------------------------------------------------
  var board = document.getElementById('vt-board');
  var countdownEl = document.getElementById('vt-countdown');
  var state = { total: 0, left: 0, running: false, tick: null };

  function card(slot) {
    var label = labelEl[slot].value || '';
    return '<div>' + iconSvg(chosen[slot], true) + '</div><div class="vt-label">' + escapeHtml(label) + '</div>';
  }

  function startBoard(fullscreen) {
    document.getElementById('vt-card-now').innerHTML = card('now');
    document.getElementById('vt-card-next').innerHTML = card('next');
    state.total = parseInt(document.getElementById('vt-minutes').value, 10) * 60;
    state.left = state.total;
    state.running = true;
    board.hidden = false;
    document.body.style.overflow = 'hidden';
    if (fullscreen && board.requestFullscreen) {
      board.requestFullscreen().catch(function () {});
    }
    clearInterval(state.tick);
    state.tick = setInterval(onTick, 1000);
    drawCountdown();
  }

  // Colour shifts gently teal → amber → soft red as time runs out. No flashing.
  function phaseColour() {
    var frac = state.left / state.total;
    if (frac > 0.5) return '#0f5257';
    if (frac > 0.2) return '#c97b2d';
    return '#a84448';
  }

  function drawCountdown() {
    var frac = state.total ? state.left / state.total : 0;
    var mins = Math.floor(state.left / 60);
    var secs = state.left % 60;
    var timeText = mins + ':' + (secs < 10 ? '0' : '') + secs;
    var colour = phaseColour();
    var style = document.getElementById('vt-style').value;
    if (style === 'circle') {
      var r = 70 * Math.sqrt(Math.max(frac, 0));
      countdownEl.innerHTML = '<svg viewBox="0 0 170 170" aria-hidden="true">' +
        '<circle cx="85" cy="85" r="78" fill="none" stroke="#d8e0e0" stroke-width="4"/>' +
        '<circle cx="85" cy="85" r="' + r.toFixed(1) + '" fill="' + colour + '" opacity="0.85" style="transition:r 1s linear, fill 3s linear"/>' +
        '<text x="85" y="94" text-anchor="middle" font-size="26" font-weight="700" fill="#1c2b2d">' + timeText + '</text></svg>';
    } else {
      countdownEl.innerHTML = '<div style="border:3px solid #d8e0e0;border-radius:10px;height:34px;overflow:hidden">' +
        '<div style="height:100%;width:' + (frac * 100).toFixed(1) + '%;background:' + colour + ';transition:width 1s linear, background 3s linear"></div></div>' +
        '<div style="text-align:center;font-weight:700;font-size:1.3rem;margin-top:.3rem">' + timeText + '</div>';
    }
  }

  function onTick() {
    if (!state.running) return;
    state.left--;
    if (state.left <= 0) {
      state.left = 0;
      state.running = false;
      clearInterval(state.tick);
      if (document.getElementById('vt-chime').checked) chime();
      countdownEl.setAttribute('aria-live', 'polite');
    }
    drawCountdown();
  }

  // Gentle two-note chime via WebAudio — quiet, short, non-startling.
  function chime() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      [[523.25, 0], [659.25, 0.35]].forEach(function (note) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = note[0];
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + note[1]);
        gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + note[1] + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + note[1] + 1.1);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + note[1]);
        osc.stop(ctx.currentTime + note[1] + 1.2);
      });
    } catch (e) { /* audio unavailable — fine */ }
  }

  document.getElementById('vt-start').addEventListener('click', function () { startBoard(false); });
  document.getElementById('vt-fullscreen').addEventListener('click', function () { startBoard(true); });

  document.getElementById('vt-swap').addEventListener('click', function () {
    // NEXT becomes NOW; NEXT clears to a "choose" placeholder.
    chosen.now = chosen.next;
    labelEl.now.value = labelEl.next.value;
    autoLabel.now = autoLabel.next;
    document.getElementById('vt-card-now').innerHTML = card('now');
    labelEl.next.value = '';
    autoLabel.next = '';
    chosen.next = 'next-thing';
    document.getElementById('vt-card-next').innerHTML = card('next');
    state.left = state.total;
    state.running = true;
    clearInterval(state.tick);
    state.tick = setInterval(onTick, 1000);
    drawCountdown();
  });

  document.getElementById('vt-pause').addEventListener('click', function () {
    state.running = !state.running;
    this.textContent = state.running ? 'Pause' : 'Resume';
  });

  document.getElementById('vt-exit').addEventListener('click', function () {
    board.hidden = true;
    document.body.style.overflow = '';
    state.running = false;
    clearInterval(state.tick);
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    active = 'next';
    renderSlots();
    renderGrid();
  });

  // ---- Printing ----------------------------------------------------------------
  var prAll = document.getElementById('vt-pr-all');
  var prCats = document.getElementById('vt-pr-cats');
  var prSize = document.getElementById('vt-pr-size');
  var prWords = document.getElementById('vt-pr-words');
  var prNewPage = document.getElementById('vt-pr-newpage');
  var prSummary = document.getElementById('vt-pr-summary');
  var PER_PAGE = { s: 35, m: 12, l: 6 };
  var counts = {};
  LIB.cards.forEach(function (c) { counts[c.cat] = (counts[c.cat] || 0) + 1; });
  document.getElementById('vt-pr-all-count').textContent = '(' + LIB.cards.length + ' pictures)';
  prCats.innerHTML = LIB.categories.map(function (c) {
    return '<label class="check-row"><input type="checkbox" value="' + c.id + '" checked> ' + escapeHtml(c.name) + ' (' + (counts[c.id] || 0) + ')</label>';
  }).join('');
  var catBoxes = Array.prototype.slice.call(prCats.querySelectorAll('input'));

  function selectedCats() {
    return catBoxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
  }
  function updateSummary() {
    var cats = selectedCats();
    var n = 0, pages = 0, per = PER_PAGE[prSize.value];
    cats.forEach(function (id) {
      n += counts[id] || 0;
      if (prNewPage.checked) pages += Math.ceil((counts[id] || 0) / per);
    });
    if (!prNewPage.checked) pages = Math.ceil(n / per);
    prSummary.textContent = n ? 'This prints ' + n + ' cards on about ' + pages + (pages === 1 ? ' page' : ' pages') + ' of A4.' : 'Choose at least one category.';
  }
  prAll.addEventListener('change', function () {
    catBoxes.forEach(function (b) { b.checked = prAll.checked; });
    updateSummary();
  });
  prCats.addEventListener('change', function () {
    var on = selectedCats().length;
    prAll.checked = on === catBoxes.length;
    prAll.indeterminate = on > 0 && on < catBoxes.length;
    updateSummary();
  });
  [prSize, prNewPage].forEach(function (el) { el.addEventListener('change', updateSummary); });
  updateSummary();

  var printArea = document.createElement('div');
  printArea.id = 'vt-print-area';
  printArea.className = 'vt-print-area';
  printArea.setAttribute('aria-hidden', 'true');
  var pageStyle = document.createElement('style');
  document.head.appendChild(pageStyle);

  function doPrint(html, cls, landscape) {
    printArea.className = 'vt-print-area ' + cls;
    printArea.innerHTML = html;
    pageStyle.textContent = '@page { size: A4 ' + (landscape ? 'landscape' : 'portrait') + '; margin: 10mm; }';
    document.body.appendChild(printArea);
    document.body.classList.add('vt-printing');
    window.print();
  }
  window.addEventListener('afterprint', function () { document.body.classList.remove('vt-printing'); });

  document.getElementById('vt-print-cards').addEventListener('click', function () {
    var cats = selectedCats();
    if (!cats.length) { window.alert('Choose at least one category to print.'); return; }
    var words = prWords.value === 'yes';
    var html = cats.map(function (id) {
      var cards = LIB.cards.filter(function (c) { return c.cat === id; });
      return '<section class="vt-pr-cat' + (prNewPage.checked ? ' vt-pr-break' : '') + '"><h2>' + escapeHtml(catName[id]) + '</h2><div class="vt-pr-grid">' +
        cards.map(function (c) {
          return '<div class="vt-pr-card">' + iconSvg(c.id, true) + (words ? '<span>' + escapeHtml(c.label) + '</span>' : '') + '</div>';
        }).join('') + '</div></section>';
    }).join('');
    doPrint(html, 'vt-pr-' + prSize.value + (words ? '' : ' vt-pr-nowords'), false);
  });

  document.getElementById('vt-print-board').addEventListener('click', function () {
    var html = '<div class="vt-pr-board">' + ['now', 'next'].map(function (slot) {
      return '<div class="vt-pr-pane vt-pr-' + slot + '"><h2>' + slot.toUpperCase() + '</h2>' + iconSvg(chosen[slot], true) +
        '<p>' + escapeHtml(labelEl[slot].value || '') + '</p></div>';
    }).join('') + '</div>';
    doPrint(html, '', true);
  });

  // ---- PWA: register the service worker for offline use -------------------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/tools/visual-timer/sw.js', { scope: '/tools/visual-timer/' }).catch(function () {});
  }
})();
