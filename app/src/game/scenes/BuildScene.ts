// =====================================================================
//  ESCENA DEL ARMADO GUIADO: tablero, siluetas, la que sigue con brillo, base, cámara,
//  ficha que vuela, chispas, pop, sacudida y animaciones de victoria (drive, launch, jump, sway, sail).
// =====================================================================
import Phaser from 'phaser'
import { CAT, PL, type Piece } from '../../data/pieces'
import type { Figure, WinAnim } from '../../data/figures'
import { geom } from '../art/pieceArt'
import { boardRect, stepRect, type BuildView, type Rect } from '../buildView'
import { EASE, PieceTextures, bottomOrigin, keyframes, pieceU, sparks, texU, topLeftOrigin, type Base } from '../textures'
import { dpr } from '../engine'

type State = 'p' | 'g' | 'f' | 'now' | 'shade'
interface PieceObj { s: Piece; img: Phaser.GameObjects.Image; u: number; sc: number; x: number; y: number; state: State | null; disc: Phaser.GameObjects.Image | null }

export class BuildScene extends Phaser.Scene {
  private root!: Phaser.GameObjects.Container
  private plateG!: Phaser.GameObjects.Graphics
  private shakeC!: Phaser.GameObjects.Container
  private animC!: Phaser.GameObjects.Container
  private maskG!: Phaser.GameObjects.Graphics
  private overlay!: Phaser.GameObjects.Container
  private tex!: PieceTextures
  private pieces: PieceObj[] = []
  private built = ''
  private last: BuildView | null = null
  private rootTw: Phaser.Tweens.Tween | null = null
  private goTweens: Phaser.Tweens.Tween[] = []
  ready = false

  constructor() { super('build') }
  create() {
    const cam = this.cameras.main; cam.setOrigin(0, 0); cam.setZoom(dpr())     // el mundo se mide en px de CSS, como la página
    this.root = this.add.container(0, 0); this.plateG = this.add.graphics(); this.shakeC = this.add.container(0, 0); this.animC = this.add.container(0, 0)
    this.shakeC.add(this.animC); this.root.add([this.plateG, this.shakeC])
    this.maskG = this.make.graphics({}, false); this.root.setMask(this.maskG.createGeometryMask())
    this.overlay = this.add.container(0, 0)
    this.tex = new PieceTextures(this, 'b')
    this.events.on(Phaser.Scenes.Events.SLEEP, () => this.clearOverlay())
    this.ready = true
    if (this.last) this.sync(this.last)
  }

