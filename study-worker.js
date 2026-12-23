const cacheName="fde-study-v2";
const resources=["questions.html","assets/mission.svg","manifest.webmanifest","bookshelf.html"].map(path=>new URL(path,self.registration.scope).href);
self.addEventListener("install",event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(resources)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET"||!request.url.startsWith(self.registration.scope))return;
  if(resources.includes(request.url)){
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(request)).then(hit=>hit||fetch(request)));
  }else if(request.mode==="navigate"){
    event.respondWith(fetch(request).catch(()=>caches.open(cacheName).then(cache=>cache.match(resources[0]))));
  }
});
