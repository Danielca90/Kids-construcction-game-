// Valida el JSON de un mundo. Uso: node scripts/validar-mundo.mjs [ruta.json]
// Sale con código 1 si encuentra errores.
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ruta = resolve(process.argv[2] ?? resolve(raiz, "src/data/mundos/granja.json"));
const mundo = JSON.parse(readFileSync(ruta, "utf8"));
const inicio = JSON.parse(readFileSync(resolve(raiz, "src/data/inicio.json"), "utf8"));

const errores = [];
const avisos = [];
const HEX = /^#[0-9A-Fa-f]{6}$/;
const VOZ = new RegExp(`^${mundo.id}_[a-z]+_[a-z]+$`);

// Ids únicos entre fondo y piezas
const ids = [...(mundo.fondo ?? []), ...(mundo.piezas ?? [])].map((e) => e.id);
const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
if (repetidos.length) errores.push(`ids repetidos: ${[...new Set(repetidos)].join(", ")}`);

// Total de piezas coincide con inicio.json
const enInicio = inicio.mundos.find((m) => m.id === mundo.id);
if (!enInicio) errores.push(`el mundo "${mundo.id}" no está en inicio.json`);
else if (enInicio.totalPiezas !== mundo.piezas.length)
  errores.push(`inicio.json dice ${enInicio.totalPiezas} piezas y el mundo tiene ${mundo.piezas.length}`);

// Piezas
const vocesUsadas = [];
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
  for (const v of [p.sonido, p.voces?.nombre, p.voces?.dato]) {
    if (!v) errores.push(`${donde}: falta un id de voz o sonido`);
    else if (!VOZ.test(v)) errores.push(`${donde}: id de voz "${v}" no sigue ${mundo.id}_[pieza]_[tipo]`);
    else vocesUsadas.push(v);
  }
}

// Misiones
const piezasIds = new Set(mundo.piezas.map((p) => p.id));
const misionIds = mundo.misiones.map((m) => m.id);
if (new Set(misionIds).size !== misionIds.length) errores.push("ids de misión repetidos");
const objetivos = mundo.misiones.map((m) => m.pieza);
if (new Set(objetivos).size !== objetivos.length) errores.push("dos misiones apuntan a la misma pieza");
for (const m of mundo.misiones) {
  if (!piezasIds.has(m.pieza)) errores.push(`misión "${m.id}": la pieza "${m.pieza}" no existe`);
  if (!m.textoInstruccion || !m.textoExito) errores.push(`misión "${m.id}": faltan textos de Pío`);
  for (const v of [m.vozInstruccion, m.vozExito]) {
    if (!VOZ.test(v ?? "")) errores.push(`misión "${m.id}": id de voz "${v}" no sigue el patrón`);
    else vocesUsadas.push(v);
  }
}

if (!mundo.cierre?.texto || !mundo.cierre?.vozFinal) errores.push("falta el texto o la voz de cierre");

// Audios: solo si ya existe el manifiesto
const manifiesto = resolve(raiz, `public/audio/${mundo.id}/audios.json`);
if (existsSync(manifiesto)) {
  const audios = JSON.parse(readFileSync(manifiesto, "utf8")).audios ?? [];
  const disponibles = new Set(audios.map((a) => a.id));
  for (const v of vocesUsadas)
    for (const idioma of ["es", "en"])
      if (!disponibles.has(`${v}_${idioma}`)) avisos.push(`falta audio ${v}_${idioma}`);
} else {
  avisos.push(`no hay manifiesto de audios todavía (${manifiesto.replace(raiz + "/", "")}); no se revisan audios`);
}

for (const a of avisos) console.log(`aviso: ${a}`);
if (errores.length) {
  for (const e of errores) console.error(`error: ${e}`);
  console.error(`\n${errores.length} error(es) en ${mundo.id}`);
  process.exit(1);
}
console.log(`ok: ${mundo.id} válido (${mundo.piezas.length} piezas, ${mundo.misiones.length} misiones)`);
