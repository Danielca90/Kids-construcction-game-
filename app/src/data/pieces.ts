// =====================================================================
//  FICHAS — basadas en piezas reales de Lego, vistas de frente.
//  Medidas reales: botón (stud) cada 8 mm · ladrillo 9,6 mm de alto · placa 3,2 mm (3 placas = 1 ladrillo)
//  botón de 4,8 mm de diámetro y 1,7 mm de alto.  Unidad horizontal = 1 botón, unidad vertical = 1 placa.
// =====================================================================
export const PL = 3.2 / 8            // alto de una placa en "botones"
export const STUD_W = 4.8 / 8
export const STUD_H = 1.7 / 8

export type Kind =
  | 'brick' | 'tile' | 'slopeI' | 'slopeD' | 'ridge' | 'cheeseI' | 'cheeseD' | 'round' | 'eye' | 'arch'
  | 'wheel' | 'invI' | 'invD' | 'curveI' | 'curveD' | 'dome' | 'cone' | 'window' | 'door' | 'fence'
  | 'face' | 'flower' | 'bush' | 'flag'

export interface Shape { w: number; h: number; kind: Kind; name: string }

export const CAT: Record<string, Shape> = {
  // ladrillos (Brick 1xN)
  b1: { w: 1, h: 3, kind: 'brick', name: 'Ladrillo 1x1' }, b2: { w: 2, h: 3, kind: 'brick', name: 'Ladrillo 1x2' },
  b3: { w: 3, h: 3, kind: 'brick', name: 'Ladrillo 1x3' }, b4: { w: 4, h: 3, kind: 'brick', name: 'Ladrillo 1x4' },
  b6: { w: 6, h: 3, kind: 'brick', name: 'Ladrillo 1x6' }, b8: { w: 8, h: 3, kind: 'brick', name: 'Ladrillo 1x8' },
  b10: { w: 10, h: 3, kind: 'brick', name: 'Ladrillo 1x10' },
  // placas (Plate 1xN)
  p1: { w: 1, h: 1, kind: 'brick', name: 'Placa 1x1' }, p2: { w: 2, h: 1, kind: 'brick', name: 'Placa 1x2' },
  p3: { w: 3, h: 1, kind: 'brick', name: 'Placa 1x3' }, p4: { w: 4, h: 1, kind: 'brick', name: 'Placa 1x4' },
  p6: { w: 6, h: 1, kind: 'brick', name: 'Placa 1x6' }, p8: { w: 8, h: 1, kind: 'brick', name: 'Placa 1x8' },
  // lisos sin botones (Tile 1xN)
  t1: { w: 1, h: 1, kind: 'tile', name: 'Liso 1x1' }, t2: { w: 2, h: 1, kind: 'tile', name: 'Liso 1x2' },
  t3: { w: 3, h: 1, kind: 'tile', name: 'Liso 1x3' }, t4: { w: 4, h: 1, kind: 'tile', name: 'Liso 1x4' },
  // tejas
  sI: { w: 2, h: 3, kind: 'slopeI', name: 'Teja 45° 2x1' }, sD: { w: 2, h: 3, kind: 'slopeD', name: 'Teja 45° 2x1' },
  ri: { w: 2, h: 3, kind: 'ridge', name: 'Cumbrera 45°' },
  qI: { w: 1, h: 2, kind: 'cheeseI', name: 'Teja queso 1x1' }, qD: { w: 1, h: 2, kind: 'cheeseD', name: 'Teja queso 1x1' },
  vI: { w: 2, h: 3, kind: 'invI', name: 'Teja invertida 2x1' }, vD: { w: 2, h: 3, kind: 'invD', name: 'Teja invertida 2x1' },
  cI: { w: 2, h: 2, kind: 'curveI', name: 'Teja curva 2x1' }, cD: { w: 2, h: 2, kind: 'curveD', name: 'Teja curva 2x1' },
  // especiales
  rd: { w: 1, h: 3, kind: 'round', name: 'Ladrillo redondo 1x1' }, ojo: { w: 1, h: 3, kind: 'eye', name: 'Ladrillo 1x1 con ojo' },
  ar: { w: 4, h: 3, kind: 'arch', name: 'Arco 1x4' }, ar6: { w: 6, h: 6, kind: 'arch', name: 'Arco 1x6x2' },
  ru: { w: 2, h: 5, kind: 'wheel', name: 'Rueda' }, rg: { w: 3, h: 8, kind: 'wheel', name: 'Rueda grande' },
  do: { w: 2, h: 3, kind: 'dome', name: 'Ladrillo cúpula 1x2' }, cn: { w: 1, h: 3, kind: 'cone', name: 'Cono 1x1' },
  ve: { w: 2, h: 6, kind: 'window', name: 'Ventana 1x2x2' }, pu: { w: 4, h: 15, kind: 'door', name: 'Puerta 1x4x5' },
  va: { w: 4, h: 3, kind: 'fence', name: 'Cerca 1x4' }, cara: { w: 2, h: 3, kind: 'face', name: 'Ladrillo con carita' },
  fl: { w: 1, h: 3, kind: 'flower', name: 'Flor' }, mt: { w: 2, h: 3, kind: 'bush', name: 'Arbusto' },
  ba: { w: 1, h: 6, kind: 'flag', name: 'Bandera' },
}

// las ruedas siempre son negras
export const FIXCOL: Record<string, string> = { ru: 'x', rg: 'x' }
export const pcCol = (k: string, c: string) => FIXCOL[k] || c

// [color, sombra]. Los mezclados por el niño se agregan como c0, c1, ...
export const COL: Record<string, [string, string]> = {
  r: ['#d9281c', '#a01a10'], y: ['#fac80a', '#c99a00'], b: ['#9fd8f2', '#5aaed4'], o: ['#fe8a18', '#c96200'],
  g: ['#00a33a', '#007428'], n: ['#7c4e2a', '#56331a'], w: ['#f4f4f4', '#c8ccd0'], p: ['#8a4fc7', '#5f3191'],
  k: ['#a0a5a9', '#6f7478'], m: ['#ff8ec6', '#d95a9b'], a: ['#0055bf', '#003b87'], x: ['#272a2d', '#0d0e10'],
  L: ['#a5ca18', '#77940c'], D: ['#184632', '#0c2b1d'], C: ['#e4cd9e', '#b9a172'], M: ['#c9208e', '#911465'],
  B: ['#0a3463', '#041f3d'], R: ['#7b1a14', '#52100c'],
  T: ['#e6f4ffb0', '#9fbdd0b0'], U: ['#4aa8ffa8', '#1f6fc0b0'], V: ['#ff4a3aa8', '#b81e12b0'], Y: ['#ffe64aa8', '#c9a800b0'],
}
export const BASE_COLORS = Object.keys(COL)

export const darkHex = (h: string) =>
  '#' + [1, 3, 5].map(i => Math.round(parseInt(h.substr(i, 2), 16) * 0.72).toString(16).padStart(2, '0')).join('')

export interface MixColor { k: string; h: string }
/** registra los colores mezclados (c0, c1, ...) en la paleta */
export function applyMix(mix: MixColor[]) {
  for (const k of Object.keys(COL)) if (/^c\d+$/.test(k)) delete COL[k]
  mix.forEach(m => { COL[m.k] = [m.h, darkHex(m.h)] })
}

export interface Piece { k: string; c: string; x: number; y: number; w: number; h: number }
export const P = (k: string, c: string, x: number, y: number): Piece => ({ k, c, x, y, w: CAT[k].w, h: CAT[k].h })
export const key = (s: { k: string; c: string }) => s.k + s.c
