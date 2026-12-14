/* Service worker for this folder only. Scope is roof-tags-test/ because the file lives here. */
'use strict';

var SHELL = 'roof-tags-shell-v1';
var TILES = 'roof-tags-tiles-v1';
var TILE_LIMIT = 60;
var ASSETS = [
  'index.html',
  'f.html',
  'stickers.html',
  'manifest.webmanifest',
  'icon.svg',
  'icon-180.png',
  'css/app.css',
  'js/codec.js',
  'js/ui.js',
  'js/store.js',
  'js/nfc.js',
  'js/qr.js',
  'js/map.js',
  'js/inspector.js',
  'js/crew.js',
  'js/stickers.js',
  'lib/qrcode.js',
  'lib/leaflet/leaflet.css',
  'lib/leaflet/leaflet.js',
  'lib/leaflet/images/marker-icon.png',
  'lib/leaflet/images/marker-icon-2x.png',
  'lib/leaflet/images/marker-shadow.png',
  'lib/leaflet/images/layers.png',
  'lib/leaflet/images/layers-2x.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key === SHELL || key === TILES) return null;
        if (key.indexOf('roof-tags-') === 0) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname === 'tile.openstreetmap.org') {
    event.respondWith(tile(req));
    return;
  }
  var scopePath = new URL('./', self.location).pathname;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(scopePath) !== 0 && url.pathname !== scopePath.slice(0, -1)) return;
  event.respondWith(shell(req));
});

function shell(req) {
  var url = new URL(req.url);
  var scopePath = new URL('./', self.location).pathname;
  var path = url.pathname;
  if (path.charAt(path.length - 1) === '/') path += 'index.html';
  if (path === scopePath.slice(0, -1)) path = scopePath + 'index.html';
  var cacheKey = url.origin + path;
  return caches.open(SHELL).then(function (cache) {
    return cache.match(cacheKey).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (fresh) {
        if (fresh && fresh.ok) cache.put(cacheKey, fresh.clone());
        return fresh;
      }).catch(function () {
        if (req.mode === 'navigate') {
          return cache.match(url.origin + scopePath + 'index.html').then(function (home) {
            if (home && path.indexOf('f.html') < 0) return home;
            return new Response('Open Roof tags once while online. Then it works offline.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            });
          });
        }
        return new Response('', { status: 504 });
      });
    });
  });
}

function tile(req) {
  return caches.open(TILES).then(function (cache) {
    return fetch(req).then(function (fresh) {
      if (fresh && fresh.ok) {
        cache.put(req, fresh.clone());
        cache.keys().then(function (keys) {
          var extra = keys.length - TILE_LIMIT;
          for (var i = 0; i < extra; i++) cache.delete(keys[i]);
        });
      }
      return fresh;
    }).catch(function () {
      return cache.match(req).then(function (hit) {
        if (hit) return hit;
        return new Response('', { status: 504 });
      });
    });
  });
}
