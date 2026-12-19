// SocialCareKit service worker: generated at build time from src/sw/sw.template.js
// by the "service-worker" integration in astro.config.mjs. Do not edit dist/sw.js.
//
// What it does:
//   - Pages: always tries the network first, so anything published in the
//     editor shows straight away. With no signal it shows the last copy seen,
//     or /offline/ if there isn't one.
//   - Every tool, My Kit, Saved and the course list are stored at install time,
//     so they work offline from the first visit.
//   - Pages the person saves (☆ Save) are kept for offline reading.
//   - Nothing a person types is cached: forms and /api/ always go to the network.
//   - Tapping a shift reminder (rota-core.js) opens the rota.
'use strict';

var VERSION = '__VERSION__';
var PRECACHE = 'sck-pre-' + VERSION;
var PAGES = 'sck-pages-v1';   // pages visited, newest kept
var SAVED = 'sck-saved-v1';   // pages saved with ☆ Save
var ASSETS = 'sck-assets-v1'; // other same-site files seen
var MAX_PAGES = 80;
var MAX_ASSETS = 150;
var CORE = __CORE__;          // must all be cached for the install to succeed
var EXTRA = __EXTRA__;        // cached if possible
var NETWORK_TIMEOUT = 6000;

var SKIP = /^\/(api|admin|download|files|p|course-answer-key)(\/|\.|$)|^\/sw\.js$|^\/tools\/visual-timer\/sw\.js$/;

function put(cacheName, req, res) {
  if (!res || !res.ok || res.type !== 'basic' || res.redirected) return Promise.resolve();
  return caches.open(cacheName).then(function (c) { return c.put(req, res); });
}

function trim(cacheName, max) {
  return caches.open(cacheName).then(function (c) {
    return c.keys().then(function (keys) {
      if (keys.length <= max) return;
      return Promise.all(keys.slice(0, keys.length - max).map(function (k) { return c.delete(k); }));
    });
  });
}

function pageKey(url) {
  var u = new URL(url, self.location.origin);
  return u.origin + u.pathname;
}

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(PRECACHE).then(function (c) {
    return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })).then(function () {
      return Promise.all(EXTRA.map(function (u) {
        return fetch(new Request(u, { cache: 'reload' })).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {});
      }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('sck-pre-') === 0 && k !== PRECACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromCaches(req) {
  var key = pageKey(req.url);
  return caches.open(SAVED).then(function (c) { return c.match(key); })
    .then(function (r) { return r || caches.open(PAGES).then(function (c) { return c.match(key); }); })
    .then(function (r) { return r || caches.match(req, { ignoreSearch: true, cacheName: PRECACHE }); });
}

function timeout(ms) {
  return new Promise(function (_, reject) { setTimeout(function () { reject(new Error('timeout')); }, ms); });
}

function handlePage(ev) {
  var req = ev.request;
  var net = fetch(req).then(function (res) {
    if (res.ok && res.type === 'basic' && !res.redirected) {
      var key = pageKey(req.url);
      var copy = res.clone();
      var savedCopy = res.clone();
      ev.waitUntil(caches.open(PAGES).then(function (c) {
        // Delete first so the newest page moves to the end (oldest are trimmed).
        return c.delete(key).then(function () { return c.put(key, copy); });
      }).then(function () { return trim(PAGES, MAX_PAGES); }).then(function () {
        // Keep saved copies up to date too.
        return caches.open(SAVED).then(function (c) {
          return c.match(key).then(function (hit) { if (hit) return c.put(key, savedCopy); });
        });
      }));
    }
    return res;
  });
  return Promise.race([net, timeout(NETWORK_TIMEOUT)]).catch(function () {
    return fromCaches(req).then(function (hit) {
      if (hit) return hit;
      // Slow but not offline: keep waiting for the network.
      return net.catch(function () {
        return caches.match('/offline/', { cacheName: PRECACHE }).then(function (off) {
          return off || new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        });
      });
    });
  });
}

function handleAsset(ev, url) {
  var req = ev.request;
  // Build files have the content hash in their name, so a stored copy is always right.
  if (url.pathname.indexOf('/_astro/') === 0) {
    return caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) { ev.waitUntil(put(ASSETS, req, res.clone())); return res; });
    });
  }
  // Everything else: the network (and the browser's own cache) first, so new
  // versions of scripts arrive with the pages that use them; stored copy offline.
  return fetch(req).then(function (res) {
    if (res.ok) ev.waitUntil(put(ASSETS, req, res.clone()).then(function () { return trim(ASSETS, MAX_ASSETS); }));
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || new Response('', { status: 504 });
    });
  });
}

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || SKIP.test(url.pathname)) return;
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1) {
    ev.respondWith(handlePage(ev));
  } else {
    ev.respondWith(handleAsset(ev, url));
  }
});

// Messages from pages: keep or drop a page for offline reading, and report what is stored.
self.addEventListener('message', function (ev) {
  var d = ev.data || {};
  var port = ev.ports && ev.ports[0];
  var reply = function (v) { if (port) port.postMessage(v); };
  if (d.type === 'save' && typeof d.url === 'string' && d.url.charAt(0) === '/' && d.url.charAt(1) !== '/') {
    var key = pageKey(d.url);
    ev.waitUntil(fetch(key, { credentials: 'same-origin' }).then(function (res) {
      return put(SAVED, key, res).then(function () { reply({ ok: true }); });
    }).catch(function () { reply({ ok: false }); }));
  } else if (d.type === 'unsave' && typeof d.url === 'string') {
    ev.waitUntil(caches.open(SAVED).then(function (c) { return c.delete(pageKey(d.url)); }).then(function () { reply({ ok: true }); }));
  } else if (d.type === 'version') {
    reply({ version: VERSION });
  }
});

// Shift reminders shown in the browser (rota-core.js): tapping one opens the rota,
// in a SocialCareKit tab that is already open if there is one.
self.addEventListener('notificationclick', function (ev) {
  ev.notification.close();
  var url = ev.notification.data && ev.notification.data.url;
  if (typeof url !== 'string' || url.charAt(0) !== '/' || url.charAt(1) === '/') url = '/';
  var target = new URL(url, self.location.origin).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.location.origin) === 0 && 'focus' in list[i]) {
        return list[i].focus().then(function (c) { return c && c.url !== target && 'navigate' in c ? c.navigate(target) : c; });
      }
    }
    return self.clients.openWindow(target);
  }));
});
