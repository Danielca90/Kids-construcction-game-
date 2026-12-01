// =====================================================================
//  REGLAS DEL JUEGO GUIADO (sin dibujo): sobres, bandeja, aciertos, errores, puntos y monedas.
//  La pantalla (React) y el motor (Phaser) solo leen este estado.
// =====================================================================
import { COL, P, key, type Piece } from '../data/pieces'
import { sigOf, LEVEL_COST, MAX_LEVEL, FIGURES, type Figure } from '../data/figures'
import type { Progress, SaveData } from '../store/save'

export const MINI_KEYS = 4          // la bandeja trae como mucho 4 tipos de ficha (+1 de más) para que se vean grandes
export const HELP_STEPS = 2         // las 2 primeras fichas llevan ayuda (brillo) aunque no se pida
export const WRONG_LOCK = [0, 1500, 3000, 5000]   // equivocarse bloquea la bandeja un rato (cada vez más)

const shuffle = <T,>(a: T[]) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }

export const nBags = (F: Figure) => F.bags.length
export const hasBags = (F: Figure) => F.bags.length > 1
export function bagIdx(F: Figure, i: number) { const B = F.bags; let b = 0; while (b + 1 < B.length && B[b + 1] <= i) b++; return b }
export const bagEnd = (F: Figure, b: number) => b + 1 < F.bags.length ? F.bags[b + 1] : F.steps.length
export const curBag = (F: Figure, st: Progress) => bagIdx(F, Math.min(st.placed, F.steps.length - 1))
export const isDone = (F: Figure, st: Progress) => st.placed >= F.steps.length
export const waitingBag = (F: Figure, st: Progress) => hasBags(F) && !isDone(F, st) && st.opened < curBag(F, st)

/** nivel 1 (los más pequeños): no se pierde, la ficha equivocada solo rebota y se muestra la correcta */
export const isGuidedLevel = (F: Figure) => F.lvl === 1 && !F.custom && !F.set

export function newState(F: Figure): Progress {
  const extra: Piece[] = []
  if (F.lvl >= 4) {
    const need = new Set(F.steps.map(key)), ks = ['b1', 'b2', 'b3', 'p2', 'sI', 'qI', 'rd'], cs = Object.keys(COL).filter(c => c !== 'x' && !/^c\d/.test(c))
    let guard = 0
    while (extra.length < (hasBags(F) ? 2 : 3) && guard++ < 300) {
      const p = P(ks[Math.random() * ks.length | 0], cs[Math.random() * cs.length | 0], 0, 0)
      if (!need.has(key(p)) && !extra.some(e => key(e) === key(p))) extra.push(p)
    }
  }
  const st: Progress = { v: 5, sig: sigOf(F), fig: F.id, placed: 0, extra: extra.map(({ k, c, x, y }) => ({ k, c, x, y })), opened: -1, order: [], score: 0, streak: 0 }
  if (!hasBags(F)) openBag(F, st, 0)
  return st
}
/** reparte la bandejita siguiente: hasta 4 tipos de ficha del sobre actual, más una de más para despistar */
export function newMini(F: Figure, st: Progress) {
  const end0 = bagEnd(F, curBag(F, st)), ks: string[] = []
  let e = st.placed
  while (e < end0) { const k = key(F.steps[e]); if (!ks.includes(k)) { if (ks.length >= MINI_KEYS) break; ks.push(k) } e++ }
  st.miniEnd = e
  const ex = st.extra.length ? [key(st.extra[Math.random() * st.extra.length | 0])] : []
  st.order = shuffle([...ks, ...ex])
}
export function openBag(F: Figure, st: Progress, b: number) { st.opened = b; newMini(F, st) }

export const sampleOf = (F: Figure, st: Progress, k: string) => F.steps.find(s => key(s) === k) || st.extra.map(e => P(e.k, e.c, 0, 0)).find(s => key(s) === k)
export const isExtra = (st: Progress, k: string) => st.extra.some(s => key(s) === k)
/** cuántas quedan de ese tipo en la bandejita (las de más siempre muestran 2) */
export function remaining(F: Figure, st: Progress, k: string) {
  if (isExtra(st, k)) return 2
  let n = 0; for (let i = st.placed; i < (st.miniEnd ?? st.placed); i++) if (key(F.steps[i]) === k) n++
  return n
}
/** arregla una bandeja guardada que ya no sirve (por ejemplo, si cambió el modelo) */
export function ensureMini(F: Figure, st: Progress) {
  if (isDone(F, st) || waitingBag(F, st)) return false
  const nextK = key(F.steps[st.placed])
  if (st.miniEnd === undefined || st.placed >= st.miniEnd || !st.order.includes(nextK) || st.order.some(k => !sampleOf(F, st, k))) { newMini(F, st); return true }
  return false
}
/** ¿el avance guardado sigue sirviendo para este modelo? */
export function progOk(F: Figure, pr: Progress) {
  if (pr.sig) return pr.sig === sigOf(F)
  return pr.order.every(k => !!sampleOf(F, pr, k))
}
export function resumeOrNew(F: Figure, pr: Progress | undefined): Progress {
  return pr && pr.v === 5 && pr.placed < F.steps.length && progOk(F, pr) ? pr : newState(F)
}

