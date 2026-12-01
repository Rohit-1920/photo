// Network-first cache so the app keeps working offline after the first load.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith('http'))return;
e.respondWith(caches.open('ss-v1').then(async c=>{try{const r=await fetch(e.request);c.put(e.request,r.clone());return r}catch{return(await c.match(e.request))||(await c.match('./index.html'))||Response.error()}}))});
