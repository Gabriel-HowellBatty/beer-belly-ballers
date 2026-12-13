'use strict';
// Only cache the offline fallback and club icon. Never cache data, photos,
// authentication or mutation requests. The live app is always network-first.
const CACHE = 'bbb-pwa-offline-v4';
const FALLBACK = '/offline/';
const ICON = '/icons/icon-192.png';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([new Request(FALLBACK, {cache: 'reload'}), new Request(ICON, {cache: 'reload'})]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('bbb-pwa-offline-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || request.headers.has('Authorization')) return;
  if (request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === FALLBACK)) {
    event.respondWith((async () => {
      try { return await fetch(request, {cache: 'no-store'}); }
      catch { return (await (await caches.open(CACHE)).match(FALLBACK)) || new Response('Offline. Reconnect to load Beer Belly Ballers.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}}); }
    })());
  } else if (url.pathname === ICON && !url.search) {
    event.respondWith((async () => {
      try { return await fetch(request); }
      catch { return (await (await caches.open(CACHE)).match(ICON)) || Response.error(); }
    })());
  }
});

self.addEventListener('push',event=>{let p={};try{p=event.data.json()}catch{}event.waitUntil(self.registration.showNotification(p.title||'Beer Belly Ballers',{body:p.body||'Club update',icon:'/icons/icon-192.png',data:{url:'/'}}))});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const w of windows){if(new URL(w.url).origin===self.location.origin){await w.navigate('/?notifications=1');await w.focus();return}}await self.clients.openWindow('/?notifications=1')})())});
