// Repositioning Chart. Entries live only in this page; nothing is stored or sent.
(function () {
  'use strict';
  var C = window.SCKChart;
  if (!C || !document.getElementById('rp-rows')) return;
  var $ = function (id) { return document.getElementById(id); };
  var slots = [];   // { due: 'HH:MM', mins: minutes from start of chart day, done: {...} | null }
  var editing = -1;
  $('rp-date').value = C.today();
  // Start the schedule at the current hour, so nothing shows as overdue before the chart began.
  $('rp-start').value = (new Date().getHours() < 10 ? '0' : '') + new Date().getHours() + ':00';

  function toMins(t) { var p = String(t).split(':'); return +p[0] * 60 + +p[1]; }
  function fmt(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; }
  /** The real date and time of a slot: the chart date at the first turn, plus m minutes. */
  function slotTime(m) {
    var d = (C.val('rp-date') || C.today()).split('-'), start = toMins($('rp-start').value || '08:00');
    return new Date(+d[0], +d[1] - 1, +d[2], 0, start + (m - start)).getTime();
  }
  function make() {
    var every = +$('rp-every').value * 60, start = toMins($('rp-start').value || '08:00');
    var keep = {};
    slots.forEach(function (s) { if (s.done) keep[s.mins] = s.done; });
    slots = [];
    for (var m = start; m < start + 1440; m += every) slots.push({ mins: m, due: fmt(m), done: keep[m] || null });
    render();
  }
  function status(s) {
    if (s.done) return 'done';
    var diff = (Date.now() - slotTime(s.mins)) / 60000;
    if (diff > 30) return 'overdue';
    if (diff >= -15) return 'due';
    return '';
  }
  function render() {
    $('rp-rows').innerHTML = slots.map(function (s, i) {
      var st = status(s), d = s.done;
      return '<tr class="' + (st ? 'is-' + st : '') + '"><td>' + s.due + (st === 'overdue' ? ' <strong>overdue</strong>' : st === 'due' ? ' <strong>due now</strong>' : '') + '</td><td>'
        + (d ? C.esc(d.time) : '') + '</td><td>' + (d ? C.esc(d.pos) : '') + '</td><td>' + (d ? C.esc(d.skin) : '') + '</td><td>' + (d ? C.esc(d.by) : '')
        + '</td><td><button type="button" class="btn btn-outline btn-sm" data-rec="' + i + '">' + (d ? 'Edit' : 'Record') + '</button></td></tr>';
    }).join('');
    var next = slots.filter(function (s) { return !s.done; })[0];
    var over = slots.filter(function (s) { return status(s) === 'overdue'; }).length;
    $('rp-next').innerHTML = !slots.length ? '' : over
      ? '<p class="notice notice-danger"><strong>' + over + ' repositioning' + (over === 1 ? ' is' : 's are') + ' overdue.</strong> Reposition now, or record why it was missed, and tell the nurse or senior on shift.</p>'
      : next ? '<p class="notice">Next repositioning due at <strong>' + next.due + '</strong>.</p>' : '<p class="notice notice-success">All repositioning for this chart is recorded.</p>';
    var f = [];
    var bad = slots.filter(function (s) { return s.done && /not fade|Broken/.test(s.done.skin); });
    if (bad.length) f.push(['danger', 'Skin damage recorded (' + bad.map(function (s) { return s.done.time; }).join(', ') + '). Report it to the nurse or senior now, record it on a body map, and follow your pressure ulcer and safeguarding procedures.']);
    var declined = slots.filter(function (s) { return s.done && s.done.pos === 'Declined'; }).length;
    if (declined >= 2) f.push(['warn', 'Repositioning declined ' + declined + ' times. Record the reasons and the advice given, and share the risk with the nurse or senior so the care plan can be reviewed.']);
    var last = slots.filter(function (s) { return s.done; }).map(function (s) { return s.done.pos; });
    if (last.length >= 2 && last[last.length - 1] === last[last.length - 2] && !/Declined|Other/.test(last[last.length - 1])) f.push(['warn', 'The last two positions were the same (' + C.esc(last[last.length - 1]) + '). Vary positions to take pressure off the same areas.']);
    $('rp-flags').innerHTML = f.map(function (x) { return '<p class="notice notice-' + x[0] + '">' + x[1] + '</p>'; }).join('');
  }

  $('rp-make').addEventListener('click', make);
  $('rp-every').addEventListener('change', make);
  $('rp-start').addEventListener('change', make);
  $('rp-date').addEventListener('change', render);
  $('rp-rows').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rec]');
    if (!b) return;
    editing = +b.getAttribute('data-rec');
    var d = slots[editing].done;
    $('rp-dialog-title').textContent = 'Record repositioning due at ' + slots[editing].due;
    $('rp-time').value = d ? d.time : C.nowTime();
    if (d) { $('rp-pos').value = d.pos; $('rp-skin').value = d.skin; $('rp-by').value = d.by; }
    $('rp-dialog').showModal();
  });
  $('rp-dialog').addEventListener('close', function () {
    if ($('rp-dialog').returnValue !== 'save' || editing < 0) return;
    slots[editing].done = { time: C.val('rp-time') || C.nowTime(), pos: $('rp-pos').value, skin: $('rp-skin').value, by: C.val('rp-by') };
    C.setDirty(true);
    render();
  });
  setInterval(render, 60000);

  function header() {
    return '<h1>Repositioning chart</h1><div class="print-meta"><span><strong>Resident:</strong> ' + (C.esc(C.val('rp-who')) || '______________') + '</span><span><strong>Date:</strong> '
      + (C.ukDate(C.val('rp-date')) || '__________') + '</span><span><strong>Reposition every:</strong> ' + $('rp-every').value + ' hour(s)</span><span><strong>Equipment:</strong> '
      + (C.esc(C.val('rp-kit')) || '______________') + '</span></div>';
  }
  var HEAD = '<thead><tr><th>Due</th><th>Time done</th><th>Position</th><th>Skin check / comments</th><th>Initials</th></tr></thead>';
  $('rp-print').addEventListener('click', function () {
    if (!slots.length) make();
    C.printChart(header() + '<table>' + HEAD + '<tbody>' + slots.map(function (s) {
      var d = s.done;
      return '<tr><td>' + s.due + '</td><td>' + (d ? C.esc(d.time) : '') + '</td><td>' + (d ? C.esc(d.pos) : '') + '</td><td>' + (d ? C.esc(d.skin) : '') + '</td><td>' + (d ? C.esc(d.by) : '') + '</td></tr>';
    }).join('') + '</tbody></table><p>Positions: B = back (30° tilt), L = left side, R = right side, C = chair. Report redness that doesn\'t fade, broken skin, or refusals.</p>');
    C.setDirty(false);
  });
  $('rp-blank').addEventListener('click', function () {
    if (!slots.length) make();
    C.printChart(header() + '<table>' + HEAD + '<tbody>' + slots.map(function (s) { return '<tr><td>' + s.due + '</td><td></td><td></td><td></td><td></td></tr>'; }).join('')
      + '</tbody></table><p>Positions: B = back (30° tilt), L = left side, R = right side, C = chair. Report redness that doesn\'t fade, broken skin, or refusals.</p>');
  });
  make();
})();
