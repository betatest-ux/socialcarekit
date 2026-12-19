// On-device record tracker used by the manager trackers (supervision, DBS and right to work, Reg 44/45).
// Each page sets window.SCK_TRACKER (fields, due-date rules, storage key). Records are kept in this
// browser's localStorage only; CSV and calendar files are made on the device. Nothing is sent anywhere.
(function () {
  'use strict';
  var C = window.SCK_TRACKER;
  var root = document.getElementById('tr-app');
  if (!C || !root) return;
  var DAY = 86400000;
  var form = document.getElementById('tr-form');
  var table = document.getElementById('tr-table');
  var summary = document.getElementById('tr-summary');
  var editing = -1;
  var rows = load();

  function load() { try { var d = JSON.parse(localStorage.getItem(C.key)); return Array.isArray(d) ? d : []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(C.key, JSON.stringify(rows)); } catch (e) { /* storage full or blocked */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function parse(iso) { var p = String(iso || '').split('-'); return p.length === 3 && p[0].length === 4 ? Date.UTC(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function nice(isoDate) { var t = parse(isoDate); return isNaN(t) ? '' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  function today() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  function addMonths(t, m) {
    var d = new Date(t), day = d.getUTCDate();
    var r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m, 1));
    var last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
    r.setUTCDate(Math.min(day, last));
    return r.getTime();
  }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function label(f, v) {
    if (f.type !== 'select') return v;
    for (var i = 0; i < f.options.length; i++) if (f.options[i][0] === v) return f.options[i][1];
    return v;
  }
  function field(id) { for (var i = 0; i < C.fields.length; i++) if (C.fields[i].id === id) return C.fields[i]; return null; }

  /** The due dates of one record: [{ label, date (ISO or ''), status: red|amber|green|done|none }]. */
  function dues(r) {
    var now = today(), soon = (C.soonDays || 30) * DAY;
    return C.dues.map(function (d) {
      if (d.when && d.when.in.indexOf(r[d.when.field]) < 0) return null;
      if (d.unless && d.unless.in.indexOf(r[d.unless.field]) >= 0) return { label: d.label, date: '', status: 'none' };
      var base = parse(r[d.from]);
      if (d.latestOnly && !isNaN(base) && rows.some(function (o) { return o !== r && o[d.when.field] === r[d.when.field] && parse(o[d.from]) > base; })) {
        return { label: d.label, date: '', status: 'done', superseded: true };
      }
      if (isNaN(base)) return { label: d.label, date: '', status: d.missing === false ? 'none' : 'red', missing: true };
      var t = base;
      var months = typeof d.months === 'string' ? num(r[d.months]) : d.months || 0;
      if (months) t = addMonths(t, months);
      if (d.days) t += d.days * DAY;
      var date = iso(t);
      if (d.doneIf && d.doneIf.in.indexOf(r[d.doneIf.field]) >= 0) return { label: d.label, date: date, status: 'done' };
      if (d.doneBy && !isNaN(parse(r[d.doneBy]))) return { label: d.label, date: date, status: 'done' };
      var status = t < now ? 'red' : t - now <= soon ? 'amber' : 'green';
      return { label: d.label, date: date, status: status };
    }).filter(Boolean);
  }
  var WORDS = { red: 'Overdue', amber: 'Due soon', green: 'In date', done: 'Done', none: 'Not needed' };

  function render() {
    var counts = { red: 0, amber: 0, green: 0 };
    var list = rows.map(function (r, i) { return { r: r, i: i, d: dues(r) }; });
    list.forEach(function (x) {
      var first = x.d.filter(function (d) { return d.date && d.status !== 'done' && d.status !== 'none'; }).map(function (d) { return d.date; }).sort()[0];
      x.sort = first || '9999';
      x.d.forEach(function (d) { if (counts[d.status] != null) counts[d.status]++; });
    });
    list.sort(function (a, b) { return a.sort.localeCompare(b.sort); });
    if (!list.length) {
      table.innerHTML = '<tbody><tr><td>' + esc(C.empty || 'Nothing added yet.') + '</td></tr></tbody>';
    } else {
      var html = '<thead><tr>' + C.columns.map(function (c) { return '<th scope="col">' + esc(field(c).label) + '</th>'; }).join('')
        + '<th scope="col">Due</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead><tbody>';
      list.forEach(function (x) {
        html += '<tr>' + C.columns.map(function (c, n) {
          var f = field(c), v = x.r[c] || '';
          var shown = f.type === 'date' ? nice(v) : label(f, v);
          return n === 0 ? '<th scope="row">' + esc(shown) + '</th>' : '<td>' + esc(shown) + '</td>';
        }).join('');
        html += '<td>' + x.d.map(function (d) {
          return '<div class="tr-due"><span class="rag rag-' + (d.status === 'done' || d.status === 'none' ? 'grey' : d.status) + '">' + WORDS[d.status] + '</span> '
            + esc(d.label) + (d.date ? ': ' + esc(nice(d.date)) : d.missing ? ': no date yet' : d.superseded ? ': see the later entry' : '') + '</div>';
        }).join('') + '</td>';
        html += '<td class="tr-row-actions"><button type="button" class="btn btn-outline btn-sm" data-edit="' + x.i + '">Edit</button> '
          + '<button type="button" class="btn btn-danger btn-sm" data-del="' + x.i + '" aria-label="Delete ' + esc(x.r[C.columns[0]]) + '">×</button></td></tr>';
      });
      table.innerHTML = html + '</tbody>';
    }
    summary.textContent = rows.length + ' ' + (rows.length === 1 ? C.noun[0] : C.noun[1]) + ': '
      + counts.red + ' overdue or missing, ' + counts.amber + ' due in the next ' + (C.soonDays || 30) + ' days, ' + counts.green + ' in date.';
  }

  function fillForm(r) {
    C.fields.forEach(function (f) {
      var el = document.getElementById('tr-' + f.id);
      el.value = r ? (r[f.id] || '') : (f.default != null ? f.default : f.type === 'select' ? f.options[0][0] : '');
    });
    toggle();
  }
  function toggle() {
    C.fields.forEach(function (f) {
      if (!f.showIf) return;
      var v = document.getElementById('tr-' + f.showIf.field).value;
      document.getElementById('tr-row-' + f.id).hidden = f.showIf.in.indexOf(v) < 0;
    });
  }
  form.addEventListener('change', toggle);
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var r = {}, missing = [];
    C.fields.forEach(function (f) {
      var el = document.getElementById('tr-' + f.id);
      var hidden = document.getElementById('tr-row-' + f.id).hidden;
      r[f.id] = hidden ? '' : el.value.trim();
      if (f.required && !r[f.id] && !hidden) missing.push(f.label);
    });
    var status = document.getElementById('tr-form-status');
    if (missing.length) { status.textContent = 'Please fill in: ' + missing.join(', ') + '.'; return; }
    if (editing >= 0) rows[editing] = r; else rows.push(r);
    status.textContent = editing >= 0 ? 'Changes saved on this device.' : 'Added and saved on this device.';
    editing = -1;
    document.getElementById('tr-submit').textContent = C.addLabel || 'Add';
    document.getElementById('tr-cancel').hidden = true;
    save(); render(); fillForm(null);
  });
  document.getElementById('tr-cancel').addEventListener('click', function () {
    editing = -1; fillForm(null);
    document.getElementById('tr-submit').textContent = C.addLabel || 'Add';
    this.hidden = true;
  });
  table.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-edit')) {
      editing = +b.getAttribute('data-edit');
      fillForm(rows[editing]);
      document.getElementById('tr-submit').textContent = 'Save changes';
      document.getElementById('tr-cancel').hidden = false;
      form.scrollIntoView({ block: 'start' });
      document.getElementById('tr-' + C.fields[0].id).focus();
    } else if (b.hasAttribute('data-del')) {
      var i = +b.getAttribute('data-del');
      if (!confirm('Delete "' + (rows[i][C.columns[0]] || 'this record') + '"?')) return;
      rows.splice(i, 1); save(); render();
    }
  });

  // ---- CSV ---------------------------------------------------------------------------------------
  function csvCell(v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function parseCsv(text) {
    var out = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); out.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); out.push(row); }
    return out.filter(function (r) { return r.some(function (c) { return c !== ''; }); });
  }
  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  document.getElementById('tr-export').addEventListener('click', function () {
    var head = C.fields.map(function (f) { return f.id; });
    var lines = [head.join(',')].concat(rows.map(function (r) { return head.map(function (h) { return csvCell(r[h]); }).join(','); }));
    download(C.file + '.csv', '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  });
  document.getElementById('tr-import').addEventListener('change', function () {
    var file = this.files[0], input = this;
    if (!file) return;
    file.text().then(function (text) {
      var data = parseCsv(text.replace(/^\ufeff/, ''));
      var head = (data.shift() || []).map(function (h) { return h.trim(); });
      var ids = C.fields.map(function (f) { return f.id; });
      if (!head.some(function (h) { return ids.indexOf(h) >= 0; })) { alert('This file doesn\u2019t look like an export from this tracker.'); return; }
      var added = data.map(function (cells) {
        var r = {};
        head.forEach(function (h, i) { if (ids.indexOf(h) >= 0) r[h] = String(cells[i] || '').replace(/^'(?=[=+\-@])/, ''); });
        return r;
      });
      if (!confirm('Add ' + added.length + ' record(s) from this file to the ' + rows.length + ' already here?')) return;
      rows = rows.concat(added); save(); render();
    }).finally(function () { input.value = ''; });
  });
  document.getElementById('tr-ics').addEventListener('click', function () {
    var events = [];
    rows.forEach(function (r) {
      dues(r).forEach(function (d) {
        if (!d.date || d.status === 'done' || d.status === 'none') return;
        events.push({ title: d.label + ': ' + (r[C.columns[0]] || ''), date: d.date, remindDays: C.soonDays || 30, description: C.name + ', SocialCareKit' });
      });
    });
    var status = document.getElementById('tr-form-status');
    if (!events.length) { status.textContent = 'There are no upcoming dates to add.'; return; }
    window.SCK_ICS.download(C.file + '.ics', window.SCK_ICS.calendar(C.name, events));
    status.textContent = events.length + ' date(s) added to a calendar file.';
  });
  document.getElementById('tr-reset').addEventListener('click', function () {
    if (!rows.length || !confirm('Delete every record in this tracker from this device? Export a CSV first if you want a copy.')) return;
    rows = []; save(); render();
  });

  fillForm(null);
  render();
  window.SCK_Tracker = { dues: dues, addMonths: function (isoDate, m) { return iso(addMonths(parse(isoDate), m)); } };
})();
