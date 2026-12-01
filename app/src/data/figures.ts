// ================== NIVELES Y FIGURAS ==================
import { P, key, type Piece } from './pieces'
import { makeBuilder, MODELS, RESCUE } from './models'

export interface Level { range: string; max: number }
export const LEVELS: (Level | null)[] = [null,
  { range: '1–5', max: 4 }, { range: '5–15', max: 4 }, { range: '15–35', max: 3 }, { range: '35–50', max: 2 },
  { range: '50–100', max: 2 }, { range: '100–200', max: 2 }, { range: '200–400', max: 2 }]
export const MAX_LEVEL = LEVELS.length - 1
export const lvlFor = (n: number) => n <= 5 ? 1 : n <= 15 ? 2 : n <= 35 ? 3 : n <= 50 ? 4 : n <= 100 ? 5 : n <= 200 ? 6 : 7
/** desde cuántas fichas el modelo viene en sobres */
export const BAG_FROM = 50
/** monedas para abrir cada nivel (se abren en orden) */
export const LEVEL_COST = [0, 0, 15, 40, 90, 160, 300, 500]
export const DIFF = [null,
  { emo: '🐣', bg: '#4cbf4a', sh: '#2d8a2c' }, { emo: '🙂', bg: '#33b6e8', sh: '#1f86b0' },
  { emo: '😃', bg: '#2f6fdb', sh: '#1d4a9e' }, { emo: '💪', bg: '#a46ae8', sh: '#6f3cb5' },
  { emo: '📦', bg: '#ff8a1f', sh: '#c95d00' }, { emo: '🚀', bg: '#e63b2e', sh: '#a82015' },
  { emo: '🏆', bg: '#24506b', sh: '#122c3d' }]

export type WinAnim = 'drive' | 'launch' | 'jump' | 'sway' | 'sail'
export interface Figure {
  id: string; name: string; emo: string; anim: WinAnim
  steps: Piece[]; lvl: number; rows: number; cols: number
  /** índice de la primera ficha de cada sobre (siempre empieza con 0) */
  bags: number[]
  set: string | null; custom?: boolean
}

/** alto, ancho y sobres: los modelos grandes se reparten en sobres de 10–15 fichas que terminan en una fila */
export function finishFigure(F: Omit<Figure, 'rows' | 'cols' | 'bags'> & Partial<Figure>): Figure {
  const steps = F.steps
  const rows = Math.max(...steps.map(s => s.y + s.h)) + 1
  const cols = Math.max(F.cols || 0, Math.ceil(Math.max(...steps.map(s => s.x + s.w))))
  const bags = [0]
  if (steps.length > BAG_FROM) {
    let i = 0
    while (steps.length - i > 15) {
      const rem = steps.length - i
      if (rem <= 25) { bags.push(i + Math.ceil(rem / 2)); break }
      let cut = i + 12
      outer: for (let d = 0; d <= 3; d++) for (const j of [i + 12 + d, i + 12 - d])
        if (j > i + 9 && j <= i + 15 && steps[j].y !== steps[j - 1].y) { cut = j; break outer }
      bags.push(cut); i = cut
    }
  }
  return { ...F, rows, cols, bags } as Figure
}

interface ModelDef { id: string; name: string; emo: string; anim: WinAnim; set?: string; build(B: unknown): void }

// arma cada modelo, lo ordena de abajo hacia arriba y le asigna nivel por cantidad de fichas
export const FIGURES: Figure[] = (MODELS as ModelDef[]).concat(RESCUE as ModelDef[]).map(m => {
  const B = makeBuilder(); m.build(B)
  const steps: Piece[] = B.pieces.slice().sort((p: Piece, q: Piece) => p.y - q.y)
  const minX = Math.min(...steps.map(s => s.x)); steps.forEach(s => { s.x -= minX })
  return finishFigure({ id: m.id, name: m.name, emo: m.emo, anim: m.anim, steps, set: m.set || null, lvl: lvlFor(steps.length) })
}).sort((a, b) => a.steps.length - b.steps.length)

export interface SavedPiece { k: string; c: string; x: number; y: number }
export interface CustomModel { id: string; name: string; emo: string; pieces: SavedPiece[] }

/** modelo creado por papá en el editor */
export function customFigure(c: CustomModel): Figure {
  const pcs = c.pieces.slice().sort((a, b) => a.y - b.y || a.x - b.x)
  const minX = Math.min(...pcs.map(p => p.x))
  const steps = pcs.map(p => P(p.k, p.c, p.x - minX, p.y))
  return finishFigure({ id: c.id, name: c.name, emo: c.emo, custom: true, anim: 'jump', steps, set: null, lvl: lvlFor(steps.length) })
}

/** firma para saber si un avance guardado sigue sirviendo para el modelo */
export const sigOf = (F: Figure) => F.steps.length + ':' + F.steps.map(key).join(',').length
