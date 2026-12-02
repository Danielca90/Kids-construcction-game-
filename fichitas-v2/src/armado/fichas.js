// Fichas paramétricas del motor de armado.
//
// Unidades (iguales a las del clásico y a las de Studio):
//   x: botones (1 botón = 8 mm)   ·   y: placas (1 placa = 3,2 mm; 3 placas = 1 ladrillo)
// Cada ficha se describe solo con parámetros; el juego la dibuja. No hay imágenes.
//
// Ficha: { forma, w, h, color, plano?, dir? }
//   forma  ladrillo | placa | liso | rejilla | teja | curva | redondo | rueda
//   w      ancho en botones (en la rueda: diámetro en botones)
//   h      alto en placas
//   color  "#rrggbb"
//   plano  (teja y curva) botones planos en el lado alto
//   dir    (teja y curva) 1 = el lado alto a la izquierda, -1 = a la derecha

export const PLACA = 3.2 / 8; // alto de una placa medido en botones
const BOTON_ANCHO = 4.8 / 8;
const BOTON_ALTO = 1.7 / 8;

export const FORMAS = {
  ladrillo: { es: "ladrillo", en: "brick", botones: true },
  placa: { es: "placa", en: "plate", botones: true },
  liso: { es: "liso", en: "tile", botones: false },
  rejilla: { es: "rejilla", en: "grille", botones: false },
  teja: { es: "teja", en: "slope", botones: true },
  curva: { es: "curva", en: "curved brick", botones: false },
  redondo: { es: "redondo", en: "round brick", botones: true },
  rueda: { es: "rueda", en: "wheel", botones: false },
};

// Colores con nombre, para decirlos en inglés. Incluye la paleta de Studio y la del clásico.
const NOMBRES_COLOR = [
  ["#d9281c", "rojo", "red"],
  ["#be3445", "rojo", "red"],
  ["#fac80a", "amarillo", "yellow"],
  ["#e6ae19", "amarillo", "yellow"],
  ["#fe8a18", "naranja", "orange"],
  ["#0055bf", "azul", "blue"],
  ["#3059a1", "azul", "blue"],
  ["#9fd8f2", "celeste", "light blue"],
  ["#49a0b7", "celeste", "light blue"],
  ["#00a33a", "verde", "green"],
  ["#257969", "verde", "green"],
  ["#82a83a", "verde claro", "lime"],
  ["#a5ca18", "verde claro", "lime"],
  ["#184632", "verde oscuro", "dark green"],
  ["#7c4e2a", "café", "brown"],
  ["#e4cd9e", "beige", "tan"],
  ["#e6ded1", "blanco", "white"],
  ["#f4f4f4", "blanco", "white"],
  ["#a0a5a9", "gris", "gray"],
  ["#94989b", "gris", "gray"],
  ["#34383d", "negro", "black"],
  ["#272a2d", "negro", "black"],
  ["#8a4fc7", "morado", "purple"],
  ["#a26db1", "morado", "purple"],
  ["#ff8ec6", "rosado", "pink"],
];

const aRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const aNum = (hex) => parseInt(hex.slice(1), 16);
const aHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const oscurecer = (hex, f = 0.72) => aHex(aRgb(hex).map((v) => v * f));
export const aclarar = (hex, f = 0.35) => aHex(aRgb(hex).map((v) => v + (255 - v) * f));

export function nombreColor(hex) {
  const [r, g, b] = aRgb(hex);
  let mejor = NOMBRES_COLOR[0];
  let dist = Infinity;
  for (const fila of NOMBRES_COLOR) {
    const [r2, g2, b2] = aRgb(fila[0]);
    const d = (r - r2) ** 2 * 0.3 + (g - g2) ** 2 * 0.59 + (b - b2) ** 2 * 0.11;
    if (d < dist) {
      dist = d;
      mejor = fila;
    }
  }
  return { es: mejor[1], en: mejor[2] };
}

