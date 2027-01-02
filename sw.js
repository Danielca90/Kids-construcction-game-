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

const VERSION = "fichichas-d3104e175c";
const ARCHIVOS = ["./","apple-touch-icon.png","assets/Cuarto-DqnF4Lah.js","assets/JuegoClasic-BtKyH9Tf.js","assets/JuegoLibre-yxqhxG5W.js","assets/Libre3D-DVh6bR-7.js","assets/chevron-left-cVddPHDs.js","assets/chevron-right-CMABYCmZ.js","assets/cohete-por-dentro-CRoPpKS-.webp","assets/cohete-por-dentro-DplSJCR8.js","assets/cohete-redondo-DJT98HLi.webp","assets/cohete-redondo-JaJZpwob.js","assets/conectores-DNamAqBc.js","assets/cuarto-DKt5jrhJ.jpg","assets/editor-FnZEIcVf.js","assets/escena-CpVLPwMA.js","assets/esp-astronauta-BS_52rrc.js","assets/esp-astronauta-BxaEAhEU.webp","assets/esp-aurora-BIRusSbO.webp","assets/esp-aurora-sXA_7qfM.js","assets/esp-ballena-B_EoAmEC.webp","assets/esp-ballena-BxSeBWg5.js","assets/esp-brisa-CYCm6g0N.webp","assets/esp-brisa-Cb0gReFe.js","assets/esp-capitana-D7oRjnYW.webp","assets/esp-capitana-DCdzmx0q.js","assets/esp-capsula-BPmbmHzN.webp","assets/esp-capsula-CnBCdF9S.js","assets/esp-carguero-Cb3Vf2r1.js","assets/esp-carguero-VKsQfgN6.webp","assets/esp-colibri-CY0G0lLu.js","assets/esp-colibri-CiB8Usk5.webp","assets/esp-cometa-BRlQcgv_.js","assets/esp-cometa-YcGMscVy.webp","assets/esp-girasol-BIRFOy6y.webp","assets/esp-girasol-DtAzfyXn.js","assets/esp-mando-BNgCSE5N.js","assets/esp-mando-BsRflQ9v.webp","assets/esp-manta-CL_VDh8E.webp","assets/esp-manta-_lb281ro.js","assets/esp-marciano-BTE3BUrd.webp","assets/esp-marciano-D83iWWGj.js","assets/esp-minera-BZXtLC6E.js","assets/esp-minera-CvuyqlDY.webp","assets/esp-platillo-DFU4n_-W.js","assets/esp-platillo-DtabzTcZ.webp","assets/esp-remolcador-7egJlOUr.webp","assets/esp-remolcador-D7NgJBke.js","assets/esp-rescate-B9t0G93h.webp","assets/esp-rescate-CzIsmQTL.js","assets/esp-robot-Cmbblhd9.js","assets/esp-robot-UHQ4kiI6.webp","assets/esp-taxi-7uj1WPxu.js","assets/esp-taxi-Clx6n93i.webp","assets/fichas-B2nYbULz.js","assets/fichas-cad-UsYNB7N1.js","assets/hangar-jybiAOmS.js","assets/historia-RqEXhsmo.js","assets/index-Czsbt8y0.css","assets/index-r7pcE2u4.js","assets/libre-CYZDlaGE.js","assets/metales-PluQLLpU.jpg","assets/nunito-cyrillic-ext-wght-normal-D4X5GqEv.woff2","assets/nunito-cyrillic-wght-normal-CY6AOgYE.woff2","assets/nunito-latin-ext-wght-normal-CXYtwYOx.woff2","assets/nunito-latin-wght-normal-BzFMHfZw.woff2","assets/nunito-vietnamese-wght-normal-U01xdrZh.woff2","assets/rotate-cw-DUOOEHNU.js","assets/telas-B0qmnjeO.jpg","assets/texturas-Bl2hRX1I.js","assets/transbordador-BUoUPCF-.js","assets/transbordador-DX2Y_rQL.webp","assets/undo-2-CoW2b_un.js","assets/web-Didhp50b.js","assets/web-Dq5JQtTZ.js","assets/zoom-out-DCX-w6Eh.js","audio/fichas/fichas_black_plate_en.mp3","audio/fichas/fichas_blue_brick_en.mp3","audio/fichas/fichas_brown_brick_en.mp3","audio/fichas/fichas_gray_round_brick_en.mp3","audio/fichas/fichas_green_brick_en.mp3","audio/fichas/fichas_green_slope_en.mp3","audio/fichas/fichas_light_blue_brick_en.mp3","audio/fichas/fichas_lime_brick_en.mp3","audio/fichas/fichas_lime_slope_en.mp3","audio/fichas/fichas_oops_try_again_en.mp3","audio/fichas/fichas_open_the_bag_en.mp3","audio/fichas/fichas_purple_brick_en.mp3","audio/fichas/fichas_red_brick_en.mp3","audio/fichas/fichas_red_slope_en.mp3","audio/fichas/fichas_white_brick_en.mp3","audio/fichas/fichas_yellow_brick_en.mp3","audio/fichas/fichas_yellow_wheel_en.mp3","audio/granja/granja_general_nombre_en.mp3","audio/granja/granja_general_nombre_es.mp3","icon-192.png","icon-512.png","manifest.webmanifest","marca/fichichas-fichas.svg","marca/fichichas-logo.svg"];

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
