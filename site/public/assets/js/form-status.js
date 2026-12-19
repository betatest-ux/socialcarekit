/**
 * Static pages can't read the query string on the server, so this shows the
 * "thank you" message after a form is sent (?sent=1 or ?subscribed=1) and
 * fills in the spam timer the Worker checks.
 */
(function () {
  'use strict';
  var params = new URLSearchParams(window.location.search);
  var shown = null;
  document.querySelectorAll('[data-show-if]').forEach(function (el) {
    el.hidden = !params.has(el.getAttribute('data-show-if'));
    if (!el.hidden && !shown) shown = el;
  });
  // data-hide-if can list several values: "subscribed requested".
  document.querySelectorAll('[data-hide-if]').forEach(function (el) {
    if (el.getAttribute('data-hide-if').split(/\s+/).some(function (k) { return k && params.has(k); })) el.hidden = true;
  });
  // The page reloads after a form is sent, so a screen reader would not notice the message:
  // make it a status (or an alert, if sending failed) and move focus to it.
  if (shown) {
    shown.setAttribute('role', shown.getAttribute('data-show-if') === 'failed' ? 'alert' : 'status');
    shown.setAttribute('tabindex', '-1');
    try { shown.focus({ preventScroll: false }); } catch (e) { shown.focus(); }
  }
  // Pre-select the tool on "Report an error" links (?tool=slug).
  var tool = params.get('tool');
  var select = document.getElementById('re-tool');
  if (tool && select) {
    Array.prototype.forEach.call(select.options, function (o) { if (o.value === tool) o.selected = true; });
  }
  // From a guide, rights page, template or course (?page=/guides/x/): say which page, and fill the
  // hidden field so the report names it. Only this site's own paths are accepted.
  var page = params.get('page');
  var pageField = document.getElementById('re-page');
  if (page && pageField && /^\/(guides|rights|templates|courses|topics)\/[a-z0-9-]+\/$/.test(page)) {
    pageField.value = page;
    var kind = /^\/templates\//.test(page) ? 'template' : 'guide';
    if (select) Array.prototype.forEach.call(select.options, function (o) { if (o.value === kind) o.selected = true; });
    var note = document.getElementById('re-page-note');
    if (note) { note.textContent = 'About: ' + page; note.hidden = false; }
  }
  var loaded = Date.now();
  document.querySelectorAll('form').forEach(function (form) {
    form.addEventListener('submit', function () {
      var f = form.querySelector('[data-elapsed]');
      if (f) f.value = String(Date.now() - loaded);
    });
  });
})();
