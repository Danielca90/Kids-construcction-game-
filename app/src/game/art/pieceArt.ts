// =====================================================================
//  DIBUJO DE FICHAS en un lienzo 2D. Lo usan el motor Phaser (texturas) y la interfaz React
//  (bandeja, menú, ventana de victoria), así cada ficha se ve igual en todos lados.
// =====================================================================
import { CAT, COL, PL, STUD_H, STUD_W, type Piece } from '../../data/pieces'

type Ctx = CanvasRenderingContext2D
type Stops = [number, string][]
export type Part = 'all' | 'base' | 'disc'
/** n normal · d disco de rueda · g silueta gris · gn silueta con brillo · gs silueta con borde · f volando (con sombra) · s a color con brillo (seleccionada) · w entera (la rueda con su disco) */
export type Variant = 'n' | 'w' | 'd' | 'g' | 'gn' | 'gs' | 'f' | 's'
export type PieceLike = Pick<Piece, 'k' | 'c' | 'w' | 'h'>

let cv = (c: string) => c                                       // filtro de color: normal o gris
export const gray = (h: string) => {
  if (h[0] !== '#') return h
  const r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16)
  const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b).toString(16).padStart(2, '0')
  return '#' + y + y + y + h.substr(7)
}
function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath()
}
/** linear-gradient(<deg>, ...) de CSS sobre la caja x,y,W,H */
function lin(ctx: Ctx, deg: number, x: number, y: number, W: number, H: number, stops: Stops) {
  const a = deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(W * dx) + Math.abs(H * dy), cx = x + W / 2, cy = y + H / 2
  const g = ctx.createLinearGradient(cx - dx * L / 2, cy - dy * L / 2, cx + dx * L / 2, cy + dy * L / 2)
  stops.forEach(([o, c]) => g.addColorStop(o, cv(c))); return g
}
const far = (W: number, H: number, fx: number, fy: number) => Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - fx * W, b - fy * H)))
function shade(ctx: Ctx, W: number, H: number, u: number, dk: string, top = 'rgba(255,255,255,.35)') {
  const b = Math.max(1, u * 0.08), t = Math.max(1, u * 0.05), s = Math.max(1, u * 0.025)
  ctx.fillStyle = dk; ctx.fillRect(0, H - b, W, b); ctx.fillStyle = top; ctx.fillRect(0, 0, W, t)
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, s, H); ctx.fillRect(W - s, 0, s, H)
}
function stud(ctx: Ctx, i: number, u: number, col: string, dk: string) {
  const w = u * STUD_W, h = u * STUD_H, x = i * u + u * (1 - STUD_W) / 2, y = -h + 0.5, r = Math.min(u * 0.05, h)
  const g = ctx.createLinearGradient(x, 0, x + w, 0)
  ;([[0, dk], [0.3, col], [0.45, '#ffffff55'], [0.6, col], [1, dk]] as Stops).forEach(([o, c]) => g.addColorStop(o, cv(c)))
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill()
}

