// Bowel Chart (Bristol Stool Scale). Entries live only in this page; nothing is stored or sent.
(function () {
  'use strict';
  var C = window.SCKChart;
  if (!C || !document.getElementById('bc-form')) return;
  var $ = function (id) { return document.getElementById(id); };
  var MEANS = { 0: 'No bowel movement', 1: 'Type 1', 2: 'Type 2', 3: 'Type 3', 4: 'Type 4', 5: 'Type 5', 6: 'Type 6', 7: 'Type 7' };
  var rows = [];
  $('bc-date').value = C.today();
  $('bc-time').value = C.nowTime();

  function days(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
  function render() {
    rows.sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    $('bc-rows').innerHTML = rows.length ? rows.map(function (r, i) {
      return '<tr><td>' + C.ukDate(r.date) + '</td><td>' + C.esc(r.type ? r.time : '') + '</td><td>' + MEANS[r.type] + '</td><td>' + C.esc(r.type ? r.amount : '') + '</td><td>'
        + C.esc(r.notes.join(', ')) + '</td><td>' + C.esc(r.by) + '</td><td><button type="button" class="btn btn-ghost btn-sm" data-del="' + i + '">Remove</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="chart-empty">No entries yet.</td></tr>';

    var f = [];
    var opened = rows.filter(function (r) { return r.type > 0; });
    var lastDate = opened.length ? opened[opened.length - 1].date : C.val('bc-last');
    if (lastDate) {
      var gap = days(lastDate, C.today());
      if (gap >= 3) f.push(['warn', 'No bowel movement recorded for ' + gap + ' days. Check the person\'s usual pattern, encourage fluids and movement, and tell the nurse or senior. Follow the care plan for any prescribed laxatives.']);
    }
    var now = Date.now();
    var loose24 = opened.filter(function (r) { return r.type >= 6 && now - Date.parse(r.date + 'T' + (r.time || '00:00')) <= 86400000; }).length;
    if (loose24 >= 2) f.push(['danger', loose24 + ' loose stools (type 6 to 7) in the last 24 hours. This may be an infection: use gloves and an apron, wash hands with soap and water, follow your infection control policy, report it to the nurse or senior, and watch for dehydration.']);
    var hard = opened.slice(-3).filter(function (r) { return r.type <= 2; }).length;
    if (hard >= 2) f.push(['warn', 'Hard stools (type 1 to 2) recorded more than once. This suggests constipation: report it and review fluids, diet and mobility.']);
    if (rows.some(function (r) { return r.notes.indexOf('Blood') !== -1 || r.notes.indexOf('Black or tarry') !== -1; }))
      f.push(['danger', 'Blood or black, tarry stool recorded. Tell the nurse or senior now so a clinician can assess the person today. Call 999 if they are very unwell.']);
    $('bc-flags').innerHTML = f.map(function (x) { return '<p class="notice notice-' + x[0] + '">' + x[1] + '</p>'; }).join('');
  }

  $('bc-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var notes = Array.prototype.map.call(document.querySelectorAll('#bc-notes input:checked'), function (c) { return c.value; });
    rows.push({ date: C.val('bc-date') || C.today(), time: C.val('bc-time') || C.nowTime(), type: +$('bc-type').value, amount: $('bc-amount').value, notes: notes, by: C.val('bc-by') });
    document.querySelectorAll('#bc-notes input').forEach(function (c) { c.checked = false; });
    $('bc-time').value = C.nowTime();
    C.setDirty(true);
    render();
  });
  $('bc-rows').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]');
    if (b) { rows.splice(+b.getAttribute('data-del'), 1); render(); }
  });
  $('bc-last').addEventListener('change', render);

  function header() {
    return '<h1>Bowel chart</h1><div class="print-meta"><span><strong>Resident:</strong> ' + (C.esc(C.val('bc-who')) || '______________') + '</span><span><strong>Usual pattern:</strong> '
      + (C.esc(C.val('bc-usual')) || '______________') + '</span></div>';
  }
  var HEAD = '<thead><tr><th>Date</th><th>Time</th><th>Bristol type (1–7) or none</th><th>Amount</th><th>Notes (blood, mucus, pain, incontinence, laxative)</th><th>Initials</th></tr></thead>';
  var KEY = '<p>Bristol Stool Scale: 1–2 constipation · 3–4 normal · 5 lacking fibre · 6–7 diarrhoea. Report blood, black stools, 2+ loose stools in 24 hours, or no bowel movement for longer than usual.</p>';
  $('bc-print').addEventListener('click', function () {
    var body = rows.map(function (r) {
      return '<tr><td>' + C.ukDate(r.date) + '</td><td>' + C.esc(r.type ? r.time : '') + '</td><td>' + (r.type ? r.type : 'None') + '</td><td>' + C.esc(r.type ? r.amount : '') + '</td><td>' + C.esc(r.notes.join(', ')) + '</td><td>' + C.esc(r.by) + '</td></tr>';
    }).join('');
    for (var i = rows.length; i < 14; i++) body += '<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
    C.printChart(header() + '<table>' + HEAD + '<tbody>' + body + '</tbody></table>' + KEY);
    C.setDirty(false);
  });
  $('bc-blank').addEventListener('click', function () {
    var body = '';
    for (var d = 0; d < 7; d++) for (var j = 0; j < 3; j++) body += '<tr><td>' + (j === 0 ? 'Day ' + (d + 1) + ': ____/____' : '') + '</td><td></td><td></td><td></td><td></td><td></td></tr>';
    C.printChart(header() + '<table>' + HEAD + '<tbody>' + body + '</tbody></table>' + KEY);
  });
  render();
})();
