// Service worker de Fichichas (solo la versión web; la app de Play no lo usa).
// Lo arma vite.config.js al compilar: la versión y la lista de archivos se reemplazan
// por un número que cambia con cada build y la lista de todo lo que hay en dist.
//
// - Al instalarse guarda TODO el juego (código, figuras, voces) para jugar sin internet.
// - Las páginas se piden primero a internet (máx. 3 s) para que llegue la versión nueva;
//   sin internet se abre la copia guardada.
// - Lo demás sale de la copia guardada. Las voces se sirven por partes (206) porque
//   Safari pide el audio así.
// - Cuando se publica otra versión, este archivo cambia, el navegador instala el nuevo
//   y se borran las copias viejas.

const VERSION = "fichichas-0580f7d5e4";
const ARCHIVOS = ["./","apple-touch-icon.png","assets/Cuarto-BXvn-3Oa.js","assets/JuegoClasic-Ba98r18T.js","assets/JuegoLibre-DqB-rY7-.js","assets/Libre3D-anDvvnbY.js","assets/chevron-left-tbxfHXZp.js","assets/chevron-right-OtWi91qe.js","assets/cohete-por-dentro-CRoPpKS-.webp","assets/cohete-por-dentro-DplSJCR8.js","assets/cohete-redondo-DJT98HLi.webp","assets/cohete-redondo-JaJZpwob.js","assets/conectores-tGCVNt5g.js","assets/cuarto-DKt5jrhJ.jpg","assets/editor-BnIicw-Y.js","assets/escena-t8bRE51M.js","assets/fichas-cad-B4bKTP87.js","assets/historia-Z6RNUM-1.js","assets/index-Chn6GUc9.js","assets/index-DP9gfom_.css","assets/nunito-cyrillic-ext-wght-normal-D4X5GqEv.woff2","assets/nunito-cyrillic-wght-normal-CY6AOgYE.woff2","assets/nunito-latin-ext-wght-normal-CXYtwYOx.woff2","assets/nunito-latin-wght-normal-BzFMHfZw.woff2","assets/nunito-vietnamese-wght-normal-U01xdrZh.woff2","assets/rotate-cw-4g-oawNA.js","assets/telas-B0qmnjeO.jpg","assets/transbordador-BUoUPCF-.js","assets/transbordador-DX2Y_rQL.webp","assets/undo-2-DpmuNbkl.js","assets/web-CZTWrsVG.js","assets/web-DSojyj7d.js","assets/zoom-out-BmkM9U9t.js","audio/fichas/fichas_black_plate_en.mp3","audio/fichas/fichas_blue_brick_en.mp3","audio/fichas/fichas_brown_brick_en.mp3","audio/fichas/fichas_gray_round_brick_en.mp3","audio/fichas/fichas_green_brick_en.mp3","audio/fichas/fichas_green_slope_en.mp3","audio/fichas/fichas_light_blue_brick_en.mp3","audio/fichas/fichas_lime_brick_en.mp3","audio/fichas/fichas_lime_slope_en.mp3","audio/fichas/fichas_oops_try_again_en.mp3","audio/fichas/fichas_open_the_bag_en.mp3","audio/fichas/fichas_purple_brick_en.mp3","audio/fichas/fichas_red_brick_en.mp3","audio/fichas/fichas_red_slope_en.mp3","audio/fichas/fichas_white_brick_en.mp3","audio/fichas/fichas_yellow_brick_en.mp3","audio/fichas/fichas_yellow_wheel_en.mp3","audio/granja/granja_general_nombre_en.mp3","audio/granja/granja_general_nombre_es.mp3","icon-192.png","icon-512.png","manifest.webmanifest","marca/fichichas-fichas.svg","marca/fichichas-logo.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("fichi") && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function conLimite(p, ms) {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error("lento")), ms);
    p.then((v) => (clearTimeout(t), ok(v)), (err) => (clearTimeout(t), mal(err)));
  });
}

async function porPartes(req, resp) {
  const rango = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
  if (!rango) return resp;
  const datos = await resp.arrayBuffer();
  const total = datos.byteLength;
  const desde = rango[1] ? Number(rango[1]) : 0;
  const hasta = rango[2] ? Math.min(Number(rango[2]), total - 1) : total - 1;
  return new Response(datos.slice(desde, hasta + 1), {
    status: 206,
    headers: {
      "Content-Type": resp.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${desde}-${hasta}/${total}`,
      "Content-Length": String(hasta - desde + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        const cache = await caches.open(VERSION);
        try {
          const r = await conLimite(fetch(req), 3000);
          if (r.ok) return r;
          throw new Error(String(r.status));
        } catch {
          return (await cache.match("./")) || (await cache.match("index.html")) || Response.error();
        }
      })(),
    );
    return;
  }

  e.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const guardado = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
      if (guardado) return porPartes(req, guardado);
      return fetch(req);
    })(),
  );
});
