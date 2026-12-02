// Guarda o app no celular para abrir sem internet.
// A página (index.html) é buscada primeiro na internet, então uma atualização
// no GitHub chega ao celular na próxima abertura com sinal. Sem sinal, usa a cópia guardada.
const CACHE="vistoria-delta-v3";
const FILES=["./","./index.html","./manifest.json","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function guardar(req,res){if(res.ok&&new URL(req.url).origin===location.origin){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res}
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  if(new URL(req.url).origin!==location.origin)return;
  if(req.mode==="navigate"){
    // internet primeiro (até 4 s, para sinal fraco não travar), depois a cópia guardada
    e.respondWith(new Promise(resolve=>{
      let feito=false;
      const usarCache=()=>{if(feito)return;feito=true;caches.match(req,{ignoreSearch:true}).then(r=>resolve(r||caches.match("./index.html")))};
      const t=setTimeout(usarCache,4000);
      fetch(req).then(res=>{clearTimeout(t);guardar(req,res);if(!feito){feito=true;resolve(res)}}).catch(()=>{clearTimeout(t);usarCache()});
    }));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(res=>guardar(req,res)).catch(()=>caches.match("./index.html"))));
});