/** dibuja la ficha con la esquina de arriba-izquierda de su caja en (0,0); los botones salen por arriba */
export function drawPiece(ctx: Ctx, s: PieceLike, u: number, part: Part = 'all') {
  const T = CAT[s.k], [c0, d0] = COL[s.c] || COL.r, col = cv(c0), dk = cv(d0), W = s.w * u, H = s.h * u * PL, small = u < 7
  const studs = (n: number, from = 0, c1 = col, d1 = dk) => { if (!small) for (let i = from; i < from + n; i++) stud(ctx, i, u, c1, d1) }
  const box = (fill: string, r = u * 0.03) => { ctx.save(); rr(ctx, 0, 0, W, H, r); ctx.fillStyle = fill; ctx.fill(); ctx.clip(); shade(ctx, W, H, u, dk); ctx.restore() }
  const poly = (pts: number[][], fill: CanvasGradient | string) => {
    ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a * W, b * H) : ctx.moveTo(a * W, b * H)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill()
  }
  const circ = (x: number, y: number, r: number, fill: string) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fillStyle = cv(fill); ctx.fill() }
  const ell = (x: number, y: number, rx: number, ry: number, fill: string) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill() }
  switch (T.kind) {
    case 'brick': box(col); studs(s.w); break
    case 'tile':
      ctx.save(); rr(ctx, 0, 0, W, H, u * 0.03); ctx.fillStyle = col; ctx.fill(); ctx.clip()
      ctx.fillStyle = lin(ctx, 180, 0, 0, W, H, [[0, 'rgba(255,255,255,.4)'], [0.35, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, W, H)
      shade(ctx, W, H, u, dk); ctx.restore(); break
    case 'slopeI': poly([[0, 1], [0, 0.67], [0.5, 0], [1, 0], [1, 1]], lin(ctx, 135, 0, 0, W, H, [[0, col], [0.4, col], [1, dk]])); if (!small) stud(ctx, 1, u, col, dk); break
    case 'slopeD': poly([[0, 0], [0.5, 0], [1, 0.67], [1, 1], [0, 1]], lin(ctx, 225, 0, 0, W, H, [[0, col], [0.4, col], [1, dk]])); if (!small) stud(ctx, 0, u, col, dk); break
    case 'ridge': poly([[0, 1], [0, 0.67], [0.45, 0], [0.55, 0], [1, 0.67], [1, 1]], lin(ctx, 180, 0, 0, W, H, [[0, col], [0.5, col], [1, dk]])); break
    case 'cheeseI': poly([[0, 1], [0, 0.75], [1, 0], [1, 1]], lin(ctx, 135, 0, 0, W, H, [[0, col], [0.5, col], [1, dk]])); break
    case 'cheeseD': poly([[0, 0], [1, 0.75], [1, 1], [0, 1]], lin(ctx, 225, 0, 0, W, H, [[0, col], [0.5, col], [1, dk]])); break
    case 'round': {
      const x0 = W * 0.06, w = W * 0.88; rr(ctx, x0, 0, w, H, u * 0.12)
      ctx.fillStyle = lin(ctx, 90, x0, 0, w, H, [[0, dk], [0.3, col], [0.48, '#ffffff70'], [0.65, col], [1, dk]]); ctx.fill()
      if (!small) stud(ctx, 0, u, col, dk); break
    }
    case 'eye': {
      box(col); if (!small) stud(ctx, 0, u, col, dk)
      const ew = W * 0.72, eh = W * 0.72, ex = W * 0.14, ey = (H - eh) / 2, lw = Math.max(1, u * 0.05)
      ell(ex + ew / 2, ey + eh / 2, ew / 2 + lw, eh / 2 + lw, 'rgba(0,0,0,.55)'); ell(ex + ew / 2, ey + eh / 2, ew / 2, eh / 2, '#fff')
      const pw = ew * 0.46, ph = eh * 0.46, px = ex + ew * 0.3, py = ey + eh * 0.26
      ell(px + pw / 2, py + ph / 2, pw / 2, ph / 2, '#222'); ell(px + pw * 0.33, py + ph * 0.31, pw * 0.15, ph * 0.15, '#fff'); break
    }
    case 'arch':
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.fillStyle = col; ctx.fill(); ctx.clip(); shade(ctx, W, H, u, dk)
      ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.ellipse(W / 2, H, W * 0.25, H * 0.67, 0, 0, Math.PI * 2); ctx.fill()
      ctx.restore(); studs(Math.min(s.w, 4) === 4 ? s.w : 4); break
    case 'invI': poly([[0, 0], [1, 0], [1, 1], [0.5, 1], [0, 0.33]], lin(ctx, 45, 0, 0, W, H, [[0, dk], [0.55, col], [1, col]])); studs(2); break
    case 'invD': poly([[0, 0], [1, 0], [1, 0.33], [0.5, 1], [0, 1]], lin(ctx, -45, 0, 0, W, H, [[0, dk], [0.55, col], [1, col]])); studs(2); break
    case 'curveI':
      ctx.beginPath(); ctx.moveTo(0, H); ctx.ellipse(W, H, W, H, 0, Math.PI, Math.PI * 1.5); ctx.lineTo(W, H); ctx.closePath()
      ctx.fillStyle = lin(ctx, 160, 0, 0, W, H, [[0, '#ffffff55'], [0.4, col], [1, dk]]); ctx.fill(); break
    case 'curveD':
      ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 0); ctx.ellipse(0, H, W, H, 0, Math.PI * 1.5, Math.PI * 2); ctx.closePath()
      ctx.fillStyle = lin(ctx, 200, 0, 0, W, H, [[0, '#ffffff55'], [0.4, col], [1, dk]]); ctx.fill(); break
    case 'dome': {
      const b = Math.min(W, H) * 0.04; ctx.beginPath(); ctx.moveTo(0, H * 0.9); ctx.ellipse(W / 2, H * 0.9, W / 2, H * 0.9, 0, Math.PI, Math.PI * 2)
      ctx.lineTo(W, H - b); ctx.quadraticCurveTo(W, H, W - b, H); ctx.lineTo(b, H); ctx.quadraticCurveTo(0, H, 0, H - b); ctx.closePath()
      const g = ctx.createRadialGradient(W * 0.35, H * 0.3, 0, W * 0.35, H * 0.3, far(W, H, 0.35, 0.3))
      ;([[0, '#ffffff88'], [0.35, col], [1, dk]] as Stops).forEach(([o, c]) => g.addColorStop(o, cv(c))); ctx.fillStyle = g; ctx.fill(); break
    }
    case 'cone': poly([[0.3, 0], [0.7, 0], [1, 1], [0, 1]], lin(ctx, 90, 0, 0, W, H, [[0, dk], [0.35, col], [0.5, '#ffffff70'], [0.65, col], [1, dk]])); break
    case 'window': {
      box(col); studs(s.w); const ix = W * 0.14, iy = H * 0.1, iw = W * 0.72, ih = H * 0.8
      ctx.fillStyle = lin(ctx, 135, ix, iy, iw, ih, [[0, '#e8f6ff'], [0.6, '#8cc8f0'], [1, '#bfe4ff']]); ctx.fillRect(ix, iy, iw, ih)
      ctx.fillStyle = col; ctx.fillRect(ix + iw * 0.47, iy, iw * 0.06, ih); ctx.fillRect(ix, iy + ih * 0.47, iw, ih * 0.06); break
    }
    case 'door': {
      box(col); studs(s.w); const ix = W * 0.12, iy = H * 0.05, iw = W * 0.76, ih = H * 0.95, r = Math.min(u * 0.25, iw / 2)
      ctx.beginPath(); ctx.moveTo(ix, iy + ih); ctx.lineTo(ix, iy + r); ctx.quadraticCurveTo(ix, iy, ix + r, iy); ctx.lineTo(ix + iw - r, iy)
      ctx.quadraticCurveTo(ix + iw, iy, ix + iw, iy + r); ctx.lineTo(ix + iw, iy + ih); ctx.closePath()
      ctx.fillStyle = lin(ctx, 90, ix, iy, iw, ih, [[0, dk], [0.2, col], [0.8, col], [1, dk]]); ctx.fill()
      const lh = Math.max(1, u * 0.05); ctx.fillStyle = dk; ctx.fillRect(ix + iw * 0.15, iy + (ih - lh) * 0.12, iw * 0.7, lh); ctx.fillRect(ix + iw * 0.15, iy + (ih - lh) * 0.42, iw * 0.7, lh)
      circ(ix + iw * 0.8, iy + ih * 0.55, u * 0.19, '#ffd84d'); break
    }
    case 'fence':
      ctx.fillStyle = col; ctx.fillRect(0, 0, W, H * 0.3); ctx.fillRect(0, H * 0.574, W, H * 0.18)
      for (let i = 0; i < s.w; i++) ctx.fillRect(i * u + u * 0.32, 0, u * 0.36, H)
      studs(s.w); break
    case 'face':
      box(col); studs(s.w); ctx.save(); ctx.scale(W / 40, H / 24); ctx.fillStyle = '#1b1b1b'
      ctx.beginPath(); ctx.arc(13, 9, 2.6, 0, Math.PI * 2); ctx.arc(27, 9, 2.6, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.moveTo(11, 14); ctx.quadraticCurveTo(20, 22, 29, 14); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke()
      ctx.restore(); break
    case 'flower': {
      ctx.fillStyle = cv('#2d9a3a'); ctx.fillRect(W * 0.42, 0, W * 0.16, H)
      const lw = W * 0.45, lh = H * 0.18, lx = W * 0.5, ly = H - H * 0.15 - lh
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.ellipse(lx, ly + lh, lw, lh, 0, Math.PI * 1.5, Math.PI * 2); ctx.ellipse(lx + lw, ly, lw, lh, 0, Math.PI * 0.5, Math.PI); ctx.closePath(); ctx.fill()
      const r = W * 0.95, hx = (W - r) / 2, cx = hx + r / 2, cy = r / 2
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r / 2, 0, Math.PI * 2); ctx.clip()
      ;[[0.5, 0.12], [0.88, 0.4], [0.74, 0.85], [0.26, 0.85], [0.12, 0.4]].forEach(([a, b]) => circ(hx + a * r, b * r, r * 0.27, c0))
      circ(cx, cy, r * 0.156, '#ffd84d'); ctx.restore(); break
    }
    case 'bush':
      ctx.fillStyle = dk; ctx.fillRect(0, H * 0.6, W, H * 0.4)
      ;[[0.5, 0.34, 0.34], [0.75, 0.62, 0.3], [0.25, 0.62, 0.3]].forEach(([a, b, p]) => circ(a * W, b * H, p * far(W, H, a, b), c0))
      circ(0.4 * W, 0.3 * H, 0.1 * far(W, H, 0.4, 0.3), '#ffffff40'); break
    case 'flag': {
      ctx.fillStyle = cv('#9a9ea2'); ctx.fillRect(W * 0.12, 0, W * 0.14, H)
      const fx = W * 0.26, fy = H * 0.04, fw = W * 1.6, fh = H * 0.42
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + fw, fy + fh / 2); ctx.lineTo(fx, fy + fh); ctx.closePath()
      ctx.fillStyle = lin(ctx, 180, fx, fy, fw, fh, [[0, col], [1, dk]]); ctx.fill(); break
    }
    case 'wheel': {
      const hc = cv('#6f7478'), hd = cv('#4b4f53'), hh = H * 0.42, D = Math.min(W * 0.94, H * 0.9)
      if (part !== 'disc') {
        ctx.save(); rr(ctx, W * 0.04, 0, W * 0.92, hh, u * 0.03); ctx.fillStyle = hc; ctx.fill(); ctx.clip()
        ctx.fillStyle = hd; const b = Math.max(1, u * 0.08); ctx.fillRect(0, hh - b, W, b); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(0, 0, W, Math.max(1, u * 0.05)); ctx.restore()
        const ax = W / 2 - u * 0.18; ctx.fillStyle = lin(ctx, 90, ax, 0, u * 0.36, 1, [[0, hd], [0.5, '#9a9ea2'], [1, hd]]); ctx.fillRect(ax, hh * 0.5, u * 0.36, (H - D) / 2 + D / 2 - hh * 0.5)
        studs(s.w, 0, hc, hd)
      }
      if (part !== 'base') {
        const cx = W / 2, cy = H - D / 2, R = D / 2 * Math.SQRT2, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R)
        ;([[0, '#5c6064'], [0.09, '#5c6064'], [0.1, '#d8dadc'], [0.2, '#d8dadc'], [0.21, '#9a9ea2'], [0.31, '#9a9ea2'], [0.32, '#d8dadc'], [0.41, '#d8dadc'], [0.43, '#1c1d1f'], [1, '#1c1d1f']] as Stops)
          .forEach(([o, c]) => g.addColorStop(o, cv(c)))
        circ(cx, cy, D / 2, '#000'); ctx.beginPath(); ctx.arc(cx, cy, Math.max(0, D / 2 - Math.max(1, u * 0.05)), 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill()
      }
      break
    }
  }
}

