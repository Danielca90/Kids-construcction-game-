// ================== INGLÉS: nombres de colores y fichas ==================
export const EN_COL: Record<string, string> = {
  r: 'red', y: 'yellow', b: 'light blue', o: 'orange', g: 'green', n: 'brown', w: 'white', p: 'purple', k: 'gray', m: 'pink',
  a: 'blue', x: 'black', L: 'lime', D: 'dark green', C: 'tan', M: 'magenta', B: 'dark blue', R: 'dark red',
  T: 'clear', U: 'clear blue', V: 'clear red', Y: 'clear yellow',
}
export const colName = (c: string) => EN_COL[c] || 'my color'
const EN_SH: Record<string, string> = {
  ve: 'window', pu: 'door', va: 'fence', fl: 'flower', mt: 'bush', do: 'dome', cn: 'cone', cara: 'happy face',
  ba: 'flag', rg: 'big wheel', ar6: 'big arch', cI: 'curve', cD: 'curve',
}
export function enShape(k: string) {
  if (EN_SH[k]) return EN_SH[k]
  if (k[0] === 'b') return 'brick'
  if (k[0] === 'p') return 'plate'
  if (k[0] === 't') return 'tile'
  if (k === 'ri') return 'roof'
  if (k[0] === 's' || k[0] === 'q' || k[0] === 'v') return 'slope'
  if (k === 'rd') return 'round brick'
  if (k === 'ojo') return 'eye'
  if (k === 'ar') return 'arch'
  if (k === 'ru') return 'wheel'
  return 'brick'
}
export const PRAISE = ['Good job!', 'Great!', 'Awesome!', 'Well done!', 'Super!', 'Nice!']
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const pieceName = (k: string, c: string, fixed: boolean) => cap((fixed ? '' : colName(c) + ' ') + enShape(k))
