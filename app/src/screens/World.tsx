// ================== MUNDO (la escena la dibuja Phaser: WorldScene) ==================
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { useSave, getSave, flushSave } from '../store/save'
import { useUI } from '../store/ui'
import { engineReady, scene, setVisible } from '../game/engine'
import type { WorldScene } from '../game/scenes/WorldScene'
import { INV_KEYS, MW_COL, MW_EN } from '../game/world'
import { chSVG, CH_REST } from '../game/characterArt'
import { BackButton, MusicButton } from '../components/common'
import { confetti, word } from '../components/effects'
import { ac, sFan, sTap } from '../services/sound'
import { say } from '../services/voice'

const world = () => scene<WorldScene>('world')
const DEFAULT_CHAR = { v: 2, head: 'circulo', face: 'feliz', hat: 'gorra', body: 'rect', ropa: 'estrella', arms: 'recto', legs: 'recto', col: { head: '#f6d2b5', body: '#e63b2e', arms: '#2f6fdb', legs: '#2f6fdb' } }
/** el títere del niño, quieto y sin cosas en la mano (si todavía no armó uno, uno de muestra) */
export function characterSVG() {
  const c = getSave().char as Record<string, unknown> | null
  const ch = c && c.head ? c : DEFAULT_CHAR
  return chSVG({ ...ch, acc: null, pose: structuredClone(CH_REST), pull: 0 })
}

export default function World() {
  const coins = useSave(s => s.save.coins)
  const [, refresh] = useReducer((x: number) => x + 1, 0)
  const [sure, setSure] = useState(false)
  const stageRef = useRef<HTMLElement>(null)
  useEffect(() => {
    let live = true
    void engineReady().then(() => {
      if (!live) return; setVisible('world')
      const w = world(); if (!w) return
      w.hooks = { onHud: refresh, onWord: t => word(t, '#fff', stageRef.current), onTreasure: confetti }
      // la escena puede tardar un cuadro en arrancar la primera vez
      const init = () => { if (!live) return; if (!w.ready) { requestAnimationFrame(init); return } w.setCharacter(characterSVG()); const b = stageRef.current!.getBoundingClientRect(); w.layout({ left: b.left, top: b.top, width: b.width, height: b.height }); refresh() }
      init()
    })
    return () => { live = false; const w = world(); if (w?.ready) w.store(); flushSave() }
  }, [])
  useLayoutEffect(() => {
    const el = stageRef.current; if (!el) return
    const upd = () => { const b = el.getBoundingClientRect(); world()?.layout({ left: b.left, top: b.top, width: b.width, height: b.height }) }
    const ro = new ResizeObserver(upd); ro.observe(el); addEventListener('resize', upd); return () => { ro.disconnect(); removeEventListener('resize', upd) }
  }, [])
  const w = world(), inv = w?.ready ? w.inv : {}, sel = w?.sel ?? null
  const keys = INV_KEYS.filter(k => (inv[k] || 0) > 0 || sel === k)
  const pick = (k: string | null) => { ac(); sTap(); if (!w) return; w.sel = k; if (k) say(MW_EN[k]); refresh() }
  return <div className="screen">
    <header className="bar">
      <BackButton onPress={() => useUI.getState().go('home')} /><span className="name">⛏️ Mundo</span><span className="flex-1" />
      <span className="pill">🪙 {coins}</span><MusicButton />
      <button className="rbtn" aria-label={sure ? 'Toca otra vez para un mundo nuevo' : 'Mundo nuevo'} onClick={() => {
        ac(); if (!sure) { setSure(true); setTimeout(() => setSure(false), 2500); return }
        setSure(false); world()?.newWorld(); sFan(); say('New world!')
      }}>{sure ? '❓' : '🌍'}</button>
    </header>
    <main className="flex min-h-0 flex-1 px-3 pb-3">
      <section ref={stageRef} className="stage touch-none" aria-label="Mundo de bloques" onPointerDown={e => { ac(); e.preventDefault(); world()?.tap(e.clientX, e.clientY) }}>
        <div className="absolute bottom-3 left-1/2 z-20 flex max-w-[94%] -translate-x-1/2 gap-2 overflow-x-auto rounded-full bg-white/85 p-2 shadow-lg" onPointerDown={e => e.stopPropagation()} role="group" aria-label="Ladrillos juntados">
          <button className={'h-12 w-12 flex-none rounded-full text-2xl ' + (!sel ? 'bg-gold shadow-[0_0_0_3px_#24506b]' : 'bg-pale')} aria-pressed={!sel} aria-label="Mano: caminar y sacar ladrillos" onClick={() => pick(null)}>✋</button>
          {keys.map(k => <button key={k} className={'relative h-12 w-12 flex-none rounded-xl ' + (sel === k ? 'shadow-[0_0_0_3px_#24506b]' : '')} style={{ background: MW_COL[k][0] }}
            aria-pressed={sel === k} aria-label={`${MW_EN[k]}: ${inv[k] || 0}`} onClick={() => pick(k)}>
            <i className="absolute -bottom-1 -right-1 rounded-full bg-white px-1.5 text-sm font-black not-italic shadow">{inv[k] || 0}</i></button>)}
        </div>
      </section>
    </main>
  </div>
}
