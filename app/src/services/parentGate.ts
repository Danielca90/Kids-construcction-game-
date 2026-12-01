// ================== PUERTA DE PAPÁS ==================
// Sin clave propia: pregunta de multiplicar (un niño pequeño no la resuelve, como pide Apple para apps infantiles).
// Con clave propia: se guarda solo su huella SHA-256 con sal, nunca la clave.
// 5 errores seguidos bloquean 30 s; cada bloqueo nuevo dura el doble, hasta 15 min.
import { getSave, mutate } from '../store/save'

export const MAX_FAILS = 5
const BASE_LOCK = 30_000, MAX_LOCK = 15 * 60_000

export async function hashCode(code: string, salt: string) {
  const data = new TextEncoder().encode(salt + ':' + code)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('')
}
export interface Challenge { a: number; b: number; answer: string }
export function newChallenge(): Challenge {
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7)
  return { a, b, answer: String(a * b) }
}
export const lockedFor = (now = Date.now()) => Math.max(0, getSave().parent.lockUntil - now)
/** duración del bloqueo según cuántos errores lleva (5 → 30 s, 10 → 60 s, ...) */
export const lockDuration = (fails: number) => Math.min(MAX_LOCK, BASE_LOCK * 2 ** Math.max(0, Math.floor(fails / MAX_FAILS) - 1))

/** revisa lo que escribió el adulto; devuelve true si puede entrar */
export async function checkEntry(input: string, challenge: Challenge): Promise<boolean> {
  if (lockedFor() > 0) return false
  const p = getSave().parent
  const ok = p.codeHash ? (await hashCode(input, p.salt)) === p.codeHash : input === challenge.answer
  mutate(s => {
    if (ok) { s.parent.fails = 0; s.parent.lockUntil = 0; return }
    s.parent.fails++
    if (s.parent.fails % MAX_FAILS === 0) s.parent.lockUntil = Date.now() + lockDuration(s.parent.fails)
  }, true)
  return ok
}
export async function setCode(code: string | null) {
  const salt = getSave().parent.salt
  const h = code ? await hashCode(code, salt) : null
  mutate(s => { s.parent.codeHash = h; s.parent.fails = 0; s.parent.lockUntil = 0 }, true)
}
