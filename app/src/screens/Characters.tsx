// =====================================================================
//  PERSONAJES — títere de cartón articulado. Se arma arrastrando piezas (o tocándolas); con el dedo se giran
//  cabeza, hombros, codos, caderas y rodillas; el cordón de abajo lo hace saltar como un muñeco de madera.
// =====================================================================
import { useEffect, useRef, useState } from 'react'
import { useSave, getSave, mutate, type CharState } from '../store/save'
import { useUI, toast } from '../store/ui'
import * as A from '../game/characterArt'
import { BackButton, Modal, MusicButton } from '../components/common'
import { confetti, word } from '../components/effects'
import { ac, click, sCoin, sFan, sPop, sSnap, sTap, tone } from '../services/sound'
import { buzz } from '../services/haptics'
import { say } from '../services/voice'

type Slot = 'head' | 'face' | 'hat' | 'body' | 'ropa' | 'arms' | 'legs' | 'acc'
type Pose = { h: number; al: number[]; ar: number[]; ll: number[]; lr: number[] }
export interface Char extends CharState { col: Record<string, string>; pose: Pose; pull?: number; [slot: string]: unknown }
const SLOTS: Slot[] = ['head', 'face', 'hat', 'body', 'ropa', 'arms', 'legs', 'acc']
const TAB_EN: Record<Slot, string> = { head: 'Heads', face: 'Faces', hat: 'Hats', body: 'Bodies', ropa: 'Clothes', arms: 'Arms', legs: 'Legs', acc: 'Toys' }
const LIM: Record<string, number[][]> = { al: [[-200, 200], [-150, 150]], ar: [[-200, 200], [-150, 150]], ll: [[-110, 110], [-130, 130]], lr: [[-110, 110], [-130, 130]] }
const rest = (): Pose => structuredClone(A.CH_REST)
export const newChar = (): Char => ({ v: 2, col: { ...A.CH_DEF_COL }, pose: rest() })
const parts = (s: Slot) => (A.PARTS as Record<Slot, { id: string; en: string }[]>)[s]
const complete = (c: Char) => !!(c.head && c.body && c.legs && c.arms)

/** cordón: al jalar, brazos y piernas suben (muñeco saltarín) */
function pullPose(c: Char, t: number) {
  const R = A.CH_REST as Pose
  c.pose.al = [R.al[0] + 150 * t, R.al[1] + 20 * t]; c.pose.ar = [R.ar[0] - 150 * t, R.ar[1] - 20 * t]
  c.pose.ll = [R.ll[0] + 55 * t, R.ll[1] - 40 * t]; c.pose.lr = [R.lr[0] - 55 * t, R.lr[1] + 40 * t]
}

