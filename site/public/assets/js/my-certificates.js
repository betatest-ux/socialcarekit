// "My certificates" on /saved/: the certificates of completion kept on this device (see
// src/scripts/certificate.ts, which adds them after the signature check).
(function () {
  'use strict';
  var KEY = 'sck_certs_v1';
  var list = document.getElementById('certs-list');
  if (!list) return;
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function ukDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  }
  function render() {
    var items = read().filter(function (c) { return c && typeof c.token === 'string' && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(c.token); });
    document.getElementById('certs-empty').hidden = items.length > 0;
    list.textContent = '';
    items.forEach(function (c) {
      var li = document.createElement('li'); li.className = 'saved-item';
      var a = document.createElement('a'); a.href = '/certificate/#' + c.token; a.textContent = String(c.course || 'Certificate');
      var meta = document.createElement('span'); meta.className = 'search-kind';
      meta.textContent = ukDate(c.date) + (typeof c.score === 'number' ? ' · ' + c.score + '%' : '');
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'btn btn-outline btn-sm'; rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        if (!window.confirm('Remove this certificate from this device? You can still open it from its link if you have kept a copy.')) return;
        try { localStorage.setItem(KEY, JSON.stringify(read().filter(function (x) { return x && x.token !== c.token; }))); } catch (e) { /* blocked */ }
        render();
      });
      li.append(a, document.createTextNode(' '), meta, document.createTextNode(' '), rm);
      list.appendChild(li);
    });
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) render(); });
  render();
})();
