/**
 * Static pages can't read the query string on the server, so this shows the
 * "thank you" message after a form is sent (?sent=1 or ?subscribed=1) and
 * fills in the spam timer the Worker checks.
 */
(function () {
  'use strict';
  var params = new URLSearchParams(window.location.search);
  document.querySelectorAll('[data-show-if]').forEach(function (el) {
    el.hidden = !params.has(el.getAttribute('data-show-if'));
  });
  document.querySelectorAll('[data-hide-if]').forEach(function (el) {
    if (params.has(el.getAttribute('data-hide-if'))) el.hidden = true;
  });
  // Pre-select the tool on "Report an error" links (?tool=slug).
  var tool = params.get('tool');
  var select = document.getElementById('re-tool');
  if (tool && select) {
    Array.prototype.forEach.call(select.options, function (o) { if (o.value === tool) o.selected = true; });
  }
  var loaded = Date.now();
  document.querySelectorAll('form').forEach(function (form) {
    form.addEventListener('submit', function () {
      var f = form.querySelector('[data-elapsed]');
      if (f) f.value = String(Date.now() - loaded);
    });
  });
})();
