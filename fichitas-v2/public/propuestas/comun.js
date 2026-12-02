// Base compartida por las tres propuestas de interfaz (prototipos, no la app).

// ---- Datos de la granja (copiados de granja.json para que los prototipos sean independientes) ----
export const FONDO = { src: "/assets/mundos/granja/fondo.webp", ancho: 3700, alto: 667 };

export const PIEZAS = {
  tractor: {
    nombre: "tractor", x: 0.595, y: 0.82,
    forma: [
      { x: 0, y: 2, w: 5, h: 2, color: "#38A169" },
      { x: 3, y: 0, w: 2, h: 2, color: "#2F855A" },
      { x: 1, y: 1, w: 1, h: 1, color: "#718096" },
      { x: 0, y: 4, w: 2, h: 1, color: "#2D3748" },
      { x: 3, y: 4, w: 2, h: 2, color: "#2D3748" },
    ],
  },
  granja: {
    nombre: "granja", x: 0.135, y: 0.66,
    forma: [
      { x: 1, y: 0, w: 4, h: 2, color: "#9B2C2C" },
      { x: 0, y: 2, w: 6, h: 3, color: "#E53E3E" },
      { x: 2, y: 3, w: 2, h: 2, color: "#FFFFFF" },
    ],
  },
  arbol: {
    nombre: "árbol", x: 0.7, y: 0.76,
    forma: [
      { x: 0, y: 0, w: 5, h: 3, color: "#38A169" },
      { x: 2, y: 3, w: 1, h: 3, color: "#8B5A2B" },
    ],
  },
  vaca: {
    nombre: "vaca", x: 0.93, y: 0.66,
    forma: [
      { x: 0, y: 1, w: 5, h: 3, color: "#F7FAFC" },
      { x: 1, y: 1, w: 1, h: 1, color: "#1A202C" },
      { x: 3, y: 2, w: 1, h: 1, color: "#1A202C" },
      { x: 5, y: 0, w: 2, h: 2, color: "#F7FAFC" },
      { x: 0, y: 4, w: 1, h: 1, color: "#2D3748" },
      { x: 4, y: 4, w: 1, h: 1, color: "#2D3748" },
    ],
  },
  gallina: {
    nombre: "gallina", x: 0.23, y: 0.82,
    forma: [
      { x: 3, y: 0, w: 1, h: 1, color: "#E53E3E" },
      { x: 3, y: 1, w: 2, h: 1, color: "#FFF5F5" },
      { x: 5, y: 1, w: 1, h: 1, color: "#ED8936" },
      { x: 0, y: 1, w: 3, h: 2, color: "#FFF5F5" },
      { x: 1, y: 3, w: 1, h: 1, color: "#ED8936" },
    ],
  },
};

// ---- Peca: "una fichita coral con un solo ojo" ----
export function pecaSVG(size = 64, mirada = 0) {
  const ox = 34 + mirada * 3;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-label="Peca" role="img">
    <rect x="18" y="8" width="10" height="7" rx="3" fill="#FF9E8F"/>
    <rect x="36" y="8" width="10" height="7" rx="3" fill="#FF9E8F"/>
    <rect x="8" y="13" width="48" height="40" rx="10" fill="#FF7F6E"/>
    <circle cx="32" cy="31" r="11" fill="#fff"/>
    <circle class="pupila" cx="${ox}" cy="32" r="5.5" fill="#2D3748"/>
    <circle cx="${ox + 2}" cy="30" r="1.8" fill="#fff"/>
    <path d="M25 45 Q32 49 39 45" stroke="#B8473B" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// ---- Voz: audios reales de ElevenLabs + texto en la burbuja ----
const TEXTOS = {
  granja_general_nombre: "¡Pío, pío! Uy, esa fui yo. Soy Peca.",
  granja_granja_intro_01: "¡Ayuda! Romeo se llevó el color de Mundo Aventura. Mira la Granja Pío Pío… hasta la hierba está gris.",
  granja_general_dato_01: "¡Verde! Quedó una gotita.",
  granja_tractor_intro: "Hola, héroe. Ayúdanos a recuperar el color en Mundo Aventura. Armemos juntos este tractor.",
  granja_tractor_dato: "Mira el hueco. Es redondo, como la rueda.",
  granja_tractor_cierre_02: "¡Lo armaste! ¡Brum, brum!",
  granja_general_intro_02: "¡Vamos allá!",
  granja_general_cierre_01: "Ficha a ficha… ¡vuelve el color!",
  granja_general_intro_01: "¡Pío, pío! Soy yo. ¿Qué miramos hoy?",
};
const canal = new Audio();
let alTerminarVoz = null;
export function decir(id, burbuja) {
  if (burbuja) {
    burbuja.textContent = TEXTOS[id] ?? "";
    burbuja.classList.remove("oculta");
  }
  canal.pause();
  canal.src = `/audio/granja/${id}_es.mp3`;
  canal.play().catch(() => {});
  return new Promise((r) => {
    alTerminarVoz = r;
    canal.onended = () => r();
    canal.onerror = () => r();
  });
}
export async function decirVarias(ids, burbuja) {
  for (const id of ids) await decir(id, burbuja);
}

// ---- Ladrillos ----
export function aclarar(hex, f = 0.3) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * f));
  return `rgb(${c.join(",")})`;
}
export function gris(hex) {
  const n = parseInt(hex.slice(1), 16);
  const l = 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
  const v = Math.round(l * 0.4 + 175 * 0.6);
  return `#${v.toString(16).padStart(2, "0").repeat(3)}`;
}

