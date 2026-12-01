// fichas y modelos dibujados en la interfaz con el mismo código que usa el motor
import { useEffect, useRef } from 'react'
import { P, PL, STUD_H, type Piece } from '../data/pieces'
import { drawPiece, drawFigureTo } from '../game/art/pieceArt'

const DPR = () => Math.min(window.devicePixelRatio || 1, 3)

/** una ficha suelta: u = px de CSS por botón */
export function PieceView({ k, c, u, className, style }: { k: string; c: string; u: number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const s = P(k, c, 0, 0), W = s.w * u, top = u * STUD_H, H = s.h * u * PL + top, extra = k === 'ba' ? W * 0.9 : 0
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const d = DPR(); cv.width = Math.ceil((W + extra) * d); cv.height = Math.ceil(H * d)
    const x = cv.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W + extra, H); x.translate(0, top); drawPiece(x, s, u)
  })
  return <canvas ref={ref} className={className} aria-hidden="true" style={{ width: W + extra, height: H, marginTop: -top, ...style }} />
}

/** un modelo entero que cabe en w × h (miniaturas del menú y de la ventana de victoria) */
export function FigureView({ steps, rows, cols, w, h, className }: { steps: Piece[]; rows: number; cols: number; w: number; h: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const u = Math.max(1, Math.min(w / cols, h / (rows * PL)))
  const W = cols * u, H = rows * PL * u
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const d = DPR(); cv.width = Math.ceil(W * d); cv.height = Math.ceil(H * d)
    const x = cv.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); drawFigureTo(x, steps, rows, u)
  })
  return <canvas ref={ref} className={className} aria-hidden="true" style={{ width: W, height: H }} />
}
