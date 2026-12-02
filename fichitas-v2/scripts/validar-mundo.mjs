// Valida el JSON de un mundo y sus audios. Uso: node scripts/validar-mundo.mjs [mundo]
// Sale con código 1 si encuentra errores.
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { validarModelo } from "../src/armado/modelo.js";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const idMundo = process.argv[2] ?? "granja";
const rutaMundo = idMundo.endsWith(".json") ? resolve(idMundo) : resolve(raiz, `src/data/mundos/${idMundo}.json`);
const mundo = JSON.parse(readFileSync(rutaMundo, "utf8"));
const inicio = JSON.parse(readFileSync(resolve(raiz, "src/data/inicio.json"), "utf8"));

const errores = [];
const avisos = [];
const HEX = /^#[0-9A-Fa-f]{6}$/;

// ---- Piezas ----
const ids = mundo.piezas.map((p) => p.id);
const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
if (repetidos.length) errores.push(`ids de pieza repetidos: ${[...new Set(repetidos)].join(", ")}`);
const piezasIds = new Set(ids);

const enInicio = inicio.mundos.find((m) => m.id === mundo.id);
if (!enInicio) errores.push(`el mundo "${mundo.id}" no está en inicio.json`);
else if (enInicio.totalPiezas !== mundo.piezas.length)
  errores.push(`inicio.json dice ${enInicio.totalPiezas} piezas y el mundo tiene ${mundo.piezas.length}`);

const vocesUsadas = new Set();
const usar = (voz, donde) => {
  if (!voz) errores.push(`${donde}: falta un id de voz`);
  else vocesUsadas.add(voz);
};

let modelos = 0;
const sinModelo = [];
for (const p of mundo.piezas) {
  const donde = `pieza "${p.id}"`;
  if (!p.nombre?.es || !p.nombre?.en) errores.push(`${donde}: falta nombre en es o en`);
  const { x, y } = p.posicion ?? {};
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) errores.push(`${donde}: posición fuera de 0 a 1`);
  if (!p.forma?.length) errores.push(`${donde}: forma vacía`);
  for (const b of p.forma ?? []) {
    if (!HEX.test(b.color)) errores.push(`${donde}: color inválido "${b.color}"`);
    if (!(b.w > 0 && b.h > 0)) errores.push(`${donde}: ladrillo con tamaño inválido`);
  }
  for (const momento of ["inicio", "celebracion", "continuacion"]) usar(p.voces?.[momento], `${donde} (${momento})`);
  for (const extra of ["nombre", "pista"]) if (p.voces?.[extra]) usar(p.voces[extra], `${donde} (${extra})`);
  if (p.siguiente !== null && !piezasIds.has(p.siguiente))
    errores.push(`${donde}: "siguiente" apunta a "${p.siguiente}", que no existe`);
  if (p.escenaAlTerminar && !mundo.escenas?.[p.escenaAlTerminar])
    errores.push(`${donde}: la escena "${p.escenaAlTerminar}" no existe`);
  if (!(p.preview?.alto > 0 && p.preview.alto <= 1)) errores.push(`${donde}: falta "preview.alto" (fracción del alto del mundo)`);
  if (p.modelo) {
    const rutaModelo = resolve(raiz, `src/data/modelos/${p.modelo}.json`);
    if (!existsSync(rutaModelo)) errores.push(`${donde}: no existe el modelo src/data/modelos/${p.modelo}.json`);
    else {
      modelos++;
      errores.push(...validarModelo(JSON.parse(readFileSync(rutaModelo, "utf8")), `modelo "${p.modelo}"`));
    }
  } else sinModelo.push(p.id);
}
if (sinModelo.length) avisos.push(`piezas sin modelo de armado todavía (se completan al tocarlas): ${sinModelo.join(", ")}`);

// ---- Orden por defecto ----
const orden = mundo.orden ?? [];
if (orden.length !== piezasIds.size || orden.some((id) => !piezasIds.has(id)) || new Set(orden).size !== orden.length)
  errores.push("el orden debe incluir cada pieza exactamente una vez");

// ---- Escenas ----
const escenas = mundo.escenas ?? {};
if (!piezasIds.has(escenas.primeraSugerencia)) errores.push("escenas.primeraSugerencia no es una pieza");
const recorrer = (valor, donde) => {
  if (Array.isArray(valor)) valor.forEach((item, i) => usar(item?.voz, `${donde}[${i}]`));
  else if (valor && typeof valor === "object") for (const [k, v] of Object.entries(valor)) recorrer(v, `${donde}.${k}`);
};
for (const [nombre, valor] of Object.entries(escenas)) if (nombre !== "primeraSugerencia") recorrer(valor, `escena "${nombre}"`);
for (const nombre of ["primeraVisita", "regreso", "eleccion", "final", "salir", "despedida"])
  if (!escenas[nombre]) errores.push(`falta la escena "${nombre}"`);

// ---- Audios ----
const rutaManifiesto = resolve(raiz, `src/data/audios/${mundo.id}.json`);
if (!existsSync(rutaManifiesto)) {
  errores.push(`no existe el manifiesto de audios src/data/audios/${mundo.id}.json`);
} else {
  const audios = JSON.parse(readFileSync(rutaManifiesto, "utf8")).audios ?? [];
  const porId = new Map(audios.map((a) => [a.id, a]));
  for (const v of vocesUsadas)
    for (const idioma of ["es", "en"]) if (!porId.has(`${v}_${idioma}`)) errores.push(`falta el audio ${v}_${idioma}`);
  for (const a of audios)
    if (!existsSync(resolve(raiz, `public/audio/${mundo.id}/${a.archivo}`))) errores.push(`falta el archivo ${a.archivo}`);
  const sinUso = [...new Set(audios.map((a) => a.id.replace(/_(es|en)$/, "")))].filter((v) => !vocesUsadas.has(v));
  if (sinUso.length) avisos.push(`audios sin usar todavía: ${sinUso.join(", ")}`);
}

for (const a of avisos) console.log(`aviso: ${a}`);
if (errores.length) {
  for (const e of errores) console.error(`error: ${e}`);
  console.error(`\n${errores.length} error(es) en ${mundo.id}`);
  process.exit(1);
}
console.log(`ok: ${mundo.id} válido (${mundo.piezas.length} piezas, ${modelos} con modelo de armado, ${vocesUsadas.size} voces con audio es/en)`);
