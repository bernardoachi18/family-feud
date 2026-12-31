// Guarda la app para usarla sin internet. Con red, siempre busca primero la versión nueva.
const C='tablero-16',F=["./", "index.html", "manifest.webmanifest", "host-medio.webp", "lector.js", "ocr/tesseract.min.js", "ocr/worker.min.js", "ocr/tesseract-core-simd-lstm.wasm.js", "ocr/eng.traineddata.gz", "icono-180.png", "icono-512.png", "fuentes/fuentes.css", "fuentes/alfa-slab-one.woff2", "fuentes/anton.woff2", "fuentes/barlow.woff2"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tablero-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)));return r}return caches.match(e.request,{ignoreSearch:true}).then(g=>g||r)}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
