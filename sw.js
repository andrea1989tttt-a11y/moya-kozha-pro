'use strict';

// Bump this version whenever any file in APP_FILES changes.
const VERSION = 'v1';
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = 'moya-kozha-pro:' + SCOPE.pathname + ':';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const appUrl = path => new URL(path, SCOPE).href;
const START = appUrl('./');
const INDEX = appUrl('./index.html');
const APP_FILES = new Set([
  START,
  INDEX,
  appUrl('./styles.css'),
  appUrl('./app.js'),
  appUrl('./manifest.webmanifest'),
  appUrl('./sw.js'),
  appUrl('./icons/icon-192.png'),
  appUrl('./icons/icon-512.png')
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Fetch a complete new version before activating it.
    await cache.addAll([...APP_FILES].map(url => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  url.search = '';
  url.hash = '';
  const navigation = request.mode === 'navigate';
  if (navigation ? (url.href !== START && url.href !== INDEX) : !APP_FILES.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(url.href)) ||
      (navigation && await cache.match(INDEX)) ||
      fetch(request);
  })());
});