// "Red brick", "Blue slope"… lo que Peca dice al poner la ficha.
export function nombreFicha(f) {
  const color = nombreColor(f.color).en;
  const forma = FORMAS[f.forma]?.en ?? "brick";
  const texto = `${color} ${forma}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Dos fichas con la misma clave son intercambiables en la bandeja.
export function claveFicha(f) {
  return [f.forma, f.w, f.h, f.color, f.plano ?? "", f.dir ?? ""].join("|");
}

// Tamaño de la ficha en píxeles para una celda (ancho de un botón) dada.
export function medidas(f, celda) {
  const ancho = f.w * celda;
  const alto = f.forma === "rueda" ? ancho : f.h * celda * PLACA;
  const botones = FORMAS[f.forma]?.botones ? Math.ceil(celda * BOTON_ALTO) + 1 : 0;
  return { ancho, alto, botones };
}

// ---- Dibujo ----

function botonEn(g, x, y, celda, color) {
  const w = celda * BOTON_ANCHO;
  const h = celda * BOTON_ALTO;
  const bx = x + (celda - w) / 2;
  g.fillStyle(aNum(oscurecer(color, 0.85)), 1);
  g.fillRect(bx, y - h, w, h + 1);
  g.fillStyle(aNum(aclarar(color, 0.3)), 1);
  g.fillRect(bx + w * 0.22, y - h, w * 0.2, h);
}

function sombreado(g, x, y, w, h, color, celda) {
  const borde = Math.max(1, celda * 0.08);
  g.fillStyle(aNum(oscurecer(color)), 1);
  g.fillRect(x, y + h - borde, w, borde);
  g.fillStyle(aNum(aclarar(color, 0.4)), 0.9);
  g.fillRect(x, y, w, Math.max(1, celda * 0.05));
  g.fillStyle(0x000000, 0.16);
  g.fillRect(x, y, 1, h);
  g.fillRect(x + w - 1, y, 1, h);
}

// Polígono de teja o curva, con el lado alto a la izquierda (dir 1).
function perfilInclinado(f, celda, ancho, alto) {
  const plano = Math.min(f.plano ?? 1, f.w - 1) * celda;
  const bajo = Math.min(alto, celda * PLACA * 0.5);
  const pts = [{ x: 0, y: 0 }, { x: plano, y: 0 }];
  if (f.forma === "curva") {
    for (let i = 1; i <= 16; i++) {
      const t = i / 16;
      pts.push({ x: plano + (ancho - plano) * t, y: (alto - bajo) * (1 - Math.sqrt(1 - t * t)) });
    }
  } else {
    pts.push({ x: ancho, y: alto - bajo });
  }
  pts.push({ x: ancho, y: alto }, { x: 0, y: alto });
  if ((f.dir ?? 1) === -1) for (const p of pts) p.x = ancho - p.x;
  return { pts, plano };
}

// Dibuja la ficha en g. (x, y) es la esquina superior izquierda del cuerpo
// (los botones sobresalen por arriba).
export function dibujarFicha(g, f, celda, x = 0, y = 0) {
  const { ancho, alto } = medidas(f, celda);
  const color = f.color;
  const chica = celda < 8;
  switch (f.forma) {
    case "liso":
    case "rejilla":
    case "ladrillo":
    case "placa": {
      g.fillStyle(aNum(color), 1);
      g.fillRoundedRect(x, y, ancho, alto, Math.min(celda * 0.06, alto / 3));
      sombreado(g, x, y, ancho, alto, color, celda);
      if (f.forma === "rejilla") {
        g.fillStyle(aNum(oscurecer(color, 0.6)), 1);
        for (let i = 1; i < 4; i++) g.fillRect(x + celda * 0.15, y + (alto * i) / 4, ancho - celda * 0.3, Math.max(1, alto * 0.08));
      }
      if (f.forma === "liso") {
        g.fillStyle(0xffffff, 0.3);
        g.fillRect(x, y, ancho, alto * 0.35);
      }
      if (!chica && FORMAS[f.forma].botones) for (let i = 0; i < f.w; i++) botonEn(g, x + i * celda, y, celda, color);
      break;
    }
    case "teja":
    case "curva": {
      const { pts, plano } = perfilInclinado(f, celda, ancho, alto);
      g.fillStyle(aNum(color), 1);
      g.fillPoints(pts.map((p) => ({ x: x + p.x, y: y + p.y })), true);
      // Cara inclinada un poco más oscura para que se lea la pendiente.
      g.fillStyle(aNum(oscurecer(color, 0.88)), 1);
      const inclinada = pts.slice(1, pts.length - 2).map((p) => ({ x: x + p.x, y: y + p.y }));
      const borde = (f.dir ?? 1) === -1 ? x : x + ancho;
      inclinada.push({ x: borde, y: y + alto }, { x: (f.dir ?? 1) === -1 ? x + ancho - plano : x + plano, y: y + alto });
      g.fillPoints(inclinada, true);
      g.fillStyle(aNum(oscurecer(color)), 1);
      g.fillRect(x, y + alto - Math.max(1, celda * 0.08), ancho, Math.max(1, celda * 0.08));
      if (!chica && f.forma === "teja") {
        const n = Math.round(plano / celda);
        for (let i = 0; i < n; i++) {
          const bx = (f.dir ?? 1) === -1 ? x + ancho - (i + 1) * celda : x + i * celda;
          botonEn(g, bx, y, celda, color);
        }
      }
      break;
    }
    case "redondo": {
      const margen = ancho * 0.06;
      g.fillStyle(aNum(color), 1);
      g.fillRoundedRect(x + margen, y, ancho - margen * 2, alto, Math.min(celda * 0.12, alto / 3));
      g.fillStyle(aNum(oscurecer(color, 0.8)), 1);
      g.fillRect(x + margen, y, (ancho - margen * 2) * 0.18, alto);
      g.fillRect(x + ancho - margen - (ancho - margen * 2) * 0.18, y, (ancho - margen * 2) * 0.18, alto);
      g.fillStyle(0xffffff, 0.35);
      g.fillRect(x + ancho * 0.38, y, ancho * 0.1, alto);
      if (!chica) for (let i = 0; i < f.w; i++) botonEn(g, x + i * celda, y, celda, color);
      break;
    }
    case "rueda": {
      const r = ancho / 2;
      const cx = x + r;
      const cy = y + r;
      g.fillStyle(0x292c30, 1);
      g.fillCircle(cx, cy, r);
      g.fillStyle(0x3a3e44, 1);
      g.fillCircle(cx, cy, r * 0.82);
      g.fillStyle(aNum(color), 1);
      g.fillCircle(cx, cy, r * 0.54);
      g.fillStyle(aNum(oscurecer(color, 0.75)), 1);
      g.fillCircle(cx, cy, r * 0.22);
      g.fillStyle(0xffffff, 0.35);
      g.fillCircle(cx - r * 0.18, cy - r * 0.18, r * 0.12);
      break;
    }
    default: {
      g.fillStyle(aNum(color), 1);
      g.fillRect(x, y, ancho, alto);
    }
  }
}

// Textura en caché por ficha y tamaño de celda. Devuelve la clave y el origen
// vertical (los botones sobresalen por arriba del cuerpo).
export function texturaFicha(escena, f, celda, { fantasma = false } = {}) {
  const c = Math.max(4, Math.round(celda));
  // El fantasma es la misma forma en un gris azulado que se lee sobre el fondo claro.
  const base = fantasma ? { ...f, color: "#9fb0c2" } : f;
  const clave = `ficha:${claveFicha(base)}:${c}${fantasma ? ":f" : ""}`;
  const { ancho, alto, botones } = medidas(f, c);
  if (!escena.textures.exists(clave)) {
    const g = escena.make.graphics({ x: 0, y: 0 }, false);
    dibujarFicha(g, base, c, 1, botones + 1);
    g.generateTexture(clave, Math.ceil(ancho) + 2, Math.ceil(alto + botones) + 2);
    g.destroy();
  }
  // Origen en la esquina superior izquierda del cuerpo (hay 1 px de margen).
  return {
    clave,
    origenX: 1 / (Math.ceil(ancho) + 2),
    origenY: (botones + 1) / (Math.ceil(alto + botones) + 2),
    escala: celda / c,
  };
}