export interface Geom { W: number; H: number; sh: number; pad: number; cw: number; ch: number }
/** tamaño del lienzo de una ficha: caja + botones arriba + margen para el brillo (y la bandera, que sobresale) */
export function geom(s: PieceLike, u: number): Geom {
  const W = s.w * u, H = s.h * u * PL, sh = u * STUD_H, pad = Math.ceil(u * 0.3) + 3, extra = CAT[s.k].kind === 'flag' ? Math.ceil(W * 0.9) : 0
  return { W, H, sh, pad, cw: Math.ceil(W + 2 * pad + extra), ch: Math.ceil(H + sh + 2 * pad) }
}
/** lienzo con una ficha lista para ser textura de Phaser */
export function canvasFor(s: PieceLike, u: number, v: Variant): { cnv: HTMLCanvasElement; G: Geom } {
  const G = geom(s, u), cnv = document.createElement('canvas'); cnv.width = G.cw; cnv.height = G.ch
  const ctx = cnv.getContext('2d')!
  const fresh = () => { const t = document.createElement('canvas'); t.width = G.cw; t.height = G.ch; return t }
  const paint = (c: Ctx, part: Part) => { c.save(); c.translate(G.pad, G.pad + G.sh); drawPiece(c, s, u, part); c.restore() }
  const wheel = CAT[s.k].kind === 'wheel'
  try {
    if (v === 'n') { cv = x => x; paint(ctx, wheel ? 'base' : 'all') }
    else if (v === 'w') { cv = x => x; paint(ctx, 'all') }
    else if (v === 'd') { cv = x => x; paint(ctx, 'disc') }
    else if (v === 'g') { cv = gray; paint(ctx, 'all') }
    else if (v === 'gn' || v === 'gs' || v === 's') {
      cv = v === 's' ? (x => x) : gray; const t = fresh(); paint(t.getContext('2d')!, 'all')
      const k = Math.max(1, u / 40), inner = v === 'gs' ? 1.5 * k : 2 * k, outer = v === 'gs' ? 10 * k : 8 * k
      ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = inner; ctx.drawImage(t, 0, 0); ctx.drawImage(t, 0, 0); if (v === 'gs') ctx.drawImage(t, 0, 0)
      ctx.shadowColor = v === 'gs' ? '#ffb000' : '#ffcf33'; ctx.shadowBlur = outer; ctx.drawImage(t, 0, 0)
    } else {
      cv = x => x; const t = fresh(); paint(t.getContext('2d')!, 'all')
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = Math.max(2, u * 0.12); ctx.shadowOffsetY = Math.max(2, u * 0.16); ctx.drawImage(t, 0, 0)
    }
  } finally { cv = x => x }
  return { cnv, G }
}

/** dibuja un modelo entero (para miniaturas): u = px por botón */
export function drawFigureTo(ctx: Ctx, steps: Piece[], rows: number, u: number, ox = 0, oy = 0) {
  const sorted = steps.slice().sort((a, b) => (CAT[a.k].kind === 'wheel' ? 1 : 0) - (CAT[b.k].kind === 'wheel' ? 1 : 0))
  for (const s of sorted) { ctx.save(); ctx.translate(ox + s.x * u, oy + (rows - s.y - s.h) * u * PL); drawPiece(ctx, s, u); ctx.restore() }
}
