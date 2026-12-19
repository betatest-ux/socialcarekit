// CPD Log: the person's own learning record, kept on this device only.
(function () {
  'use strict';
  var R = window.SCKRecords;
  if (!R || !document.getElementById('cp-form')) return;
  var KEY = 'sck_cpd_v1', PREFS = 'sck_cpd_prefs_v1';
  var $ = function (id) { return document.getElementById(id); };
  var items = R.load(KEY, []);
  if (!Array.isArray(items)) items = [];
  var prefs = R.load(PREFS, { nmc: false, period: '12' });
  var editing = null;
  $('cp-date').value = R.today();
  $('cp-nmc').checked = !!prefs.nmc;
  $('cp-period').value = prefs.period || '12';
  $('cp-reval').value = prefs.reval || '';
  $('cp-reval-row').hidden = !prefs.nmc;

  function inPeriod(it) {
    var p = $('cp-period').value;
    return p === 'all' || it.date >= R.addMonths(R.today(), -(+p));
  }
  function reflective(it) { return (it.learned || '').trim().length >= 40 && (it.change || '').trim().length >= 40; }
  function sum(list, fn) { return list.reduce(function (n, it) { return n + (fn(it) ? +it.hours || 0 : 0); }, 0); }
  function h(n) { return (Math.round(n * 100) / 100).toString(); }
  function persist() {
    if (!R.save(KEY, items)) window.alert("Your browser didn't let us save. Download a backup so you don't lose your log.");
    R.save(PREFS, { nmc: $('cp-nmc').checked, period: $('cp-period').value, reval: $('cp-reval').value || '' });
    $('cp-reval-row').hidden = !$('cp-nmc').checked;
    render();
  }
  function find(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return i; return -1; }

  function render() {
    var list = items.filter(inPeriod).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var total = sum(list, function () { return true; });
    var html = '<div class="chart-totals"><div class="chart-total"><span>CPD hours</span><strong>' + h(total) + '</strong></div>'
      + '<div class="chart-total"><span>Entries</span><strong>' + list.length + '</strong></div>'
      + '<div class="chart-total"><span>With a written reflection</span><strong>' + list.filter(reflective).length + '</strong></div></div>';
    if ($('cp-nmc').checked) {
      var three = items.filter(function (it) { return it.date >= R.addMonths(R.today(), -36); });
      var all = sum(three, function () { return true; }), part = sum(three, function (it) { return it.part; }), refl = three.filter(reflective).length;
      var bar = function (label, have, need, unit) {
        var pct = Math.min(100, Math.round(have / need * 100));
        return '<div class="chart-total"><span>' + label + '</span><strong>' + h(have) + ' / ' + need + unit + '</strong><span>' + (have >= need ? '✓ done' : h(need - have) + unit + ' to go') + '</span>'
          + '<div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + label + '"><div style="width:' + pct + '%"></div></div></div>';
      };
      html += '<h3 style="margin:.5rem 0 0">NMC revalidation: last 3 years</h3><div class="chart-totals">' + bar('CPD hours', all, 35, ' h') + bar('Participatory hours', part, 20, ' h') + bar('Reflective accounts', refl, 5, '') + '</div>'
        + '<p class="form-hint">An entry counts as a reflective account here when both reflection boxes have a few sentences. The NMC has its own reflective accounts form: use these entries to fill it in.</p>';
    }
    $('cp-summary').innerHTML = html;
    $('cp-list').innerHTML = list.length ? list.map(function (it) {
      return '<article class="cpd-entry"><header><strong>' + R.esc(it.title) + '</strong><span>' + R.ukDate(it.date) + ' · ' + h(+it.hours || 0) + ' h · ' + R.esc(it.type) + (it.part ? ' · with others' : '') + '</span></header>'
        + (it.learned ? '<p><em>What I learned:</em> ' + R.esc(it.learned) + '</p>' : '')
        + (it.change ? '<p><em>Impact on my practice:</em> ' + R.esc(it.change) + '</p>' : '')
        + (it.standard ? '<p><em>Links to:</em> ' + R.esc(it.standard) + '</p>' : '')
        + '<p><button type="button" class="btn btn-ghost btn-sm" data-edit="' + it.id + '">Edit</button><button type="button" class="btn btn-ghost btn-sm" data-del="' + it.id + '">Remove</button></p></article>';
    }).join('') : '<p class="chart-empty">' + (items.length ? 'Nothing in this period. Choose "Everything" to see all your entries.' : 'Your log is empty. Add your first piece of learning above: supervision, a course, or something you read all count.') + '</p>';
  }
  function reset() {
    editing = null; $('cp-form').reset(); $('cp-date').value = R.today();
    $('cp-save').textContent = 'Add to my log'; $('cp-cancel').hidden = true; $('cp-form-title').textContent = 'Add learning';
  }

  $('cp-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var title = $('cp-title').value.trim(), date = $('cp-date').value, hours = parseFloat($('cp-hours').value);
    if (!title) { $('cp-title').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $('cp-date').focus(); return; }
    if (!isFinite(hours) || hours < 0) { $('cp-hours').focus(); return; }
    var it = { id: editing || R.id(), title: title.slice(0, 120), date: date, hours: hours, type: $('cp-type').value, provider: $('cp-provider').value.trim().slice(0, 80),
      part: $('cp-part').checked, learned: $('cp-learned').value.trim().slice(0, 2000), change: $('cp-change').value.trim().slice(0, 2000),
      standard: $('cp-standard').value.trim().slice(0, 120), evidence: $('cp-evidence').value.trim().slice(0, 120) };
    var i = editing ? find(editing) : -1;
    if (i >= 0) items[i] = it; else items.push(it);
    reset(); persist();
  });
  $('cp-type').addEventListener('change', function () {
    if (/Supervision|Shadowing|Course|Team|Conference/.test($('cp-type').value)) $('cp-part').checked = true;
    else if (/E-learning|Reading/.test($('cp-type').value)) $('cp-part').checked = false;
  });
  $('cp-cancel').addEventListener('click', reset);
  $('cp-period').addEventListener('change', persist);
  $('cp-nmc').addEventListener('change', persist);
  $('cp-reval').addEventListener('change', persist);
  $('cp-reval-ics').addEventListener('click', function () {
    var d = $('cp-reval').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { window.alert('Enter your revalidation date first.'); $('cp-reval').focus(); return; }
    R.download('nmc-revalidation-' + d + '.ics', R.ics('NMC revalidation due', d, 60, 'Your NMC revalidation is due. Check your CPD hours, reflective accounts and confirmer. (From your SocialCareKit CPD log.)'), 'text/calendar');
  });
  $('cp-list').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var i;
    if (b.hasAttribute('data-del')) {
      i = find(b.getAttribute('data-del'));
      if (i >= 0 && window.confirm('Remove "' + items[i].title + '" from your log?')) { items.splice(i, 1); persist(); }
    } else if (b.hasAttribute('data-edit')) {
      i = find(b.getAttribute('data-edit')); if (i < 0) return;
      var it = items[i]; editing = it.id;
      ['title', 'date', 'hours', 'type', 'provider', 'learned', 'change', 'standard', 'evidence'].forEach(function (k) { $('cp-' + k).value = it[k] == null ? '' : it[k]; });
      $('cp-part').checked = !!it.part;
      $('cp-save').textContent = 'Save changes'; $('cp-cancel').hidden = false; $('cp-form-title').textContent = 'Edit learning';
      $('cp-add').open = true; $('cp-title').focus();
    }
  });

  $('cp-print').addEventListener('click', function () {
    var list = items.filter(inPeriod).sort(function (a, b) { return a.date.localeCompare(b.date); });
    var period = $('cp-period').selectedOptions[0].textContent.toLowerCase();
    R.printHtml('<h1>CPD portfolio</h1><div class="print-meta"><span><strong>Name:</strong> ______________________</span><span><strong>Period:</strong> ' + period + '</span><span><strong>Total:</strong> '
      + h(sum(list, function () { return true; })) + ' hours, ' + list.length + ' entries</span></div>'
      + '<table><thead><tr><th>Date</th><th>Learning</th><th>Type</th><th>Hours</th></tr></thead><tbody>'
      + list.map(function (it) { return '<tr><td>' + R.ukDate(it.date) + '</td><td>' + R.esc(it.title) + '</td><td>' + R.esc(it.type) + (it.part ? ' (with others)' : '') + '</td><td>' + h(+it.hours || 0) + '</td></tr>'; }).join('')
      + '</tbody></table>'
      + list.filter(function (it) { return it.learned || it.change; }).map(function (it) {
        return '<div class="cpd-print-entry"><h2>' + R.esc(it.title) + ' (' + R.ukDate(it.date) + ')</h2>'
          + (it.learned ? '<p><strong>What I learned:</strong> ' + R.esc(it.learned) + '</p>' : '')
          + (it.change ? '<p><strong>Impact on my practice:</strong> ' + R.esc(it.change) + '</p>' : '')
          + (it.standard ? '<p><strong>Links to:</strong> ' + R.esc(it.standard) + '</p>' : '')
          + (it.evidence ? '<p><strong>Evidence:</strong> ' + R.esc(it.evidence) + '</p>' : '') + '</div>';
      }).join('') + '<p>Discussed in supervision with: ______________________ &nbsp; Date: __________</p>');
  });
  $('cp-csv').addEventListener('click', function () {
    var rows = [['Date', 'Learning', 'Type', 'Hours', 'With others', 'Provider', 'What I learned', 'Impact on my practice', 'Links to', 'Evidence']];
    items.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (it) {
      rows.push([it.date, it.title, it.type, it.hours, it.part ? 'yes' : 'no', it.provider, it.learned, it.change, it.standard, it.evidence]);
    });
    R.download('cpd-log-' + R.today() + '.csv', R.csv(rows), 'text/csv');
  });
  $('cp-backup').addEventListener('click', function () { R.backup('sck-cpd', items, 'cpd-log-backup'); });
  $('cp-restore').addEventListener('change', function () {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    R.readBackup(f, 'sck-cpd', function (list) {
      var s = function (v, n) { return String(v == null ? '' : v).slice(0, n); };
      var clean = list.filter(function (x) { return x && typeof x.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date); }).map(function (x) {
        return { id: s(x.id, 30) || R.id(), title: s(x.title, 120), date: x.date, hours: +x.hours || 0, type: s(x.type, 60), provider: s(x.provider, 80), part: !!x.part,
          learned: s(x.learned, 2000), change: s(x.change, 2000), standard: s(x.standard, 120), evidence: s(x.evidence, 120) };
      });
      if (window.confirm('Replace your current log with ' + clean.length + ' entr' + (clean.length === 1 ? 'y' : 'ies') + ' from the backup?')) { items = clean; persist(); }
    });
  });
  $('cp-clear').addEventListener('click', function () {
    if (items.length && window.confirm('Delete your whole CPD log from this device? Download a backup first if you might need it.')) { items = []; persist(); }
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { items = R.load(KEY, []); render(); } });
  render();
})();
