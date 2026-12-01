// =====================================================================
//  EDITOR (modo libre y modo papá), sin dibujo: dónde cabe una ficha, imán, flechas y deshacer.
//  Coordenadas en botones (x) y placas (y), con y=0 sobre la base.
// =====================================================================
import { CAT, COL, PL } from '../data/pieces'
import type { SavedPiece } from '../data/figures'

export const E_FULL = ['b1', 'b2', 'b3', 'b4', 'b6', 'b8', 'b10', 'p1', 'p2', 'p4', 'p6', 'p8', 't1', 't2', 't3', 'sI', 'sD', 'vI', 'vD', 'cI', 'cD', 'ri', 'qI', 'qD', 'ar', 'ar6', 've', 'pu', 'va', 'rd', 'do', 'cn', 'ojo', 'cara', 'fl', 'mt', 'ba', 'ru', 'rg']
export const E_SIMPLE = ['b1', 'b2', 'b4', 'b6', 'b8', 'p2', 'p4', 't2', 'sI', 'sD', 'vI', 'vD', 'cI', 'cD', 'ri', 'ar', 've', 'pu', 'va', 'rd', 'do', 'cn', 'ojo', 'cara', 'fl', 'mt', 'ba', 'ru', 'rg']
export const C_SIMPLE = ['r', 'y', 'a', 'g', 'o', 'w', 'x', 'm', 'n', 'b', 'p', 'k', 'L', 'D', 'C', 'M', 'B', 'R', 'T', 'U', 'V', 'Y']
export const QUICK_SHAPES = E_SIMPLE.slice(0, 4), QUICK_COLORS = C_SIMPLE.slice(0, 6)
export const E_EMOS = ['🚗', '🏠', '🤖', '🦖', '🚀', '🏰', '⛵', '🐶', '🌳', '✈️', '🚜', '⭐']
export const UNDO_LIMIT = 80, UNDO_BYTES = 600_000
export type EdMode = 'free' | 'papa'
export const dims = (mode: EdMode) => mode === 'papa' ? { cols: 20, rows: 45, shapes: E_FULL } : { cols: 14, rows: 30, shapes: E_SIMPLE }

/** ¿cabe la ficha ahí sin chocar? */
export function freeAt(pcs: SavedPiece[], k: string, x: number, y: number, skip = -1) {
  const T = CAT[k]
  return !pcs.some((p, j) => { if (j === skip) return false; const q = CAT[p.k]; return p.x < x + T.w && p.x + q.w > x && p.y < y + T.h && p.y + q.h > y })
}
/**
 * imán: el hueco libre y apoyado más cercano al dedo (fx, fy = esquina de abajo-izquierda de la ficha, en botones/placas),
 * prefiriendo los que quedan pegaditos a otra ficha. null si el dedo está lejos de cualquier lugar posible.
 */
