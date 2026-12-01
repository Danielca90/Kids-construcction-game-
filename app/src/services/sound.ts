// ================== SONIDO Y MÚSICA (todo sintetizado: no hay archivos de audio) ==================
import { getSave } from '../store/save'

let AC: AudioContext | null = null
/** el audio solo arranca después de un toque (iOS); llamar en cada toque */
export function ac() {
  try {
    const W = window as unknown as { webkitAudioContext?: typeof AudioContext }
    AC = AC || new (window.AudioContext || W.webkitAudioContext!)()
    if (AC.state !== 'running') void AC.resume()
  } catch { /* sin audio */ }
  return AC
}
export function tone(f: number, t0: number, d: number, type: OscillatorType = 'triangle', v = 0.22) {
  if (getSave().muted) return
  const a = ac(); if (!a) return
  const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d)
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05)
}
let noiseBuf: AudioBuffer | null = null
export function click(v = 0.35) {
  const a = ac(); if (!a || getSave().muted) return
  try {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 0.05, a.sampleRate)
      const d = noiseBuf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6)
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.2; g.gain.value = v
    src.connect(f).connect(g).connect(a.destination); src.start()
  } catch { /* nada */ }
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760]
/** racha de aciertos: cada ficha suena una nota más arriba */
export const combo = { n: 0 }
export const sSnap = () => { click(); const f = SCALE[Math.min(combo.n, SCALE.length - 1)]; tone(f, 0.02, 0.22, 'triangle', 0.2); tone(f * 1.5, 0.06, 0.18, 'sine', 0.06) }
export const sWhoosh = () => tone(400, 0, 0.25, 'sine', 0.08)
export const sTap = () => tone(880, 0, 0.08, 'sine', 0.12)
export const sBag = () => { tone(523, 0, 0.15); tone(784, 0.12, 0.25) }
export const sRip = () => { tone(300, 0, 0.12, 'sawtooth', 0.06); tone(900, 0.08, 0.2, 'triangle', 0.15) }
export const sPop = () => tone(260, 0, 0.12, 'sine', 0.15)
export const sFan = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3)); tone(1319, 0.6, 0.7) }
export const sCoin = () => { tone(988, 0, 0.08, 'square', 0.06); tone(1319, 0.07, 0.25, 'triangle', 0.18) }

// ---------- música de fondo: caja musical ----------
const NOTE: Record<string, number> = { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C3: 130.81, F3: 174.61, G2: 98, A2: 110, G3: 196 }
const MEL = ['C5', 'E5', 'G5', 'E5', 'D5', 'E5', 'C5', '', 'A4', 'C5', 'D5', 'C5', 'G4', 'A4', 'C5', '',
  'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', '', 'E5', 'D5', 'C5', 'A4', 'C5', '', '', '']
const BASS = ['C3', 'C3', 'A2', 'G2', 'C3', 'F3', 'G3', 'C3']
let mTimer: ReturnType<typeof setInterval> | null = null, mStep = 0
function musicTick() {
  const s = getSave()
  if (s.muted || !s.music || document.hidden) return
  if (!ac()) return
  const n = MEL[mStep % MEL.length]
  if (n) { tone(NOTE[n], 0, 0.45, 'sine', 0.05); tone(NOTE[n] * 2, 0, 0.25, 'sine', 0.012) }
  if (mStep % 4 === 0) tone(NOTE[BASS[(mStep / 4 | 0) % BASS.length]], 0, 1.1, 'triangle', 0.04)
  mStep++
}
export function startMusic() { if (!mTimer) mTimer = setInterval(musicTick, 320) }
