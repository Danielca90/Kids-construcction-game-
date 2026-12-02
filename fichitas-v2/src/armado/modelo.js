// Modelos de armado: lista de pasos en orden físico, sin imágenes.
// Los genera el importador de Studio (scripts/importar-studio.mjs) o se escriben a mano.
//
// Formato (src/data/modelos/<id>.json):
// {
//   "id": "tractor",
//   "version": 1,
//   "origen": "studio",
//   "nivel": 1,                    // 1 a 5; desde el 4 la bandeja trae una ficha de más
//   "pasos": [ { "forma": "ladrillo", "w": 4, "h": 3, "color": "#3059a1", "x": 0, "y": 0 }, ... ],
//   "sobres": [0, 8]               // opcional: índice del primer paso de cada sobre
// }
// Este módulo no usa Phaser: también lo usa el validador en Node.

import { FORMAS } from "./fichas.js";

const HEX = /^#[0-9a-fA-F]{6}$/;
export const FICHAS_POR_SOBRE = 8;

export function validarModelo(m, nombre = m?.id ?? "modelo") {
  const errores = [];
  if (!m || typeof m !== "object") return [`${nombre}: no es un objeto`];
  if (!m.id) errores.push(`${nombre}: falta "id"`);
  if (m.version !== 1) errores.push(`${nombre}: "version" debe ser 1`);
  if (!Array.isArray(m.pasos) || m.pasos.length === 0) errores.push(`${nombre}: no tiene pasos`);
  (m.pasos ?? []).forEach((p, i) => {
    const d = `${nombre} paso ${i + 1}`;
    if (!FORMAS[p.forma]) errores.push(`${d}: forma desconocida "${p.forma}"`);
    // La rueda puede medir medio botón de más (su ancho es el diámetro).
    const pasoW = p.forma === "rueda" ? 0.5 : 1;
    if (!(Number.isInteger(p.w / pasoW) && p.w >= 1 && p.w <= 16)) errores.push(`${d}: ancho inválido`);
    if (!(Number.isInteger(p.h) && p.h >= 1 && p.h <= 30)) errores.push(`${d}: alto inválido`);
    if (!Number.isInteger(p.x * 2) || !Number.isInteger(p.y) || p.y < 0) errores.push(`${d}: posición fuera de la cuadrícula`);
    if (!HEX.test(p.color ?? "")) errores.push(`${d}: color inválido "${p.color}"`);
  });
  if (m.sobres && (!Array.isArray(m.sobres) || m.sobres[0] !== 0 || m.sobres.some((s, i) => i && s <= m.sobres[i - 1])))
    errores.push(`${nombre}: "sobres" debe empezar en 0 y crecer`);
  return errores;
}

// Firma corta del contenido: si el modelo cambia, un armado a medias no se retoma.
function firmaDe(pasos) {
  const texto = JSON.stringify(pasos.map((p) => [p.forma, p.w, p.h, p.color, p.x, p.y, p.plano ?? 0, p.dir ?? 0]));
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// Deja el modelo listo para el motor: x desde 0, medidas totales, sobres y firma.
export function prepararModelo(m) {
  const errores = validarModelo(m);
  if (errores.length) throw new Error(errores.join("\n"));
  const minX = Math.min(...m.pasos.map((p) => p.x));
  const pasos = m.pasos.map((p) => ({ ...p, x: p.x - minX, alto: p.forma === "rueda" ? p.w / (3.2 / 8) : p.h }));
  const columnas = Math.max(...pasos.map((p) => p.x + p.w));
  const filas = Math.max(...pasos.map((p) => p.y + p.alto));
  const sobres = m.sobres ?? [0];
  return { ...m, nivel: m.nivel ?? 1, pasos, columnas, filas, sobres, firma: firmaDe(pasos) };
}
