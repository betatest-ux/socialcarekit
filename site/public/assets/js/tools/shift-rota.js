// Shift Rota & Reminders: the person's own rota, kept on this device only.
// The data and rules are in /assets/js/rota-core.js (loaded on every page).
// Waits for DOMContentLoaded because rota-core.js comes later in the page.
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var R = window.SCKRecords, K = window.SCKRota;
  if (!R || !K || !document.getElementById('ro-form')) return;
  var $ = function (id) { return document.getElementById(id); };
  var d = K.load();
  var month = K.monthOf(K.today());
  var editing = null, editingType = null, editingPattern = null;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function monthName(ym) { return MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); }
  function weekday(iso) { var p = iso.split('-'); return WD[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
  function hrs(n) { return (Math.round(n * 100) / 100).toString(); }
  function inMonth(ym) { return d.shifts.filter(function (s) { return K.monthOf(s.date) === ym; }); }
  function findShift(id) { for (var i = 0; i < d.shifts.length; i++) if (d.shifts[i].id === id) return i; return -1; }
  function slugify(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'rota'; }

  function persist(skipAuto) {
    if (!skipAuto) K.autoFill(d);
    if (!K.save(d)) window.alert("Your browser didn't let us save. Download a backup so you don't lose your rota.");
    render();
    K.webSchedule();
    if (window.SCKReminders) window.SCKReminders.sync(); // phone reminders, in the app only
  }

  // ---- Next shift and calendar ------------------------------------------------
  function renderNext() {
    var next = K.upcoming(d, 1)[0];
    if (!next) {
      $('ro-next').innerHTML = d.shifts.length ? '' : '<p class="notice">Start by choosing a <a href="#ro-pattern-panel">shift pattern</a> below, or tap a day on the calendar to add a shift.</p>';
      return;
    }
    var t = K.times(next), now = Date.now();
    var when;
    if (t.start.getTime() <= now) when = 'On now, until ' + next.end;
    else {
      var m = Math.round((t.start.getTime() - now) / 60000);
      when = m < 60 ? 'Starts in ' + m + ' minute' + (m === 1 ? '' : 's') : m < 48 * 60 ? 'Starts in ' + Math.round(m / 60) + ' hour' + (Math.round(m / 60) === 1 ? '' : 's') : 'Starts ' + K.dayLabel(next.date);
    }
    $('ro-next').innerHTML = '<div class="rota-next rota-c-' + next.colour + '"><span>Your next shift</span><strong>' + R.esc(next.name) + ', ' + R.esc(K.dayLabel(next.date)) + ', ' + next.start + '–' + next.end + '</strong><span>' + R.esc(when) + (next.note ? ' · ' + R.esc(next.note) : '') + '</span></div>';
  }

  function renderCalendar() {
    $('ro-month').textContent = monthName(month);
    var first = month + '-01', days = K.daysIn(month);
    var p = first.split('-'), lead = (new Date(+p[0], +p[1] - 1, 1).getDay() + 6) % 7;
    var byDate = {};
    inMonth(month).forEach(function (s) { (byDate[s.date] = byDate[s.date] || []).push(s); });
    var today = K.today();
    var html = '<div class="rota-row" role="row">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (w) { return '<span class="rota-wd" role="columnheader">' + w + '</span>'; }).join('') + '</div><div class="rota-row" role="row">';
    var cell = 0;
    for (var i = 0; i < lead; i++, cell++) html += '<span class="rota-day rota-blank" role="gridcell"></span>';
    for (var n = 1; n <= days; n++, cell++) {
      if (cell && cell % 7 === 0) html += '</div><div class="rota-row" role="row">';
      var iso = month + '-' + (n < 10 ? '0' : '') + n;
      var list = byDate[iso] || [];
      var label = weekday(iso) + ' ' + n + ' ' + monthName(month) + (list.length ? ': ' + list.map(function (s) { return s.name + ' ' + s.start + ' to ' + s.end; }).join(', ') : ': day off') + '. Add a shift';
      html += '<span role="gridcell"><button type="button" class="rota-day' + (iso === today ? ' is-today' : '') + (iso < today ? ' is-past' : '') + '" data-day="' + iso + '" aria-label="' + R.esc(label) + '"><span class="rota-n">' + n + '</span>'
        + list.map(function (s) { return '<span class="rota-chip rota-c-' + s.colour + '"><b>' + R.esc(s.code || s.name.charAt(0)) + '</b> <span>' + s.start + '</span></span>'; }).join('') + '</button></span>';
    }
    while (cell % 7) { html += '<span class="rota-day rota-blank" role="gridcell"></span>'; cell++; }
    $('ro-cal').innerHTML = html + '</div>';
  }

  function renderTotals() {
    var list = inMonth(month);
    var total = list.reduce(function (n, s) { return n + K.hours(s); }, 0);
    var nights = list.filter(function (s) { return K.times(s).end.getDate() !== K.times(s).start.getDate(); }).length;
    var c = K.checks(d, month);
    var html = '<div class="chart-totals"><div class="chart-total"><span>Shifts in ' + MONTHS[+month.slice(5) - 1] + '</span><strong>' + list.length + '</strong></div>'
      + '<div class="chart-total"><span>Paid hours</span><strong>' + hrs(total) + '</strong></div>'
      + '<div class="chart-total"><span>Overnight shifts</span><strong>' + nights + '</strong></div></div>';
    if (c.shortRest.length) {
      html += '<p class="notice notice-warn"><strong>Short rest:</strong> ' + c.shortRest.map(function (x) {
        return R.esc(K.dayLabel(x.shift.date)) + ' (' + hrs(x.gap) + ' hours after your last shift)';
      }).join('; ') + '. Most workers are entitled to 11 hours between shifts. <a href="/tools/working-time-checker/">Check the rules</a>.</p>';
    }
    if (c.longWeeks.length) {
      html += '<p class="notice notice-warn"><strong>Over 48 hours:</strong> ' + c.longWeeks.map(function (w) {
        return 'week starting ' + R.esc(R.ukDate(w.monday)) + ' (' + hrs(w.hours) + ' hours)';
      }).join('; ') + '. The 48-hour limit is an average over 17 weeks, unless you have opted out in writing.</p>';
    }
    $('ro-totals').innerHTML = html;
  }

  function renderRows() {
    $('ro-rows').innerHTML = inMonth(month).map(function (s) {
      var past = K.times(s).end.getTime() < Date.now();
      return '<tr' + (past ? ' class="is-done"' : '') + '><td>' + weekday(s.date) + ' ' + R.ukDate(s.date) + '</td><td><span class="rota-dot rota-c-' + s.colour + '" aria-hidden="true"></span>' + R.esc(s.name)
        + (s.note ? '<br><small>' + R.esc(s.note) + '</small>' : '') + '</td><td>' + s.start + '–' + s.end + (s.brk ? '<br><small>' + s.brk + ' min unpaid break</small>' : '') + '</td><td>' + hrs(K.hours(s)) + '</td><td>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + s.id + '">Edit</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-del="' + s.id + '">Remove</button></td></tr>';
    }).join('') || '<tr><td colspan="5" class="chart-empty">No shifts in ' + monthName(month) + '.</td></tr>';
  }

  // ---- Shift form ---------------------------------------------------------------
  function typeOptions(sel, withOff, selected) {
    sel.innerHTML = (withOff ? '<option value="">Off</option>' : '') + d.types.map(function (t) {
      return '<option value="' + R.esc(t.id) + '"' + (t.id === selected ? ' selected' : '') + '>' + R.esc(t.name) + (withOff ? '' : ' (' + t.start + '–' + t.end + ')') + '</option>';
    }).join('') + (withOff ? '' : '<option value="">Other times</option>');
    if (selected !== undefined) sel.value = selected;
  }
  function applyType() {
    var t = K.typeById(d, $('ro-type').value);
    if (!t) return;
    $('ro-start').value = t.start; $('ro-end').value = t.end; $('ro-brk').value = t.brk;
  }
  function resetForm(date) {
    editing = null;
    $('ro-form').reset();
    $('ro-date').value = date || (month === K.monthOf(K.today()) ? K.today() : month + '-01');
    typeOptions($('ro-type'), false, d.types.length ? d.types[0].id : '');
    applyType();
    $('ro-save').textContent = 'Add'; $('ro-cancel').hidden = true; $('ro-form-title').textContent = 'Add a shift';
  }
  $('ro-type').addEventListener('change', applyType);
  $('ro-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var date = $('ro-date').value, start = $('ro-start').value, end = $('ro-end').value;
    if (!K.validDate(date)) { $('ro-date').focus(); return; }
    if (!K.validTime(start)) { $('ro-start').focus(); return; }
    if (!K.validTime(end)) { $('ro-end').focus(); return; }
    var t = K.typeById(d, $('ro-type').value);
    var i = editing ? findShift(editing) : -1;
    var old = i >= 0 ? d.shifts[i] : null;
    var s = K.clean({ shifts: [{ id: editing || K.id(), date: date, type: t ? t.id : '', name: t ? t.name : 'Shift', code: t ? t.code : 'S', start: start, end: end,
      brk: $('ro-brk').value, colour: t ? t.colour : 'red', note: $('ro-note').value.trim(), src: old && old.src === 'pattern' && old.date === date && old.type === (t ? t.id : '') && old.start === start && old.end === end ? 'pattern' : 'manual' }] }).shifts[0];
    if (i >= 0) d.shifts[i] = s; else d.shifts.push(s);
    if (K.monthOf(date) !== month) month = K.monthOf(date);
    resetForm(date); persist(true);
  });
  $('ro-cancel').addEventListener('click', function () { resetForm(); });
  function editShift(id) {
    var i = findShift(id); if (i < 0) return;
    var s = d.shifts[i]; editing = s.id;
    typeOptions($('ro-type'), false, K.typeById(d, s.type) ? s.type : '');
    $('ro-date').value = s.date; $('ro-start').value = s.start; $('ro-end').value = s.end; $('ro-brk').value = s.brk; $('ro-note').value = s.note;
    $('ro-save').textContent = 'Save changes'; $('ro-cancel').hidden = false; $('ro-form-title').textContent = 'Change a shift';
    $('ro-form-title').scrollIntoView({ block: 'start', behavior: 'smooth' });
    $('ro-type').focus({ preventScroll: true });
  }
  $('ro-rows').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-edit')) editShift(b.getAttribute('data-edit'));
    else if (b.hasAttribute('data-del')) {
      var i = findShift(b.getAttribute('data-del'));
      if (i >= 0 && window.confirm('Remove ' + d.shifts[i].name + ' on ' + R.ukDate(d.shifts[i].date) + ' from your rota?')) { d.shifts.splice(i, 1); persist(true); }
    }
  });
  $('ro-cal').addEventListener('click', function (e) {
    var b = e.target.closest('[data-day]'); if (!b) return;
    var iso = b.getAttribute('data-day');
    var onDay = d.shifts.filter(function (s) { return s.date === iso; });
    if (onDay.length === 1) { editShift(onDay[0].id); return; }
    resetForm(iso);
    $('ro-form-title').scrollIntoView({ block: 'start', behavior: 'smooth' });
    $('ro-type').focus({ preventScroll: true });
  });
  $('ro-prev').addEventListener('click', function () { month = K.addMonth(month, -1); render(); });
  $('ro-nextm').addEventListener('click', function () { month = K.addMonth(month, 1); render(); });
  $('ro-today').addEventListener('click', function () { month = K.monthOf(K.today()); render(); });

  // ---- Patterns -----------------------------------------------------------------
  function mondayOfThisWeek() { var t = K.today(), p = t.split('-'); return K.addDays(t, -((new Date(+p[0], +p[1] - 1, +p[2]).getDay() + 6) % 7)); }
  function ensureType(tid) {
    if (K.typeById(d, tid)) return tid;
    var def = K.DEFAULT_TYPES.filter(function (t) { return t.id === tid; })[0];
    if (def) { d.types.push(JSON.parse(JSON.stringify(def))); return tid; }
    return '';
  }
  var PRESETS = {
    weekdays: function () { return { name: 'Mon–Fri earlies', start: mondayOfThisWeek(), days: ['early', 'early', 'early', 'early', 'early', '', ''] }; },
    four: function () { return { name: '4 on, 4 off', start: K.today(), days: ['long', 'long', 'long', 'long', '', '', '', ''] }; },
    dn: function () { return { name: '2 days, 2 nights, 4 off', start: K.today(), days: ['long', 'long', 'night', 'night', '', '', '', ''] }; },
    alt: function () { return { name: 'Earlies and lates, week about', start: mondayOfThisWeek(), days: ['early', 'early', 'early', 'early', 'early', '', '', 'late', 'late', 'late', 'late', 'late', '', ''] }; },
    nights: function () { return { name: '3 nights on, 4 off', start: K.today(), days: ['night', 'night', 'night', '', '', '', ''] }; },
  };
  function patternDays() { return Array.prototype.map.call($('ro-days').querySelectorAll('select'), function (s) { return s.value; }); }
  function renderDays(values) {
    var len = Math.max(1, Math.min(56, Math.round(+$('ro-pat-len').value) || 7));
    var start = K.validDate($('ro-pat-start').value) ? $('ro-pat-start').value : K.today();
    var keep = values || patternDays();
    var html = '';
    for (var i = 0; i < len; i++) {
      var iso = K.addDays(start, i);
      html += '<div class="form-row"><label for="ro-day-' + i + '">Day ' + (i + 1) + ' <small>(' + weekday(iso) + ' ' + R.ukDate(iso).replace(/ \d{4}$/, '') + ')</small></label><select id="ro-day-' + i + '" data-i="' + i + '"></select></div>';
    }
    $('ro-days').innerHTML = html;
    $('ro-days').querySelectorAll('select').forEach(function (sel, i) { typeOptions(sel, true, K.typeById(d, keep[i]) ? keep[i] : ''); });
  }
  function loadPattern(p) {
    $('ro-pat-name').value = p.name; $('ro-pat-start').value = p.start; $('ro-pat-len').value = p.days.length;
    renderDays(p.days);
  }
  function resetPattern() {
    editingPattern = null;
    $('ro-pat-save').textContent = 'Save pattern'; $('ro-pat-cancel').hidden = true;
    loadPattern({ name: '', start: mondayOfThisWeek(), days: ['', '', '', '', '', '', ''] });
  }
  $('ro-pat-len').addEventListener('change', function () { renderDays(); });
  $('ro-pat-start').addEventListener('change', function () { renderDays(); });
  $('ro-presets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-preset]'); if (!b) return;
    var p = PRESETS[b.getAttribute('data-preset')]();
    p.days = p.days.map(function (t) { return t ? ensureType(t) : ''; });
    K.save(d);
    loadPattern(p);
    $('ro-pat-name').focus();
  });
  $('ro-pat-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var start = $('ro-pat-start').value, days = patternDays();
    if (!K.validDate(start)) { $('ro-pat-start').focus(); return; }
    if (!days.some(Boolean)) { window.alert('Choose a shift for at least one day of the pattern.'); return; }
    var p = { id: editingPattern || K.id(), name: $('ro-pat-name').value.trim() || 'My pattern', start: start, days: days };
    var existing = editingPattern ? K.patternById(d, editingPattern) : null;
    if (existing) d.patterns[d.patterns.indexOf(existing)] = p; else d.patterns.push(p);
    var first = !d.auto;
    var msg = 'Pattern saved.';
    if (first && window.confirm('Fill your rota from "' + p.name + '" automatically, for this month, next month and every month after?')) {
      d.auto = p.id; d.filled = '';
      msg = 'Pattern saved. Your rota is filled for this month and next, and new months will be added as they come round.';
    } else if (d.auto === p.id && window.confirm('Update the shifts your pattern added from today on, to match the change?')) {
      var now = K.monthOf(K.today());
      for (var m = now; m <= (d.filled || now); m = K.addMonth(m, 1)) K.fill(d, p, m, m === now ? K.today() : '', true);
    }
    resetPattern(); persist();
    month = K.monthOf(K.today()); render();
    $('ro-auto-hint').textContent = msg;
  });
  $('ro-pat-cancel').addEventListener('click', resetPattern);
  function renderPatterns() {
    $('ro-patterns').innerHTML = d.patterns.length ? '<h3>Saved patterns</h3><ul class="rota-plist">' + d.patterns.map(function (p) {
      var summary = p.days.map(function (tid) { var t = K.typeById(d, tid); return t ? (t.code || t.name.charAt(0)) : '·'; }).join(' ');
      return '<li><div><strong>' + R.esc(p.name) + '</strong>' + (d.auto === p.id ? ' <span class="rota-badge">Fills your rota</span>' : '') + '<br><small>Every ' + p.days.length + ' day' + (p.days.length === 1 ? '' : 's') + ' from ' + R.ukDate(p.start) + ': <span class="rota-code">' + R.esc(summary) + '</span></small></div><div>'
        + '<button type="button" class="btn btn-outline btn-sm" data-pfill="' + p.id + '">Fill ' + R.esc(MONTHS[+month.slice(5) - 1]) + '</button> '
        + '<button type="button" class="btn btn-ghost btn-sm" data-pedit="' + p.id + '">Edit</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-pdel="' + p.id + '">Delete</button></div></li>';
    }).join('') + '</ul>' : '';
    var sel = $('ro-auto');
    sel.innerHTML = '<option value="">Off: I\'ll add shifts myself</option>' + d.patterns.map(function (p) { return '<option value="' + R.esc(p.id) + '">' + R.esc(p.name) + '</option>'; }).join('');
    sel.value = d.auto;
    sel.disabled = !d.patterns.length;
  }
  $('ro-patterns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var p;
    if (b.hasAttribute('data-pfill')) {
      p = K.patternById(d, b.getAttribute('data-pfill')); if (!p) return;
      if (!window.confirm('Fill ' + monthName(month) + ' from "' + p.name + '"? Shifts the pattern added before are replaced; shifts you added yourself stay.')) return;
      var n = K.fill(d, p, month, '', true);
      persist(true);
      $('ro-auto-hint').textContent = n + ' shift' + (n === 1 ? '' : 's') + ' added to ' + monthName(month) + '.';
    } else if (b.hasAttribute('data-pedit')) {
      p = K.patternById(d, b.getAttribute('data-pedit')); if (!p) return;
      editingPattern = p.id; loadPattern(p);
      $('ro-pat-save').textContent = 'Save changes'; $('ro-pat-cancel').hidden = false;
      $('ro-pat-title').scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else if (b.hasAttribute('data-pdel')) {
      p = K.patternById(d, b.getAttribute('data-pdel')); if (!p) return;
      if (!window.confirm('Delete the pattern "' + p.name + '"? Shifts already on your rota stay.')) return;
      d.patterns.splice(d.patterns.indexOf(p), 1);
      if (d.auto === p.id) { d.auto = ''; d.filled = ''; }
      persist(true);
    }
  });
  $('ro-auto').addEventListener('change', function () {
    d.auto = this.value; d.filled = '';
    persist();
    $('ro-auto-hint').textContent = d.auto ? 'Automatic monthly shifts are on. This month (from today) and next month are filled, and new months will be added as they come round.' : 'Automatic monthly shifts are off. Shifts already on your rota stay.';
  });

  // ---- Shift types --------------------------------------------------------------
  function renderTypes() {
    $('ro-type-rows').innerHTML = d.types.map(function (t) {
      return '<tr><td><span class="rota-dot rota-c-' + t.colour + '" aria-hidden="true"></span>' + R.esc(t.name) + '</td><td>' + R.esc(t.code) + '</td><td>' + t.start + '–' + t.end + '</td><td>' + (t.brk ? t.brk + ' min' : 'None') + '</td><td>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-tedit="' + R.esc(t.id) + '">Edit</button><button type="button" class="btn btn-ghost btn-sm" data-tdel="' + R.esc(t.id) + '">Delete</button></td></tr>';
    }).join('') || '<tr><td colspan="5" class="chart-empty">No shift types. Add one below.</td></tr>';
  }
  function resetTypeForm() {
    editingType = null; $('ro-tf').reset();
    $('ro-tf-save').textContent = 'Add'; $('ro-tf-cancel').hidden = true; $('ro-tf-title').textContent = 'Add a shift type';
  }
  $('ro-tf').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('ro-tf-name').value.trim();
    if (!name) { $('ro-tf-name').focus(); return; }
    if (!K.validTime($('ro-tf-start').value)) { $('ro-tf-start').focus(); return; }
    if (!K.validTime($('ro-tf-end').value)) { $('ro-tf-end').focus(); return; }
    var t = K.clean({ types: [{ id: editingType || K.id(), name: name, code: $('ro-tf-code').value.trim() || name.charAt(0).toUpperCase(), start: $('ro-tf-start').value, end: $('ro-tf-end').value, brk: $('ro-tf-brk').value, colour: $('ro-tf-colour').value }] }).types[0];
    var old = editingType ? K.typeById(d, editingType) : null;
    if (old) d.types[d.types.indexOf(old)] = t; else d.types.push(t);
    resetTypeForm(); persist(true); resetForm(); resetPatternKeep();
  });
  $('ro-tf-cancel').addEventListener('click', resetTypeForm);
  $('ro-type-rows').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var t;
    if (b.hasAttribute('data-tedit')) {
      t = K.typeById(d, b.getAttribute('data-tedit')); if (!t) return;
      editingType = t.id;
      $('ro-tf-name').value = t.name; $('ro-tf-code').value = t.code; $('ro-tf-start').value = t.start; $('ro-tf-end').value = t.end; $('ro-tf-brk').value = t.brk; $('ro-tf-colour').value = t.colour;
      $('ro-tf-save').textContent = 'Save changes'; $('ro-tf-cancel').hidden = false; $('ro-tf-title').textContent = 'Change ' + t.name;
      $('ro-tf-name').focus();
    } else if (b.hasAttribute('data-tdel')) {
      t = K.typeById(d, b.getAttribute('data-tdel')); if (!t) return;
      var used = d.patterns.some(function (p) { return p.days.indexOf(t.id) !== -1; });
      if (!window.confirm('Delete the shift type "' + t.name + '"?' + (used ? ' Days it fills in your patterns become days off.' : '') + ' Shifts already on your rota stay.')) return;
      d.types.splice(d.types.indexOf(t), 1);
      d.patterns.forEach(function (p) { p.days = p.days.map(function (x) { return x === t.id ? '' : x; }); });
      persist(true); resetForm(); resetPatternKeep();
    }
  });
  function resetPatternKeep() { renderDays(patternDays()); }

  // ---- Reminders ----------------------------------------------------------------
  $('ro-lead').innerHTML = K.LEADS.map(function (m) { return '<option value="' + m + '">' + K.leadLabel(m) + ' before each shift</option>'; }).join('');
  $('ro-lead').addEventListener('change', function () { d.rem.lead = +this.value; persist(true); });
  function renderReminders() {
    $('ro-lead').value = String(d.rem.lead);
    var app = !!(window.SCKReminders && window.SCKReminders.permission);
    $('ro-app').hidden = !app;
    if (app) {
      var count = d.rem.app ? K.plan(d).length : 0;
      $('ro-app-msg').textContent = d.rem.app ? 'On: your phone reminds you ' + K.leadLabel(d.rem.lead) + ' before each shift. ' + (count ? count + ' upcoming shift' + (count === 1 ? '' : 's') + '.' : 'No shifts coming up yet.') : 'Get a notification on this phone before each shift, even when the app is closed.';
      $('ro-app-btn').textContent = d.rem.app ? 'Turn off shift reminders' : 'Turn on shift reminders';
      $('ro-app-btn').className = 'btn btn-sm ' + (d.rem.app ? 'btn-outline' : 'btn-primary');
    }
    var web = !app && !K.inApp() && 'Notification' in window;
    $('ro-web').hidden = !web;
    if (web) {
      var perm = Notification.permission;
      var on = d.rem.web && perm === 'granted';
      $('ro-web-msg').textContent = perm === 'denied' ? "Notifications are blocked for this site. Allow them in your browser's site settings, then try again."
        : on ? 'On: you get a notification ' + K.leadLabel(d.rem.lead) + ' before each shift while SocialCareKit is open.' : 'Get a pop-up notification before each shift.';
      $('ro-web-btn').textContent = on ? 'Turn off browser notifications' : 'Turn on browser notifications';
      $('ro-web-btn').className = 'btn btn-sm ' + (on ? 'btn-outline' : 'btn-primary');
      $('ro-web-btn').disabled = perm === 'denied';
    }
  }
  $('ro-web-btn').addEventListener('click', function () {
    if (d.rem.web && Notification.permission === 'granted') { d.rem.web = false; persist(true); return; }
    var btn = this; btn.disabled = true;
    var done = function (p) { btn.disabled = false; d.rem.web = p === 'granted'; persist(true); };
    try { var r = Notification.requestPermission(done); if (r && r.then) r.then(done); } catch (e) { done('denied'); }
  });
  $('ro-app-btn').addEventListener('click', function () {
    var btn = this;
    if (d.rem.app) { d.rem.app = false; persist(true); return; }
    btn.disabled = true;
    window.SCKReminders.permission().then(function (ok) {
      btn.disabled = false;
      if (!ok) { $('ro-app-msg').textContent = "Notifications are turned off for SocialCareKit. Turn them on in your phone's Settings, then try again."; return; }
      d.rem.app = true; persist(true);
    });
  });

  // ---- Calendar file, print, CSV, backup -----------------------------------------
  function icsStamp(dt) { return dt.getFullYear() + pad(dt.getMonth() + 1) + pad(dt.getDate()) + 'T' + pad(dt.getHours()) + pad(dt.getMinutes()) + '00'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function icsText(s) { return String(s).replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\r?\n/g, '\\n'); }
  function ics(list) {
    var now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SocialCareKit//Shift rota//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:My shifts'];
    list.forEach(function (s) {
      var t = K.times(s);
      lines.push('BEGIN:VEVENT', 'UID:shift-' + s.id + '@socialcarekit.com', 'DTSTAMP:' + now, 'DTSTART:' + icsStamp(t.start), 'DTEND:' + icsStamp(t.end),
        'SUMMARY:' + icsText(s.name + ' shift'), 'DESCRIPTION:' + icsText((s.note ? s.note + '\n' : '') + 'From your SocialCareKit rota.'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(s.name + ' shift at ' + s.start), 'TRIGGER:-PT' + d.rem.lead + 'M', 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  $('ro-ics').addEventListener('click', function () {
    var list = K.upcoming(d);
    if (!list.length) { window.alert('There are no upcoming shifts to add yet.'); return; }
    R.download('my-shifts-' + K.today() + '.ics', ics(list), 'text/calendar');
  });
  $('ro-ics-month').addEventListener('click', function () {
    var list = inMonth(month);
    if (!list.length) { window.alert('There are no shifts in ' + monthName(month) + ' yet.'); return; }
    R.download('my-shifts-' + month + '.ics', ics(list), 'text/calendar');
  });
  $('ro-print').addEventListener('click', function () {
    var list = inMonth(month);
    R.printHtml('<h1>My rota: ' + R.esc(monthName(month)) + '</h1><div class="print-meta"><span><strong>Name:</strong> ______________________</span><span><strong>Paid hours:</strong> ' + hrs(list.reduce(function (n, s) { return n + K.hours(s); }, 0)) + '</span></div>'
      + '<table><thead><tr><th>Date</th><th>Shift</th><th>Start</th><th>End</th><th>Unpaid break</th><th>Paid hours</th><th>Note</th></tr></thead><tbody>'
      + list.map(function (s) { return '<tr><td>' + weekday(s.date) + ' ' + R.ukDate(s.date) + '</td><td>' + R.esc(s.name) + '</td><td>' + s.start + '</td><td>' + s.end + '</td><td>' + (s.brk ? s.brk + ' min' : '') + '</td><td>' + hrs(K.hours(s)) + '</td><td>' + R.esc(s.note) + '</td></tr>'; }).join('')
      + '</tbody></table>');
  });
  $('ro-csv').addEventListener('click', function () {
    var rows = [['Date', 'Day', 'Shift', 'Start', 'End', 'Unpaid break (mins)', 'Paid hours', 'Note']];
    inMonth(month).forEach(function (s) { rows.push([s.date, weekday(s.date), s.name, s.start, s.end, s.brk, hrs(K.hours(s)), s.note]); });
    R.download('my-rota-' + month + '.csv', R.csv(rows), 'text/csv');
  });
  $('ro-clear-month').addEventListener('click', function () {
    var n = inMonth(month).length;
    if (!n || !window.confirm('Remove all ' + n + ' shift' + (n === 1 ? '' : 's') + ' in ' + monthName(month) + '? Automatic monthly shifts will not put them back.')) return;
    d.shifts = d.shifts.filter(function (s) { return K.monthOf(s.date) !== month; });
    persist(true);
  });
  $('ro-backup').addEventListener('click', function () { R.backup('sck-rota', [d], 'my-rota-backup'); });
  $('ro-restore').addEventListener('change', function () {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    R.readBackup(f, 'sck-rota', function (items) {
      var next = K.clean(items[0]);
      if (window.confirm('Replace your rota with the backup (' + next.shifts.length + ' shift' + (next.shifts.length === 1 ? '' : 's') + ', ' + next.patterns.length + ' pattern' + (next.patterns.length === 1 ? '' : 's') + ')?')) { d = next; resetForm(); resetPattern(); persist(); }
    });
  });
  $('ro-clear').addEventListener('click', function () {
    if (!window.confirm('Delete your whole rota, patterns and shift types from this device? Download a backup first if you might need it.')) return;
    d = K.clean({ rem: d.rem }); persist(true); resetForm(); resetPattern();
  });

  function render() { renderNext(); renderCalendar(); renderTotals(); renderRows(); renderPatterns(); renderTypes(); renderReminders(); }
  window.addEventListener('storage', function (e) { if (e.key === K.KEY) { d = K.load(); render(); } });
  // Coming back to the tab: the next shift and the month may have moved on.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { d = K.load(); if (K.autoFill(d)) K.save(d); render(); } });

  if (K.autoFill(d)) K.save(d);
  resetForm();
  resetPattern();
  render();
  // ?month=2027-01 opens that month (used by My Kit).
  var q = /[?&]month=(\d{4}-\d{2})/.exec(location.search);
  if (q) { month = q[1]; render(); }
});
