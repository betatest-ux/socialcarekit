// My Training Record: the person's own training, kept on this device only.
(function () {
  'use strict';
  var R = window.SCKRecords;
  if (!R || !document.getElementById('tr-form')) return;
  var KEY = 'sck_my_training_v1';
  var $ = function (id) { return document.getElementById(id); };
  var items = R.load(KEY, []);
  if (!Array.isArray(items)) items = [];
  var editing = null;
  var typical = {};
  (window.SCK_COURSES || []).forEach(function (c) { typical[c[0].toLowerCase()] = c[1]; });
  $('tr-done').value = R.today();

  function due(it) { return it.every ? R.addMonths(it.done, it.every) : ''; }
  function status(it) {
    var d = due(it);
    if (!d) return { key: 'ok', label: 'Complete', days: Infinity };
    var left = R.daysBetween(R.today(), d);
    if (left < 0) return { key: 'expired', label: 'Out of date', days: left };
    if (left <= 60) return { key: 'soon', label: 'Due in ' + left + ' day' + (left === 1 ? '' : 's'), days: left };
    return { key: 'ok', label: 'Up to date', days: left };
  }
  function sorted() { return items.slice().sort(function (a, b) { return status(a).days - status(b).days || a.course.localeCompare(b.course); }); }
  function persist() {
    if (!R.save(KEY, items)) window.alert("Your browser didn't let us save. Download a backup so you don't lose your record.");
    render();
    if (window.SCKReminders) window.SCKReminders.sync(); // phone reminders, in the app only
  }

  function render() {
    var list = sorted();
    var expired = list.filter(function (it) { return status(it).key === 'expired'; }).length;
    var soon = list.filter(function (it) { return status(it).key === 'soon'; }).length;
    $('tr-summary').innerHTML = !list.length ? '<p class="notice">Add your first course below. Pick from the list or type your own.</p>'
      : '<div class="chart-totals"><div class="chart-total"><span>Courses</span><strong>' + list.length + '</strong></div>'
        + '<div class="chart-total"><span>Out of date</span><strong>' + expired + '</strong></div>'
        + '<div class="chart-total"><span>Due in the next 60 days</span><strong>' + soon + '</strong></div></div>'
        + (expired ? '<p class="notice notice-danger">' + expired + ' course' + (expired === 1 ? ' is' : 's are') + ' out of date. Ask your manager to book a refresher.</p>' : '');
    $('tr-rows').innerHTML = list.map(function (it) {
      var s = status(it), d = due(it);
      return '<tr class="' + (s.key === 'expired' ? 'is-overdue' : s.key === 'soon' ? 'is-due' : '') + '"><td>' + R.esc(it.course) + (it.provider ? '<br><small>' + R.esc(it.provider) + '</small>' : '') + '</td><td>'
        + R.ukDate(it.done) + '</td><td>' + (d ? R.ukDate(d) : 'One-off') + '</td><td>' + s.label + '</td><td>'
        + (d && s.key !== 'expired' ? '<button type="button" class="btn btn-ghost btn-sm" data-ics="' + it.id + '">Remind me</button>' : '')
        + '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + it.id + '">Edit</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-del="' + it.id + '">Remove</button></td></tr>';
    }).join('') || '<tr><td colspan="5" class="chart-empty">No training added yet.</td></tr>';
  }
  function find(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return i; return -1; }
  function reset() {
    editing = null;
    $('tr-form').reset(); $('tr-done').value = R.today();
    $('tr-save').textContent = 'Add'; $('tr-cancel').hidden = true; $('tr-form-title').textContent = 'Add training';
  }

  $('tr-course').addEventListener('change', function () {
    var t = typical[$('tr-course').value.trim().toLowerCase()];
    if (t !== undefined) $('tr-every').value = String(t);
  });
  $('tr-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var course = $('tr-course').value.trim(), done = $('tr-done').value;
    if (!course) { $('tr-course').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(done)) { $('tr-done').focus(); return; }
    var it = { id: editing || R.id(), course: course.slice(0, 100), done: done, every: +$('tr-every').value, provider: $('tr-provider').value.trim().slice(0, 80), hours: parseFloat($('tr-hours').value) || 0 };
    var i = editing ? find(editing) : -1;
    if (i >= 0) items[i] = it; else items.push(it);
    reset(); persist();
    $('tr-course').focus();
  });
  $('tr-cancel').addEventListener('click', reset);
  $('tr-rows').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i;
    if (b.hasAttribute('data-del')) {
      i = find(b.getAttribute('data-del'));
      if (i >= 0 && window.confirm('Remove ' + items[i].course + ' from your record?')) { items.splice(i, 1); persist(); }
    } else if (b.hasAttribute('data-edit')) {
      i = find(b.getAttribute('data-edit')); if (i < 0) return;
      var it = items[i]; editing = it.id;
      $('tr-course').value = it.course; $('tr-done').value = it.done; $('tr-every').value = String(it.every);
      $('tr-provider').value = it.provider || ''; $('tr-hours').value = it.hours || '';
      $('tr-save').textContent = 'Save changes'; $('tr-cancel').hidden = false; $('tr-form-title').textContent = 'Edit training';
      $('tr-course').focus();
    } else if (b.hasAttribute('data-ics')) {
      i = find(b.getAttribute('data-ics')); if (i < 0) return;
      var d = due(items[i]);
      R.download('reminder-' + items[i].course.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.ics',
        R.ics('Training due: ' + items[i].course, d, Math.min(30, Math.max(0, status(items[i]).days)), 'Your ' + items[i].course + ' training is due. Ask your manager to book a refresher. (From your SocialCareKit training record.)'), 'text/calendar');
    }
  });

  $('tr-print').addEventListener('click', function () {
    R.printHtml('<h1>Training record</h1><div class="print-meta"><span><strong>Name:</strong> ______________________</span><span><strong>Date:</strong> ' + R.ukDate(R.today()) + '</span></div>'
      + '<table><thead><tr><th>Course</th><th>Provider</th><th>Completed</th><th>Due</th><th>Status</th></tr></thead><tbody>'
      + sorted().map(function (it) { var d = due(it); return '<tr><td>' + R.esc(it.course) + '</td><td>' + R.esc(it.provider) + '</td><td>' + R.ukDate(it.done) + '</td><td>' + (d ? R.ukDate(d) : 'One-off') + '</td><td>' + status(it).label + '</td></tr>'; }).join('')
      + '</tbody></table><p>Signed (manager): ______________________ &nbsp; Date: __________</p>');
  });
  $('tr-csv').addEventListener('click', function () {
    var rows = [['Course', 'Provider', 'Completed', 'Refresh (months)', 'Due', 'Status', 'Hours']];
    sorted().forEach(function (it) { rows.push([it.course, it.provider, it.done, it.every || 'one-off', due(it), status(it).label, it.hours || '']); });
    R.download('my-training-' + R.today() + '.csv', R.csv(rows), 'text/csv');
  });
  $('tr-backup').addEventListener('click', function () { R.backup('sck-training', items, 'my-training-backup'); });
  $('tr-restore').addEventListener('change', function () {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    R.readBackup(f, 'sck-training', function (list) {
      var clean = list.filter(function (x) { return x && typeof x.course === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.done); }).map(function (x) {
        return { id: String(x.id || R.id()), course: x.course.slice(0, 100), done: x.done, every: +x.every || 0, provider: String(x.provider || '').slice(0, 80), hours: +x.hours || 0 };
      });
      if (window.confirm('Replace your current record with ' + clean.length + ' course' + (clean.length === 1 ? '' : 's') + ' from the backup?')) { items = clean; persist(); }
    });
  });
  $('tr-clear').addEventListener('click', function () {
    if (items.length && window.confirm('Delete your whole training record from this device? Download a backup first if you might need it.')) { items = []; persist(); }
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { items = R.load(KEY, []); render(); } });
  render();
})();
