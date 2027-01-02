/* My Wallet – offline copy. The app page: try the internet first (so updates arrive), use the saved copy when offline.
   Firebase library files: use the saved copy (their addresses carry the version number, so they never change).
   Only the old copies of this app (names starting with mw-) are removed: other apps on the same address keep theirs. */
const C="mw-v1";
const LIBS=/^https:\/\/(www\.gstatic\.com\/firebasejs\/|cdnjs\.cloudflare\.com\/ajax\/libs\/)/;
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.add("./").catch(()=>{})))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("mw-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;
  if(r.mode==="navigate"&&new URL(r.url).origin===location.origin){
    /* only the app page itself is kept; a calendar file opened in the browser must not take its place */
    const home=new URL(self.registration.scope).pathname,path=new URL(r.url).pathname;if(path!==home&&path!==home+"index.html")return;
    e.respondWith((async()=>{const c=await caches.open(C);
      try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);const n=await fetch(r,{signal:ctl.signal,cache:"no-cache"});clearTimeout(t);if(n.ok)c.put("./",n.clone());return n}
      catch(x){return (await c.match("./"))||(await c.match(r))||Response.error()}})());return}
  if(LIBS.test(r.url)){e.respondWith(caches.open(C).then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.ok)c.put(r,n.clone());return n}))}
});
