// =====================================================================
//  ESCENA DE MUNDO: ladrillos tipo Lego vistos de lado. Tocar un lugar: el personaje camina hasta allá
//  (sube escalones de 1–2 ladrillos y baja solo). Tocar un ladrillo cerca: lo saca (va a la bandeja).
//  Con un color escogido: tocar un hueco lo pone. Cofre (fichas y monedas), trampolín, flor y estrellas.
//  El personaje es el títere que el niño armó en Personajes.
// =====================================================================
import Phaser from 'phaser'
import { MW_COL, MW_EN, MW_H, MW_W, Grid, near, solid, generate } from '../world'
import { getSave, mutate } from '../../store/save'
import { dpr } from '../engine'
import { sparks } from '../textures'
import { click, sCoin, sFan, sPop, sSnap, sTap, tone } from '../../services/sound'
import { buzz } from '../../services/haptics'
import { say } from '../../services/voice'

type Rect = { left: number; top: number; width: number; height: number }
interface Anim { x0: number; f0: number; x1: number; f1: number; t0: number; dur: number; big?: number }
export interface WorldHooks { onHud: () => void; onWord: (text: string) => void; onTreasure: () => void }

export class WorldScene extends Phaser.Scene {
  ready = false
  grid!: Grid
  x = 6; f = 10; dir = 1
  inv: Record<string, number> = {}
  sel: string | null = null
  hooks: WorldHooks | null = null
  private path: [number, number][] = []
  private anim: Anim | null = null
  private act: (() => void) | null = null
  private cam = { x: 6, y: 8 }
  private stage: Rect = { left: 0, top: 0, width: 0, height: 0 }
  private s = 40; private h = 48; private ox = 0; private oy = 0
  private root!: Phaser.GameObjects.Container
  private sky!: Phaser.GameObjects.Image
  private clouds: Phaser.GameObjects.Image[] = []
  private cells!: Phaser.GameObjects.Container
  private fx!: Phaser.GameObjects.Container
  private player: Phaser.GameObjects.Image | null = null
  private shadow!: Phaser.GameObjects.Ellipse
  private objs = new Map<number, Phaser.GameObjects.Image>()
  private maskG!: Phaser.GameObjects.Graphics
  constructor() { super('world') }

  create() {
    const cam = this.cameras.main; cam.setOrigin(0, 0); cam.setZoom(dpr())
    this.root = this.add.container(0, 0)
    this.maskG = this.make.graphics({}, false); this.root.setMask(this.maskG.createGeometryMask())
    this.sky = this.add.image(0, 0, '__WHITE').setOrigin(0, 0); this.root.add(this.sky)
    this.cells = this.add.container(0, 0); this.shadow = this.add.ellipse(0, 0, 10, 4, 0x000000, 0.18)
    this.root.add([this.cells, this.shadow])
    this.fx = this.add.container(0, 0)
    this.load_()
    this.ready = true
  }
  /** carga el mundo guardado (o crea uno nuevo) */
  load_(fresh = false) {
    const s = getSave()
    const w = !fresh && s.world && s.world.cells.length === MW_H && s.world.cells.every(r => r.length === MW_W) ? s.world : generate()
    this.grid = new Grid(w.cells); this.x = w.px; this.f = w.pf; this.inv = { ...w.inv }; this.path = []; this.anim = null; this.act = null
    this.cam = { x: this.x, y: this.f - 2 }; this.sel = null
    if (fresh) this.store()
    this.rebuildCells()
  }
  store() { const x = Math.round(this.x), f = Math.round(this.f), g = this.grid.rows(), inv = { ...this.inv }; mutate(s => { s.world = { cells: g, px: x, pf: f, inv } }) }
  newWorld() { this.load_(true); this.hooks?.onHud() }