// Un ladrillo como <div>, con sus botones arriba.
export function crearLadrillo(b, celda, { enGris = false } = {}) {
  const color = enGris ? gris(b.color) : b.color;
  const el = document.createElement("div");
  el.className = "ladrillo";
  Object.assign(el.style, {
    width: `${b.w * celda}px`,
    height: `${b.h * celda}px`,
    background: `radial-gradient(circle at 50% ${celda * 0.32}px, ${aclarar(color)} ${celda * 0.15}px, transparent ${celda * 0.17}px) 0 0 / ${celda}px ${b.h * celda}px repeat-x, ${color}`,
    borderRadius: `${Math.max(3, celda * 0.18)}px`,
    boxShadow: `inset 0 -${celda * 0.12}px 0 rgba(0,0,0,.15)`,
  });
  return el;
}

// Una figura completa (para dibujarla en el mundo).
export function crearFigura(forma, celda, { enGris = false } = {}) {
  const cols = Math.max(...forma.map((b) => b.x + b.w));
  const filas = Math.max(...forma.map((b) => b.y + b.h));
  const fig = document.createElement("div");
  fig.className = "figura";
  Object.assign(fig.style, { position: "relative", width: `${cols * celda}px`, height: `${filas * celda}px` });
  for (const b of forma) {
    const l = crearLadrillo(b, celda, { enGris });
    Object.assign(l.style, { position: "absolute", left: `${b.x * celda}px`, top: `${b.y * celda}px` });
    fig.append(l);
  }
  return fig;
}

