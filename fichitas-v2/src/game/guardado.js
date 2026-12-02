// Guardado del progreso en el dispositivo (localStorage), con versión.
//
// Estructura:
// {
//   version: 1,
//   mundos: {
//     granja: {
//       construidas: ["tractor", ...],             // piezas terminadas en el mundo
//       armado: { tractor: { paso: 4, firma: "…" } } // armados a medias
//     }
//   }
// }
//
// La firma del modelo evita retomar un armado viejo si el modelo cambió
// (por ejemplo, después de rehacerlo en Studio): en ese caso empieza de cero.

const CLAVE = "fichitas.v2";
const VERSION = 1;

function vacio() {
  return { version: VERSION, mundos: {} };
}

let datos = cargar();

function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return vacio();
    const d = JSON.parse(crudo);
    if (d?.version !== VERSION || typeof d.mundos !== "object") return vacio();
    return d;
  } catch {
    return vacio();
  }
}

function escribir() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Navegación privada o almacenamiento lleno: el juego sigue, solo no guarda.
  }
}

function mundo(id) {
  datos.mundos[id] ??= { construidas: [], armado: {} };
  datos.mundos[id].armado ??= {};
  return datos.mundos[id];
}

export function leerConstruidas(mundoId) {
  return [...mundo(mundoId).construidas];
}

export function guardarConstruidas(mundoId, piezas) {
  mundo(mundoId).construidas = [...piezas];
  escribir();
}

// Paso en el que quedó un armado a medias (0 si no hay o si el modelo cambió).
export function leerArmado(mundoId, piezaId, firma) {
  const a = mundo(mundoId).armado[piezaId];
  return a && a.firma === firma ? a.paso : 0;
}

export function guardarArmado(mundoId, piezaId, firma, paso) {
  const m = mundo(mundoId);
  if (paso > 0) m.armado[piezaId] = { paso, firma };
  else delete m.armado[piezaId];
  escribir();
}

export function borrarTodo() {
  datos = vacio();
  escribir();
}
