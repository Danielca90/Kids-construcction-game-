import { describe, it, expect } from 'vitest'
import { generate, Grid, MW_W, MW_H, solid } from './world'

describe('mundo', () => {
  it('genera un mundo de 64 × 22 con el personaje parado sobre el pasto', () => {
    for (let i = 0; i < 20; i++) {
      const w = generate(), G = new Grid(w.cells)
      expect(w.cells).toHaveLength(MW_H); expect(w.cells.every(r => r.length === MW_W)).toBe(true)
      expect(solid(G.at(w.px, w.pf))).toBe(false); expect(solid(G.at(w.px, w.pf + 1))).toBe(true)
    }
  })
  it('sube escalones de 1 o 2 pero no de 3', () => {
    const row = (s: string) => s.padEnd(MW_W, '.')
    const cells = Array.from({ length: MW_H }, (_, y) => y === MW_H - 1 ? 'x'.repeat(MW_W) : y === 20 ? 'g'.repeat(MW_W) : y === 19 ? row('..g') : y === 18 ? row('....g') : y === 17 ? row('....g') : y === 16 ? row('....g') : '.'.repeat(MW_W))
    const G = new Grid(cells)
    expect(G.stand(1, 2, 19)).toBe(18)       // sube 1
    expect(G.stand(3, 4, 19)).toBeNull()     // la columna 4 tiene 4 ladrillos: no sube
    const p = G.pathTo(0, 19, 6); expect(p[p.length - 1][0]).toBe(3)   // se detiene antes del muro
  })
})