  // ---- dibujar el tablero ----
  private stateOf(v: BuildView, i: number): State { if (i < v.placed) return 'p'; if (i === v.placed && v.now) return v.now; return i >= v.be ? 'f' : 'g' }
  private pulse(p: PieceObj) {
    if (p.state === 'now') this.tweens.add({ targets: p.img, alpha: { from: 0.3, to: 0.75 }, duration: 500, yoyo: true, repeat: -1, ease: EASE.inOut })
    if (p.state === 'shade') this.tweens.add({ targets: p.img, alpha: { from: 0.4, to: 0.8 }, duration: 550, yoyo: true, repeat: -1, ease: EASE.inOut })
  }
  private setPiece(p: PieceObj, state: State) {
    if (p.state === state) return
    p.state = state
    this.tweens.killTweensOf(p.img); p.img.setScale(p.sc).setPosition(p.x, p.y).setRotation(0)
    if (p.disc) { p.disc.destroy(); p.disc = null }
    const v = ({ p: 'n', g: 'g', f: 'g', now: 'gn', shade: 'gs' } as const)[state]
    p.img.setTexture(this.tex.get(p.s, v, p.u))
    p.img.setAlpha(state === 'p' ? 1 : state === 'g' ? 0.12 : state === 'f' ? 0.05 : 0.6)
    if (state === 'p' && CAT[p.s.k].kind === 'wheel') {      // el disco de la rueda va aparte para que gire al ganar
      const G = geom(p.s, p.u), D = Math.min(G.W * 0.94, G.H * 0.9)
      p.disc = this.add.image(0, 0, this.tex.get(p.s, 'd', p.u)).setScale(p.sc)
      p.disc.setOrigin((G.pad + G.W / 2) / G.cw, (G.pad + G.sh + G.H - D / 2) / G.ch).setPosition(p.x, p.y - D / 2 * p.sc)
      this.animC.add(p.disc)
    }
    this.pulse(p)
  }
  private order() {
    this.pieces.forEach(p => { if (p.state === 'p' && CAT[p.s.k].kind === 'wheel') { this.animC.bringToTop(p.img); if (p.disc) this.animC.bringToTop(p.disc) } })
    this.pieces.forEach(p => { if (p.state === 'now' || p.state === 'shade') this.animC.bringToTop(p.img) })
  }
  private resetGo() {
    this.goTweens.forEach(t => t.remove()); this.goTweens = []
    const v = this.last; if (!v) return
    const W = v.F.cols * v.C, H = v.F.rows * PL * v.C
    this.animC.setPosition(0.4 * v.C + W / 2, H).setScale(1).setRotation(0); this.shakeC.setPosition(0, 0)
    this.animC.list.filter(o => (o as Phaser.GameObjects.Image).getData?.('fx')).forEach(o => o.destroy())
    this.pieces.forEach(p => { if (p.disc) { this.tweens.killTweensOf(p.disc); p.disc.setRotation(0) } })
  }
  private rebuild(v: BuildView) {
    this.clearOverlay(); this.goTweens.forEach(t => t.remove()); this.goTweens = []
    this.pieces.forEach(p => { this.tweens.killTweensOf(p.img); p.img.destroy(); p.disc?.destroy() }); this.pieces = []
    this.animC.removeAll(true); this.tex.clear()
    const u = texU(v.C * (v.C < 34 ? 4 : 1), dpr()), W = v.F.cols * v.C, H = v.F.rows * PL * v.C
    for (const s of v.F.steps) {
      const pu = pieceU(s, u), sc = v.C / pu, [ox, oy] = bottomOrigin(s, pu)
      const x = (s.x + s.w / 2) * v.C - W / 2, y = (v.F.rows - s.y) * PL * v.C - H
      const img = this.add.image(x, y, this.tex.get(s, 'g', pu)).setOrigin(ox, oy).setScale(sc)
      this.animC.add(img); this.pieces.push({ s, img, u: pu, sc, x, y, state: null, disc: null })
    }
  }
  private rootPos(v: BuildView) { return { x: v.stage.left + v.cam.L0 + v.cam.tx, y: v.stage.top + v.cam.T0 + v.cam.ty, z: v.cam.z } }
  sync(v: BuildView) {
    this.last = v
    if (!this.ready || !v.stage.width) return
    const sig = [v.F.id, v.F.steps.length, v.C, v.stage.left, v.stage.top, v.stage.width, v.stage.height].join('|')
    const fresh = sig !== this.built
    if (fresh) { this.rebuild(v); this.built = sig }
    this.maskG.clear(); this.maskG.fillStyle(0xffffff); this.maskG.fillRoundedRect(v.stage.left, v.stage.top, v.stage.width, v.stage.height, 22)
    const Wp = (v.F.cols + 0.8) * v.C, Hb = v.F.rows * PL * v.C, ph = v.plateH, r = Math.min(6, ph / 2)
    this.plateG.clear(); this.plateG.fillStyle(0x2f8f33); this.plateG.fillRoundedRect(0, Hb, Wp, ph, r)
    if (ph > 6) { this.plateG.fillStyle(0x4cb54a); this.plateG.fillRoundedRect(0, Hb, Wp, ph - 6, { tl: r, tr: r, bl: 0, br: 0 }) }
    this.resetGo()
    this.pieces.forEach((p, i) => this.setPiece(p, this.stateOf(v, i))); this.order()
    const o = this.rootPos(v); if (this.rootTw) { this.rootTw.remove(); this.rootTw = null }
    if (fresh) this.root.setPosition(o.x, o.y).setScale(o.z)
    else if (this.root.x !== o.x || this.root.y !== o.y || this.root.scale !== o.z)
      this.rootTw = this.tweens.add({ targets: this.root, x: o.x, y: o.y, scale: o.z, duration: 800, ease: EASE.cam })
  }
  /** olvida el modelo (al salir del juego) */
  reset() { this.built = ''; this.last = null; if (this.ready) { this.clearOverlay(); this.pieces.forEach(p => { p.img.destroy(); p.disc?.destroy() }); this.pieces = []; this.animC.removeAll(true); this.plateG.clear(); this.tex.clear() } }
  stepRect(i: number) { return this.last ? stepRect(this.last, i) : null }
  boardRect() { return this.last ? boardRect(this.last) : null }

