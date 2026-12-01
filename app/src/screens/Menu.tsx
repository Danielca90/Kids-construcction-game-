// ================== MODELOS DE UN NIVEL ==================
import { useEffect, useRef, useState } from 'react'
import { useSave } from '../store/save'
import { useUI } from '../store/ui'
import { useFigs } from '../data/figs'
import { DIFF, LEVELS } from '../data/figures'
import { figUnlocked, inGroup, progOf } from '../game/guided'
import { BackButton } from '../components/common'
import { FigureView } from '../components/PieceView'
import { nope } from '../components/effects'
import { ac, sTap } from '../services/sound'
import { openFigure } from './openFigure'

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null), [sz, set] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => set({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect()
  }, [])
  return [ref, sz] as const
}

export default function Menu() {
  const save = useSave(s => s.save), figs = useFigs(), { group, go } = useUI()
  const list = figs.filter(F => inGroup(F, group))
  const [ref, sz] = useSize<HTMLDivElement>()
  const title = group === 'papa' ? '👨 Modelos de papá' : group === 'rescate' ? '🚨 Brigada de Rescate' : `${DIFF[group]!.emo} Nivel ${group} · ${LEVELS[group]!.range} fichas`
  const portrait = sz.h > sz.w, n = list.length
  const cols = portrait ? (n > 2 ? 2 : 1) : (n === 4 ? 2 : Math.min(n, n > 6 ? 4 : 3)) || 1
  const rowsN = Math.ceil(n / cols), cw = (sz.w - (cols - 1) * 12) / cols, ch = (sz.h - (rowsN - 1) * 12) / rowsN
  return <div className="screen">
    <header className="bar">
      <BackButton onPress={() => go('home')} /><span className="name">{title}</span><span className="flex-1" />
      <span className="pill">⭐ {list.reduce((a, F) => a + (save.stars[F.id] || 0), 0)}</span>
    </header>
    <div ref={ref} className="mx-3.5 mb-3.5 grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${cols},1fr)`, gridAutoRows: '1fr' }}>
      {!n && <div className="col-span-full flex items-center justify-center text-xl font-extrabold text-soft">Todavía no hay modelos aquí.</div>}
      {list.map(F => {
        const open = figUnlocked(save, F), s = save.stars[F.id] || 0, pr = progOf(save, F)
        return <button key={F.id} data-id={F.id} aria-label={`${F.name}, ${F.steps.length} fichas${s ? `, ${s} estrellas` : ''}${open ? '' : ', cerrado'}`}
          className={'card relative flex min-h-0 flex-col items-center justify-center overflow-hidden rounded-[22px] bg-white p-2 ' +
            (s ? 'shadow-[0_0_0_4px_#4cb54a,0_4px_0_#2d8a2c]' : 'shadow-[0_4px_0_#9ccde6]')}
          onClick={e => { ac(); if (!open) { nope(e.currentTarget); return } sTap(); openFigure(F) }}>
          {pr && <span className="absolute left-2.5 top-2 rounded-full bg-gold px-2 text-[13px] font-black">{Math.round(pr.placed / F.steps.length * 100)}%</span>}
          {s > 0 && <span className="absolute right-2.5 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#4cb54a] text-base font-black text-white">✓</span>}
          <div className={'flex min-h-0 w-full flex-1 items-center justify-center ' + (open ? '' : 'opacity-35 grayscale brightness-115')}>
            {cw > 0 && <FigureView steps={F.steps} rows={F.rows} cols={F.cols} w={cw * 0.85} h={Math.max(20, ch - 50) * 0.82} />}
          </div>
          <div className="whitespace-nowrap pt-1 text-[15px] font-extrabold">{F.emo} {F.name} · 🧱 {F.steps.length}{F.bags.length > 1 ? ' · 📦 ' + F.bags.length : ''}{s ? ' · ⭐ ' + s : ''}</div>
          {!open && <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[60%] text-[38px]">🔒</span>}
        </button>
      })}
    </div>
  </div>
}
