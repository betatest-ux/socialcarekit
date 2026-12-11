// Shared helpers for the care charts. Nothing is stored: entries live only in the page.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nowTime() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ukDate(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

  /** Prints only the given HTML (a chart), in a print area added to <main>. */
  function printChart(html) {
    var area = document.getElementById('chart-print');
    if (!area) { area = document.createElement('div'); area.id = 'chart-print'; document.querySelector('main').appendChild(area); }
    area.innerHTML = html + '<p class="print-foot">Printed from socialcarekit.com on ' + new Date().toLocaleString('en-GB') + '. Follow the person\'s care plan and your service\'s policies.</p>';
    document.body.classList.add('chart-printing');
    window.print();
  }
  window.addEventListener('afterprint', function () { document.body.classList.remove('chart-printing'); });

  // Warn before leaving a chart with unprinted entries.
  var dirty = false;
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  window.SCKChart = {
    esc: esc, nowTime: nowTime, today: today, ukDate: ukDate, val: val, printChart: printChart,
    setDirty: function (v) { dirty = !!v; }
  };
})();
