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

const VERSION = "fichichas-1cfd099481";
const ARCHIVOS = ["./","apple-touch-icon.png","assets/Cuarto-DGGjzD-a.js","assets/JuegoClasic-B8Kmlxoh.js","assets/JuegoLibre-DhCr9LWt.js","assets/Libre3D-WsFaku84.js","assets/chevron-left-8DuLx-wj.js","assets/chevron-right-CCrkx87-.js","assets/clasic-gra_abeja-I5l13uFG.webp","assets/clasic-gra_bufalo-ndNQqu3E.webp","assets/clasic-gra_burro-C57TRECs.webp","assets/clasic-gra_caballo-BG2FV5Ev.webp","assets/clasic-gra_cabra-BcdqUMqX.webp","assets/clasic-gra_carnero-C9RRZBXe.webp","assets/clasic-gra_cerdo-CX-PJgFp.webp","assets/clasic-gra_gallina-BXKaGzW3.webp","assets/clasic-gra_gallo-xsET7TyM.webp","assets/clasic-gra_ganso-uAGNJIy4.webp","assets/clasic-gra_gato-DF1KpHWj.webp","assets/clasic-gra_lechon-onzLkmGz.webp","assets/clasic-gra_llama-IqlNaC-6.webp","assets/clasic-gra_oveja-Ct00-024.webp","assets/clasic-gra_pato-OIsrFCeq.webp","assets/clasic-gra_pavo-BLsoFBPo.webp","assets/clasic-gra_perropastor-Bo9X14ai.webp","assets/clasic-gra_ternero-DniQqVZE.webp","assets/clasic-gra_toro-DXf52CfT.webp","assets/clasic-gra_vaca-BU2GJL83.webp","assets/clasic-num_1-CypdnrOZ.webp","assets/clasic-num_10-DoSk8Asu.webp","assets/clasic-num_2-DcOBm62i.webp","assets/clasic-num_3-Bc82-0W8.webp","assets/clasic-num_4-D4eLWY2S.webp","assets/clasic-num_5-BMlFmPrR.webp","assets/clasic-num_6-jnqk8MRd.webp","assets/clasic-num_7-B5BJK4t5.webp","assets/clasic-num_8-Bb6hfFoh.webp","assets/clasic-num_9-DUWoGTUN.webp","assets/clasic-veh_avion-mvdn19af.webp","assets/clasic-veh_basura-BFttVqmQ.webp","assets/clasic-veh_busdoble-CetvDfPg.webp","assets/clasic-veh_busescolar-C2UHu80d.webp","assets/clasic-veh_camioneta-MDf3zttE.webp","assets/clasic-veh_campero-DJK7rqBa.webp","assets/clasic-veh_carreras-CGyK4u0O.webp","assets/clasic-veh_casarodante-Bc_c9LJS.webp","assets/clasic-veh_chiva-YfgNJlpW.webp","assets/clasic-veh_ferry-D6fGk_2G.webp","assets/clasic-veh_grua-8P5hnLbV.webp","assets/clasic-veh_mezcladora-vMbZna10.webp","assets/clasic-veh_montacargas-Br6qH7Nf.webp","assets/clasic-veh_moto-MtstEqjE.webp","assets/clasic-veh_mototaxi-B6OJeSSO.webp","assets/clasic-veh_patrulla-C9Te0ELD.webp","assets/clasic-veh_taxi-PzgOGYiH.webp","assets/clasic-veh_tractomula-BjgE8Xmo.webp","assets/clasic-veh_tranvia-BLBgHfyl.webp","assets/clasic-veh_trenbala-C1800S9y.webp","assets/cohete-por-dentro-CRoPpKS-.webp","assets/cohete-por-dentro-DplSJCR8.js","assets/cohete-redondo-DJT98HLi.webp","assets/cohete-redondo-JaJZpwob.js","assets/conectores-DCgrS4VR.js","assets/cuarto-DKt5jrhJ.jpg","assets/editor-Di3IIaM8.js","assets/escena-BsK7jcx_.js","assets/esp-astronauta-Dyg5gI8M.webp","assets/esp-aurora-BInbJXOl.webp","assets/esp-ballena-DNh-SZQ3.webp","assets/esp-brisa-CzYKyXiV.webp","assets/esp-capitana-jAMyErWD.webp","assets/esp-capsula-DKeAzJWP.webp","assets/esp-carguero-Du9nOMBP.webp","assets/esp-colibri-ENdxgibH.webp","assets/esp-cometa-C9aJHzpU.webp","assets/esp-girasol-BN72-jTA.webp","assets/esp-mando-XN-QJwTd.webp","assets/esp-manta-ClwaGCM8.webp","assets/esp-marciano-NWbVjR2I.webp","assets/esp-minera-Qxhb6djn.webp","assets/esp-platillo-CUm3y3ea.webp","assets/esp-remolcador-Bjci494M.webp","assets/esp-rescate-BAuuPNj4.webp","assets/esp-robot-CxxOEakZ.webp","assets/esp-taxi-CUH3KJtv.webp","assets/fichas-cad-DzBUvkBX.js","assets/historia-Cs0cBQZj.js","assets/index-Czsbt8y0.css","assets/index-D0EMTnTA.js","assets/nunito-cyrillic-ext-wght-normal-D4X5GqEv.woff2","assets/nunito-cyrillic-wght-normal-CY6AOgYE.woff2","assets/nunito-latin-ext-wght-normal-CXYtwYOx.woff2","assets/nunito-latin-wght-normal-BzFMHfZw.woff2","assets/nunito-vietnamese-wght-normal-U01xdrZh.woff2","assets/rotate-cw-CAPXANpv.js","assets/telas-B0qmnjeO.jpg","assets/transbordador-BUoUPCF-.js","assets/transbordador-DX2Y_rQL.webp","assets/undo-2-Bvko2_V1.js","assets/web-DthuyO-L.js","assets/web-oI78GO5D.js","assets/zoom-out-BmM_JGeh.js","audio/fichas/fichas_black_plate_en.mp3","audio/fichas/fichas_blue_brick_en.mp3","audio/fichas/fichas_brown_brick_en.mp3","audio/fichas/fichas_gray_round_brick_en.mp3","audio/fichas/fichas_green_brick_en.mp3","audio/fichas/fichas_green_slope_en.mp3","audio/fichas/fichas_light_blue_brick_en.mp3","audio/fichas/fichas_lime_brick_en.mp3","audio/fichas/fichas_lime_slope_en.mp3","audio/fichas/fichas_oops_try_again_en.mp3","audio/fichas/fichas_open_the_bag_en.mp3","audio/fichas/fichas_purple_brick_en.mp3","audio/fichas/fichas_red_brick_en.mp3","audio/fichas/fichas_red_slope_en.mp3","audio/fichas/fichas_white_brick_en.mp3","audio/fichas/fichas_yellow_brick_en.mp3","audio/fichas/fichas_yellow_wheel_en.mp3","audio/granja/granja_general_nombre_en.mp3","audio/granja/granja_general_nombre_es.mp3","icon-192.png","icon-512.png","manifest.webmanifest","marca/fichichas-fichas.svg","marca/fichichas-logo.svg"];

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
