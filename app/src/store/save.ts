// ================== GUARDADO EN EL DISPOSITIVO ==================
// En la app nativa se guarda con Capacitor Preferences (iOS puede borrar el localStorage del WebView);
// en el navegador, en localStorage. Todo lo que se lee pasa por sanitize(): datos dañados o manipulados
// se descartan campo por campo en vez de romper el juego.
import { create } from 'zustand'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { CAT, COL, applyMix, type MixColor } from '../data/pieces'
import { FIGURES, MAX_LEVEL, type CustomModel, type SavedPiece } from '../data/figures'

export const SAVE_KEY = 'fichitas_v1'          // misma clave que el juego web: el avance se conserva
export const MAX_BYTES = 5_000_000

export interface Progress {
  v: 5; sig?: string; fig: string; placed: number; extra: SavedPiece[]; opened: number
  order: string[]; score: number; streak: number; miniEnd?: number
}
export interface ParentSettings {
  age: number | null              // edad del niño (2–10); null = no la dijeron
  pref: 'armar' | 'crear' | null  // qué le gusta más
  codeHash: string | null         // clave propia (SHA-256 con sal); null = pregunta de multiplicar
  salt: string
  fails: number                   // intentos fallidos seguidos
  lockUntil: number               // bloqueado hasta (ms)
}
export interface CharState { v: 2; [slot: string]: unknown }
export interface WorldSave { cells: string[]; px: number; pf: number; inv: Record<string, number> }

export interface SaveData {
  stars: Record<string, number>
  best: Record<string, number>
  prog: Record<string, Progress>
  coins: number
  lvlOwned: number[]
  unlockAll: boolean
  last: string | null
  muted: boolean
  music: boolean
  noEnglish: boolean
  noHaptic: boolean
  firstDemo: boolean
  custom: CustomModel[]
  free: SavedPiece[]
  freeUndo: string[]
  draft: { id: string | null; pieces: SavedPiece[] }
  mix: MixColor[]
  char: CharState | null
  chars: CharState[]
  trace: Record<string, number>
  traceLimit: number
  world: WorldSave | null
  parent: ParentSettings
  onboarded: boolean
}

const randomSalt = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')

export function defaults(): SaveData {
  return {
    stars: {}, best: {}, prog: {}, coins: 0, lvlOwned: [1], unlockAll: false, last: null,
    muted: false, music: true, noEnglish: false, noHaptic: false, firstDemo: false,
    custom: [], free: [], freeUndo: [], draft: { id: null, pieces: [] }, mix: [],
    char: null, chars: [], trace: {}, traceLimit: 1, world: null,
    parent: { age: null, pref: null, codeHash: null, salt: randomSalt(), fails: 0, lockUntil: 0 },
    onboarded: false,
  }
}