  // ---- la ficha vuela de la bandeja a su lugar ----
  fly(s: Piece, F: Figure, from: Rect, onDone: () => void) {
    const v = this.last; if (!this.ready || !v) return { stop() {} }
    const o = this.rootPos(v), k = v.C * o.z
    const tl = o.x + (0.4 + s.x) * k, tt = o.y + (F.rows - s.y - s.h) * PL * k
    const u = pieceU(s, texU(k, dpr())), [ox, oy] = topLeftOrigin(s, u)
    const img = this.add.image(tl, tt, this.tex.get(s, 'f', u)).setOrigin(ox, oy); this.overlay.add(img)
    const base = k / u, s0 = from.width / (s.w * k), dx = from.left - tl, dy = from.top - tt, lift = Math.min(140, Math.abs(dx) * 0.35 + 60)
    const mx = dx * 0.45, my = Math.min(dy, 0) * 0.5 - lift, big = Math.max(s0, 1) * 1.12
    const tw = keyframes(this, img, { x: tl, y: tt, sx: base, sy: base, r: 0 }, [
      { o: 0, x: dx, y: dy, sx: s0, sy: s0, r: 0 }, { o: 0.45, x: mx, y: my, sx: big, sy: big, r: -8 },
      { o: 0.82, x: 0, y: -14, sx: 1.05, sy: 1.05, r: 2 }, { o: 1, x: 0, y: 0, sx: 1, sy: 1, r: 0 }], { duration: 620, ease: EASE.fly, perSegment: false })
    tw.setCallback('onComplete', () => { img.destroy(); onDone() })
    return { stop() { tw.remove(); if (img.active) img.destroy() } }
  }
  private at(p: PieceObj): Base { this.tweens.killTweensOf(p.img); p.img.setPosition(p.x, p.y).setScale(p.sc); this.pulse(p); return { x: p.x, y: p.y, sx: p.sc, sy: p.sc, r: 0 } }
  pop(i: number) { const p = this.pieces[i]; if (p) keyframes(this, p.img, this.at(p), [{ o: 0, sx: 1.12, sy: 0.86 }, { o: 0.6, sx: 0.96, sy: 1.05 }, { o: 1 }], { duration: 300, ease: EASE.out }) }
  look(i: number) {
    const p = this.pieces[i]; if (!p || !this.last) return; const h = p.s.h * PL * this.last.C
    keyframes(this, p.img, this.at(p), [{ o: 0 }, { o: 0.5, y: -h * 0.18, sx: 1.15, sy: 1.15 }, { o: 1 }], { duration: 500, ease: EASE.inOut, repeat: 2 })
  }
  guide(i: number) { const p = this.pieces[i]; if (p) keyframes(this, p.img, this.at(p), [{ o: 0 }, { o: 0.5, sx: 1.1, sy: 1.1 }, { o: 1 }], { duration: 600, ease: EASE.inOut, repeat: 1 }) }
  shake() {
    if (!this.ready) return; this.tweens.killTweensOf(this.shakeC)
    keyframes(this, this.shakeC, { x: 0, y: 0, sx: 1, sy: 1, r: 0 }, [{ o: 0 }, { o: 0.25, y: 3 }, { o: 0.5, x: -2, y: -1 }, { o: 0.75, x: 1, y: 1 }, { o: 1 }], { duration: 220, ease: EASE.out })
  }
  sparks(x: number, y: number, color: string, n = 10) { if (this.ready) sparks(this, this.overlay, x, y, color, n, dpr()) }
  clearOverlay() { if (this.overlay) this.overlay.list.slice().forEach(o => { this.tweens.killTweensOf(o); o.destroy() }) }