// ---- Motor de armado ----
// modo "libre": todos los ladrillos sueltos, el niño elige.
// modo "guiado": aparece un ladrillo a la vez y su hueco brilla.
// disperso: true reparte los ladrillos sueltos con giro, como derramados.
export function montarArmado({ tablero, bandeja, forma, celda, modo = "libre", disperso = false, alColocar, alTerminar }) {
  const cols = Math.max(...forma.map((b) => b.x + b.w));
  const filas = Math.max(...forma.map((b) => b.y + b.h));
  tablero.innerHTML = "";
  Object.assign(tablero.style, { position: "relative", width: `${cols * celda}px`, height: `${filas * celda}px` });

  const huecos = forma.map((b, i) => {
    const h = document.createElement("div");
    h.className = "hueco";
    Object.assign(h.style, {
      position: "absolute", left: `${b.x * celda}px`, top: `${b.y * celda}px`,
      width: `${b.w * celda}px`, height: `${b.h * celda}px`,
    });
    tablero.append(h);
    return { b, i, el: h, lleno: false };
  });

  const orden = forma.map((b, i) => i).sort(() => Math.random() - 0.5);
  if (modo === "guiado") orden.sort((a, b) => forma[b].y - forma[a].y); // de abajo hacia arriba
  let siguiente = 0;
  const sueltos = [];

  let derramados = 0;
  function soltarEnBandeja(i) {
    const b = forma[i];
    const el = crearLadrillo(b, celda);
    el.classList.add("suelto");
    el.dataset.i = i;
    if (disperso) {
      // A los costados de la mesa, alternando izquierda y derecha, para no tapar la silueta.
      const izquierda = derramados++ % 2 === 0;
      Object.assign(el.style, {
        position: "absolute",
        left: izquierda ? `${3 + Math.random() * 12}%` : `${72 + Math.random() * 12}%`,
        top: `${8 + Math.random() * 62}%`,
        transform: `rotate(${(Math.random() - 0.5) * 30}deg)`,
      });
    }
    bandeja.append(el);
    sueltos.push(el);
    activarArrastre(el, i);
    if (modo === "guiado") huecos[i].el.classList.add("objetivo");
    return el;
  }

  function activarArrastre(el, i) {
    let inicio = null;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      inicio = {
        dx: e.clientX - r.left, dy: e.clientY - r.top, origen: el.getAttribute("style"),
        padre: el.parentNode, siguiente: el.nextSibling,
      };
      // Mientras se arrastra vive en <body>: un "fixed" dentro de un contenedor con
      // transform o perspective se mediría desde ese contenedor y no desde la pantalla.
      document.body.append(el);
      Object.assign(el.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, transform: "scale(1.08)", zIndex: 1000, margin: 0 });
      el.classList.add("arrastrando");
      try { el.setPointerCapture(e.pointerId); } catch { /* sin puntero activo (pruebas) */ }
    });
    el.addEventListener("pointermove", (e) => {
      if (!inicio) return;
      el.style.left = `${e.clientX - inicio.dx}px`;
      el.style.top = `${e.clientY - inicio.dy}px`;
    });
    el.addEventListener("pointerup", () => {
      if (!inicio) return;
      el.classList.remove("arrastrando");
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const b = forma[i];
      // Encaja en cualquier hueco libre con el mismo tamaño y color, si está cerca.
      const destino = huecos.find((h) => {
        if (h.lleno || h.b.w !== b.w || h.b.h !== b.h || h.b.color !== b.color) return false;
        const hr = h.el.getBoundingClientRect();
        return Math.hypot(hr.left + hr.width / 2 - cx, hr.top + hr.height / 2 - cy) < celda * 1.6;
      });
      if (destino) {
        destino.lleno = true;
        destino.el.classList.remove("objetivo");
        destino.el.classList.add("lleno");
        // El ladrillo encajado es un elemento nuevo, fijo en el tablero (ya no se arrastra).
        const fijo = crearLadrillo(b, celda);
        fijo.classList.add("encajado");
        Object.assign(fijo.style, { position: "absolute", left: `${destino.b.x * celda}px`, top: `${destino.b.y * celda}px` });
        tablero.append(fijo);
        el.remove();
        alColocar?.(huecos.filter((h) => h.lleno).length, forma.length);
        if (huecos.every((h) => h.lleno)) setTimeout(() => alTerminar?.(), 350);
        else if (modo === "guiado") soltarEnBandeja(orden[++siguiente]);
      } else {
        // No encajó: vuelve a donde estaba.
        inicio.padre.insertBefore(el, inicio.siguiente);
        el.setAttribute("style", inicio.origen);
        el.classList.add("rebote");
        setTimeout(() => el.classList.remove("rebote"), 400);
      }
      inicio = null;
    });
  }

  if (modo === "guiado") soltarEnBandeja(orden[0]);
  else orden.forEach((i) => soltarEnBandeja(i));
}

// ---- Arrastrar un contenedor de lado a lado (mundo deslizable) ----
export function deslizable(visor, tira, { alTocar } = {}) {
  let x = 0;
  let inicio = null;
  let movido = false;
  const limitar = () => {
    const min = Math.min(0, visor.clientWidth - tira.scrollWidth);
    x = Math.max(min, Math.min(0, x));
    tira.style.transform = `translateX(${x}px)`;
  };
  visor.addEventListener("pointerdown", (e) => {
    inicio = { px: e.clientX, x };
    movido = false;
  });
  visor.addEventListener("pointermove", (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.px;
    if (Math.abs(dx) > 10) movido = true;
    if (movido) {
      x = inicio.x + dx;
      limitar();
    }
  });
  visor.addEventListener("pointerup", (e) => {
    if (!movido) alTocar?.(e);
    inicio = null;
  });
  window.addEventListener("resize", limitar);
  return {
    irA(px) {
      x = -(px - visor.clientWidth / 2);
      tira.style.transition = "transform .9s ease-in-out";
      limitar();
      setTimeout(() => (tira.style.transition = ""), 900);
    },
    get x() {
      return x;
    },
  };
}