// ---------- validación ----------
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const int = (v: unknown, lo: number, hi: number, d: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? v as number : d
const bool = (v: unknown, d: boolean) => typeof v === 'boolean' ? v : d
const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max ? v : null
const numMap = (v: unknown, max: number) => {
  const o: Record<string, number> = {}
  if (isObj(v)) for (const [k, n] of Object.entries(v)) if (k.length <= 64 && Number.isFinite(n) && (n as number) >= 0) o[k] = Math.min(max, Math.floor(n as number))
  return o
}
const MIX_KEY = /^c\d{1,2}$/
function validColor(c: unknown, mix: MixColor[]): c is string {
  return typeof c === 'string' && (Object.prototype.hasOwnProperty.call(COL, c) && !MIX_KEY.test(c) || mix.some(m => m.k === c))
}
function pieces(v: unknown, mix: MixColor[], max = 2000): SavedPiece[] {
  if (!Array.isArray(v)) return []
  return v.slice(0, max).filter((p): p is SavedPiece => isObj(p) && typeof p.k === 'string' && !!CAT[p.k] && validColor(p.c, mix)
    && Number.isInteger(p.x) && Number.isInteger(p.y) && (p.x as number) >= -50 && (p.x as number) < 200 && (p.y as number) >= 0 && (p.y as number) < 400)
    .map(p => ({ k: p.k, c: p.c, x: p.x, y: p.y }))
}

/** convierte cualquier cosa leída del disco (o de una copia) en un SaveData válido */
export function sanitize(raw: unknown): SaveData {
  const d = defaults()
  if (!isObj(raw)) return d
  const mix: MixColor[] = Array.isArray(raw.mix)
    ? raw.mix.filter((m): m is MixColor => isObj(m) && typeof m.k === 'string' && MIX_KEY.test(m.k) && typeof m.h === 'string' && /^#[0-9a-f]{6}$/i.test(m.h)).slice(0, 12)
    : []
  d.mix = mix
  d.stars = numMap(raw.stars, 9999)
  d.best = numMap(raw.best, 1e7)
  d.coins = int(raw.coins, 0, 1e6, 0)
  d.unlockAll = bool(raw.unlockAll, false)
  d.muted = bool(raw.muted, false)
  d.music = raw.music !== false
  d.noHaptic = bool(raw.noHaptic, false)
  d.firstDemo = bool(raw.firstDemo, false)
  d.last = str(raw.last, 64)
  d.onboarded = bool(raw.onboarded, false)
  // niveles comprados; las copias viejas no los tenían: se abren los que ya tenían estrellas
  if (Array.isArray(raw.lvlOwned)) d.lvlOwned = [...new Set([1, ...raw.lvlOwned.filter(n => Number.isInteger(n) && n >= 1 && n <= MAX_LEVEL)])]
  else for (let n = 2; n <= MAX_LEVEL; n++) if (FIGURES.some(G => !G.set && (G.lvl === n - 1 || G.lvl === n) && d.stars[G.id] > 0)) d.lvlOwned.push(n)
  // avance de cada modelo
  if (isObj(raw.prog)) for (const [id, p] of Object.entries(raw.prog)) {
    if (!isObj(p) || p.v !== 5 || id.length > 64) continue
    const order = Array.isArray(p.order) ? p.order.filter(k => typeof k === 'string' && k.length < 16).slice(0, 12) : []
    d.prog[id] = {
      v: 5, sig: str(p.sig, 64) || undefined, fig: id, placed: int(p.placed, 0, 5000, 0), extra: pieces(p.extra, mix, 8),
      opened: int(p.opened, -1, 500, -1), order, score: int(p.score, 0, 1e7, 0), streak: int(p.streak, 0, 5000, 0),
      miniEnd: Number.isInteger(p.miniEnd) ? p.miniEnd as number : undefined,
    }
  }
  // modelos de papá
  if (Array.isArray(raw.custom)) d.custom = raw.custom.slice(0, 200).filter(isObj).map(c => ({
    id: str(c.id, 40) || 'c' + Math.random().toString(36).slice(2), name: (str(c.name, 40) || 'Modelo de papá').slice(0, 24),
    emo: (str(c.emo, 16) || '🚗'), pieces: pieces(c.pieces, mix, 400),
  })).filter(c => c.pieces.length)
  d.free = pieces(raw.free, mix)
  d.freeUndo = Array.isArray(raw.freeUndo) ? raw.freeUndo.filter(e => typeof e === 'string' && e.length < 600_000).slice(-80) : []
  if (isObj(raw.draft)) d.draft = { id: str(raw.draft.id, 40), pieces: pieces(raw.draft.pieces, mix, 400) }
  // minijuegos
  if (isObj(raw.char) && raw.char.v === 2) d.char = raw.char as CharState
  if (Array.isArray(raw.chars)) d.chars = raw.chars.filter(c => isObj(c) && c.v === 2).slice(0, 12) as CharState[]
  d.trace = numMap(raw.trace, 3)
  d.traceLimit = int(raw.traceLimit, 0, 2, 1)
  if (isObj(raw.world) && Array.isArray(raw.world.cells) && raw.world.cells.every(r => typeof r === 'string' && r.length < 200))
    d.world = { cells: raw.world.cells as string[], px: int(raw.world.px, 0, 200, 6), pf: int(raw.world.pf, 0, 100, 10), inv: numMap(raw.world.inv, 999) }
  // ajustes de papás
  if (isObj(raw.parent)) {
    const p = raw.parent
    d.parent = {
      age: Number.isInteger(p.age) && (p.age as number) >= 2 && (p.age as number) <= 10 ? p.age as number : null,
      pref: p.pref === 'armar' || p.pref === 'crear' ? p.pref : null,
      codeHash: typeof p.codeHash === 'string' && /^[0-9a-f]{64}$/.test(p.codeHash) ? p.codeHash : null,
      salt: typeof p.salt === 'string' && /^[0-9a-f]{8,64}$/.test(p.salt) ? p.salt : d.parent.salt,
      fails: int(p.fails, 0, 1000, 0), lockUntil: Number.isFinite(p.lockUntil) ? Math.min(p.lockUntil as number, Date.now() + 16 * 60_000) : 0,
    }
  }
  return d
}

// ---------- disco ----------
const native = Capacitor.isNativePlatform()
async function readRaw(): Promise<string | null> {
  if (native) { const { value } = await Preferences.get({ key: SAVE_KEY }); if (value) return value }
  try { return localStorage.getItem(SAVE_KEY) } catch { return null }
}
let writeTimer: ReturnType<typeof setTimeout> | undefined
let lastWriteOk = true
function writeNow(s: SaveData) {
  const txt = JSON.stringify(s)
  if (txt.length > MAX_BYTES) { lastWriteOk = false; return }
  if (native) Preferences.set({ key: SAVE_KEY, value: txt }).catch(() => { lastWriteOk = false })
  try { localStorage.setItem(SAVE_KEY, txt); lastWriteOk = true } catch { lastWriteOk = native }
}

// ---------- estado global ----------
interface SaveStore {
  save: SaveData
  rev: number
  /** cambia el guardado y lo escribe en el disco (agrupa escrituras seguidas) */
  mutate: (fn: (s: SaveData) => void, now?: boolean) => void
  replace: (s: SaveData) => void
}
export const useSave = create<SaveStore>((set, get) => ({
  save: defaults(),
  rev: 0,
  mutate(fn, now) {
    const s = get().save; fn(s)
    set({ save: { ...s }, rev: get().rev + 1 })
    clearTimeout(writeTimer)
    if (now) writeNow(get().save); else writeTimer = setTimeout(() => writeNow(get().save), 250)
  },
  replace(s) { applyMix(s.mix); set({ save: s, rev: get().rev + 1 }); writeNow(s) },
}))
export const getSave = () => useSave.getState().save
export const mutate = (fn: (s: SaveData) => void, now?: boolean) => useSave.getState().mutate(fn, now)
export const saveOk = () => lastWriteOk
/** escribe ya (al salir de la app o al ir a segundo plano) */
export const flushSave = () => { clearTimeout(writeTimer); writeNow(getSave()) }

export async function loadSave() {
  let raw: unknown = null
  try { const txt = await readRaw(); if (txt && txt.length <= MAX_BYTES) raw = JSON.parse(txt) } catch { raw = null }
  const s = sanitize(raw)
  s.noEnglish = false                 // la voz en inglés arranca activada cada vez que se abre el juego
  applyMix(s.mix)
  useSave.setState({ save: s, rev: 1 })
  return s
}
