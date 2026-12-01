// =====================================================================
//  ESCENA DEL MODO LIBRE / MODO PAPÁ: base con cuadrícula, fichas puestas, vista previa de dónde cae,
//  ficha seleccionada con brillo y ficha que sigue al dedo. Los toques los maneja React (Editor.tsx).
// =====================================================================
import Phaser from 'phaser'
import { CAT, P, PL, type Piece } from '../../data/pieces'
import type { SavedPiece } from '../../data/figures'
import type { EdLayout } from '../editor'
import { EASE, PieceTextures, bottomOrigin, keyframes, pieceU, sparks, texU } from '../textures'
import { dpr } from '../engine'

export interface FreeView { pieces: SavedPiece[]; L: EdLayout; cols: number; rows: number; sel: number; moving: number; stage: { left: number; top: number; width: number; height: number } }
interface Obj { img: Phaser.GameObjects.Image; sig: string; x: number; y: number; sc: number }

export class FreeScene extends Phaser.Scene {
  private board!: Phaser.GameObjects.Container
  private grid!: Phaser.GameObjects.Graphics
  private maskG!: Phaser.GameObjects.Graphics
  private overlay!: Phaser.GameObjects.Container
  private tex!: PieceTextures
  private objs: Obj[] = []
  private preview: Phaser.GameObjects.Image | null = null
  private drag: Phaser.GameObjects.Image | null = null
  private last: FreeView | null = null
  private u = 32
  private layoutSig = ''
  ready = false
  constructor() { super('free') }
  create() {
    const cam = this.cameras.main; cam.setOrigin(0, 0); cam.setZoom(dpr())
    this.grid = this.add.graphics(); this.board = this.add.container(0, 0)
    this.maskG = this.make.graphics({}, false); const m = this.maskG.createGeometryMask(); this.board.setMask(m); this.grid.setMask(m)
    this.overlay = this.add.container(0, 0); this.tex = new PieceTextures(this, 'f')
    this.events.on(Phaser.Scenes.Events.SLEEP, () => { this.setDrag(null); this.setPreview(null) })
    this.ready = true
    if (this.last) this.sync(this.last)
  }
  /** px de pantalla de la esquina de abajo-centro de una ficha */
  private pos(L: EdLayout, s: { x: number; y: number; w: number }) { return { x: L.left + (s.x + s.w / 2) * L.c, y: L.top + L.H - s.y * L.c * PL } }
  sync(v: FreeView) {
    this.last = v; if (!this.ready || !v.stage.width) return
    const L = v.L, sig = [L.c, L.left, L.top, v.cols, v.rows].join('|')
    if (sig !== this.layoutSig) {           // cambió el tamaño: se rehacen texturas y cuadrícula
      this.layoutSig = sig; this.u = texU(L.c, dpr()); this.objs.forEach(o => o.img.destroy()); this.objs = []; this.tex.clear()
      const g = this.grid; g.clear()
      g.lineStyle(1, 0x24506b, 0.07)
      for (let x = 0; x <= v.cols; x++) g.lineBetween(L.left + x * L.c, L.top, L.left + x * L.c, L.top + L.H)
      for (let y = 0; y <= v.rows; y += 3) g.lineBetween(L.left, L.top + L.H - y * L.c * PL, L.left + L.W, L.top + L.H - y * L.c * PL)
      g.fillStyle(0x2f8f33); g.fillRoundedRect(L.left, L.top + L.H, L.W, L.plateH, 6)
      g.fillStyle(0x4cb54a); g.fillRoundedRect(L.left, L.top + L.H, L.W, L.plateH - 6, { tl: 6, tr: 6, bl: 0, br: 0 })
    }
    this.maskG.clear(); this.maskG.fillStyle(0xffffff); this.maskG.fillRoundedRect(v.stage.left, v.stage.top, v.stage.width, v.stage.height, 22)
    // fichas: se reusan las que no cambiaron
    v.pieces.forEach((p, i) => {
      const s = P(p.k, p.c, p.x, p.y), state = i === v.sel ? 's' : 'w', key = `${p.k}${p.c}${p.x},${p.y}${state}`
      let o = this.objs[i]
      const pu = pieceU(s, this.u), sc = L.c / pu, at = this.pos(L, s)
      if (!o) { o = this.objs[i] = { img: this.add.image(0, 0, this.tex.get(s, 'w', pu)), sig: '', x: 0, y: 0, sc }; this.board.add(o.img) }
      if (o.sig !== key) {
        this.tweens.killTweensOf(o.img)
        o.img.setTexture(this.tex.get(s, state, pu)).setOrigin(...bottomOrigin(s, pu)).setScale(sc).setPosition(at.x, at.y)
        Object.assign(o, { sig: key, x: at.x, y: at.y, sc })
      }
      o.img.setAlpha(i === v.moving ? 0.25 : 1)
    })
    this.objs.splice(v.pieces.length).forEach(o => o.img.destroy())
    // ruedas encima (como en el juego guiado)
    v.pieces.forEach((p, i) => { if (CAT[p.k].kind === 'wheel') this.board.bringToTop(this.objs[i].img) })
    if (v.sel >= 0 && this.objs[v.sel]) this.board.bringToTop(this.objs[v.sel].img)
  }
  /** vista previa transparente de dónde caería la ficha */
  setPreview(p: { k: string; c: string; x: number; y: number } | null) {
    if (!this.ready) return
    if (!p || !this.last) { this.preview?.destroy(); this.preview = null; return }
    const L = this.last.L, s = P(p.k, p.c, p.x, p.y), pu = pieceU(s, this.u), at = this.pos(L, s)
    if (!this.preview) { this.preview = this.add.image(0, 0, this.tex.get(s, 's', pu)); this.board.add(this.preview) }
    this.preview.setTexture(this.tex.get(s, 's', pu)).setOrigin(...bottomOrigin(s, pu)).setScale(L.c / pu).setPosition(at.x, at.y).setAlpha(0.6)
  }
  /** ficha que sigue al dedo (un poco más arriba para que el dedo no la tape) */
  setDrag(d: { k: string; c: string; cx: number; cy: number } | null) {
    if (!this.ready) return
    if (!d || !this.last) { this.drag?.destroy(); this.drag = null; return }
    const L = this.last.L, s = P(d.k, d.c, 0, 0), pu = pieceU(s, this.u)
    if (!this.drag) { this.drag = this.add.image(0, 0, this.tex.get(s, 'f', pu)); this.overlay.add(this.drag) }
    this.drag.setTexture(this.tex.get(s, 'f', pu)).setOrigin(...bottomOrigin(s, pu)).setScale(L.c / pu).setPosition(d.cx, d.cy - 30)
  }
  pop(i: number, color: string) {
    const o = this.objs[i]; if (!o) return
    keyframes(this, o.img, { x: o.x, y: o.y, sx: o.sc, sy: o.sc, r: 0 }, [{ o: 0, sx: 1.12, sy: 0.86 }, { o: 0.6, sx: 0.96, sy: 1.05 }, { o: 1 }], { duration: 300, ease: EASE.out })
    sparks(this, this.overlay, o.x, o.y, color, 8, dpr())
  }
  /** la ficha no se puede mover ahí: tiembla */
  shakePiece(i: number) {
    const o = this.objs[i]; if (!o) return
    keyframes(this, o.img, { x: o.x, y: o.y, sx: o.sc, sy: o.sc, r: 0 }, [{ o: 0 }, { o: 0.33, x: -6 }, { o: 0.66, x: 6 }, { o: 1 }], { duration: 250 })
  }
  /** rectángulo en pantalla de la ficha i (para pruebas y para ubicar efectos) */
  rectOf(i: number) { const v = this.last, p = v?.pieces[i]; if (!v || !p) return null; const T = CAT[p.k]; return { left: v.L.left + p.x * v.L.c, top: v.L.top + v.L.H - (p.y + T.h) * v.L.c * PL, width: T.w * v.L.c, height: T.h * v.L.c * PL } }
  reset() { this.layoutSig = ''; this.last = null; if (this.ready) { this.objs.forEach(o => o.img.destroy()); this.objs = []; this.grid.clear(); this.setDrag(null); this.setPreview(null); this.tex.clear() } }
}
export type { Piece }
