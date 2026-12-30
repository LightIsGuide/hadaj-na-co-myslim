// Hra ide aj bez internetu: vždy skúsi čerstvú verziu zo siete, inak použije uloženú.
const SKLAD="hadaj-1";
const ZAKLAD=["./","styl.css","three.min.js","slova.js","pravidla.js","siet.js","kresby.js","postavy.js","ludia.js","svety.js","mapa3d.js","app.js","jsqr.js","postavy.webp","cele.webp","mapy.webp","manifest.json","ikona-192.png"];
const CDN=/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)\//;
addEventListener("install",e=>{skipWaiting();e.waitUntil(caches.open(SKLAD).then(c=>Promise.allSettled([...ZAKLAD,...Array.from({length:32},(_,i)=>`postavy/${i}.js`)].map(u=>c.add(u)))))});
addEventListener("activate",e=>e.waitUntil(Promise.all([clients.claim(),caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("hadaj-")&&x!==SKLAD).map(x=>caches.delete(x))))])));
addEventListener("fetch",e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=="GET"||u.origin!==location.origin&&!CDN.test(q.url))return;
  e.respondWith((async()=>{
    const c=await caches.open(SKLAD),stare=await c.match(q,{ignoreSearch:u.origin===location.origin});
    const siet=fetch(q).then(o=>{if(o.ok||o.type==="opaque")c.put(q,o.clone());return o});
    if(!stare)return siet;siet.catch(()=>{});
    return Promise.race([siet.catch(()=>stare),new Promise(r=>setTimeout(()=>r(stare),6000))]);
  })());
});
