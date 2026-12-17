const CACHE='nasej-v3';
const SHELL=[
  './','./index.html','./admin.html','./style.css?v=20','./admin.css?v=1','./app.js?v=11','./admin.js?v=11','./fb.js?v=11','./wa.js?v=2','./manifest.json',
  './img/icon-192.png','./img/icon-512.png','./img/logo.png','./img/favicon.png','./img/apple-touch-icon.png','./img/og.png',
  './fonts/cairo-400.woff2','./fonts/cairo-700.woff2','./fonts/amiri-700-ar.woff2'
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return; // بيانات Firestore دائمًا من الشبكة
  // صفحات HTML: الشبكة أولًا عشان التحديثات توصل فورًا، والكاش احتياطي أوفلاين
  if(e.request.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname.endsWith('/')){
    e.respondWith(fetch(e.request).then(r=>{
      if(r.ok){const c=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c)).catch(()=>{})}
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request)));
});
