import { describe, it, expect } from 'vitest'
import { snapSpot, freeAt, arrowMove, pieceAt, pushHistory } from './editor'

describe('editor', () => {
  it('una ficha cae sobre la base o sobre otra (imán)', () => {
    expect(snapSpot([], 'b2', 3.2, 4, 14, 30)).toEqual({ x: 3, y: 0 })
    expect(snapSpot([{ k: 'b2', c: 'r', x: 3, y: 0 }], 'b2', 3.1, 3.5, 14, 30)).toEqual({ x: 3, y: 3 })
  })
  it('se pega de lado a la vecina si el dedo está cerca', () => {
    expect(snapSpot([{ k: 'b2', c: 'r', x: 3, y: 0 }], 'b2', 5.6, 0, 14, 30)).toEqual({ x: 5, y: 0 })
  })
  it('no deja poner fuera del tablero ni encima de otra', () => {
    expect(snapSpot([], 'b2', 40, 0, 14, 30)).toBeNull()
    expect(freeAt([{ k: 'b4', c: 'r', x: 0, y: 0 }], 'b2', 2, 0)).toBe(false)
  })
  it('flechas: sube de a un ladrillo y no atraviesa otras', () => {
    const pcs = [{ k: 'b2', c: 'r', x: 0, y: 0 }, { k: 'b2', c: 'y', x: 2, y: 0 }]
    expect(arrowMove(pcs, 0, 'U', 14, 30)).toEqual({ x: 0, y: 3 })
    expect(arrowMove(pcs, 0, 'R', 14, 30)).toBeNull()
  })
  it('encuentra la ficha tocada y limita el historial', () => {
    expect(pieceAt([{ k: 'b2', c: 'r', x: 0, y: 0 }, { k: 'b2', c: 'y', x: 0, y: 3 }], 1, 4)).toBe(1)
    const h: string[] = []; for (let i = 0; i < 100; i++) pushHistory(h, [{ k: 'b2', c: 'r', x: i, y: 0 }])
    expect(h.length).toBe(80)
  })
})
