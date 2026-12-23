const cacheName="fde-study-v3";
const resources=["questions.html","assets/mission.svg","manifest.webmanifest","bookshelf.html","assets/insights.css","assets/mission-shell.css"].map(path=>new URL(path,self.registration.scope).href);
self.addEventListener("install",event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(resources)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete("fde-study-v1"),caches.delete("fde-study-v2")])));
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||!request.url.startsWith(self.registration.scope))return;
 if(resources.includes(request.url)){
  const fresh=caches.open(cacheName).then(async cache=>{
   const response=await fetch(request);
   if(response.ok&&!response.redirected)await cache.put(request,response.clone());
   return response
  });
  event.waitUntil(fresh.then(()=>{},()=>{}));
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(request))||fresh));
 }else if(request.mode==="navigate"){
  event.respondWith(fetch(request).catch(()=>caches.open(cacheName).then(cache=>cache.match(resources[0]))))
 }
});
self.addEventListener("push",event=>{
 let id="update";
 try{id=event.data.json().id||id}catch{}
 event.waitUntil(self.registration.showNotification("FDE Mission 2027",{body:"You have a new placement update. Sign in to view it.",icon:new URL("assets/mission.svg",self.registration.scope).href,tag:"fde-"+id}))
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil(self.clients.openWindow(new URL("./#notifications",self.registration.scope).href))
});
