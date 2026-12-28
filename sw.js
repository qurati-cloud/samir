// opens without internet: the app's own files are kept on the phone, and refreshed when there is a connection
const C='samir-v14',F=['./','index.html','lessons.js?v=14','amma.js?v=14','fonts/amiri-quran.woff2','kid.js?v=14','edit.js?v=14','inst.js?v=14','audio.js?v=14','app.js?v=14','boy.jpg','logo.webp','fonts/droidnaskh-regular.woff','fonts/droidnaskh-bold.woff','fonts/droidsansarabic.woff','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('samir-')).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;const own=u.origin===location.origin,font=/^https:\/\/fonts\.(googleapis|gstatic)\.com$/.test(u.origin);if(!own&&!font)return;
 const keep=r=>{if(r&&(r.ok||r.type==='opaque')){const c=r.clone();caches.open(C).then(x=>x.put(q,c))}return r};
 if(font){e.respondWith(caches.match(q).then(h=>h||fetch(q).then(keep)));return}
 e.respondWith(new Promise(ok=>{const old=()=>caches.match(q,{ignoreSearch:q.mode==='navigate'}).then(h=>h||(q.mode==='navigate'?caches.match('index.html'):null));const t=setTimeout(()=>old().then(h=>h&&ok(h)),3000);
  fetch(q).then(r=>{clearTimeout(t);ok(keep(r))}).catch(()=>{clearTimeout(t);old().then(h=>ok(h||Response.error()))})}))});