// ---------- puntaje en racha: 10 pts × multiplicador (×2 desde 3 seguidos, ×3 desde 6, ×4 desde 10); error: -15 ----------
export const multOf = (k: number) => k >= 10 ? 4 : k >= 6 ? 3 : k >= 3 ? 2 : 1
export const MILESTONES: Record<number, string> = { 3: 'Great!', 6: 'Awesome!', 10: 'Perfect!', 15: 'Super star!', 20: 'Amazing!' }
export function scoreHit(st: Progress) { st.streak = (st.streak || 0) + 1; const pts = 10 * multOf(st.streak); st.score = (st.score || 0) + pts; return pts }
export function scoreMiss(st: Progress) { const lost = Math.min(15, st.score || 0); st.score = (st.score || 0) - lost; st.streak = 0; return lost }

export type TapResult =
  | { kind: 'ignored' }
  | { kind: 'wrong'; guided: boolean; lost: number; lockMs: number }
  | { kind: 'right'; target: Piece }

/** el niño tocó una ficha de la bandeja */
export function tapTile(F: Figure, st: Progress, k: string, wrongCount: number): TapResult {
  if (isDone(F, st) || waitingBag(F, st)) return { kind: 'ignored' }
  const target = F.steps[st.placed]
  if (k === key(target)) return { kind: 'right', target }
  if (isGuidedLevel(F)) return { kind: 'wrong', guided: true, lost: 0, lockMs: 0 }
  const lost = scoreMiss(st)
  return { kind: 'wrong', guided: false, lost, lockMs: WRONG_LOCK[Math.min(wrongCount + 1, 3)] }
}

export interface PlaceResult { bagDone: boolean; fresh: boolean; won: boolean; pts: number }
/** la ficha llegó a su lugar */
export function place(F: Figure, st: Progress): PlaceResult {
  const wasBag = curBag(F, st)
  st.placed++
  const pts = scoreHit(st)
  const N = F.steps.length
  const bagDone = hasBags(F) && st.placed < N && bagIdx(F, st.placed) !== wasBag
  const fresh = !bagDone && st.placed < N && st.placed >= (st.miniEnd ?? 0)
  if (fresh) newMini(F, st)
  return { bagDone, fresh, won: st.placed === N, pts }
}

// ---------- monedas y niveles ----------
export const lvlUnlocked = (s: SaveData, n: number) => s.unlockAll || s.lvlOwned.includes(n)
export const canBuy = (s: SaveData, n: number) => n <= MAX_LEVEL && !lvlUnlocked(s, n) && lvlUnlocked(s, n - 1) && s.coins >= LEVEL_COST[n]
export const figUnlocked = (s: SaveData, F: Figure) => !!F.custom || !!F.set || lvlUnlocked(s, F.lvl) || (s.stars[F.id] || 0) > 0
export const totalStars = (s: SaveData) => Object.values(s.stars).reduce((a, b) => a + b, 0)
export const progOf = (s: SaveData, F: Figure) => { const pr = s.prog[F.id]; return pr && pr.v === 5 && pr.placed > 0 && pr.placed < F.steps.length ? pr : null }

export interface WinResult { earned: number; bonus: number; record: boolean; best: number; first: boolean; score: number }
/** terminó el modelo: estrellas, monedas (más la primera vez) y récord */
export function payWin(s: SaveData, F: Figure, st: Progress): WinResult {
  const first = !(s.stars[F.id] > 0), N = F.steps.length
  const base = first ? Math.max(3, N) : Math.max(1, Math.ceil(N / 3))
  const score = st.score || 0, bonus = Math.floor(score / 50), earned = base + bonus
  const record = score > (s.best[F.id] || 0); if (record) s.best[F.id] = score
  s.coins += earned
  s.stars[F.id] = (s.stars[F.id] || 0) + 1
  delete s.prog[F.id]
  return { earned, bonus, record, best: s.best[F.id] || 0, first, score }
}

/** grupos del menú de modelos */
export type Group = number | 'rescate' | 'papa'
export const inGroup = (F: Figure, g: Group) => g === 'papa' ? !!F.custom : g === 'rescate' ? F.set === 'rescate' : !F.custom && !F.set && F.lvl === g
export const groupOf = (F: Figure): Group => F.custom ? 'papa' : F.set === 'rescate' ? 'rescate' : F.lvl

/** el modelo que sigue en el mismo grupo (nunca salta a un nivel sin pagar) */
export function nextFigure(s: SaveData, figs: Figure[], F: Figure): Figure | null {
  const g = figs.filter(G => F.set ? G.set === F.set : (!!G.custom === !!F.custom && !G.set && (G.custom || G.lvl >= F.lvl)))
  const pos = g.findIndex(G => G.id === F.id); if (pos < 0) return null
  for (let j = pos + 1; j < g.length; j++) if (figUnlocked(s, g[j])) return g[j]
  return null
}
export const builtinFigures = FIGURES
