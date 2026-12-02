// Convierte un modelo guardado por Fichitas Studio (Archivo → Guardar modelo JSON)
// en un modelo del motor de armado. Lo usa scripts/importar-studio.mjs.
//
// Studio trabaja en 3D y en milímetros:
//   pieces: [{ id, asset, position: [x, y, z], connection?, turns? }]
//   position = centro en X y Z, base en Y.  asset = "tipo_LxW_hH_dD_tT_fF_sS_oO_rrggbb".
// El juego arma en 2D, de frente: se descarta la profundidad (Z), X pasa a botones
// (8 mm) e Y a placas (3,2 mm). El color se conserva tal cual.

const MM_BOTON = 8;
const MM_PLACA = 3.2;
const TOLERANCIA = 0.15; // fracción de botón o de placa aceptada al redondear

export function leerAsset(asset) {
  const c = String(asset).split("_");
  if (c.length !== 9) return null;
  const [l, w] = c[1].split("x").map(Number);
  const num = (s) => Number(s.slice(1));
  return {
    tipo: c[0],
    l,
    w,
    h: num(c[2]),
    d: num(c[3]),
    t: num(c[4]),
    plano: num(c[5]),
    conecta: c[6] === "s1",
    color: `#${c[8]}`.toLowerCase(),
  };
}

// Forma del juego y medidas de frente (en mm) de una ficha de Studio.
function formaDeFrente(a, giros) {
  const deLado = giros % 2 === 1; // de lado se ve la profundidad, no el largo
  const largo = (deLado ? a.w : a.l) * MM_BOTON;
  switch (a.tipo) {
    case "brick":
    case "chassis":
      return { forma: a.h === 1 ? "placa" : "ladrillo", anchoMm: largo, h: a.h };
    case "plate":
    case "jumper":
      return { forma: "placa", anchoMm: largo, h: a.h };
    case "tile":
      return { forma: "liso", anchoMm: largo, h: a.h };
    case "grille":
      return { forma: "rejilla", anchoMm: largo, h: a.h };
    case "slope":
    case "curve": {
      if (deLado) return { forma: "ladrillo", anchoMm: largo, h: a.h, aviso: "teja vista de lado: se dibuja como ladrillo" };
      // En Studio, sin girar, el lado alto (plano) queda a la izquierda.
      return { forma: a.tipo === "slope" ? "teja" : "curva", anchoMm: largo, h: a.h, plano: a.plano, dir: giros === 2 ? -1 : 1 };
    }
    case "round":
      return { forma: "redondo", anchoMm: Math.max(MM_BOTON, a.d), h: a.h };
    case "wheel":
    case "rim":
      return { forma: "rueda", anchoMm: a.d, rueda: true };
    default:
      return null;
  }
}

function aCuadricula(valor, paso, donde, avisos, medio = false) {
  const unidades = valor / paso;
  const redondo = medio ? Math.round(unidades * 2) / 2 : Math.round(unidades);
  if (Math.abs(unidades - redondo) > TOLERANCIA) avisos.push(`${donde}: fuera de la cuadrícula (${unidades.toFixed(2)}), se ajustó a ${redondo}`);
  return redondo;
}

export function importarStudio(studio, { id, nombre, nivel } = {}) {
  const avisos = [];
  const errores = [];
  const piezas = Array.isArray(studio?.pieces) ? studio.pieces : [];
  if (!piezas.length) errores.push("el modelo de Studio no tiene piezas");

  // Orden físico, igual que el exportador de Studio: por altura y luego por orden de colocación.
  const ordenadas = piezas
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (Math.abs(a.p.position[1] - b.p.position[1]) > 0.001 ? a.p.position[1] - b.p.position[1] : a.i - b.i))
    .map(({ p }) => p);

  const pasos = [];
  for (const p of ordenadas) {
    const donde = `pieza ${p.id} (${p.asset})`;
    const a = leerAsset(p.asset);
    if (!a) {
      errores.push(`${donde}: no es una ficha paramétrica de Studio`);
      continue;
    }
    const giros = (((p.turns ?? 0) % 4) + 4) % 4;
    const f = formaDeFrente(a, giros);
    if (!f) {
      errores.push(`${donde}: el tipo "${a.tipo}" todavía no tiene forma en el juego`);
      continue;
    }
    if (f.aviso) avisos.push(`${donde}: ${f.aviso}`);
    const [cx, base, z] = p.position;
    const w = f.rueda ? Math.round((f.anchoMm / MM_BOTON) * 2) / 2 : Math.round(f.anchoMm / MM_BOTON);
    const x = aCuadricula(cx - f.anchoMm / 2, MM_BOTON, donde, avisos, f.rueda);
    const y = aCuadricula(base, MM_PLACA, donde, avisos);
    const paso = { forma: f.forma, w, h: f.rueda ? Math.max(1, Math.round(f.anchoMm / MM_PLACA)) : f.h, color: a.color, x, y };
    if (f.plano !== undefined) paso.plano = f.plano;
    if (f.dir !== undefined) paso.dir = f.dir;
    paso._z = z;
    pasos.push(paso);
  }

  // De frente, una ficha tapada por completo por otra que está delante no se ve: se quita.
  const alto = (s) => (s.forma === "rueda" ? s.w / (MM_PLACA / MM_BOTON) : s.h);
  const visibles = pasos.filter((s, i) => {
    const tapa = pasos.find(
      (o, j) => j !== i && o._z > s._z && o.x <= s.x && o.x + o.w >= s.x + s.w && o.y <= s.y && o.y + alto(o) >= s.y + alto(s),
    );
    if (tapa) avisos.push(`una ficha ${s.forma} en (${s.x}, ${s.y}) queda escondida detrás de otra: no entra al juego`);
    return !tapa;
  });
  for (const s of visibles) delete s._z;

  const minX = Math.min(...visibles.map((s) => s.x));
  for (const s of visibles) s.x -= minX;

  const n = visibles.length;
  const sobres = [];
  if (n > 10) for (let i = 0; i < n; i += 8) sobres.push(i);

  const modelo = {
    id,
    ...(nombre ? { nombre } : {}),
    version: 1,
    origen: "studio",
    nivel: nivel ?? (n <= 6 ? 1 : n <= 12 ? 2 : n <= 20 ? 3 : 4),
    pasos: visibles,
    ...(sobres.length > 1 ? { sobres } : {}),
  };
  return { modelo, avisos, errores };
}
