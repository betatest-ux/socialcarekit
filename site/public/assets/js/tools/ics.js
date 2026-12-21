// Calendar files (.ics) with one or more all-day events and reminders, made on the device.
// Used by the training matrix and the manager trackers. Nothing is sent anywhere.
window.SCK_ICS = (function () {
  'use strict';
  function clean(s) { return String(s || '').replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\r?\n/g, '\\n'); }
  function compact(iso) { return iso.replace(/-/g, ''); }
  function nextDay(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1)).toISOString().slice(0, 10); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  /** events: [{ title, date: 'YYYY-MM-DD', remindDays, description }] */
  function calendar(name, events) {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SocialCareKit//' + clean(name) + '//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + clean(name)];
    events.forEach(function (e) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) return;
      lines.push('BEGIN:VEVENT', 'UID:' + uid() + '@socialcarekit.com', 'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + compact(e.date), 'DTEND;VALUE=DATE:' + compact(nextDay(e.date)),
        'SUMMARY:' + clean(e.title), 'DESCRIPTION:' + clean(e.description));
      if (e.remindDays != null) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(e.title), 'TRIGGER:-P' + Math.max(0, e.remindDays | 0) + 'D', 'END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  function download(filename, text) {
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  return { calendar: calendar, download: download };
})();
