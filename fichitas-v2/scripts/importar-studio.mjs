// Importa modelos de Fichitas Studio al juego.
//
// Uso:
//   npm run importar-studio                  → importa todos los modelos-studio/*.studio.json
//   npm run importar-studio -- tractor arbol → solo esos
//   npm run importar-studio -- ruta/a/archivo.json tractor   → un archivo con otro nombre
//
// Cada modelo de Studio (Archivo → Guardar modelo JSON) se guarda en
// modelos-studio/<id>.studio.json y se convierte en src/data/modelos/<id>.json.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { importarStudio } from "../src/armado/importarStudio.js";
import { validarModelo } from "../src/armado/modelo.js";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const carpetaStudio = resolve(raiz, "modelos-studio");
const carpetaModelos = resolve(raiz, "src/data/modelos");
mkdirSync(carpetaModelos, { recursive: true });

const args = process.argv.slice(2);
let trabajos;
if (args.length === 2 && args[0].endsWith(".json")) {
  trabajos = [{ archivo: resolve(args[0]), id: args[1] }];
} else if (args.length) {
  trabajos = args.map((id) => ({ archivo: resolve(carpetaStudio, `${id}.studio.json`), id }));
} else {
  trabajos = readdirSync(carpetaStudio)
    .filter((f) => f.endsWith(".studio.json"))
    .map((f) => ({ archivo: resolve(carpetaStudio, f), id: basename(f, ".studio.json") }));
}

let fallos = 0;
for (const { archivo, id } of trabajos) {
  if (!existsSync(archivo)) {
    console.error(`error: no existe ${archivo}`);
    fallos++;
    continue;
  }
  const studio = JSON.parse(readFileSync(archivo, "utf8"));
  const { modelo, avisos, errores } = importarStudio(studio, { id });
  errores.push(...validarModelo(modelo, id));
  for (const a of avisos) console.log(`aviso (${id}): ${a}`);
  if (errores.length) {
    for (const e of errores) console.error(`error (${id}): ${e}`);
    fallos++;
    continue;
  }
  writeFileSync(resolve(carpetaModelos, `${id}.json`), JSON.stringify(modelo, null, 2) + "\n");
  console.log(`ok: ${id} → src/data/modelos/${id}.json (${modelo.pasos.length} fichas, nivel ${modelo.nivel})`);
}
process.exit(fallos ? 1 : 0);
