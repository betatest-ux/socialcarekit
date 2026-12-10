/**
 * The page is built ahead of time, so the age-band list shows the rates in force on the
 * day it was built. This refreshes the list from window.SCK_NMW_RATES using today's date,
 * so new rates take over on the day they start even if the site has not been rebuilt.
 */
(function () {
  'use strict';
  var rates = window.SCK_NMW_RATES || [];
  var select = document.getElementById('si-band');
  var from = document.getElementById('si-from');
  if (!select || !rates.length) return;
  var today = new Date().toISOString().slice(0, 10);
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var first = null;
  Array.prototype.forEach.call(select.options, function (opt) {
    var best = null;
    rates.forEach(function (r) {
      if (r.band === opt.value && r.effective_from <= today && (!best || r.effective_from > best.effective_from)) best = r;
    });
    if (!best) return;
    opt.textContent = best.label + ' — £' + best.hourly_rate + '/hour';
    if (!first) first = best;
  });
  if (first && from) {
    var p = first.effective_from.split('-');
    from.textContent = parseInt(p[2], 10) + ' ' + months[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
})();
