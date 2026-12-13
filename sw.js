// يجلب النسخة الأحدث أولاً، ويستقبل المشاركة من تطبيقات الهاتف
var CACHE = "louai-v3";
self.addEventListener("install", function(e){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function(e){
  var req = e.request, url = new URL(req.url);
  if (req.method === "POST" && url.pathname.endsWith("/share")) {
    e.respondWith((async function(){
      try {
        var fd = await req.formData();
        var c = await caches.open("chla-share");
        await c.put("shared-text", new Response(JSON.stringify({title: fd.get("title") || "", text: fd.get("text") || "", url: fd.get("url") || ""})));
        var f = fd.get("media");
        if (f && f.size) await c.put("shared-image", new Response(f));
      } catch (err) {}
      return Response.redirect("./?shared=1", 303);
    })());
    return;
  }
  if (req.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(req, copy); });
      return res;
    }).catch(function(){ return caches.match(req); })
  );
});
