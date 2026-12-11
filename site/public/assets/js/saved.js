// SocialCareKit "Saved": bookmarks kept on this device only (localStorage).
// No account and nothing sent to the server. Used by:
//   - [data-save] buttons on guides, rights articles, topics, templates and tools
//   - the picture card library (favourite cards)
//   - the /saved/ page, which lists everything saved
(function () {
  'use strict';

  var KEY = 'sck_saved_v1';
  var MAX = 300;
  var listeners = [];

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX))); } catch (e) { /* storage blocked */ }
    listeners.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
    syncCount();
  }
  function idx(items, type, id) {
    for (var i = 0; i < items.length; i++) if (items[i].type === type && items[i].id === id) return i;
    return -1;
  }
  function safeUrl(u) {
    return typeof u === 'string' && u.charAt(0) === '/' && u.charAt(1) !== '/' ? u : '/';
  }

  var Saved = {
    list: function () { return read(); },
    has: function (type, id) { return idx(read(), type, id) !== -1; },
    toggle: function (item) {
      var items = read();
      var i = idx(items, item.type, item.id);
      if (i !== -1) { items.splice(i, 1); write(items); return false; }
      items.unshift({
        type: String(item.type), id: String(item.id),
        title: String(item.title || '').slice(0, 200), url: safeUrl(item.url),
        savedAt: new Date().toISOString().slice(0, 10)
      });
      write(items);
      return true;
    },
    remove: function (type, id) {
      var items = read();
      var i = idx(items, type, id);
      if (i !== -1) { items.splice(i, 1); write(items); }
    },
    clear: function () { write([]); },
    onChange: function (fn) { listeners.push(fn); }
  };
  window.SCKSaved = Saved;

  // Other tabs changing the list.
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    listeners.forEach(function (fn) { try { fn(); } catch (err) { /* ignore */ } });
    syncCount(); syncButtons();
  });

  // ---- Save buttons: <button data-save data-save-type data-save-id data-save-title data-save-url> ----
  function syncButtons() {
    document.querySelectorAll('[data-save]').forEach(function (b) {
      var on = Saved.has(b.getAttribute('data-save-type'), b.getAttribute('data-save-id'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = b.querySelector('.save-label');
      if (label) label.textContent = on ? 'Saved' : 'Save';
    });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-save]');
    if (!b) return;
    ev.preventDefault();
    Saved.toggle({
      type: b.getAttribute('data-save-type'), id: b.getAttribute('data-save-id'),
      title: b.getAttribute('data-save-title'), url: b.getAttribute('data-save-url')
    });
    syncButtons();
  });

  // ---- Header count ----
  function syncCount() {
    var n = read().length;
    document.querySelectorAll('[data-saved-count]').forEach(function (el) {
      el.textContent = n ? String(n) : '';
      el.hidden = !n;
    });
  }

  // ---- /saved/ page ----
  var KIND = { guide: 'Guide', rights: 'Your rights', topic: 'Topic', template: 'Template', tool: 'Tool', card: 'Picture card', document: 'Document' };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function renderSavedPage() {
    var root = document.getElementById('saved-list');
    if (!root) return;
    var items = read();
    var empty = document.getElementById('saved-empty');
    var tools = document.getElementById('saved-tools');
    if (empty) empty.hidden = items.length > 0;
    if (tools) tools.hidden = items.length === 0;
    root.innerHTML = items.map(function (it) {
      return '<li class="saved-item"><a href="' + esc(safeUrl(it.url)) + '">' + esc(it.title || it.url) + '</a>'
        + ' <span class="search-kind">' + esc(KIND[it.type] || 'Page') + '</span>'
        + ' <button type="button" class="btn btn-outline btn-sm" data-unsave-type="' + esc(it.type) + '" data-unsave-id="' + esc(it.id) + '">Remove</button></li>';
    }).join('');
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-unsave-type]');
    if (b) { Saved.remove(b.getAttribute('data-unsave-type'), b.getAttribute('data-unsave-id')); renderSavedPage(); return; }
    if (ev.target.id === 'saved-clear' && window.confirm('Remove everything from your saved list on this device?')) { Saved.clear(); renderSavedPage(); }
  });
  Saved.onChange(renderSavedPage);

  function start() { syncButtons(); syncCount(); renderSavedPage(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
