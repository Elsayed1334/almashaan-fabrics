const CACHE='almashaan-v1';
const SHELL=[
  './','./index.html','./admin.html','./style.css?v=1','./app.js?v=1','./admin.js?v=1','./fb.js?v=1','./manifest.json',
  './img/icon-192.png','./img/icon-512.png','./img/logo.png',
  './fonts/cairo-400.woff2','./fonts/cairo-700.woff2'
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
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request)));
});
