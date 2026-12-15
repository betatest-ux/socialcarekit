// SocialCareKit: bridge to the Android/iOS app (see mobile/README.md).
// Does nothing in an ordinary browser. Inside the app, the native shell
// injects window.Capacitor; this file then routes the few things a web view
// can't do on its own to native features:
//   - template/document downloads open in the system viewer (share/save)
//   - files a tool builds in the browser (CSV export) go to the share sheet
//   - window.print() (body map) uses the native print dialog
//   - training reminders: phone notifications before courses in My training
//     record run out (off until the person turns them on)
//   - shift reminders: a notification before each shift on the Shift Rota
//     (off until the person turns them on, on /tools/shift-rota/)
// Nothing a person types into a tool is sent anywhere: files are written to
// the app's private cache only so the share sheet can hand them over.
(function () {
  'use strict';

  var cap = window.Capacitor || (window.parent !== window && window.parent.Capacitor);
  if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return;
  var P = cap.Plugins || {};

  document.documentElement.classList.add('in-app', 'in-app-' + cap.getPlatform());

  var SITE = 'https://socialcarekit.com';

  // ---- Template and document downloads --------------------------------------
  // A web view can't save files, so hand these to the in-app browser
  // (SFSafariViewController / Chrome Custom Tabs), which can preview, save
  // and share them.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || !P.Browser) return;
    var url;
    try { url = new URL(a.getAttribute('href'), location.href.indexOf('http') === 0 ? location.href : SITE); } catch (e) { return; }
    if (!/(^|\.)socialcarekit\.com$/.test(url.hostname)) return;
    if (!/^\/(download|files)\//.test(url.pathname)) return;
    ev.preventDefault();
    P.Browser.open({ url: url.href, presentationStyle: 'popover' });
  }, true);

  // ---- Files built in the browser (e.g. training matrix CSV) ----------------
  var blobs = {};
  var createURL = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    var u = createURL.apply(URL, arguments);
    if (obj instanceof Blob) blobs[u] = obj;
    return u;
  };
  var revokeURL = URL.revokeObjectURL;
  URL.revokeObjectURL = function (u) {
    // Keep the Blob a moment longer: tools revoke straight after click().
    setTimeout(function () { delete blobs[u]; }, 60000);
    return revokeURL.apply(URL, arguments);
  };

  function shareBlob(blob, filename) {
    if (!P.Filesystem || !P.Share) return false;
    var safe = String(filename || 'download').replace(/[^\w.\-]+/g, '_');
    var reader = new FileReader();
    reader.onload = function () {
      var base64 = String(reader.result).split(',')[1] || '';
      P.Filesystem.writeFile({ path: safe, data: base64, directory: 'CACHE' })
        .then(function (res) { return P.Share.share({ title: safe, files: [res.uri] }); })
        .catch(function (err) {
          if (err && /cancel/i.test(String(err.message || err))) return;
          window.alert('Sorry, the file could not be shared.');
        });
    };
    reader.readAsDataURL(blob);
    return true;
  }

  function handleAnchor(a) {
    if (!a.hasAttribute('download')) return false;
    var blob = blobs[a.href];
    if (!blob) return false;
    return shareBlob(blob, a.getAttribute('download'));
  }

  var anchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (handleAnchor(this)) return;
    return anchorClick.apply(this, arguments);
  };
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[download]');
    if (a && handleAnchor(a)) ev.preventDefault();
  }, true);

  // ---- Printing -------------------------------------------------------------
  if (P.SCKPrint) {
    window.print = function () {
      P.SCKPrint.print({ name: document.title || 'SocialCareKit' }).catch(function () {
        window.alert('Printing is not available on this device.');
      });
    };
  }

  // ---- Training and shift reminders ------------------------------------------
  // Local notifications scheduled on the phone from My training record and the
  // Shift Rota (rota-core.js). Nothing leaves the device. Each is off until the
  // person turns it on. Every time a record changes (or any page loads) all the
  // reminders are worked out again and replaced, as one list.
  var LN = P.LocalNotifications;
  var RKEY = 'sck_reminders_v1';
  var TKEY = 'sck_my_training_v1';
  var MAX = 60; // iOS keeps at most 64 pending notifications per app
  var RECORD_URL = '/tools/my-training-record/';

  function rload(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function rsave(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  function settings() { var s = rload(RKEY, {}); return { on: s.on === true, days: [7, 14, 30, 60].indexOf(+s.days) !== -1 ? +s.days : 30, sig: s.sig || '' }; }
  function addMonths(iso, months) {
    var p = iso.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1 + months, +p[2]));
    if (d.getUTCDate() !== +p[2]) d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
  }
  function addDays(iso, n) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); }
  function at9(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 9, 0, 0); }
  function ukDate(iso) { var p = iso.split('-'); return +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + p[0]; }
  function nid(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h & 0x7fffffff) || 1; }

  /** The reminders the training record calls for now: one some days before each due date, one on the day. */
  function plan(days) {
    var now = Date.now();
    var items = rload(TKEY, []);
    var out = [];
    (Array.isArray(items) ? items : []).forEach(function (it) {
      if (!it || !(+it.every > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(it.done || '')) return;
      var course = String(it.course || 'Training').slice(0, 100);
      var due = addMonths(it.done, +it.every);
      var before = at9(addDays(due, -days));
      if (before.getTime() > now) out.push({ id: nid(it.id + '|' + due + '|before'), title: 'Training due soon', body: course + ' is due on ' + ukDate(due) + '. Ask your manager to book a refresher.', at: before.getTime() });
      var onDay = at9(due);
      if (onDay.getTime() > now) out.push({ id: nid(it.id + '|' + due + '|due'), title: 'Training due today', body: course + ' is due today. Update your record once you have done it.', at: onDay.getTime() });
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out.slice(0, MAX);
  }

  function cancelAll() {
    return LN.getPending().then(function (r) {
      var list = (r && r.notifications) || [];
      if (!list.length) return;
      return LN.cancel({ notifications: list.map(function (n) { return { id: n.id }; }) });
    });
  }

  /** Shift reminders, when the person has turned them on (Shift Rota). */
  function rotaOn() { var K = window.SCKRota; return !!(K && K.load().rem.app); }
  function planRota() {
    var K = window.SCKRota;
    if (!K) return [];
    var d = K.load();
    if (!d.rem.app) return [];
    if (K.autoFill(d)) K.save(d); // automatic monthly shifts, even if the rota page isn't opened
    return K.plan(d, MAX).map(function (n) { return { id: nid(n.key), title: n.title, body: n.body, at: n.at, url: n.url }; });
  }

  var syncing = Promise.resolve();
  /** Replaces the scheduled reminders to match the record. Safe to call often. */
  function sync(force) {
    if (!LN) return Promise.resolve(0);
    syncing = syncing.then(function () {
      var s = settings();
      var rota = rotaOn();
      if (!s.on && !rota) {
        if (!s.sig) return 0;
        return cancelAll().then(function () { var v = rload(RKEY, {}); v.sig = ''; rsave(RKEY, v); return 0; });
      }
      // Soonest first: iOS keeps only the first 64, and every app start tops the list up again.
      var list = (s.on ? plan(s.days) : []).concat(planRota()).sort(function (a, b) { return a.at - b.at; }).slice(0, MAX);
      var sig = s.days + ':' + list.map(function (n) { return n.id + '@' + n.at + '#' + n.body.length; }).join(',');
      if (!force && sig === s.sig) return list.length;
      return cancelAll().then(function () {
        if (!list.length) return;
        return LN.schedule({ notifications: list.map(function (n) {
          return { id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true }, extra: { url: n.url || RECORD_URL } };
        }) });
      }).then(function () { var v = rload(RKEY, {}); v.sig = sig; rsave(RKEY, v); return list.length; });
    }).catch(function () { return 0; });
    return syncing;
  }

  function permission() {
    return LN.checkPermissions().then(function (p) {
      if (p && p.display === 'granted') return true;
      return LN.requestPermissions().then(function (q) { return !!q && q.display === 'granted'; });
    }).catch(function () { return false; });
  }

  // Controls, shown only in the app: <div data-app-reminders hidden></div>
  function renderControls() {
    var boxes = document.querySelectorAll('[data-app-reminders]');
    if (!boxes.length) return;
    var s = settings();
    var count = s.on ? plan(s.days).length : 0;
    boxes.forEach(function (box, bi) {
      box.hidden = false;
      box.classList.add('app-reminders');
      if (!s.on) {
        box.innerHTML = '<p><strong>Reminders on this phone</strong><br>Get a notification before your training runs out, and on the day it is due.</p>'
          + '<p><button type="button" class="btn btn-primary btn-sm" data-rem-on>Turn on reminders</button></p><p class="form-hint" data-rem-msg role="status"></p>';
      } else {
        var opts = [7, 14, 30, 60].map(function (d) { return '<option value="' + d + '"' + (d === s.days ? ' selected' : '') + '>' + d + ' days</option>'; }).join('');
        box.innerHTML = '<p><strong>Reminders are on.</strong></p>'
          + '<p><label for="rem-days-' + bi + '">Remind me</label> <select data-rem-days id="rem-days-' + bi + '">' + opts + '</select> before each course is due, and again on the day.</p>'
          + '<p class="form-hint" data-rem-msg role="status">' + (count ? count + ' reminder' + (count === 1 ? '' : 's') + ' set.' : 'Nothing coming up yet: add courses with a refresh period.') + '</p>'
          + '<p><button type="button" class="btn btn-outline btn-sm" data-rem-off>Turn off reminders</button></p>';
      }
    });
  }

  if (LN) {
    window.SCKReminders = { sync: function () { return sync().then(renderControls); }, plan: function () { return plan(settings().days); }, permission: permission };
    document.addEventListener('click', function (ev) {
      var on = ev.target.closest && ev.target.closest('[data-rem-on]');
      var off = ev.target.closest && ev.target.closest('[data-rem-off]');
      if (on) {
        on.disabled = true;
        permission().then(function (ok) {
          if (!ok) {
            on.disabled = false;
            var m = on.closest('[data-app-reminders]').querySelector('[data-rem-msg]');
            if (m) m.textContent = "Notifications are turned off for SocialCareKit. Turn them on in your phone's Settings, then try again.";
            return;
          }
          var v = rload(RKEY, {}); v.on = true; v.days = settings().days; rsave(RKEY, v);
          sync(true).then(renderControls);
        });
      } else if (off) {
        var v = rload(RKEY, {}); v.on = false; rsave(RKEY, v);
        sync(true).then(renderControls);
      }
    });
    document.addEventListener('change', function (ev) {
      if (!ev.target.matches || !ev.target.matches('[data-rem-days]')) return;
      var v = rload(RKEY, {}); v.days = +ev.target.value; rsave(RKEY, v);
      sync(true).then(renderControls);
    });
    // Tapping a reminder opens the training record.
    try {
      LN.addListener('localNotificationActionPerformed', function (e) {
        var url = e && e.notification && e.notification.extra && e.notification.extra.url;
        if (typeof url === 'string' && url.charAt(0) === '/' && url.charAt(1) !== '/' && location.pathname !== url) location.href = url;
      });
    } catch (e) { /* older app without listeners */ }
    var start = function () { renderControls(); sync().then(renderControls); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})();
