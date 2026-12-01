// mezclador de colores: gotas en la olla, mezcla como pintura (rojo-amarillo-azul), hasta 12 colores propios
import { useState } from 'react'
import { COL, applyMix } from '../data/pieces'
import { getSave, mutate } from '../store/save'
import { toast } from '../store/ui'
import { Modal } from './common'
import { tone, sPop, sFan } from '../services/sound'
import { buzz } from '../services/haptics'
import { say } from '../services/voice'

const hexRGB = (h: string) => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))
const rgbHex = (a: number[]) => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
function rgb2ryb([r, g, b]: number[]) {
  const w = Math.min(r, g, b); r -= w; g -= w; b -= w; const mg = Math.max(r, g, b); let y = Math.min(r, g); r -= y; g -= y
  if (b && g) { b /= 2; g /= 2 } y += g; b += g; const my = Math.max(r, y, b); if (my) { const n = mg / my; r *= n; y *= n; b *= n } return [r + w, y + w, b + w]
}
function ryb2rgb([r, y, b]: number[]) {
  const w = Math.min(r, y, b); r -= w; y -= w; b -= w; const my = Math.max(r, y, b); let g = Math.min(y, b); y -= g; b -= g
  if (b && g) { b *= 2; g *= 2 } r += y; g += y; const mg = Math.max(r, g, b); if (mg) { const n = my / mg; r *= n; g *= n; b *= n } return [r + w, g + w, b + w]
}
export function mixColors(drops: string[]) {
  if (!drops.length) return null
  const acc = [0, 0, 0]; drops.forEach(c => rgb2ryb(hexRGB(COL[c][0].slice(0, 7))).forEach((v, i) => { acc[i] += v }))
  return rgbHex(ryb2rgb(acc.map(v => v / drops.length)))
}
const PAL = ['r', 'y', 'a', 'b', 'g', 'o', 'w', 'x', 'm', 'n', 'p', 'k', 'L', 'C']

export function Mixer({ onClose, onPick }: { onClose: () => void; onPick: (k: string) => void }) {
  const [drops, setDrops] = useState<string[]>([]), [pick, setPick] = useState<string | null>(null)
  const result = pick || mixColors(drops)
  const keep = () => {
    if (!result) return
    const s = getSave(), ex = s.mix.find(m => m.h === result); let k = ex?.k
    if (!k) {
      const used = new Set<string>([...s.free, ...s.draft.pieces, ...s.custom.flatMap(c => c.pieces)].map(p => p.c))
      let mix = s.mix.slice()
      if (mix.length >= 12) { const i = mix.findIndex(m => !used.has(m.k)); if (i < 0) { toast('Ya hay 12 colores mezclados en uso'); return } mix.splice(i, 1) }
      let n = 0; while (mix.some(m => m.k === 'c' + n)) n++
      k = 'c' + n; mix = [...mix, { k, h: result }]
      mutate(sv => { sv.mix = mix }, true); applyMix(mix)
    }
    sFan(); say('My color!'); onPick(k)
  }
  return <Modal label="Mezclar colores" onClose={onClose} className="box w-[min(440px,94vw)]">
    <h3>🎨 Mezclar colores</h3>
    <div className="mx-auto h-[120px] w-[120px] rounded-full border-[6px] border-ink shadow-[inset_0_-10px_0_rgba(0,0,0,.2)] transition-[background] duration-300" style={{ background: result || '#f1f6f9' }} aria-label="Olla" />
    <div className="flex min-h-[18px] flex-wrap justify-center gap-1">{drops.map((d, i) => <i key={i} className="block h-4 w-4 -rotate-45 rounded-[50%_50%_50%_0]" style={{ background: COL[d][0] }} />)}</div>
    <div className="text-sm font-extrabold text-soft">Toca colores para echar gotas en la olla</div>
    <div className="grid grid-cols-7 gap-2">{PAL.map(c => <button key={c} className="sw" style={{ background: COL[c][0] }} aria-label={'Gota ' + c} onClick={() => {
      setPick(null); setDrops(d => [...d.slice(d.length >= 10 ? 1 : 0), c]); tone(520 + drops.length * 60, 0, 0.12, 'sine', 0.12); buzz(6)
    }} />)}</div>
    <div className="flex gap-2"><button className="pbtn flex-1" onClick={() => { setDrops([]); setPick(null); sPop() }}>↺ Vaciar</button>
      <button className="pbtn gold flex-1" disabled={!result} onClick={keep}>✓ Guardar</button></div>
    <details className="text-left font-extrabold text-soft"><summary>👨 Color exacto (papá)</summary>
      <input type="color" defaultValue="#3fa7d6" className="h-11 w-full" onChange={e => { setDrops([]); setPick(e.target.value) }} /></details>
    <button className="pbtn ghost" onClick={onClose}>Cerrar</button>
  </Modal>
}
