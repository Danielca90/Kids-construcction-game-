// ================== INICIO ==================
import { useState } from 'react'
import { useSave, mutate } from '../store/save'
import { useUI, toast } from '../store/ui'
import { useFigs } from '../data/figs'
import { DIFF, LEVELS, LEVEL_COST, MAX_LEVEL, FIGURES } from '../data/figures'
import { canBuy, lvlUnlocked, progOf, totalStars } from '../game/guided'
import { MusicButton, SoundButton } from '../components/common'
import { BuyDialog } from '../components/BuyDialog'
import { nope } from '../components/effects'
import { ac, sPop, sTap } from '../services/sound'
import { say } from '../services/voice'
import { openFigure } from './openFigure'

export default function Home() {
  const save = useSave(s => s.save), figs = useFigs(), ui = useUI()
  const [buy, setBuy] = useState(0)
  const last = save.last ? figs.find(F => F.id === save.last) : undefined
  const cont = last && progOf(save, last) ? last : null
  const nCustom = figs.filter(F => F.custom).length
  const creative = save.parent.pref === 'crear'
  const tap = (fn: () => void) => () => { ac(); sTap(); fn() }
  const modes = [
    <button key="free" className="mode bg-[#ff6fae] text-white shadow-[0_5px_0_#d63d82]" onClick={tap(() => ui.set({ screen: 'editor', editorMode: 'free' }))}>🎨 Modo libre</button>,
    <button key="rescue" className="mode bg-[#e63b2e] text-white shadow-[0_5px_0_#a82015]" onClick={tap(() => ui.set({ screen: 'menu', group: 'rescate' }))}>🚨 Rescate</button>,
    <button key="chars" className="mode bg-[#ffb02e] text-white shadow-[0_5px_0_#c97f00]" onClick={tap(() => ui.go('chars'))}>🧸 Personajes</button>,
    <button key="trace" className="mode bg-[#4cb54a] text-white shadow-[0_5px_0_#2d8a2c]" onClick={tap(() => ui.go('trace'))}>✏️ Trazos</button>,
    <button key="world" className="mode bg-[#8a5a33] text-white shadow-[0_5px_0_#5c3a1f]" onClick={tap(() => { ui.go('world'); say("Let's build!") })}>⛏️ Mundo</button>,
  ]
  const pressLevel = (n: number, el: HTMLElement) => {
    ac()
    if (!lvlUnlocked(save, n)) {
      if (canBuy(save, n)) { sTap(); setBuy(n); return }
      nope(el); sPop()
      toast(!lvlUnlocked(save, n - 1) ? `Primero abre el nivel ${n - 1}` : `Te faltan 🪙 ${LEVEL_COST[n] - save.coins}`); return
    }
    sTap(); ui.set({ screen: 'menu', group: n })
  }
  return <div className="screen">
    <header className="bar">
      <h1 className="text-[28px] font-black tracking-wide">🧱 Fichitas</h1><span className="flex-1" />
      <span className="pill" aria-label={`${save.coins} monedas`}>🪙 {save.coins}</span>
      <span className="pill" aria-label={`${totalStars(save)} estrellas`}>⭐ {totalStars(save)}</span>
      <MusicButton /><SoundButton />
      <button className="rbtn" aria-label="Papás" onClick={() => { ac(); ui.set({ parents: true }) }}>⚙️</button>
    </header>
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 px-4 pb-4 pt-1">
      <div className="flex flex-wrap gap-3 [&_.mode]:flex [&_.mode]:min-w-[140px] [&_.mode]:flex-1 [&_.mode]:items-center [&_.mode]:justify-center [&_.mode]:gap-2 [&_.mode]:rounded-[22px] [&_.mode]:px-4 [&_.mode]:py-3 [&_.mode]:text-[21px] [&_.mode]:font-black">
        {cont && <button className="mode bg-gold shadow-[0_5px_0_#d4a900]" onClick={tap(() => openFigure(cont))}>
          ▶ Seguir {cont.emo} {cont.name} <span className="opacity-70">{Math.round(progOf(save, cont)!.placed / cont.steps.length * 100)}%</span></button>}
        {creative ? modes : modes.slice(1).concat(modes[0])}
        {nCustom > 0 && <button className="mode bg-[#2f6fdb] text-white shadow-[0_5px_0_#1d4a9e]" onClick={tap(() => ui.set({ screen: 'menu', group: 'papa' }))}>👨 De papá ({nCustom})</button>}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-3.5 sm:grid-cols-4" id="diffs">
        {Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map(n => {
          const d = DIFF[n]!, inLvl = FIGURES.filter(F => F.lvl === n && !F.set), done = inLvl.filter(F => save.stars[F.id] > 0).length
          const open = lvlUnlocked(save, n), can = canBuy(save, n)
          return <button key={n} data-n={n} onClick={e => pressLevel(n, e.currentTarget)}
            aria-label={`Nivel ${n}, ${LEVELS[n]!.range} fichas${open ? `, ${done} de ${inLvl.length} hechos` : `, cuesta ${LEVEL_COST[n]} monedas`}`}
            className={'relative flex min-h-0 flex-col items-center justify-center gap-1 rounded-[26px] text-white [text-shadow:0_2px_0_rgba(0,0,0,.18)] active:scale-[.97] ' +
              (open ? '' : 'opacity-55 grayscale-[.85] ') + (can ? 'animate-pulse ' : '')}
            style={{ background: d.bg, boxShadow: `0 6px 0 ${d.sh}` }}>
            <span className="text-[clamp(28px,5.5vh,56px)] leading-none [text-shadow:none]">{d.emo}</span>
            <span className="text-[clamp(22px,4.2vh,38px)] font-black leading-none">{n}</span>
            <span className="text-[15px] font-extrabold">{LEVELS[n]!.range} fichas</span>
            {open ? <span className="rounded-full bg-white/30 px-2.5 text-sm font-black">⭐ {done}/{inLvl.length}</span>
              : <span className="rounded-full bg-black/25 px-2.5 text-sm font-black">🪙 {LEVEL_COST[n]}</span>}
            {!open && <span className="absolute right-3 top-2 text-[26px]">🔒</span>}
          </button>
        })}
      </div>
    </div>
    {buy > 0 && <BuyDialog n={buy} onClose={() => setBuy(0)} />}
  </div>
}
// usado por pruebas: abrir el nivel n directamente
export const _unlock = (n: number) => mutate(s => { if (!s.lvlOwned.includes(n)) s.lvlOwned.push(n) })
