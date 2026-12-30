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

const VERSION = "fichichas-c0f358f7dd";
const ARCHIVOS = ["./","apple-touch-icon.png","assets/Cuarto-CNp-nE_U.js","assets/JuegoClasic-C13QFrWW.js","assets/JuegoLibre-CzBh4X_w.js","assets/Libre3D-Cmr78vji.js","assets/cohete-por-dentro-DplSJCR8.js","assets/cohete-redondo-JaJZpwob.js","assets/conectores-DTKMWmtJ.js","assets/cuarto-DKt5jrhJ.jpg","assets/editor-l3ZTEJ5M.js","assets/escena-CHNjn4BU.js","assets/fichas-cad-BTVjhNzz.js","assets/index-DJ9PfFS7.css","assets/index-DLDyTkon.js","assets/mundos/granja/fondo.webp","assets/mundos/granja/ilustracion_portada.webp","assets/mundos/granja/objetos/arbol.webp","assets/mundos/granja/objetos/arbol_gris.webp","assets/mundos/granja/objetos/cerditos.webp","assets/mundos/granja/objetos/cerditos_gris.webp","assets/mundos/granja/objetos/gallina.webp","assets/mundos/granja/objetos/gallina_gris.webp","assets/mundos/granja/objetos/granja.webp","assets/mundos/granja/objetos/granja_gris.webp","assets/mundos/granja/objetos/luna.webp","assets/mundos/granja/objetos/luna_gris.webp","assets/mundos/granja/objetos/pajaro.webp","assets/mundos/granja/objetos/pajaro_gris.webp","assets/mundos/granja/objetos/sol.webp","assets/mundos/granja/objetos/sol_gris.webp","assets/mundos/granja/objetos/tractor.webp","assets/mundos/granja/objetos/tractor_gris.webp","assets/mundos/granja/objetos/vaca.webp","assets/mundos/granja/objetos/vaca_gris.webp","assets/nunito-cyrillic-ext-wght-normal-D4X5GqEv.woff2","assets/nunito-cyrillic-wght-normal-CY6AOgYE.woff2","assets/nunito-latin-ext-wght-normal-CXYtwYOx.woff2","assets/nunito-latin-wght-normal-BzFMHfZw.woff2","assets/nunito-vietnamese-wght-normal-U01xdrZh.woff2","assets/prueba-estilo/arbol.png","assets/prueba-estilo/granja.png","assets/prueba-estilo/ladrillo.png","assets/prueba-estilo/logo.png","assets/prueba-estilo/pajaro.png","assets/prueba-estilo/peca.png","assets/prueba-estilo/rampa.png","assets/prueba-estilo/rueda.png","assets/prueba-estilo/tractor.png","assets/telas-B0qmnjeO.jpg","assets/web-DD4R6VDY.js","assets/web-ui9vHxAu.js","assets/zoom-out-BityKepH.js","audio/fichas/fichas_black_plate_en.mp3","audio/fichas/fichas_blue_brick_en.mp3","audio/fichas/fichas_brown_brick_en.mp3","audio/fichas/fichas_gray_round_brick_en.mp3","audio/fichas/fichas_green_brick_en.mp3","audio/fichas/fichas_green_slope_en.mp3","audio/fichas/fichas_light_blue_brick_en.mp3","audio/fichas/fichas_lime_brick_en.mp3","audio/fichas/fichas_lime_slope_en.mp3","audio/fichas/fichas_oops_try_again_en.mp3","audio/fichas/fichas_open_the_bag_en.mp3","audio/fichas/fichas_purple_brick_en.mp3","audio/fichas/fichas_red_brick_en.mp3","audio/fichas/fichas_red_slope_en.mp3","audio/fichas/fichas_white_brick_en.mp3","audio/fichas/fichas_yellow_brick_en.mp3","audio/fichas/fichas_yellow_wheel_en.mp3","audio/granja/granja_arbol_cierre_en.mp3","audio/granja/granja_arbol_cierre_es.mp3","audio/granja/granja_arbol_dato_en.mp3","audio/granja/granja_arbol_dato_es.mp3","audio/granja/granja_arbol_intro_en.mp3","audio/granja/granja_arbol_intro_es.mp3","audio/granja/granja_cerditos_cierre_en.mp3","audio/granja/granja_cerditos_cierre_es.mp3","audio/granja/granja_cerditos_intro_en.mp3","audio/granja/granja_cerditos_intro_es.mp3","audio/granja/granja_cerditos_sonido_en.mp3","audio/granja/granja_cerditos_sonido_es.mp3","audio/granja/granja_gallina_cierre_en.mp3","audio/granja/granja_gallina_cierre_es.mp3","audio/granja/granja_gallina_dato_en.mp3","audio/granja/granja_gallina_dato_es.mp3","audio/granja/granja_gallina_intro_en.mp3","audio/granja/granja_gallina_intro_es.mp3","audio/granja/granja_general_cierre_01_en.mp3","audio/granja/granja_general_cierre_01_es.mp3","audio/granja/granja_general_cierre_02_en.mp3","audio/granja/granja_general_cierre_02_es.mp3","audio/granja/granja_general_cierre_03_en.mp3","audio/granja/granja_general_cierre_03_es.mp3","audio/granja/granja_general_cierre_04_en.mp3","audio/granja/granja_general_cierre_04_es.mp3","audio/granja/granja_general_dato_01_en.mp3","audio/granja/granja_general_dato_01_es.mp3","audio/granja/granja_general_dato_02_en.mp3","audio/granja/granja_general_dato_02_es.mp3","audio/granja/granja_general_dato_03_en.mp3","audio/granja/granja_general_dato_03_es.mp3","audio/granja/granja_general_intro_01_en.mp3","audio/granja/granja_general_intro_01_es.mp3","audio/granja/granja_general_intro_02_en.mp3","audio/granja/granja_general_intro_02_es.mp3","audio/granja/granja_general_intro_03_en.mp3","audio/granja/granja_general_intro_03_es.mp3","audio/granja/granja_general_mision_en.mp3","audio/granja/granja_general_mision_es.mp3","audio/granja/granja_general_nombre_en.mp3","audio/granja/granja_general_nombre_es.mp3","audio/granja/granja_granja_cierre_en.mp3","audio/granja/granja_granja_cierre_es.mp3","audio/granja/granja_granja_dato_01_en.mp3","audio/granja/granja_granja_dato_01_es.mp3","audio/granja/granja_granja_dato_02_en.mp3","audio/granja/granja_granja_dato_02_es.mp3","audio/granja/granja_granja_intro_01_en.mp3","audio/granja/granja_granja_intro_01_es.mp3","audio/granja/granja_granja_intro_02_en.mp3","audio/granja/granja_granja_intro_02_es.mp3","audio/granja/granja_granja_nombre_en.mp3","audio/granja/granja_granja_nombre_es.mp3","audio/granja/granja_luna_cierre_en.mp3","audio/granja/granja_luna_cierre_es.mp3","audio/granja/granja_luna_dato_en.mp3","audio/granja/granja_luna_dato_es.mp3","audio/granja/granja_luna_intro_en.mp3","audio/granja/granja_luna_intro_es.mp3","audio/granja/granja_pajaro_cierre_en.mp3","audio/granja/granja_pajaro_cierre_es.mp3","audio/granja/granja_pajaro_intro_en.mp3","audio/granja/granja_pajaro_intro_es.mp3","audio/granja/granja_pajaro_mision_en.mp3","audio/granja/granja_pajaro_mision_es.mp3","audio/granja/granja_sol_cierre_en.mp3","audio/granja/granja_sol_cierre_es.mp3","audio/granja/granja_sol_dato_en.mp3","audio/granja/granja_sol_dato_es.mp3","audio/granja/granja_sol_intro_en.mp3","audio/granja/granja_sol_intro_es.mp3","audio/granja/granja_tractor_cierre_01_en.mp3","audio/granja/granja_tractor_cierre_01_es.mp3","audio/granja/granja_tractor_cierre_02_en.mp3","audio/granja/granja_tractor_cierre_02_es.mp3","audio/granja/granja_tractor_cierre_03_en.mp3","audio/granja/granja_tractor_cierre_03_es.mp3","audio/granja/granja_tractor_dato_en.mp3","audio/granja/granja_tractor_dato_es.mp3","audio/granja/granja_tractor_intro_en.mp3","audio/granja/granja_tractor_intro_es.mp3","audio/granja/granja_tractor_mision_en.mp3","audio/granja/granja_tractor_mision_es.mp3","audio/granja/granja_vaca_cierre_en.mp3","audio/granja/granja_vaca_cierre_es.mp3","audio/granja/granja_vaca_dato_en.mp3","audio/granja/granja_vaca_dato_es.mp3","audio/granja/granja_vaca_intro_en.mp3","audio/granja/granja_vaca_intro_es.mp3","icon-192.png","icon-512.png","manifest.webmanifest","marca/fichichas-fichas.svg","marca/fichichas-logo.svg"];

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