  // ---- victoria ----
  private canvasTex(key: string, w: number, h: number, paint: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
    const c = document.createElement('canvas'); c.width = Math.max(8, Math.ceil(w)); c.height = Math.max(8, Math.ceil(h)); paint(c.getContext('2d')!, c.width, c.height)
    this.textures.addCanvas(key, c); return key
  }
  /** brillo que cruza el modelo terminado */
  shine() {
    const v = this.last; if (!this.ready || !v) return
    const W = v.F.cols * v.C, H = v.F.rows * PL * v.C, w = W * 1.6, h = H * 1.2
    const k = this.canvasTex('shine:' + Date.now() + Math.random(), Math.min(1024, w), Math.min(1024, h), (x, cw, ch) => {
      const a = 105 * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(cw * dx) + Math.abs(ch * dy)
      const g = x.createLinearGradient(cw / 2 - dx * L / 2, ch / 2 - dy * L / 2, cw / 2 + dx * L / 2, ch / 2 + dy * L / 2)
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.85)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g; x.fillRect(0, 0, cw, ch)
    })
    const cx = 0.4 * v.C + W / 2, im = this.add.image(cx - w * 0.7, H / 2, k).setDisplaySize(w, h); this.shakeC.add(im)
    this.tweens.add({ targets: im, x: cx + w * 0.7, duration: 900, ease: EASE.inOut, onComplete: () => { im.destroy(); this.textures.remove(k) } })
  }
  private flame(v: BuildView) {
    const H = v.F.rows * PL * v.C, w = Math.min(v.F.cols * 0.35, 3) * v.C, h = w * 1.2, d = dpr()
    const k = this.canvasTex('flame:' + Date.now(), w * d, h * d, (x, cw, ch) => {
      const g = x.createLinearGradient(0, 0, 0, ch); [[0, '#fff3a0'], [0.3, '#ffc92a'], [0.65, '#ff8a1f'], [1, '#e63b2e']].forEach(([o, c]) => g.addColorStop(o as number, c as string))
      x.beginPath(); [[0.12, 0], [0.88, 0], [0.96, 0.38], [0.76, 0.62], [0.66, 0.46], [0.5, 1], [0.34, 0.46], [0.24, 0.62], [0.04, 0.38]].forEach(([a, b], i) => i ? x.lineTo(a * cw, b * ch) : x.moveTo(a * cw, b * ch))
      x.closePath(); x.fillStyle = g; x.fill()
    })
    const im = this.add.image(0, H - 0.25 * v.C - H, k).setOrigin(0.5, 0).setDisplaySize(w, h).setData('fx', true)
    im.once('destroy', () => this.time.delayedCall(0, () => { if (this.textures.exists(k)) this.textures.remove(k) }))
    this.animC.addAt(im, 0)
    this.goTweens.push(this.tweens.add({ targets: im, scaleY: { from: im.scaleY, to: im.scaleY * 1.35 }, duration: 100, yoyo: true, repeat: -1 }))
  }
  go(anim: WinAnim) {
    const v = this.last; if (!this.ready || !v) return
    const W = v.F.cols * v.C, H = v.F.rows * PL * v.C, b: Base = { x: this.animC.x, y: this.animC.y, sx: 1, sy: 1, r: 0 }, opt = { delay: 300 }
    let tw: Phaser.Tweens.Tween | null = null
    if (anim === 'drive') {
      tw = keyframes(this, this.animC, b, [{ o: 0 }, { o: 0.12, x: -0.04 * W }, { o: 1, x: 1.6 * innerWidth }], { ...opt, duration: 2600, ease: EASE.drive })
      this.pieces.forEach(p => { if (p.disc) this.goTweens.push(this.tweens.add({ targets: p.disc, rotation: Math.PI * 2, duration: 350, repeat: -1 })) })
    } else if (anim === 'launch') {
      this.flame(v)
      tw = keyframes(this, this.animC, b, [{ o: 0 }, { o: 0.04, x: -3 }, { o: 0.08, x: 3 }, { o: 0.12, x: -3 }, { o: 0.16, x: 3 }, { o: 0.2 }, { o: 1, y: -1.7 * innerHeight }], { ...opt, duration: 2800, ease: EASE.launch })
    } else if (anim === 'jump') tw = keyframes(this, this.animC, b, [{ o: 0 }, { o: 0.12, sx: 1.1, sy: 0.88 }, { o: 0.45, y: -0.28 * H, sx: 0.95, sy: 1.06 }, { o: 0.78, sx: 1.08, sy: 0.92 }, { o: 1 }], { ...opt, duration: 900, ease: EASE.inOut, repeat: 2 })
    else if (anim === 'sway') tw = keyframes(this, this.animC, b, [{ o: 0 }, { o: 0.25, r: -7 }, { o: 0.75, r: 7 }, { o: 1 }], { ...opt, duration: 1000, ease: EASE.inOut, repeat: 2 })
    else if (anim === 'sail') tw = keyframes(this, this.animC, b, [{ o: 0 }, { o: 0.15, x: -0.02 * W, r: -2 }, { o: 0.3, y: -0.01 * H, r: 2 }, { o: 1, x: 1.6 * innerWidth }], { ...opt, duration: 3000, ease: EASE.inOut })
    if (tw) this.goTweens.push(tw)
  }
}
