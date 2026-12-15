// SocialCareKit shift rota: the data and the rules, shared by the Shift Rota tool
// (/tools/shift-rota/), My Kit and the app's phone reminders (app-bridge.js).
// Loaded on every page, so it also keeps the rota topped up each month and,
// in an ordinary browser, shows shift reminders while a SocialCareKit page is
// open. Everything stays in localStorage on this device. Nothing is sent to us.
(function () {
  'use strict';
  var KEY = 'sck_rota_v1';
  var SEEN = 'sck_rota_seen_v1';
  var URL_ = '/tools/shift-rota/';
  var LEADS = [30, 60, 120, 720, 1440];
  var COLOURS = ['teal', 'amber', 'blue', 'purple', 'green', 'red'];

  // Typical care shifts. The person changes the times to match their employer.
  var DEFAULT_TYPES = [
    { id: 'early', name: 'Early', code: 'E', start: '07:00', end: '15:00', brk: 30, colour: 'amber' },
    { id: 'late', name: 'Late', code: 'L', start: '14:00', end: '22:00', brk: 30, colour: 'blue' },
    { id: 'long', name: 'Long day', code: 'LD', start: '07:30', end: '20:00', brk: 60, colour: 'teal' },
    { id: 'night', name: 'Night', code: 'N', start: '20:00', end: '08:00', brk: 60, colour: 'purple' },
    { id: 'sleep', name: 'Sleep-in', code: 'S', start: '22:00', end: '07:00', brk: 0, colour: 'green' },
  ];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return isoOf(new Date()); }
  function addDays(iso, n) { var p = iso.split('-'); return isoOf(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
  function dayDiff(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 86400000); }
  function monthOf(iso) { return iso.slice(0, 7); }
  function addMonth(ym, n) { var p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function daysIn(ym) { var p = ym.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  function validDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function validTime(s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
  function mins(t) { return +t.slice(0, 2) * 60 + +t.slice(3); }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function str(v, max) { return String(v == null ? '' : v).slice(0, max); }

  function cleanType(t) {
    if (!t || !validTime(t.start) || !validTime(t.end)) return null;
    return { id: str(t.id || id(), 30), name: str(t.name || 'Shift', 40), code: str(t.code || String(t.name || 'S').charAt(0), 3),
      start: t.start, end: t.end, brk: Math.max(0, Math.min(240, Math.round(+t.brk || 0))), colour: COLOURS.indexOf(t.colour) !== -1 ? t.colour : 'teal' };
  }
  function cleanShift(s) {
    if (!s || !validDate(s.date) || !validTime(s.start) || !validTime(s.end)) return null;
    return { id: str(s.id || id(), 30), date: s.date, type: str(s.type, 30), name: str(s.name || 'Shift', 40), code: str(s.code, 3), start: s.start, end: s.end,
      brk: Math.max(0, Math.min(240, Math.round(+s.brk || 0))), colour: COLOURS.indexOf(s.colour) !== -1 ? s.colour : 'teal', note: str(s.note, 120),
      src: s.src === 'pattern' ? 'pattern' : 'manual' };
  }
  function cleanPattern(p) {
    if (!p || !validDate(p.start) || !Array.isArray(p.days) || !p.days.length) return null;
    return { id: str(p.id || id(), 30), name: str(p.name || 'My pattern', 60), start: p.start, days: p.days.slice(0, 56).map(function (d) { return str(d, 30); }) };
  }
  /** Reads and tidies the stored rota. Always returns a usable object. */
  function clean(raw) {
    var d = raw && typeof raw === 'object' ? raw : {};
    var types = (Array.isArray(d.types) ? d.types : DEFAULT_TYPES).map(cleanType).filter(Boolean);
    var rem = d.rem && typeof d.rem === 'object' ? d.rem : {};
    var patterns = (Array.isArray(d.patterns) ? d.patterns : []).map(cleanPattern).filter(Boolean);
    return {
      v: 1,
      types: types,
      patterns: patterns,
      auto: patterns.some(function (p) { return p.id === d.auto; }) ? d.auto : '',
      filled: /^\d{4}-\d{2}$/.test(d.filled || '') ? d.filled : '',
      shifts: (Array.isArray(d.shifts) ? d.shifts : []).map(cleanShift).filter(Boolean).sort(order),
      rem: { lead: LEADS.indexOf(+rem.lead) !== -1 ? +rem.lead : 60, web: rem.web === true, app: rem.app === true },
    };
  }
  function order(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : mins(a.start) - mins(b.start); }
  function load() { var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* none yet */ } return clean(raw); }
  function save(d) { d.shifts.sort(order); try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }

  function typeById(d, tid) { for (var i = 0; i < d.types.length; i++) if (d.types[i].id === tid) return d.types[i]; return null; }
  function patternById(d, pid) { for (var i = 0; i < d.patterns.length; i++) if (d.patterns[i].id === pid) return d.patterns[i]; return null; }

  /** The shift type a pattern puts on a date, or null for a day off. */
  function patternTypeOn(d, p, iso) {
    var n = p.days.length;
    var i = ((dayDiff(p.start, iso) % n) + n) % n;
    return p.days[i] ? typeById(d, p.days[i]) : null;
  }
  function shiftFromType(t, iso, src) {
    return { id: id(), date: iso, type: t.id, name: t.name, code: t.code, start: t.start, end: t.end, brk: t.brk, colour: t.colour, note: '', src: src || 'manual' };
  }

  /**
   * Puts a pattern's shifts on the days of a month (from `from` onwards, if given).
   * replace: first take away the pattern-made shifts in that range; shifts the
   * person added by hand are never touched, and a day that has one is left alone.
   * Returns the number of shifts added.
   */
  function fill(d, p, ym, from, replace) {
    var first = ym + '-01', last = ym + '-' + pad(daysIn(ym));
    if (from && from > first) first = from;
    if (first > last) return 0;
    if (replace) d.shifts = d.shifts.filter(function (s) { return !(s.src === 'pattern' && s.date >= first && s.date <= last); });
    var taken = {};
    d.shifts.forEach(function (s) { taken[s.date] = true; });
    var added = 0;
    for (var iso = first; iso <= last; iso = addDays(iso, 1)) {
      if (taken[iso]) continue;
      var t = patternTypeOn(d, p, iso);
      if (t) { d.shifts.push(shiftFromType(t, iso, 'pattern')); added++; }
    }
    return added;
  }

  /**
   * Automatic monthly shifts: keeps this month and next month filled from the
   * chosen pattern. Each month is filled once, so a shift the person removes
   * (a swap, a holiday) stays removed. Saves and returns true if anything changed.
   */
  function autoFill(d) {
    var own = !d;
    d = d || load();
    var p = d.auto ? patternById(d, d.auto) : null;
    if (!p) return false;
    var now = monthOf(today()), target = addMonth(now, 1), changed = false;
    var m = d.filled && d.filled >= now ? addMonth(d.filled, 1) : now;
    for (; m <= target; m = addMonth(m, 1)) {
      fill(d, p, m, m === now ? today() : '', false);
      d.filled = m; changed = true;
    }
    if (changed && own) save(d);
    return changed;
  }

  /** Start and end of a shift as Dates (a shift that ends before it starts runs past midnight). */
  function times(s) {
    var p = s.date.split('-');
    var start = new Date(+p[0], +p[1] - 1, +p[2], +s.start.slice(0, 2), +s.start.slice(3));
    var endDay = mins(s.end) <= mins(s.start) ? 1 : 0;
    var end = new Date(+p[0], +p[1] - 1, +p[2] + endDay, +s.end.slice(0, 2), +s.end.slice(3));
    return { start: start, end: end };
  }
  /** Paid hours: length less the unpaid break. */
  function hours(s) { var t = times(s); return Math.max(0, (t.end - t.start) / 3600000 - (s.brk || 0) / 60); }

  /** Shifts that have not ended yet, soonest first. */
  function upcoming(d, limit) {
    var now = Date.now();
    var out = (d || load()).shifts.filter(function (s) { return times(s).end.getTime() > now; });
    return limit ? out.slice(0, limit) : out;
  }

  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dayLabel(iso) {
    var p = iso.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
    var diff = dayDiff(today(), iso);
    var name = DAYS[dt.getDay()] + ' ' + +p[2] + ' ' + MONTHS[+p[1] - 1];
    return diff === 0 ? 'today (' + name + ')' : diff === 1 ? 'tomorrow (' + name + ')' : name;
  }
  function leadLabel(m) { return m === 30 ? '30 minutes' : m === 60 ? '1 hour' : m === 120 ? '2 hours' : m === 720 ? '12 hours' : '1 day'; }

  /** Reminders due for the upcoming shifts: one per shift, `lead` minutes before it starts. */
  function plan(d, max) {
    d = d || load();
    var now = Date.now(), lead = d.rem.lead * 60000, out = [];
    d.shifts.forEach(function (s) {
      var t = times(s), at = t.start.getTime() - lead;
      if (at <= now) return;
      out.push({ key: 'rota|' + s.id + '|' + s.date + '|' + s.start + '|' + d.rem.lead, at: at, start: t.start.getTime(),
        title: 'Shift reminder: ' + s.name, body: s.name + ' starts ' + dayLabel(s.date) + ' at ' + s.start + ', until ' + s.end + '.' + (s.note ? ' ' + s.note : ''),
        url: URL_ });
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return max ? out.slice(0, max) : out;
  }

  /** WTR prompts: under 11 hours' rest between shifts, and weeks over 48 hours. */
  function checks(d, ym) {
    var out = { shortRest: [], longWeeks: [] };
    var list = d.shifts;
    for (var i = 1; i < list.length; i++) {
      var prev = times(list[i - 1]), cur = times(list[i]);
      var gap = (cur.start - prev.end) / 3600000;
      if (gap >= 0 && gap < 11 && (monthOf(list[i].date) === ym || monthOf(list[i - 1].date) === ym)) out.shortRest.push({ shift: list[i], gap: gap });
    }
    var weeks = {};
    list.forEach(function (s) {
      var p = s.date.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
      var monday = addDays(s.date, -((dt.getDay() + 6) % 7));
      weeks[monday] = (weeks[monday] || 0) + hours(s);
    });
    Object.keys(weeks).sort().forEach(function (w) {
      if (weeks[w] > 48 && (monthOf(w) === ym || monthOf(addDays(w, 6)) === ym)) out.longWeeks.push({ monday: w, hours: weeks[w] });
    });
    return out;
  }

  // ---- Reminders in the browser ---------------------------------------------
  // A website can only notify while it is open in a tab, so this runs on every
  // page: it sets a timer for any reminder due in the next day. In the app the
  // phone's own notifications are used instead (app-bridge.js).
  function inApp() {
    var cap = window.Capacitor;
    return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  }
  var timers = [];
  function seen() { try { var v = JSON.parse(localStorage.getItem(SEEN)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function show(n) {
    var s = seen();
    if (s[n.key]) return;
    s[n.key] = Date.now();
    Object.keys(s).forEach(function (k) { if (s[k] < Date.now() - 3 * 86400000) delete s[k]; });
    try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { /* storage blocked */ }
    var opts = { body: n.body, tag: n.key, icon: '/assets/img/icon-192.png', data: { url: n.url } };
    var fallback = function () { try { var x = new Notification(n.title, opts); x.onclick = function () { window.focus(); location.href = n.url; }; } catch (e) { /* not allowed */ } };
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification(n.title, opts); }).catch(fallback);
    } else fallback();
  }
  function webSchedule() {
    timers.forEach(clearTimeout); timers = [];
    if (inApp() || !('Notification' in window) || Notification.permission !== 'granted') return;
    var d = load();
    if (!d.rem.web) return;
    autoFill(d) && save(d);
    var now = Date.now();
    var s = seen();
    d.shifts.forEach(function (sh) {
      // Also catch a reminder missed in the last 15 minutes, while the shift is still to come.
      var t = times(sh), at = t.start.getTime() - d.rem.lead * 60000;
      if (t.start.getTime() <= now || at > now + 86400000 || at < now - 15 * 60000) return;
      var n = { key: 'rota|' + sh.id + '|' + sh.date + '|' + sh.start + '|' + d.rem.lead, title: 'Shift reminder: ' + sh.name,
        body: sh.name + ' starts ' + dayLabel(sh.date) + ' at ' + sh.start + ', until ' + sh.end + '.' + (sh.note ? ' ' + sh.note : ''), url: URL_ };
      if (s[n.key]) return;
      timers.push(setTimeout(function () { show(n); }, Math.max(0, at - now)));
    });
  }

  window.SCKRota = {
    KEY: KEY, URL: URL_, LEADS: LEADS, COLOURS: COLOURS, DEFAULT_TYPES: DEFAULT_TYPES,
    load: load, save: save, clean: clean, id: id, today: today, addDays: addDays, dayDiff: dayDiff, addMonth: addMonth, monthOf: monthOf, daysIn: daysIn,
    validDate: validDate, validTime: validTime, typeById: typeById, patternById: patternById, patternTypeOn: patternTypeOn, shiftFromType: shiftFromType,
    fill: fill, autoFill: autoFill, times: times, hours: hours, upcoming: upcoming, plan: plan, checks: checks, dayLabel: dayLabel, leadLabel: leadLabel,
    webSchedule: webSchedule, inApp: inApp,
  };

  function start() {
    try { if (localStorage.getItem(KEY) != null) autoFill(); } catch (e) { /* storage blocked */ }
    webSchedule();
    setInterval(webSchedule, 6 * 3600000); // pick up the next day's reminders in a tab left open
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) webSchedule(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
