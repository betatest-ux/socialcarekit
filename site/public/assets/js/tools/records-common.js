// Shared helpers for the personal records tools (My Training Record, CPD Log).
// Data is the person's own, kept in localStorage on this device only, with a
// backup file they can download and restore. Nothing is sent to our servers.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ukDate(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + p[0] : ''; }
  function addMonths(iso, months) {
    var p = iso.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1 + months, +p[2]));
    // 31 Jan + 1 month → end of February, not 3 March
    if (d.getUTCDate() !== +p[2]) d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function download(name, text, type) {
    var blob = new Blob([text], { type: type || 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function csv(rows) {
    return rows.map(function (r) {
      return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) || /^[=+\-@]/.test(c) ? '"' + c.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : c; }).join(',');
    }).join('\r\n');
  }
  /** Reads a backup file chosen by the person. Calls done(data) or shows an error. */
  function readBackup(file, kind, done) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(r.result);
        if (!data || data.kind !== kind || !Array.isArray(data.items)) throw new Error('wrong file');
        done(data.items);
      } catch (e) { window.alert("That file isn't a backup from this tool."); }
    };
    r.readAsText(file);
  }
  function backup(kind, items, name) {
    download(name + '-' + today() + '.json', JSON.stringify({ kind: kind, version: 1, saved: new Date().toISOString(), items: items }, null, 2), 'application/json');
  }
  /** An all-day calendar event (.ics) reminding the person before a date. */
  function ics(title, dateIso, remindDays, description) {
    var d = dateIso.replace(/-/g, '');
    var next = addMonths(dateIso, 0); var nd = new Date(Date.parse(next) + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var clean = function (s) { return String(s).replace(/[\;,]/g, function (c) { return '\\' + c; }).replace(/\r?\n/g, '\\n'); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SocialCareKit//Training reminder//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + id() + '@socialcarekit.com', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + nd,
      'SUMMARY:' + clean(title), 'DESCRIPTION:' + clean(description || ''),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(title), 'TRIGGER:-P' + remindDays + 'D', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function printHtml(html) {
    var area = document.getElementById('chart-print');
    if (!area) { area = document.createElement('div'); area.id = 'chart-print'; document.querySelector('main').appendChild(area); }
    area.innerHTML = html + '<p class="print-foot">Printed from socialcarekit.com on ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    document.body.classList.add('chart-printing');
    window.print();
  }
  window.addEventListener('afterprint', function () { document.body.classList.remove('chart-printing'); });

  window.SCKRecords = { esc: esc, load: load, save: save, today: today, ukDate: ukDate, addMonths: addMonths, daysBetween: daysBetween, id: id,
    download: download, csv: csv, readBackup: readBackup, backup: backup, ics: ics, printHtml: printHtml };
})();
