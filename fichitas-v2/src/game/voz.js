import { EventBus } from "./EventBus.js";
import audiosGranja from "../data/audios/granja.json";
import audiosFichas from "../data/audios/fichas.json";

// Sistema de voz: un solo canal de audio, frases en cola, interrupción y
// desbloqueo para iPhone (Safari solo deja sonar audio después de un toque).
//
// decir([{ voz, hablante }]) reproduce en orden y emite "peca:dice" con el texto
// de cada frase. Devuelve una promesa: true si terminó, false si la interrumpieron.

const MANIFIESTOS = { granja: audiosGranja };
const audios = new Map();
for (const m of Object.values(MANIFIESTOS)) {
  for (const a of m.audios) audios.set(a.id, { ...a, ruta: `${import.meta.env.BASE_URL}audio/${m.mundo}/${a.archivo}` });
}

let idioma = "es";
let generacion = 0; // cambia en cada interrupción: las colas viejas se detienen
let protegida = false; // durante una escena protegida, los toques no la interrumpen
let ultima = [];
let desbloqueado = false;
const canal = typeof Audio !== "undefined" ? new Audio() : null;

export function setIdioma(nuevo) {
  idioma = nuevo === "en" ? "en" : "es";
}

export function desbloquearAudio() {
  if (!canal || desbloqueado) return;
  const primero = audios.values().next().value;
  if (!primero) return;
  canal.muted = true;
  canal.src = primero.ruta;
  canal
    .play()
    .then(() => {
      canal.pause();
      canal.muted = false;
      desbloqueado = true;
    })
    .catch(() => {
      canal.muted = false;
    });
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

function reproducirUna(item) {
  const a = audios.get(`${item.voz}_${idioma}`);
  if (!a) {
    if (import.meta.env.DEV) console.info("[voz sin audio]", item.voz);
    return Promise.resolve();
  }
  EventBus.emit("peca:dice", { texto: a.texto, hablante: item.hablante ?? "peca" });
  if (!canal) return Promise.resolve();
  return new Promise((resolver) => {
    let listo = false;
    const fin = () => {
      if (listo) return;
      listo = true;
      clearTimeout(seguro);
      resolver();
    };
    const seguro = setTimeout(fin, 20000); // por si el navegador nunca avisa el final
    canal.onended = fin;
    canal.onerror = fin;
    canal.src = a.ruta;
    canal.play().catch(fin);
  });
}

// items: lista de { voz, hablante? } o de ids sueltos.
export async function decir(items, { proteger = false } = {}) {
  if (protegida) return false;
  const lista = items.map((i) => (typeof i === "string" ? { voz: i } : i)).filter((i) => i?.voz);
  const gen = ++generacion;
  canal?.pause();
  ultima = lista;
  protegida = proteger;
  try {
    for (let i = 0; i < lista.length; i++) {
      if (gen !== generacion) return false;
      await reproducirUna(lista[i]);
      if (gen !== generacion) return false;
      if (i < lista.length - 1) await pausa(350);
    }
    return gen === generacion;
  } finally {
    if (gen === generacion) protegida = false;
  }
}

// Detiene todo, incluso una escena protegida (por ejemplo, al salir del mundo).
export function callar() {
  generacion++;
  protegida = false;
  canal?.pause();
}

// true mientras Peca o Romeo están hablando.
export function hablando() {
  return !!canal && !canal.paused && !canal.ended;
}

export function repetirUltimo() {
  return decir(ultima);
}

// Frases cortas en inglés del armado ("Green brick!", "Open the bag!"), buscadas por su texto.
const frasesIngles = new Map(
  audiosFichas.audios.map((a) => [a.texto, `${import.meta.env.BASE_URL}audio/${audiosFichas.mundo}/${a.archivo}`]),
);

// Suena la frase grabada si existe y Peca no está hablando. Devuelve false si no hay audio,
// para que quien llama use la voz del sistema.
export function decirIngles(texto) {
  const ruta = frasesIngles.get(texto);
  if (!ruta || !canal) return false;
  if (hablando()) return true;
  canal.onended = null;
  canal.onerror = null;
  canal.src = ruta;
  canal.play().catch(() => {});
  return true;
}

// Compatibilidad: una sola frase por id.
export function reproducirVoz(id) {
  return decir([{ voz: id }]);
}