export function snapSpot(pieces: SavedPiece[], k: string, fx: number, fy: number, cols: number, rows: number, skip = -1): { x: number; y: number } | null {
  const T = CAT[k], pcs = pieces.map((p, j) => j === skip ? { ...p, x: -99, y: -99 } : p)
  if (fx < -T.w - 1.5 || fx > cols + 1.5 || fy > rows + 6 || fy < -T.h - 8) return null
  const x0 = Math.round(fx); let best: { x: number; y: number } | null = null, bs = 1e9
  for (let x = x0 - 3; x <= x0 + 3; x++) {
    if (x < 0 || x + T.w > cols) continue
    const cand = new Set([0])
    pcs.forEach(p => {
      const q = CAT[p.k]
      if (p.x < x + T.w && p.x + q.w > x) cand.add(p.y + q.h)
      if (p.x + q.w === x || p.x === x + T.w) { cand.add(p.y); cand.add(p.y + q.h - T.h) }
    })
    cand.forEach(y => {
      if (y < 0 || y + T.h > rows || !freeAt(pcs, k, x, y)) return
      let sc = Math.abs(x - fx) + Math.abs(y - fy) * PL
      const side = pcs.some(p => { const q = CAT[p.k]; return p.y < y + T.h && p.y + q.h > y && (p.x + q.w === x || p.x === x + T.w) })   // pegadita de lado
      const gap = pcs.some(p => { const q = CAT[p.k]; return p.y < y + T.h && p.y + q.h > y && (p.x + q.w === x - 1 || p.x === x + T.w + 1) })   // casi pegada: se castiga
      const onTop = y > 0 && pcs.some(p => { const q = CAT[p.k]; return p.y + q.h === y && p.x < x + T.w && p.x + q.w > x })
      const held = y === 0 || onTop
      if (side && held) sc -= 1.2; if (gap && !side) sc += 0.8; if (onTop) sc -= 0.4
      if (!held) sc += side ? 0.3 : 9                 // flotando solo si queda alineada al lado de otra y el dedo está ahí
      if (sc < bs) { bs = sc; best = { x, y } }
    })
  }
  return bs > 4.5 ? null : best as { x: number; y: number } | null
}
/** flechas: ◀ ▶ de a un botón, ▲ ▼ de a un ladrillo (o una placa si la ficha es plana), con imán vertical */
export function arrowMove(pcs: SavedPiece[], i: number, mv: 'L' | 'R' | 'U' | 'D', cols: number, rows: number) {
  const p = pcs[i], T = CAT[p.k], vs = T.h <= 1 ? 1 : 3
  const dx = mv === 'L' ? -1 : mv === 'R' ? 1 : 0, dy = mv === 'U' ? vs : mv === 'D' ? -vs : 0
  const nx = p.x + dx; let ny = p.y + dy
  if (mv === 'D' && ny < 0) ny = 0
  if (dy) {
    const lv = new Set([0])
    pcs.forEach((q, j) => { if (j === i) return; const Q = CAT[q.k]; if (q.x + Q.w < p.x - 1 || q.x > p.x + T.w + 1) return;[q.y, q.y + Q.h, q.y + Q.h - T.h, q.y - T.h].forEach(v => lv.add(v)) })
    const L = [...lv].filter(v => v >= 0 && (dy > 0 ? v > p.y && v <= p.y + dy : v < p.y && v >= p.y + dy))
    if (L.length) ny = dy > 0 ? Math.min(...L) : Math.max(...L)
  }
  const ok = nx >= 0 && nx + T.w <= cols && ny >= 0 && ny + T.h <= rows && (nx !== p.x || ny !== p.y) && freeAt(pcs, p.k, nx, ny, i)
  return ok ? { x: nx, y: ny } : null
}
/** la ficha que está bajo el dedo (la de más arriba en la lista) */
export function pieceAt(pcs: SavedPiece[], bx: number, by: number) {
  for (let i = pcs.length - 1; i >= 0; i--) { const p = pcs[i], T = CAT[p.k]; if (bx >= p.x && bx < p.x + T.w && by >= p.y && by < p.y + T.h) return i }
  return -1
}
/** historial para deshacer: limita cantidad y tamaño (modo libre guarda el historial en el aparato) */
export function pushHistory(hist: string[], pcs: SavedPiece[], bytes = UNDO_BYTES) {
  hist.push(JSON.stringify(pcs)); if (hist.length > UNDO_LIMIT) hist.shift()
  let size = hist.reduce((s, e) => s + e.length, 0)
  while (size > bytes && hist.length > 1) size -= hist.shift()!.length
  return hist
}
export function validHistory(h: string[]) {
  return h.slice(-UNDO_LIMIT).filter(e => {
    try { const a = JSON.parse(e); return Array.isArray(a) && a.every(p => p && CAT[p.k] && COL[p.c] && Number.isInteger(p.x) && Number.isInteger(p.y)) } catch { return false }
  })
}
// ---------- dónde se dibuja el tablero (lo usan React para los toques y Phaser para el dibujo) ----------
export interface EdLayout { c: number; left: number; top: number; W: number; H: number; plateH: number }
export function edLayout(stage: { left: number; top: number; width: number; height: number }, cols: number, rows: number): EdLayout {
  const RS = rows * PL, c = Math.max(10, Math.min(stage.width * 0.94 / cols, (stage.height - 30) * 0.94 / RS))
  const plateH = Math.max(8, Math.min(c * 0.5, 30)), W = cols * c, H = RS * c
  return { c, W, H, plateH, left: stage.left + (stage.width - W) / 2, top: stage.top + Math.max(4, (stage.height - H - plateH) / 2) }
}
/** del dedo (px de pantalla) a botones/placas del tablero (y hacia arriba desde la base) */
export const toBoard = (L: EdLayout, cx: number, cy: number) => ({ bx: (cx - L.left) / L.c, by: (L.top + L.H - cy) / (L.c * PL) })
