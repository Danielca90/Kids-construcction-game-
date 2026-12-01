// caché de texturas de fichas por escena (se dibujan una vez con pieceArt y se reusan)
import type Phaser from 'phaser'
import { COL, PL } from '../data/pieces'
import { canvasFor, geom, type PieceLike, type Variant } from './art/pieceArt'

export class PieceTextures {
  private keys = new Set<string>()
  constructor(private scene: Phaser.Scene, private prefix: string) {}
  get(s: PieceLike, v: Variant, u: number) {
    const k = `${this.prefix}:${s.k}:${s.c}:${(COL[s.c] || COL.r)[0]}:${v}:${u}`
    if (!this.scene.textures.exists(k)) { const { cnv } = canvasFor(s, u, v); this.scene.textures.addCanvas(k, cnv) }
    this.keys.add(k); return k
  }
  clear() { this.keys.forEach(k => { if (this.scene.textures.exists(k)) this.scene.textures.remove(k) }); this.keys.clear() }
}
/** resolución de textura: px por botón, sin pasar de 2040 px de ancho ni alto */
export const pieceU = (s: PieceLike, u: number) => Math.max(4, Math.min(u, Math.floor(2040 / (s.w + 2)), Math.floor(2040 / (s.h * PL + 1))))
export const texU = (cssPerStud: number, dpr: number) => Math.max(16, Math.min(192, Math.ceil(cssPerStud * dpr / 8) * 8))
/** origen = centro de abajo de la caja de la ficha (así "pop" y "look" crecen desde abajo) */
export function bottomOrigin(s: PieceLike, u: number): [number, number] { const G = geom(s, u); return [(G.pad + G.W / 2) / G.cw, (G.pad + G.sh + G.H) / G.ch] }
export function topLeftOrigin(s: PieceLike, u: number): [number, number] { const G = geom(s, u); return [G.pad / G.cw, (G.pad + G.sh) / G.ch] }

// ---------- curvas de animación (las mismas cubic-bezier que usaba el CSS) ----------
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t, sy = (t: number) => ((ay * t + by) * t + cy) * t, dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  return (x: number) => {
    if (x <= 0) return 0; if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i++) { const e = sx(t) - x; if (Math.abs(e) < 1e-5) return sy(t); const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= e / d }
    let lo = 0, hi = 1; t = x
    for (let i = 0; i < 30; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2 }
    return sy(t)
  }
}
export const EASE = {
  cam: bezier(0.4, 0, 0.2, 1), fly: bezier(0.35, 0.1, 0.3, 1), inOut: bezier(0.42, 0, 0.58, 1), out: bezier(0, 0, 0.58, 1),
  drive: bezier(0.55, 0, 0.85, 0.35), launch: bezier(0.6, 0, 0.9, 0.4), spark: bezier(0.2, 0.7, 0.4, 1), lin: (t: number) => t,
}
export interface Frame { o: number; x?: number; y?: number; sx?: number; sy?: number; r?: number }
export interface Base { x: number; y: number; sx: number; sy: number; r: number }
type Transformable = Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject
/** reproductor de fotogramas (como @keyframes de CSS): x,y en px; sx,sy escala; r en grados */
export function keyframes(scene: Phaser.Scene, target: Transformable, base: Base, frames: Frame[],
  o: { duration: number; ease?: (t: number) => number; perSegment?: boolean; repeat?: number; delay?: number; keep?: boolean }) {
  const ease = o.ease || EASE.lin, perSegment = o.perSegment !== false
  const val = (f: Frame, k: keyof Frame, d: number) => (f[k] === undefined ? d : f[k] as number)
  const apply = (t: number) => {
    let i = 0; while (i < frames.length - 2 && t > frames[i + 1].o) i++
    const a = frames[i], b = frames[i + 1]
    let q = b.o > a.o ? (t - a.o) / (b.o - a.o) : 1; q = Math.max(0, Math.min(1, q)); if (perSegment) q = ease(q)
    const m = (k: keyof Frame, d: number) => val(a, k, d) + (val(b, k, d) - val(a, k, d)) * q
    target.setPosition(base.x + m('x', 0), base.y + m('y', 0)); target.setScale(base.sx * m('sx', 1), base.sy * m('sy', 1)); target.setRotation(base.r + m('r', 0) * Math.PI / 180)
  }
  return scene.tweens.addCounter({
    from: 0, to: 1, duration: o.duration, delay: o.delay || 0, repeat: o.repeat || 0, ease: 'Linear',
    onUpdate: tw => { const t = tw.getValue() ?? 0; apply(perSegment ? t : ease(t)) }, onComplete: () => apply(o.keep === false ? 0 : 1),
  })
}
/** cuadrito de color para chispas */
export function sparkTex(scene: Phaser.Scene, color: string, d: number) {
  const k = 'spark:' + color
  if (!scene.textures.exists(k)) {
    const c = document.createElement('canvas'), n = Math.ceil(9 * d); c.width = c.height = n
    const x = c.getContext('2d')!; x.fillStyle = color; x.fillRect(0, 0, n, n); scene.textures.addCanvas(k, c)
  }
  return k
}
export function sparks(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, x: number, y: number, color: string, n: number, d: number) {
  for (let i = 0; i < n; i++) {
    const im = scene.add.image(x, y, sparkTex(scene, i % 3 ? color : '#ffffff', d)).setScale(1 / d); layer.add(im)
    const a = Math.PI + Math.random() * Math.PI, dist = 30 + Math.random() * 50
    scene.tweens.add({ targets: im, x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist, scale: 0.3 / d, angle: Math.random() * 360, alpha: 0,
      duration: 450 + Math.random() * 250, ease: EASE.spark, onComplete: () => im.destroy() })
  }
}