  // ---- tamaño y texturas ----
  layout(stage: Rect) {
    this.stage = stage; if (!this.ready || !stage.width) return
    const s = Math.max(26, Math.min(stage.height / 11 / 1.2, stage.width / 9))
    this.maskG.clear(); this.maskG.fillStyle(0xffffff); this.maskG.fillRoundedRect(stage.left, stage.top, stage.width, stage.height, 22)
    // cielo
    const kSky = `mwsky:${Math.round(stage.height)}`
    if (!this.textures.exists(kSky)) { const c = document.createElement('canvas'); c.width = 4; c.height = Math.max(4, Math.round(stage.height)); const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#8fd3ff'); gr.addColorStop(1, '#e8f8ff'); g.fillStyle = gr; g.fillRect(0, 0, 4, c.height); this.textures.addCanvas(kSky, c) }
    this.sky.setTexture(kSky).setPosition(stage.left, stage.top).setDisplaySize(stage.width, stage.height)
    if (Math.abs(s - this.s) > 0.5 || !this.objs.size) { this.s = s; this.h = s * 1.2; this.rebuildCells() }
    // nubes
    if (!this.clouds.length) {
      const k = this.tex('cloud', 200, 90, (g, w, hh) => { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(w * 0.4, hh * 0.62, w * 0.36, hh * 0.32, 0, 0, 7); g.ellipse(w * 0.62, hh * 0.42, w * 0.24, hh * 0.32, 0, 0, 7); g.fill() })
      for (let i = 0; i < 6; i++) { const c = this.add.image(0, 0, k); this.root.addAt(c, 1); this.clouds.push(c) }
    }
    this.clouds.forEach(c => c.setDisplaySize(this.s * 3.6, this.s * 1.6))
    this.setCharacter()
  }
  private tex(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    if (this.textures.exists(key)) return key
    const d = dpr(), c = document.createElement('canvas'); c.width = Math.ceil(w * d); c.height = Math.ceil(h * d)
    const g = c.getContext('2d')!; g.scale(d, d); paint(g, w, h); this.textures.addCanvas(key, c); return key
  }
  /** textura de un ladrillo (con su botón arriba si no tiene nada encima) */
  private brickTex(c: string, top: boolean) {
    const s = this.s, h = this.h, stud = h * 0.17
    return this.tex(`mw:${c}:${top ? 1 : 0}:${Math.round(s)}`, s, h + stud, (g) => {
      const [col, dk] = MW_COL[c]; g.translate(0, stud); const X = 0, Y = 0
      if (c === 'C') {
        g.fillStyle = col; g.fillRect(X + 1, Y + h * 0.25, s - 2, h * 0.75 - 1); g.fillStyle = dk; g.fillRect(X + 1, Y + h * 0.5, s - 2, h * 0.08)
        g.fillStyle = '#ffd84d'; g.fillRect(X + s * 0.42, Y + h * 0.45, s * 0.16, h * 0.2)
        g.fillStyle = col; g.beginPath(); g.moveTo(X + 1, Y + h * 0.3); g.quadraticCurveTo(X + s / 2, Y - h * 0.05, X + s - 1, Y + h * 0.3); g.fill(); return
      }
      if (c === 'T') {
        g.fillStyle = '#7d8489'; g.fillRect(X + s * 0.15, Y + h * 0.6, s * 0.7, h * 0.4); g.strokeStyle = '#3a3d40'; g.lineWidth = s * 0.06; g.beginPath()
        for (let i = 0; i < 4; i++) { g.moveTo(X + s * 0.2, Y + h * (0.62 + i * 0.08)); g.lineTo(X + s * 0.8, Y + h * (0.66 + i * 0.08)) } g.stroke()
        g.fillStyle = col; g.fillRect(X + s * 0.05, Y + h * 0.45, s * 0.9, h * 0.18); g.fillStyle = dk; g.fillRect(X + s * 0.05, Y + h * 0.58, s * 0.9, h * 0.05); return
      }
      g.fillStyle = col; g.fillRect(X, Y, s, h); g.fillStyle = dk; g.fillRect(X, Y + h * 0.86, s, h * 0.14); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(X, Y, s, h * 0.07)
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(X + s - 1, Y, 1, h)
      if (top) { g.fillStyle = col; g.fillRect(X + s * 0.25, Y - h * 0.16, s * 0.5, h * 0.17); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(X + s * 0.3, Y - h * 0.15, s * 0.12, h * 0.15); g.fillStyle = dk; g.fillRect(X + s * 0.25, Y - h * 0.02, s * 0.5, h * 0.03) }
    })
  }
  private flowerTex() {
    const s = this.s, h = this.h
    return this.tex(`mwF:${Math.round(s)}`, s, h, g => {
      g.strokeStyle = '#2d9a3a'; g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(s / 2, h); g.lineTo(s / 2, h * 0.45); g.stroke()
      g.fillStyle = '#ff6fae'; for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.arc(s / 2 + Math.cos(a) * s * 0.14, h * 0.38 + Math.sin(a) * s * 0.14, s * 0.11, 0, 7); g.fill() }
      g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(s / 2, h * 0.38, s * 0.09, 0, 7); g.fill()
    })
  }
  private starTex() {
    const s = this.s
    return this.tex(`mwS:${Math.round(s)}`, s, s, g => {
      g.translate(s / 2, s / 2); g.fillStyle = '#ffd84d'; g.strokeStyle = '#c99a00'; g.lineWidth = s * 0.05; g.beginPath()
      for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.16 : s * 0.36, a = Math.PI / 5 * k - Math.PI / 2; k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r) }
      g.closePath(); g.fill(); g.stroke()
    })
  }
  /** dibuja (o borra) la celda x,y */
  private drawCell(x: number, y: number) {
    const id = y * MW_W + x, old = this.objs.get(id); if (old) { this.tweens.killTweensOf(old); old.destroy(); this.objs.delete(id) }
    if (y < 0 || y >= MW_H || x < 0 || x >= MW_W) return
    const c = this.grid.at(x, y), s = this.s, h = this.h
    let im: Phaser.GameObjects.Image | null = null
    if (c === 'F') { im = this.add.image(x * s + s / 2, y * h + h, this.flowerTex()).setOrigin(0.5, 1); this.tweens.add({ targets: im, angle: { from: -4, to: 4 }, duration: 1000 + (x % 5) * 80, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) }
    else if (c === 'S') { im = this.add.image(x * s + s / 2, y * h + h / 2, this.starTex()); this.tweens.add({ targets: im, y: im.y - h * 0.06, angle: { from: -11, to: 11 }, duration: 800 + (x % 4) * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) }
    else if (solid(c)) im = this.add.image(x * s, y * h - h * 0.17, this.brickTex(c, !solid(this.grid.at(x, y - 1)))).setOrigin(0, 0)
    if (im) { im.setDisplaySize(s, im.displayHeight * s / im.displayWidth); this.cells.add(im); this.objs.set(id, im) }
  }
  private rebuildCells() {
    if (!this.cells) return
    this.objs.forEach(o => { this.tweens.killTweensOf(o); o.destroy() }); this.objs.clear()
    for (let y = 0; y < MW_H; y++) for (let x = 0; x < MW_W; x++) this.drawCell(x, y)
    if (this.player) this.cells.bringToTop(this.player)
  }
  /** cambió una celda: se redibuja ella y la de abajo (que puede ganar o perder su botón) */
  private changed(x: number, y: number) {
    this.drawCell(x, y); this.drawCell(x, y + 1); if (this.player) this.cells.bringToTop(this.player)
    // gravedad: si el personaje se quedó sin piso, cae (antes quedaba flotando)
    const px = Math.round(this.x), pf = Math.round(this.f)
    if (!this.anim && x === px && !solid(this.grid.at(px, pf + 1))) {
      let g = pf; while (g < MW_H - 2 && !solid(this.grid.at(px, g + 1))) g++
      if (g > pf) { this.anim = { x0: px, f0: pf, x1: px, f1: g, t0: performance.now(), dur: 120 + (g - pf) * 70 }; tone(500, 0.05, 0.12, 'sine', 0.06) }
    }
  }

  // ---- personaje: el títere armado en Personajes ----
  setCharacter(svg?: string) {
    if (!this.ready) return
    const src = svg || (this as unknown as { _svg?: string })._svg; if (!src) return
    ;(this as unknown as { _svg?: string })._svg = src
    const key = 'mwchar:' + src.length + ':' + src.slice(-40)
    const put = () => {
      if (!this.player) { this.player = this.add.image(0, 0, key).setOrigin(0.5, 0.985); this.cells.add(this.player) } else this.player.setTexture(key)
      const ih = this.h * 2.35; this.player.setDisplaySize(ih * 260 / 505, ih)
    }
    if (this.textures.exists(key)) { put(); return }
    // el SVG se pasa a un lienzo al tamaño real (el renderizador 2D de Phaser no dibuja imágenes SVG, y así no se ve borroso)
    const img = new Image(); img.onload = () => {
      if (!this.textures.exists(key)) {
        const H = Math.ceil(this.h * 2.35 * dpr() * 1.5), W = Math.ceil(H * 260 / 505), c = document.createElement('canvas'); c.width = W; c.height = H
        c.getContext('2d')!.drawImage(img, 0, 0, W, H); this.textures.addCanvas(key, c)
      }
      put()
    }
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)
  }

  // ---- bucle ----
  update(time: number) {
    if (!this.stage.width) return
    const now = performance.now()
    if (this.anim && now - this.anim.t0 >= this.anim.dur) { const a = this.anim; this.anim = null; this.x = a.x1; this.f = a.f1; this.landed() }
    if (!this.anim && this.path.length) {
      const [nx, nf] = this.path.shift()!; this.dir = nx > this.x ? 1 : nx < this.x ? -1 : this.dir
      this.anim = { x0: this.x, f0: this.f, x1: nx, f1: nf, t0: now, dur: nf < this.f ? 260 : 170 + Math.max(0, nf - this.f) * 40 }
      if (nf < this.f) tone(600, 0, 0.06, 'sine', 0.05)
    }
    if (!this.anim && !this.path.length && this.act) { const A = this.act; this.act = null; A() }
    this.cam.x += (this.x - this.cam.x) * 0.15; this.cam.y += (this.f - 2 - this.cam.y) * 0.12
    const s = this.s, h = this.h, st = this.stage
    this.ox = st.left + st.width / 2 - (this.cam.x + 0.5) * s; this.oy = st.top + st.height * 0.55 - this.cam.y * h
    this.cells.setPosition(this.ox, this.oy)
    this.clouds.forEach((c, i) => { const W = st.width + 300, cx = ((i * 230 - this.cam.x * s * 0.3) % W + W) % W - 150; c.setPosition(st.left + cx, st.top + st.height * (0.1 + (i % 3) * 0.08)) })
    // personaje
    const a = this.anim; let px = this.x, pf = this.f, hop = 0
    if (a) { const k = Math.min(1, (now - a.t0) / a.dur); px = a.x0 + (a.x1 - a.x0) * k; pf = a.f0 + (a.f1 - a.f0) * k; hop = a.big ? Math.sin(k * Math.PI) * a.big : (a.f1 < a.f0 ? Math.sin(k * Math.PI) * 0.6 : Math.abs(Math.sin(k * Math.PI)) * 0.12) }
    if (this.player) {
      const cx = (px + 0.5) * s, feet = (pf + 1) * h - hop * h
      this.player.setPosition(cx, feet).setScale(Math.abs(this.player.scaleX) * this.dir, this.player.scaleY).setRotation(a && !a.big ? Math.sin(now / 70) * 0.06 : 0)
      this.shadow.setPosition(this.ox + cx, this.oy + (pf + 1) * h).setSize(this.player.displayWidth * 0.64, h * 0.16)
    }
    void time
  }
  private burst(x: number, y: number, col: string) { sparks(this, this.fx, this.ox + (x + 0.5) * this.s, this.oy + (y + 0.5) * this.h, col, 14, dpr()) }
  private landed() {
    const x = Math.round(this.x), f = Math.round(this.f)
    for (const yy of [f, f - 1]) if (this.grid.at(x, yy) === 'S') {
      this.grid.set(x, yy, '.'); this.changed(x, yy); mutate(s => { s.coins++ }); sCoin(); this.burst(x, yy, '#ffd84d'); say('Star!'); this.hooks?.onHud(); this.store()
    }
    if (this.grid.at(x, f + 1) === 'T' && !this.path.length) {
      const top = this.grid.bounceTop(x, f)
      if (top < f) { tone(300, 0, 0.1, 'square', 0.08); tone(700, 0.08, 0.2, 'triangle', 0.12); say('Boing!'); this.anim = { x0: x, f0: f, x1: x, f1: f, t0: performance.now(), dur: 650, big: f - top + 0.5 } }
    }
  }
  private goNear(x: number, then: () => void) {
    let best: [number, number][] | null = null
    const px = Math.round(this.x), pf = Math.round(this.f)
    for (const dx of [-1, 1, -2, 2, 0]) {
      const tx = x + dx; if (tx < 0 || tx >= MW_W) continue
      const p = this.grid.pathTo(px, pf, tx), end = p.length ? p[p.length - 1][0] : px
      if (end === tx && (best === null || p.length < best.length)) best = p
    }
    this.path = best ?? this.grid.pathTo(px, pf, x); this.act = then
  }
  /** el niño tocó la pantalla (px de CSS) */
  tap(cx: number, cy: number) {
    if (!this.ready) return
    const x = Math.floor((cx - this.ox) / this.s), y = Math.floor((cy - this.oy) / this.h)
    if (x < 0 || x >= MW_W || y < 0 || y >= MW_H) return
    const c = this.grid.at(x, y)
    const doIt = () => {
      const px = Math.round(this.x), pf = Math.round(this.f)
      if (!near(px, pf, x, y)) { sPop(); return }
      const cc = this.grid.at(x, y)
      if (cc === 'C') {
        this.grid.set(x, y, '.'); this.changed(x, y); const ks = 'ryaomw'
        for (let i = 0; i < 3; i++) { const k = ks[Math.random() * ks.length | 0]; this.inv[k] = (this.inv[k] || 0) + 1 }
        mutate(s => { s.coins += 2 }); sFan(); this.hooks?.onTreasure(); this.burst(x, y, '#ffd84d'); say('Treasure!'); this.hooks?.onHud(); this.store(); return
      }
      if (cc === 'F') { tone(880, 0, 0.15, 'sine', 0.1); tone(1175, 0.1, 0.2, 'sine', 0.1); this.burst(x, y, '#ff6fae'); say('Flower!'); return }
      if (solid(cc)) {
        if (cc === 'x') { sPop(); return }            // el fondo no se saca
        this.grid.set(x, y, '.'); this.changed(x, y); if (cc !== 'T') this.inv[cc] = (this.inv[cc] || 0) + 1
        click(); tone(420 + Math.random() * 120, 0, 0.08, 'triangle', 0.12); buzz(10); this.burst(x, y, MW_COL[cc][0])
        this.hooks?.onWord(MW_EN[cc] || 'Brick'); if (Math.random() < 0.5) say(MW_EN[cc] || 'Brick'); this.hooks?.onHud(); this.store(); return
      }
      // poner un ladrillo en el hueco (sin tapar al personaje)
      if (this.sel && (this.inv[this.sel] || 0) > 0) {
        if (x === px && (y === pf || y === pf - 1)) { sPop(); return }
        this.grid.set(x, y, this.sel); this.changed(x, y); this.inv[this.sel]--; sSnap(); buzz(12); this.burst(x, y, MW_COL[this.sel][0]); this.hooks?.onHud(); this.store()
      }
    }
    if (solid(c) || c === 'F' || (this.sel && (this.inv[this.sel] || 0) > 0)) {
      if (near(Math.round(this.x), Math.round(this.f), x, y)) { this.path = []; this.act = doIt } else this.goNear(x, doIt)
      return
    }
    this.act = null; this.path = this.grid.pathTo(Math.round(this.x), Math.round(this.f), x)       // tocar un hueco con la mano: caminar
    if (!this.path.length) sPop(); else sTap()
  }
}
