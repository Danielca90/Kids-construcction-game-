// =====================================================================
//  MUNDO (sin dibujo): mundo de bloques tipo Lego visto de lado, 64 × 22 celdas.
//  Celdas: '.' aire · g pasto · n tierra · k piedra · x fondo · G hojas · colores r y a o m w · C cofre · T trampolín · F flor · S estrella
// =====================================================================
import type { WorldSave } from '../store/save'

export const MW_W = 64, MW_H = 22
export const MW_COL: Record<string, [string, string]> = {
  g: ['#4cb54a', '#2d8a2c'], n: ['#8a5a33', '#5c3a1f'], k: ['#a0a5a9', '#6f7478'], x: ['#3a3d40', '#1c1d1f'], G: ['#7fd35b', '#4f9a36'],
  r: ['#e63b2e', '#a82015'], y: ['#fac80a', '#c99a00'], a: ['#2f6fdb', '#1d4a9e'], o: ['#ff8a1f', '#c96200'], m: ['#ff6fae', '#d63d82'], w: ['#f4f4f4', '#c8ccd0'],
  C: ['#c8873a', '#7a4a1a'], T: ['#ff6fae', '#d63d82'],
}
export const MW_EN: Record<string, string> = { g: 'Green brick', n: 'Brown brick', k: 'Gray brick', G: 'Leaf brick', r: 'Red brick', y: 'Yellow brick', a: 'Blue brick', o: 'Orange brick', m: 'Pink brick', w: 'White brick', C: 'Treasure!', T: 'Jump!' }
export const INV_KEYS = ['g', 'n', 'k', 'G', 'r', 'y', 'a', 'o', 'm', 'w']
export const solid = (c: string | undefined) => !!c && c !== '.' && c !== 'F' && c !== 'S'

export function generate(rand = Math.random): WorldSave {
  const H: number[] = [], cells: string[][] = []; let h = 13
  for (let x = 0; x < MW_W; x++) { h += rand() < 0.35 ? (rand() < 0.5 ? -1 : 1) : 0; h = Math.max(9, Math.min(15, h)); H.push(h) }
  for (let i = 1; i < MW_W - 1; i++) H[i] = Math.round((H[i - 1] + H[i] + H[i + 1]) / 3)
  for (let y = 0; y < MW_H; y++) {
    const row: string[] = []
    for (let x = 0; x < MW_W; x++) { const t = H[x]; row.push(y === MW_H - 1 ? 'x' : y < t ? '.' : y === t ? 'g' : y < t + 3 ? 'n' : (rand() < 0.07 ? 'ryaom'[rand() * 5 | 0] : 'k')) }
    cells.push(row)
  }
  const set = (x: number, y: number, c: string) => { if (x >= 0 && x < MW_W && y >= 0 && y < MW_H) cells[y][x] = c }
  const px = 6
  for (let x = 4; x < MW_W - 4; x++) {
    const t = H[x]
    if (Math.abs(x - px) <= 2) continue            // nada encima del lugar donde nace el personaje (antes podía nacer dentro de un árbol)
    if (rand() < 0.09 && x % 3 === 0) { for (let k = 1; k <= 3; k++) set(x, t - k, 'n'); for (let dx = -2; dx <= 2; dx++) for (let dy = -6; dy <= -4; dy++) if (Math.abs(dx) + Math.abs(dy + 5) < 4) set(x + dx, t + dy, 'G') }
    else if (rand() < 0.08) set(x, t - 1, 'F')
    else if (rand() < 0.035) set(x, t - 1, 'C')
    else if (rand() < 0.03) set(x, t - 1, 'T')
    if (rand() < 0.06) set(x, t - 4 - (rand() * 2 | 0), 'S')
  }
  return { cells: cells.map(r => r.join('')), px, pf: H[px] - 1, inv: { r: 3, y: 3, a: 3 } }
}

export class Grid {
  g: string[][]
  constructor(cells: string[]) { this.g = cells.map(r => r.split('')) }
  at(x: number, y: number) { return x < 0 || x >= MW_W || y < 0 ? '.' : y >= MW_H ? 'x' : this.g[y][x] }
  set(x: number, y: number, c: string) { this.g[y][x] = c }
  rows() { return this.g.map(r => r.join('')) }
  /** ¿dónde quedan los pies si el personaje pasa a la columna x? (sube hasta 2 ladrillos, baja lo que sea) */
  stand(fromX: number, x: number, f: number): number | null {
    if (x < 0 || x >= MW_W) return null
    for (let ff = f; ff >= f - 2; ff--) {
      if (solid(this.at(x, ff)) || solid(this.at(x, ff - 1))) continue
      if (ff < f && (solid(this.at(fromX, ff)) || solid(this.at(fromX, ff - 1)))) return null      // no hay espacio para subir
      let g = ff; while (g < MW_H - 1 && !solid(this.at(x, g + 1))) g++
      return g
    }
    return null
  }
  pathTo(x0: number, f0: number, tx: number): [number, number][] {
    const path: [number, number][] = []; let x = x0, f = f0; const d = Math.sign(tx - x)
    while (x !== tx) { const nf = this.stand(x, x + d, f); if (nf === null) break; x += d; f = nf; path.push([x, f]) }
    return path
  }
  /** cuántos ladrillos puede subir el trampolín (hasta 4, sin chocar arriba) */
  bounceTop(x: number, f: number) { let top = f; for (let k = 1; k <= 4; k++) { if (solid(this.at(x, f - k - 1))) break; top = f - k } return top }
}
export const near = (px: number, pf: number, x: number, y: number) => Math.abs(x - px) <= 2 && y >= pf - 3 && y <= pf + 2
