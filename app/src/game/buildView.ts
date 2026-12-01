// cámara del juego guiado: el tablero se dibuja entero y la cámara hace zoom/paneo hacia donde se está armando.
// Lo usan la escena (dibujo) y React (botón invisible sobre la silueta que sigue, posición de puntos).
import { PL } from '../data/pieces'
import type { Figure } from '../data/figures'
import type { Progress } from '../store/save'
import { bagEnd, curBag, isDone, waitingBag } from './guided'

export interface Rect { left: number; top: number; width: number; height: number }
export interface Cam { L0: number; T0: number; tx: number; ty: number; z: number }
export interface BuildView {
  F: Figure; placed: number; C: number; cam: Cam; plateH: number; be: number; stage: Rect
  /** silueta que sigue: con brillo (ayuda) o con borde (sin ayuda) */
  now: 'now' | 'shade' | null
}
const bbox = (ss: { x: number; w: number; y: number; h: number }[]) => ({
  x0: Math.min(...ss.map(s => s.x)), x1: Math.max(...ss.map(s => s.x + s.w)), y0: Math.min(...ss.map(s => s.y)), y1: Math.max(...ss.map(s => s.y + s.h)),
})
export function computeView(F: Figure, st: Progress, r: Rect, helped: boolean): BuildView {
  const done = isDone(F, st), cb = curBag(F, st), RS = F.rows * PL
  const C = Math.max(6, Math.min(r.width * 0.9 / F.cols, r.height * 0.8 / (RS + 0.6), 110))      // escala que muestra todo
  const plateH = Math.max(6, Math.min(C * 0.5, 40))
  const L0 = (r.width - (F.cols + 0.8) * C) / 2, T0 = (r.height - RS * C - plateH) / 2 + r.height * 0.04
  let z = 1, tx = 0, ty = 0
  if (!done && !waitingBag(F, st) && C < 34) {
    const b = bbox(F.steps.slice(st.placed, Math.max(st.placed + 1, st.miniEnd ?? st.placed + 1)))
    const vw = Math.max(b.x1 - b.x0 + 5, 12), vh = Math.max((b.y1 - b.y0) * PL + 4, 8)
    z = Math.max(1, Math.min(r.width * 0.9 / (vw * C), r.height * 0.8 / (vh * C), 4))
    const cx = (0.4 + (b.x0 + b.x1) / 2) * C, cy = (RS - (b.y0 + b.y1) / 2 * PL) * C
    tx = r.width / 2 - L0 - cx * z; ty = r.height / 2 - T0 - cy * z
    const W = (F.cols + 0.8) * C * z, H = (RS * C + plateH) * z            // no mostrar mucho vacío fuera del modelo
    if (W > r.width) tx = Math.min(-L0 + 20, Math.max(r.width - L0 - W - 20, tx)); else tx = (r.width - W) / 2 - L0
    if (H > r.height) ty = Math.min(-T0 + 20, Math.max(r.height - T0 - H - 20, ty))
  }
  return { F, placed: st.placed, C, cam: { L0, T0, tx, ty, z }, plateH, be: bagEnd(F, cb), stage: r,
    now: !done && st.opened >= cb ? (helped ? 'now' : 'shade') : null }
}
/** dónde está la ficha i en la pantalla (px de CSS) */
export function stepRect(v: BuildView, i: number): Rect | null {
  const s = v.F.steps[i]; if (!s) return null
  const k = v.C * v.cam.z, ox = v.stage.left + v.cam.L0 + v.cam.tx, oy = v.stage.top + v.cam.T0 + v.cam.ty
  return { left: ox + (0.4 + s.x) * k, top: oy + (v.F.rows - s.y - s.h) * PL * k, width: s.w * k, height: s.h * PL * k }
}
export function boardRect(v: BuildView): Rect {
  const k = v.C * v.cam.z, ox = v.stage.left + v.cam.L0 + v.cam.tx, oy = v.stage.top + v.cam.T0 + v.cam.ty
  return { left: ox + 0.4 * k, top: oy, width: v.F.cols * k, height: v.F.rows * PL * k }
}
