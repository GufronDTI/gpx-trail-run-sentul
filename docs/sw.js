/* Offline cache: app shell and data are fetched network-first, basemap images cache-first. */
const V='gtrs-20261217d';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  const img=/\.(webp|png|jpg)$/.test(u.pathname);
  e.respondWith((async()=>{
    const c=await caches.open(V);
    if(img){const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit}
    try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}
    catch(err){const hit=await c.match(r,{ignoreSearch:img})||await c.match('index.html')||await c.match('./');if(hit)return hit;throw err}
  })());
});
