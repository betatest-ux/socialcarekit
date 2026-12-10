// SocialCareKit: bridge to the Android/iOS app (see mobile/README.md).
// Does nothing in an ordinary browser. Inside the app, the native shell
// injects window.Capacitor; this file then routes the few things a web view
// can't do on its own to native features:
//   - template/document downloads open in the system viewer (share/save)
//   - files a tool builds in the browser (CSV export) go to the share sheet
//   - window.print() (body map) uses the native print dialog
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
})();
