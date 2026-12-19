importScripts('/review-media-db.js');
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);if(u.origin!==self.location.origin)return;
 if(/^\/api\/media\/[a-f0-9-]{36}$/.test(u.pathname)){
  event.respondWith(reviewMediaStore('readonly',s=>s.get(u.pathname.split('/').pop())).then(row=>row?new Response(row.file,{headers:{'Content-Type':row.mime,'X-Content-Type-Options':'nosniff'}}):fetch(event.request)));
 }else if(event.request.mode==='navigate'&&/^\/(products|trips|about|contact|checkout|destinations|blog|privacy|terms)(\/|$)/.test(u.pathname)){
  event.respondWith((async()=>{
   const response=await fetch(event.request);
   if(response.status!==404)return response;
   const home=await fetch('/');
   return home.ok?new Response(home.body,{headers:{'Content-Type':'text/html; charset=utf-8'}}):response;
  })());
 }
});