export default function Characters() {
  const stored = useSave(s => s.save.char) as Char | null, galleryN = useSave(s => s.save.chars.length)
  const [ch, setCh] = useState<Char>(() => stored && stored.col && stored.pose ? structuredClone(stored) : newChar())
  const [tab, setTab] = useState<Slot>('head'), [sure, setSure] = useState(false), [gallery, setGallery] = useState(false)
  const chRef = useRef(ch); chRef.current = ch
  const figRef = useRef<HTMLDivElement>(null), stageRef = useRef<HTMLElement>(null)
  const anim = useRef(0), [hover, setHover] = useState(false)
  const drag = useRef<null | { id: string; slot: Slot; x0: number; y0: number; moved: boolean; el: HTMLDivElement | null; html: string }>(null)
  const move = useRef<null | { kind: 'pull' | 'rot' | 'head' | 'tap'; j?: string; seg?: number; g?: Element; a0?: number; v0?: number; x0: number; y0: number; moved: boolean; slot?: Slot; y00?: number; scale?: number }>(null)

  const commit = (c: Char, persist = true) => { setCh({ ...c }); if (persist) mutate(s => { s.char = structuredClone(c) }) }
  useEffect(() => () => cancelAnimationFrame(anim.current), [])

  const placePart = (slot: Slot, id: string) => {
    const c = structuredClone(chRef.current), was = complete(c); c[slot] = id; commit(c); sSnap(); buzz(12)
    const p = A.chFind(slot, id); say(p.en); word(p.en, '#fff', stageRef.current)
    requestAnimationFrame(() => figRef.current?.querySelector(`[data-slot="${slot}"]`)?.classList.add('chpop'))
    if (!was && complete(c)) setTimeout(() => { confetti(); sFan(); say('You made a friend! Move it!', true); dance(2) }, 450)
  }
  const dance = (n = 3) => {
    const c0 = chRef.current; if (!(c0.arms || c0.legs)) return
    let t0: number | null = null, beat = 0
    cancelAnimationFrame(anim.current)
    const step = (ts: number) => {
      if (t0 === null) t0 = ts; const k = (ts - t0) / 650, c = { ...chRef.current, pose: { ...chRef.current.pose } }
      if (k >= n) { c.pull = 0; c.pose = rest(); commit(c); return }
      const s = Math.sin(k * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5; c.pull = s * 70; pullPose(c, s); c.pose.h = Math.sin(k * Math.PI * 2) * 12; setCh(c)
      if (s > 0.92 && !beat) { beat = 1; tone(784, 0, 0.1, 'triangle', 0.12) } if (s < 0.5) beat = 0
      anim.current = requestAnimationFrame(step)
    }
    anim.current = requestAnimationFrame(step)
  }
  const springBack = () => {
    let v = 0, x = chRef.current.pull || 0; tone(660, 0, 0.1, 'triangle', 0.12); buzz(10)
    const step = () => {
      v = (v - x * 0.25) * 0.72; x += v; const c = { ...chRef.current, pose: { ...chRef.current.pose } }; c.pull = Math.max(0, x); pullPose(c, Math.max(0, x) / 70); setCh(c)
      if (Math.abs(x) > 0.6 || Math.abs(v) > 0.6) anim.current = requestAnimationFrame(step); else { c.pull = 0; c.pose = rest(); commit(c) }
    }
    anim.current = requestAnimationFrame(step)
  }
  // ángulo del dedo respecto al huequito (eje) de una pieza del SVG
  const angleTo = (e: { clientX: number; clientY: number }, g: Element) => {
    const svg = (g as SVGGraphicsElement).ownerSVGElement!, pt = svg.createSVGPoint(); pt.x = 0; pt.y = 0
    const c = pt.matrixTransform((g as SVGGraphicsElement).getScreenCTM()!); return Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI
  }
  const figDown = (e: React.PointerEvent) => {
    const t = e.target as Element, c = chRef.current; cancelAnimationFrame(anim.current)
    if (t.closest('.ringhit')) { move.current = { kind: 'pull', x0: e.clientX, y0: e.clientY, moved: true, scale: 505 / figRef.current!.getBoundingClientRect().height }; e.preventDefault(); return }
    const limb = t.closest('.limb'), head = t.closest('.head'), part = t.closest('[data-slot]')
    if (!part) return
    if (limb) { const j = (limb as HTMLElement).dataset.j!, seg = +(limb as HTMLElement).dataset.seg!; move.current = { kind: 'rot', j, seg, g: limb, a0: angleTo(e, limb), v0: (c.pose as unknown as Record<string, number[]>)[j][seg], x0: e.clientX, y0: e.clientY, moved: false, slot: (part as HTMLElement).dataset.slot as Slot } }
    else if (head) move.current = { kind: 'head', g: head, a0: angleTo(e, head), v0: c.pose.h || 0, x0: e.clientX, y0: e.clientY, moved: false, slot: t.closest('[data-slot="hat"]') ? 'hat' : t.closest('[data-slot="face"]') ? 'face' : 'head' }
    else move.current = { kind: 'tap', x0: e.clientX, y0: e.clientY, moved: false, slot: (t.closest('[data-slot="ropa"]') ? 'ropa' : (part as HTMLElement).dataset.slot) as Slot }
    e.preventDefault()
  }
  useEffect(() => {
    const pm = (e: PointerEvent) => {
      const m = move.current
      if (m) {
        if (!m.moved && Math.hypot(e.clientX - m.x0, e.clientY - m.y0) < 7) return; m.moved = true
        const c = { ...chRef.current, pose: { ...chRef.current.pose, al: [...chRef.current.pose.al], ar: [...chRef.current.pose.ar], ll: [...chRef.current.pose.ll], lr: [...chRef.current.pose.lr] } }
        if (m.kind === 'pull') { c.pull = Math.max(0, Math.min(70, (e.clientY - m.y0) * m.scale!)); pullPose(c, c.pull / 70); setCh(c); return }
        if (m.kind === 'tap') return
        m.g = figRef.current?.querySelector(m.kind === 'head' ? '.head' : `.limb[data-j="${m.j}"][data-seg="${m.seg}"]`) || m.g   // el SVG se redibuja: buscar la pieza otra vez
        let d = angleTo(e, m.g!) - m.a0!; while (d > 180) d -= 360; while (d < -180) d += 360
        if (m.kind === 'head') c.pose.h = Math.max(-35, Math.min(35, m.v0! + d))
        else { const lim = LIM[m.j!][m.seg!]; (c.pose as unknown as Record<string, number[]>)[m.j!][m.seg!] = Math.max(lim[0], Math.min(lim[1], m.v0! + d)) }
        setCh(c); if (Math.random() < 0.08) tone(500 + Math.random() * 300, 0, 0.05, 'sine', 0.05)
        return
      }
      const d = drag.current; if (!d) return
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 10) return
      if (!d.moved) { d.moved = true; const el = document.createElement('div'); el.className = 'fixed z-[90] h-24 w-24 -translate-x-1/2 -translate-y-1/2 pointer-events-none drop-shadow-xl'; el.innerHTML = d.html; document.body.appendChild(el); d.el = el; sTap() }
      d.el!.style.left = e.clientX + 'px'; d.el!.style.top = e.clientY + 'px'
      const r = stageRef.current!.getBoundingClientRect(); setHover(e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom)
    }
    const pu = (e: PointerEvent) => {
      const m = move.current
      if (m) {
        move.current = null
        if (m.kind === 'pull') { springBack(); return }
        if (!m.moved) { const L = parts(m.slot!), i = L.findIndex(p => p.id === chRef.current[m.slot!]); setTab(m.slot!); placePart(m.slot!, L[(i + 1) % L.length].id); return }
        commit(chRef.current); click(); return
      }
      const d = drag.current; if (!d) return; drag.current = null; setHover(false)
      if (!d.moved) { placePart(d.slot, d.id); return }
      d.el?.remove(); const r = stageRef.current!.getBoundingClientRect()
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) placePart(d.slot, d.id); else sPop()
    }
    const pc = () => { drag.current?.el?.remove(); drag.current = null; setHover(false); if (move.current) { move.current = null; commit(chRef.current) } }
    addEventListener('pointermove', pm, { passive: true }); addEventListener('pointerup', pu); addEventListener('pointercancel', pc)
    return () => { removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pc) }
  })

  const colSlot = (A.CH_COLORABLE as Record<string, number>)[tab] ? tab : tab === 'ropa' ? 'body' : null
  return <div className="screen">
    <header className="bar">
      <BackButton onPress={() => { cancelAnimationFrame(anim.current); useUI.getState().go('home') }} /><span className="name">🧸 Personajes</span><span className="flex-1" />
      <MusicButton />
      <button className="rbtn" aria-label="Bailar" onClick={() => { ac(); say('Dance!'); dance(4) }}>🕺</button>
      <button className="rbtn" aria-label="Sorpresa" onClick={() => {
        ac(); const c = newChar()
        for (const s of SLOTS) c[s] = parts(s)[Math.random() * parts(s).length | 0].id
        if (Math.random() < 0.3) c.acc = null; if (Math.random() < 0.3) c.hat = null; if (Math.random() < 0.25) c.ropa = null
        for (const s of Object.keys(A.CH_COLORABLE)) c.col[s] = A.CH_COLORS[Math.random() * A.CH_COLORS.length | 0]
        if (Math.random() < 0.6) c.col.head = A.CH_COLORS[Math.random() * 5 | 0]
        commit(c); sFan(); say('Surprise!')
        requestAnimationFrame(() => figRef.current?.querySelectorAll('.part').forEach((g, i) => { (g as HTMLElement).style.animationDelay = i * 60 + 'ms'; g.classList.add('chpop') }))
      }}>🎲</button>
      <button className="rbtn" aria-label="Guardar en la galería" onClick={() => {
        ac(); const c = chRef.current; if (!c.head && !c.body && !c.legs) { sPop(); toast('Primero arma tu personaje'); return }
        mutate(s => { s.chars = [structuredClone(c), ...s.chars].slice(0, 12) }, true); sCoin(); say('Saved!'); toast('💾 Guardado en la galería')
      }}>💾</button>
      <button className="rbtn relative" aria-label="Galería" onClick={() => { ac(); sTap(); setGallery(true) }}>🖼️{galleryN > 0 && <i className="absolute -right-1 -top-1 rounded-full bg-[#e63b2e] px-1.5 text-xs not-italic text-white">{galleryN}</i>}</button>
      <button className="rbtn" aria-label="Empezar de nuevo" onClick={() => {
        ac(); if (!sure) { setSure(true); setTimeout(() => setSure(false), 2500); return }
        setSure(false); commit(newChar()); sPop()
      }}>{sure ? '❓' : '🗑️'}</button>
    </header>
    <main className="flex min-h-0 flex-1 gap-3 px-3 pb-3 max-sm:flex-col-reverse">
      <aside className="flex min-h-0 w-[34%] min-w-[190px] flex-col gap-3 max-sm:h-[40%] max-sm:w-full">
        <div className="panel grid grid-cols-4 gap-1.5 p-2" role="tablist">
          {(A.CH_TABS as [Slot, string, string][]).map(([s, e, n]) => <button key={s} role="tab" aria-selected={s === tab}
            className={'flex flex-col items-center rounded-xl py-1 text-2xl ' + (s === tab ? 'bg-gold' : 'bg-[#f2f8fc]')} onClick={() => { ac(); sTap(); setTab(s); say(TAB_EN[s]) }}>
            {e}<span className="text-[11px] font-extrabold">{n}</span></button>)}
        </div>
        <div className="panel min-h-0 flex-1 overflow-y-auto p-2.5">
          {colSlot && <div className="mb-2 grid grid-cols-8 gap-1.5">{A.CH_COLORS.map((c: string) => <button key={c} className={'sw' + (A.chCol(ch, colSlot) === c ? ' sel' : '')} style={{ background: c }} aria-label={'Color ' + c}
            onClick={() => { ac(); const x = structuredClone(chRef.current); x.col[colSlot] = c; commit(x); sTap() }} />)}</div>}
          <div className="grid grid-cols-3 gap-2">
            {parts(tab).map(p => {
              const html = A.chThumb(ch, tab, p.id)
              return <button key={p.id} className={'tile aspect-square touch-none p-1.5 [&_svg]:h-full [&_svg]:w-full ' + (ch[tab] === p.id ? 'sel' : '')} aria-label={p.en}
                onPointerDown={e => { ac(); drag.current = { id: p.id, slot: tab, x0: e.clientX, y0: e.clientY, moved: false, el: null, html } }}
                dangerouslySetInnerHTML={{ __html: html }} />
            })}
          </div>
        </div>
      </aside>
      <section ref={stageRef} className={'stage flex items-center justify-center ' + (hover ? 'ring-8 ring-gold' : '')} style={{ background: 'linear-gradient(#fff7e6,#ffe9c7)' }} aria-label="Tu personaje">
        <div ref={figRef} className="h-[96%] touch-none [&_svg]:h-full [&_svg]:w-auto" onPointerDown={figDown}
          dangerouslySetInnerHTML={{ __html: A.chSVG(ch, { template: true, pull: true }) }} />
      </section>
    </main>
    {gallery && <Modal label="Mis personajes" onClose={() => setGallery(false)} className="box w-[min(560px,94vw)]">
      <h3>🖼️ Mis personajes</h3>
      {getSave().chars.length ? <div className="grid grid-cols-3 gap-2">{getSave().chars.map((c, i) => <div key={i} className="relative">
        <button className="tile aspect-[3/4] w-full p-1 [&_svg]:h-full" aria-label={'Personaje ' + (i + 1)} onClick={() => { commit(structuredClone(c as Char)); setGallery(false); sFan() }}
          dangerouslySetInnerHTML={{ __html: A.chSVG(c) }} />
        <button className="absolute right-1 top-1 h-7 w-7 rounded-full bg-white text-sm shadow" aria-label="Borrar" onClick={() => { mutate(s => { s.chars.splice(i, 1) }, true); sPop() }}>✕</button>
      </div>)}</div> : <p className="font-extrabold text-soft">Todavía no hay personajes guardados.</p>}
      <button className="pbtn ghost" onClick={() => setGallery(false)}>Cerrar</button>
    </Modal>}
  </div>
}
