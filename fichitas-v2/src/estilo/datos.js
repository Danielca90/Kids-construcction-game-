import mundo from "../data/mundos/granja.json";

export const R = "/assets/prueba-estilo";

// Imágenes reales de las piezas (fichitas-imagenes.zip, convertidas a WebP).
const OBJETOS = "/assets/mundos/granja/objetos";

const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const ARTICULO = { tractor: "el", granja: "la", arbol: "el", pajaro: "el", sol: "el", luna: "la", cerditos: "los", vaca: "la", gallina: "la" };

export const FIGURAS = mundo.piezas.map((p) => ({
  id: p.id,
  nombre: capitalizar(p.nombre.es),
  conArticulo: `${ARTICULO[p.id] ?? "el"} ${p.nombre.es}`,
  nombreEn: p.nombre.en,
  imagen: `${OBJETOS}/${p.id}.webp`,
}));

export const figuraPorId = (id) => FIGURAS.find((f) => f.id === id);

// La pieza que toca ahora: la primera del orden del guion que aún no está hecha.
export function siguienteFigura(hechas) {
  const id = mundo.orden.find((x) => !hechas.includes(x));
  return id ? figuraPorId(id) : null;
}

// Por ahora solo el tractor tiene modo construir en esta prueba.
export const CONSTRUIBLES = new Set(["tractor"]);
