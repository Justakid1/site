'use strict';

const CACHE_NAME = 'shelf-pwa-v3';
const APP_SHELL = [
  '/',
  '/styles.css',
  '/motion.js',
  '/app.js',
  '/pwa.js',
  '/manifest.webmanifest',
  '/icons/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('shelf-pwa-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function shouldBypassCache(url) {
  const p = url.pathname;
  // Never cache admin routes, auth endpoints, or large binary downloads
  if (p === '/admin' || p.startsWith('/admin/') || p === '/admin.html' || p === '/admin.js') {
    return true;
  }
  if (p.startsWith('/api/admin/')) {
    return true;
  }
  if (p.startsWith('/api/public/') && p.endsWith('/download')) {
    return true;
  }
  return false;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (shouldBypassCache(url)) return;

  // Network-first with cache fallback so updates arrive immediately while still opening offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('/');
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        })
      )
  );
});
