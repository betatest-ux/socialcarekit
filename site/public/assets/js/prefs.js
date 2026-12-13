// Setting preferences: where the person works, which UK country, and whether
// to see content for other settings. Saved in localStorage on this device only,
// never sent anywhere. Used to put the person's own setting first in lists,
// to note when a page is written for another setting or country, and for
// "Picked for you" on the home page and My Kit.
(function () {
  'use strict';
  var KEY = 'sck_prefs_v1';
  var SEEN = 'sck_prefs_seen_v1';
  var cfgEl = document.getElementById('sck-audience');
  var CFG = { settings: [], nations: [], groups: {} };
  try { if (cfgEl) CFG = JSON.parse(cfgEl.textContent); } catch (e) { /* keep defaults */ }

  var settingById = {}, nationById = {};
  CFG.settings.forEach(function (s) { settingById[s.id] = s; });
  CFG.nations.forEach(function (n) { nationById[n.id] = n; });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ids(v, table) {
    return Array.isArray(v) ? v.filter(function (x, i) { return table[x] && v.indexOf(x) === i; }) : [];
  }
  function words(s) { return String(s || '').split(/\s+/).filter(Boolean); }
  function listText(names) {
    if (names.length < 2) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  // ---- Saved preferences ---------------------------------------------------------
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!p || typeof p !== 'object') return null;
      return {
        mine: ids(p.mine, settingById),
        also: ids(p.also, settingById),
        nation: nationById[p.nation] ? p.nation : '',
        show: p.show === 'only' ? 'only' : 'all',
      };
    } catch (e) { return null; }
  }
  function save(p) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, mine: p.mine, also: p.also, nation: p.nation, show: p.show }));
      localStorage.setItem(SEEN, '1');
    } catch (e) { /* storage blocked: preferences last for this page only */ }
    prefs = p;
    applyAll();
  }
  var prefs = load();
  var showAllThisPage = false;

  /**
   * How relevant content is to this person:
   * 3 = their own setting (or their country's guide), 2 = a setting they asked to see too,
   * 1 = for everyone, 0.5 = about another UK country, 0 = for other settings only.
   */
  function rank(aud, nat, p) {
    p = p || prefs;
    var a = words(aud), n = words(nat);
    if (!p) return 1;
    var r = 1;
    if (a.length) {
      if (a.some(function (x) { return p.mine.indexOf(x) !== -1; })) r = 3;
      else if (a.some(function (x) { return p.also.indexOf(x) !== -1; })) r = 2;
      else if (p.mine.length || p.also.length) return 0;
    }
    if (n.length && p.nation) {
      if (n.indexOf(p.nation) === -1) return 0.5;
      if (!a.length && p.nation !== 'england') return 3;
    }
    return r;
  }

  /** Setting names for a list of ids, saying "adult social care" or "children's services" for a whole group. */
  function settingText(list) {
    var names = [], left = list.slice();
    Object.keys(CFG.groups).forEach(function (g) {
      var members = CFG.settings.filter(function (s) { return s.group === g; }).map(function (s) { return s.id; });
      if (members.length > 1 && members.every(function (id) { return left.indexOf(id) !== -1; })) {
        names.push(g === 'children' ? "children's services" : 'adult social care');
        left = left.filter(function (id) { return members.indexOf(id) === -1; });
      }
    });
    left.forEach(function (id) { names.push(settingById[id].short); });
    return listText(names);
  }

  function mineText(p) {
    return settingText(p.mine.length ? p.mine : p.also);
  }

  // ---- Lists: own setting first ------------------------------------------------------
  function tailor(box) {
    var full = box.getAttribute('data-tailor') !== 'sort';
    var items = Array.prototype.slice.call(box.children).filter(function (el) { return el.hasAttribute('data-aud'); });
    if (!items.length) return;
    if (!box._sckOrder) box._sckOrder = items.slice();
    var hidden = 0;
    var scored = box._sckOrder.map(function (el, i) {
      var r = rank(el.getAttribute('data-aud'), el.getAttribute('data-nat'));
      var card = el.querySelector('.card') || el;
      var old = card.querySelector('.pref-tag');
      if (old) old.remove();
      el.classList.remove('pref-hidden');
      if (prefs && r >= 2) card.insertAdjacentHTML('afterbegin', '<span class="pref-tag pref-tag-you">For you</span>');
      else if (prefs && r === 0.5) {
        var nm = words(el.getAttribute('data-nat')).map(function (id) { return nationById[id].name; });
        card.insertAdjacentHTML('afterbegin', '<span class="pref-tag">' + esc(listText(nm)) + ' only</span>');
      }
      if (full && prefs && prefs.show === 'only' && r === 0 && !showAllThisPage) { el.classList.add('pref-hidden'); hidden++; }
      return { el: el, r: r, i: i };
    });
    if (prefs) scored.sort(function (x, y) { return y.r - x.r || x.i - y.i; });
    else scored.sort(function (x, y) { return x.i - y.i; });
    scored.forEach(function (s) { box.appendChild(s.el); });

    // One short line above full lists saying what changed, with a way out.
    var note = box.previousElementSibling && box.previousElementSibling.classList.contains('pref-note') ? box.previousElementSibling : null;
    if (!full) return;
    var tailored = prefs && (prefs.mine.length || prefs.also.length || prefs.nation);
    if (!tailored) { if (note) note.remove(); return; }
    if (!note) {
      note = document.createElement('p');
      note.className = 'pref-note';
      box.parentNode.insertBefore(note, box);
    }
    var what = mineText(prefs);
    var html = what ? 'Showing content for <strong>' + esc(what) + '</strong> first.' : 'Showing content for <strong>' + esc(nationById[prefs.nation].name) + '</strong> first.';
    if (hidden) html += ' ' + hidden + (hidden === 1 ? ' item' : ' items') + ' for other settings hidden. <button type="button" class="link-btn" data-pref-showall>Show everything</button> ·';
    html += ' <a href="/my-settings/">Change my settings</a>';
    note.innerHTML = html;
  }

  document.addEventListener('click', function (ev) {
    if (ev.target.closest('[data-pref-showall]')) { showAllThisPage = true; tailorAll(); }
  });

  function tailorAll() {
    document.querySelectorAll('[data-tailor]').forEach(tailor);
  }

  // ---- A page written for another setting or country ------------------------------
  function pageNote() {
    var main = document.querySelector('main[data-page-aud]');
    var old = document.getElementById('pref-page-note');
    if (old) old.remove();
    if (!main || !prefs) return;
    var aud = words(main.getAttribute('data-aud')), nat = words(main.getAttribute('data-nat'));
    var parts = [];
    if (aud.length && (prefs.mine.length || prefs.also.length) &&
        !aud.some(function (x) { return prefs.mine.indexOf(x) !== -1 || prefs.also.indexOf(x) !== -1; })) {
      parts.push('This is written for <strong>' + esc(settingText(aud)) + '</strong>, not ' + esc(mineText(prefs)) + '. Much of it may still help.');
    }
    if (nat.length && prefs.nation && nat.indexOf(prefs.nation) === -1) {
      var here = nationById[prefs.nation];
      var group = aud.length && aud.every(function (x) { return settingById[x].group === 'children'; }) ? 'children' : 'adults';
      var reg = CFG.groups[group] && CFG.groups[group].regulators[prefs.nation];
      var s = 'This is about ' + esc(listText(nat.map(function (id) { return nationById[id].name; }))) + '.';
      if (reg) s += ' In ' + esc(here.name) + ', ' + (group === 'children' ? "children's services are" : 'adult social care is') + ' regulated by ' + esc(reg) + '.';
      if (here.guide) s += ' See <a href="' + esc(here.guide) + '">Working in social care in ' + esc(here.name) + '</a>.';
      parts.push(s);
    }
    if (!parts.length) return;
    var div = document.createElement('div');
    div.id = 'pref-page-note';
    div.className = 'pref-page-note';
    div.setAttribute('role', 'note');
    div.innerHTML = '<p>' + parts.join(' ') + ' <a href="/my-settings/">Change my settings</a></p>';
    var h1 = main.querySelector('h1');
    if (h1) h1.insertAdjacentElement('afterend', div);
    else main.insertBefore(div, main.firstChild);
  }

  // ---- Picked for you (home page and My Kit) --------------------------------------
  var indexPromise = null;
  function forYou() {
    var boxes = document.querySelectorAll('[data-for-you]');
    if (!boxes.length) return;
    var tailored = prefs && (prefs.mine.length || prefs.also.length || prefs.nation);
    if (!tailored) { boxes.forEach(function (b) { b.hidden = true; }); return; }
    indexPromise = indexPromise || fetch('/audience-index.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
    indexPromise.then(function (items) {
      var order = ['Guide', 'Tool', 'Template', 'Free course', 'Topic', 'Your rights'];
      var picks = items.map(function (it, i) { return { it: it, r: rank(it.a.join(' '), it.n.join(' ')), i: i }; })
        .filter(function (x) { return x.r >= 2; })
        .sort(function (x, y) { return y.r - x.r || order.indexOf(x.it.k) - order.indexOf(y.it.k) || x.i - y.i; });
      boxes.forEach(function (box) {
        var max = +box.getAttribute('data-for-you') || 6;
        var list = box.querySelector('[data-for-you-list]');
        var sub = box.querySelector('[data-for-you-sub]');
        if (!picks.length || !list) { box.hidden = true; return; }
        list.innerHTML = picks.slice(0, max).map(function (x) {
          return '<a class="card-wrap" href="' + esc(x.it.u) + '"><div class="card"><span class="tag">' + esc(x.it.k) + '</span>' +
            '<h3 style="font-size:1.05rem">' + esc(x.it.t) + '</h3><p style="font-size:.93rem">' + esc(x.it.s) + '</p></div></a>';
        }).join('');
        if (sub) {
          var what = mineText(prefs);
          sub.innerHTML = (what ? 'Because you work in <strong>' + esc(what) + '</strong>' : 'For ' + esc(nationById[prefs.nation].name)) +
            (what && prefs.nation ? ' in ' + esc(nationById[prefs.nation].name) : '') + '. <a href="/my-settings/">Change</a>';
        }
        box.hidden = false;
      });
    });
  }

  // ---- The form: welcome card (one step at a time) and My settings page (all at once) ----
  function formHtml(p, prefix) {
    p = p || { mine: [], also: [], nation: '', show: 'all' };
    var none = p.mine.length === 0 && load() !== null;
    var chk = function (name, id, on) {
      return '<label class="pref-chip"><input type="checkbox" name="' + prefix + name + '" value="' + id + '"' + (on ? ' checked' : '') + '> <span>' + esc(settingById[id] ? settingById[id].name : id) + '</span></label>';
    };
    return '' +
      '<fieldset class="pref-step" data-step="1"><legend>Where do you work?</legend><p class="pref-hint">Pick all that apply, for example if you do bank shifts.</p><div class="pref-chips">' +
        CFG.settings.map(function (s) { return chk('mine', s.id, p.mine.indexOf(s.id) !== -1); }).join('') +
        '<label class="pref-chip"><input type="checkbox" name="' + prefix + 'none" value="none"' + (none ? ' checked' : '') + '> <span>Somewhere else, or not working in care yet</span></label>' +
      '</div></fieldset>' +
      '<fieldset class="pref-step" data-step="2"><legend>Which part of the UK?</legend><p class="pref-hint">Rules and regulators differ in each country.</p><div class="pref-chips">' +
        CFG.nations.map(function (n) {
          return '<label class="pref-chip"><input type="radio" name="' + prefix + 'nation" value="' + n.id + '"' + (p.nation === n.id ? ' checked' : '') + '> <span>' + esc(n.name) + '</span></label>';
        }).join('') +
      '</div></fieldset>' +
      '<fieldset class="pref-step" data-step="3"><legend>Content for other settings</legend>' +
        '<p class="pref-hint">Would you like to see guides, templates and tools for other settings too?</p>' +
        '<div class="pref-radios">' +
          '<label class="check-row"><input type="radio" name="' + prefix + 'show" value="all"' + (p.show !== 'only' ? ' checked' : '') + '> Yes, show everything, with mine first</label>' +
          '<label class="check-row"><input type="radio" name="' + prefix + 'show" value="only"' + (p.show === 'only' ? ' checked' : '') + '> No, only show my settings and content for everyone</label>' +
        '</div>' +
        '<p class="pref-hint" style="margin-top:.7rem">I am also interested in:</p><div class="pref-chips" data-also>' +
          CFG.settings.map(function (s) { return chk('also', s.id, p.also.indexOf(s.id) !== -1); }).join('') +
        '</div>' +
      '</fieldset>';
  }

  function readForm(form, prefix) {
    var val = function (name) {
      return Array.prototype.slice.call(form.querySelectorAll('input[name="' + prefix + name + '"]:checked')).map(function (i) { return i.value; });
    };
    var mine = val('mine');
    return {
      mine: mine,
      also: val('also').filter(function (id) { return mine.indexOf(id) === -1; }),
      nation: val('nation')[0] || '',
      show: val('show')[0] === 'only' ? 'only' : 'all',
    };
  }

  function wireForm(form, prefix) {
    // "Somewhere else" and the settings exclude each other; "also" never repeats "mine".
    form.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.name === prefix + 'none' && t.checked) form.querySelectorAll('input[name="' + prefix + 'mine"]').forEach(function (i) { i.checked = false; });
      if (t.name === prefix + 'mine' && t.checked) { var n = form.querySelector('input[name="' + prefix + 'none"]'); if (n) n.checked = false; }
      syncAlso(form, prefix);
    });
    syncAlso(form, prefix);
  }
  function syncAlso(form, prefix) {
    var mine = readForm(form, prefix).mine;
    form.querySelectorAll('input[name="' + prefix + 'also"]').forEach(function (i) {
      var own = mine.indexOf(i.value) !== -1;
      i.closest('.pref-chip').hidden = own;
      if (own) i.checked = false;
    });
  }

  function summary(p) {
    var bits = [];
    if (p.mine.length) bits.push('You work in ' + mineText({ mine: p.mine, also: [] }) + '.');
    if (p.nation) bits.push('In ' + nationById[p.nation].name + '.');
    if (p.also.length) bits.push('Also interested in ' + settingText(p.also) + '.');
    bits.push(p.show === 'only' ? 'Only your settings are shown.' : 'Everything is shown, with yours first.');
    return bits.join(' ');
  }

  // Welcome card on a first visit. Not a full-screen pop-up: the page stays usable.
  function welcome() {
    if (prefs || document.getElementById('pref-card')) return;
    try { if (localStorage.getItem(SEEN)) return; } catch (e) { return; }
    if (/^\/(admin|certificate|verify|offline|my-settings)(\/|$)/.test(location.pathname)) return;
    if (document.body.classList.contains('timer-page') && document.getElementById('vt-board') && !document.getElementById('vt-board').hidden) return;
    var card = document.createElement('aside');
    card.id = 'pref-card';
    card.className = 'pref-card';
    card.setAttribute('aria-labelledby', 'pref-card-h');
    card.innerHTML =
      '<button type="button" class="pref-close" aria-label="Close" data-pref-later>&times;</button>' +
      '<h2 id="pref-card-h">Make SocialCareKit fit your work</h2>' +
      '<form class="pref-form" novalidate>' + formHtml(null, 'w-') +
        '<div class="pref-actions">' +
          '<button type="button" class="btn btn-outline btn-sm" data-pref-back hidden>Back</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-pref-next>Next</button>' +
          '<button type="submit" class="btn btn-primary btn-sm" data-pref-save hidden>Save</button>' +
          '<button type="button" class="link-btn" data-pref-later>Not now</button>' +
        '</div>' +
        '<p class="pref-small">Saved on this device only. We never see it. <span data-pref-stepcount>Step 1 of 3</span></p>' +
      '</form>';
    document.body.appendChild(card);
    var form = card.querySelector('form');
    var step = 1;
    function show() {
      form.querySelectorAll('.pref-step').forEach(function (fs) { fs.hidden = +fs.getAttribute('data-step') !== step; });
      card.querySelector('[data-pref-back]').hidden = step === 1;
      card.querySelector('[data-pref-next]').hidden = step === 3;
      card.querySelector('[data-pref-save]').hidden = step !== 3;
      card.querySelector('[data-pref-stepcount]').textContent = 'Step ' + step + ' of 3';
    }
    wireForm(form, 'w-');
    show();
    card.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-pref-next]')) { step++; show(); form.querySelector('.pref-step:not([hidden]) input').focus(); }
      else if (ev.target.closest('[data-pref-back]')) { step--; show(); }
      else if (ev.target.closest('[data-pref-later]')) {
        try { localStorage.setItem(SEEN, '1'); } catch (e) { /* fine */ }
        card.remove();
      }
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var p = readForm(form, 'w-');
      save(p);
      card.innerHTML = '<button type="button" class="pref-close" aria-label="Close">&times;</button><h2 id="pref-card-h">Saved</h2>' +
        '<p>' + esc(summary(p)) + '</p><p class="pref-small">Change this any time in <a href="/my-settings/">My settings</a>, at the bottom of every page.</p>';
      card.querySelector('.pref-close').addEventListener('click', function () { card.remove(); });
      card.querySelector('.pref-close').focus();
      setTimeout(function () { if (card.isConnected) card.remove(); }, 9000);
    });
  }

  // The full form on /my-settings/.
  function settingsPage() {
    var host = document.getElementById('prefs-page');
    if (!host) return;
    host.innerHTML = '<form class="pref-form pref-form-page" novalidate>' + formHtml(prefs, 'p-') +
      '<div class="pref-actions"><button type="submit" class="btn btn-primary">Save my settings</button>' +
      '<button type="button" class="btn btn-outline" data-pref-clear>Clear my settings</button></div>' +
      '<p class="pref-status" role="status" aria-live="polite"></p></form>';
    var form = host.querySelector('form');
    var status = form.querySelector('.pref-status');
    wireForm(form, 'p-');
    if (prefs) status.textContent = summary(prefs);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var p = readForm(form, 'p-');
      save(p);
      status.textContent = 'Saved. ' + summary(p);
    });
    form.querySelector('[data-pref-clear]').addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* fine */ }
      prefs = null;
      form.querySelectorAll('input').forEach(function (i) { i.checked = i.type === 'radio' && i.value === 'all'; });
      syncAlso(form, 'p-');
      status.textContent = 'Cleared. Everything is shown in the usual order.';
      applyAll();
    });
  }

  // My Kit's "Your setting" panel.
  function kitPanel() {
    var el = document.getElementById('kit-pref-summary');
    if (!el) return;
    if (prefs) {
      el.textContent = summary(prefs);
      document.getElementById('kit-pref-link').textContent = 'Change my settings';
    }
  }

  function applyAll() {
    tailorAll();
    pageNote();
    forYou();
    kitPanel();
  }

  // For search.js and other scripts.
  window.SCKPrefs = {
    get: function () { return prefs; },
    rank: function (aud, nat) { return rank(aud, nat); },
    summary: function () { return prefs ? summary(prefs) : ''; },
  };

  function init() {
    applyAll();
    settingsPage();
    welcome();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
