const key='prumo-'+self.registration.scope+'-20261218-meta01rev03';self.skipWaiting();self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])));self.onactivate=e=>e.waitUntil(self.clients.claim().then(()=>caches.keys()).then(keys=>Promise.all(keys.filter(k=>k.startsWith('prumo-'+self.registration.scope+'-')&&k!==key).map(k=>caches.delete(k)))));self.onfetch=e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(key).then(async cache=>{
 if(req.mode!=='navigate')return await cache.match(req)||fetch(req);
 try{
 const response=await fetch(req,{cache:'no-store'});
 if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
 await cache.put('./',response.clone()).catch(()=>{});
 return response;
 }
 return await cache.match('./')||response;
 }catch{return await cache.match('./')||Response.error()}
 }))
}