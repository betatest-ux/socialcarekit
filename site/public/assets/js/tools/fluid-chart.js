// Fluid Balance Chart. Entries live only in this page; nothing is stored or sent.
(function () {
  'use strict';
  var C = window.SCKChart;
  if (!C || !document.getElementById('fb-in')) return;
  var rows = [];
  var $ = function (id) { return document.getElementById(id); };
  $('fb-date').value = C.today();
  $('fb-in-time').value = $('fb-out-time').value = C.nowTime();

  function add(entry) {
    rows.push(entry);
    rows.sort(function (a, b) { return a.time.localeCompare(b.time); });
    C.setDirty(true);
    render();
  }
  function totals() {
    var inT = 0, outT = 0, unmeasured = 0;
    rows.forEach(function (r) {
      if (r.dir === 'in') inT += r.ml || 0;
      else if (r.ml === null) unmeasured++; else outT += r.ml;
    });
    return { inT: inT, outT: outT, unmeasured: unmeasured };
  }
  function render() {
    var t = totals(), target = parseInt($('fb-target').value, 10) || 0;
    $('fb-rows').innerHTML = rows.length ? rows.map(function (r, i) {
      return '<tr><td>' + C.esc(r.time) + '</td><td>' + (r.dir === 'in' ? r.ml + ' ml' : '') + '</td><td>'
        + (r.dir === 'out' ? (r.ml === null ? 'not measured' : r.ml + ' ml') : '') + '</td><td>' + C.esc(r.what) + '</td><td>' + C.esc(r.by)
        + '</td><td><button type="button" class="btn btn-ghost btn-sm" data-del="' + i + '" aria-label="Remove ' + C.esc(r.time + ' ' + r.what) + '">Remove</button></td></tr>';
    }).join('') : '<tr><td colspan="6" class="chart-empty">No entries yet.</td></tr>';
    $('fb-totals').innerHTML =
      '<div class="chart-total"><span>Total intake</span><strong>' + t.inT + ' ml</strong></div>'
      + '<div class="chart-total"><span>Total output</span><strong>' + t.outT + ' ml</strong>' + (t.unmeasured ? '<span>+ ' + t.unmeasured + ' not measured</span>' : '') + '</div>'
      + '<div class="chart-total"><span>Balance (in − out)</span><strong>' + (t.inT - t.outT > 0 ? '+' : '') + (t.inT - t.outT) + ' ml</strong></div>'
      + (target ? '<div class="chart-total"><span>Of daily target</span><strong>' + Math.round(t.inT / target * 100) + '%</strong><span>' + Math.max(0, target - t.inT) + ' ml still to go</span></div>' : '');
    flags(t, target);
  }
  function flags(t, target) {
    var out = [];
    var hour = new Date().getHours();
    var isToday = $('fb-date').value === C.today();
    if (target && isToday && rows.length) {
      // Most drinks are taken between about 7am and 10pm; check progress pro rata.
      var expected = Math.min(1, Math.max(0, (hour - 7) / 15));
      if (expected > 0.3 && t.inT < target * expected * 0.7) out.push(['warn', 'Intake is behind target for this time of day (' + t.inT + ' ml of about ' + Math.round(target * expected) + ' ml expected by now). Offer drinks the person likes, little and often, and tell the senior on shift.']);
    }
    var lastUrine = null;
    rows.forEach(function (r) { if (r.dir === 'out' && /Urine|Catheter/.test(r.what)) lastUrine = r.time; });
    if (isToday && rows.some(function (r) { return r.dir === 'out'; }) && lastUrine) {
      var p = lastUrine.split(':'), mins = hour * 60 + new Date().getMinutes() - (+p[0] * 60 + +p[1]);
      if (mins >= 8 * 60) out.push(['danger', 'No urine recorded for over 8 hours. Check the catheter for kinks or blockage if they have one, and report it to the nurse or senior now.']);
    }
    if (rows.some(function (r) { return r.dir === 'out' && r.what === 'Vomit'; })) out.push(['warn', 'Vomiting recorded: watch for dehydration and follow your infection control and escalation policies.']);
    $('fb-flags').innerHTML = out.map(function (f) { return '<p class="notice notice-' + f[0] + '">' + f[1] + '</p>'; }).join('');
  }

  $('fb-quick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ml]');
    if (!b) return;
    add({ dir: 'in', time: C.nowTime(), ml: +b.getAttribute('data-ml'), what: b.getAttribute('data-what'), by: C.val('fb-in-by') });
  });
  $('fb-in').addEventListener('submit', function (e) {
    e.preventDefault();
    var ml = parseInt($('fb-in-ml').value, 10);
    if (!isFinite(ml) || ml < 0) { $('fb-in-ml').focus(); return; }
    add({ dir: 'in', time: C.val('fb-in-time') || C.nowTime(), ml: ml, what: C.val('fb-in-what') || 'Drink', by: C.val('fb-in-by') });
    $('fb-in-ml').value = ''; $('fb-in-what').value = ''; $('fb-in-time').value = C.nowTime();
  });
  $('fb-out').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('fb-out-ml').value, ml = v === '' ? null : Math.max(0, parseInt(v, 10) || 0);
    add({ dir: 'out', time: C.val('fb-out-time') || C.nowTime(), ml: ml, what: $('fb-out-what').value, by: C.val('fb-out-by') });
    $('fb-out-ml').value = ''; $('fb-out-time').value = C.nowTime();
  });
  $('fb-rows').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]');
    if (b) { rows.splice(+b.getAttribute('data-del'), 1); render(); }
  });
  $('fb-target').addEventListener('input', render);
  $('fb-clear').addEventListener('click', function () {
    if (rows.length && !window.confirm('Clear every entry on this chart?')) return;
    rows = []; C.setDirty(false); render();
  });

  function header(title) {
    return '<h1>' + title + '</h1><div class="print-meta"><span><strong>Resident:</strong> ' + (C.esc(C.val('fb-who')) || '______________') + '</span><span><strong>Date:</strong> '
      + (C.ukDate(C.val('fb-date')) || '__________') + '</span><span><strong>Daily target:</strong> ' + (C.val('fb-target') ? C.esc(C.val('fb-target')) + ' ml' : '________ ml') + '</span></div>';
  }
  var HEAD = '<thead><tr><th>Time</th><th>Intake (ml)</th><th>What</th><th>Output (ml)</th><th>Type</th><th>Initials</th></tr></thead>';
  function blankRows(n) { var s = ''; for (var i = 0; i < n; i++) s += '<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>'; return s; }
  $('fb-print').addEventListener('click', function () {
    var t = totals();
    var body = rows.map(function (r) {
      return '<tr><td>' + C.esc(r.time) + '</td><td>' + (r.dir === 'in' ? r.ml : '') + '</td><td>' + (r.dir === 'in' ? C.esc(r.what) : '') + '</td><td>'
        + (r.dir === 'out' ? (r.ml === null ? 'n/m' : r.ml) : '') + '</td><td>' + (r.dir === 'out' ? C.esc(r.what) : '') + '</td><td>' + C.esc(r.by) + '</td></tr>';
    }).join('');
    C.printChart(header('Fluid balance chart') + '<table>' + HEAD + '<tbody>' + body + blankRows(Math.max(4, 18 - rows.length)) + '</tbody>'
      + '<tfoot><tr><th>Totals</th><th>' + t.inT + '</th><th></th><th>' + t.outT + (t.unmeasured ? ' (+' + t.unmeasured + ' n/m)' : '') + '</th><th>Balance ' + (t.inT - t.outT) + ' ml</th><th></th></tr></tfoot></table>');
    C.setDirty(false);
  });
  $('fb-blank').addEventListener('click', function () {
    var body = '';
    for (var h = 0; h < 24; h++) body += '<tr><td>' + (h < 10 ? '0' : '') + h + ':00</td><td></td><td></td><td></td><td></td><td></td></tr>';
    C.printChart(header('Fluid balance chart') + '<table>' + HEAD + '<tbody>' + body + '</tbody><tfoot><tr><th>24-hour totals</th><th></th><th></th><th></th><th>Balance:</th><th></th></tr></tfoot></table>');
  });
  render();
})();
