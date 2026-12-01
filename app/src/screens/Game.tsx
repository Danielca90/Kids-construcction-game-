// =====================================================================
//  JUEGO GUIADO: une las reglas (guided.ts), el motor (BuildScene) y la interfaz (bandeja, sobres, victoria).
// =====================================================================
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { useSave, getSave, mutate } from '../store/save'
import type { Progress } from '../store/save'
import { useUI } from '../store/ui'
import { useFigs } from '../data/figs'
import { COL, PL, key } from '../data/pieces'
import { LEVEL_COST, LEVELS, type Figure } from '../data/figures'
import { EN_COL, PRAISE, cap, colName, enShape } from '../data/english'
import * as G from '../game/guided'
import { computeView, stepRect, boardRect, type Rect } from '../game/buildView'
import { engineReady, scene, setVisible } from '../game/engine'
import type { BuildScene } from '../game/scenes/BuildScene'
import { MusicButton, SoundButton, Modal } from '../components/common'
import { PieceView, FigureView } from '../components/PieceView'
import { BuyDialog } from '../components/BuyDialog'
import { confetti, nope, ptsPop, word } from '../components/effects'
import { ac, combo, sBag, sFan, sPop, sRip, sSnap, sWhoosh } from '../services/sound'
import { buzz } from '../services/haptics'
import { say } from '../services/voice'
import { openFigure } from './openFigure'

const build = () => scene<BuildScene>('build')
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function useRect(ref: React.RefObject<HTMLElement | null>) {
  const [r, set] = useState<Rect>({ left: 0, top: 0, width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    const upd = () => { const b = el.getBoundingClientRect(); set(o => o.left === b.left && o.top === b.top && o.width === b.width && o.height === b.height ? o : { left: b.left, top: b.top, width: b.width, height: b.height }) }
    upd(); const ro = new ResizeObserver(upd); ro.observe(el); addEventListener('resize', upd)
    return () => { ro.disconnect(); removeEventListener('resize', upd) }
  }, [ref])
  return r
}

export default function Game() {
  const figs = useFigs(), figId = useUI(s => s.figId), transfer = useUI(s => s.transfer)
  const F = figs.find(f => f.id === figId)
  useEffect(() => { if (!F) useUI.getState().go('menu') }, [F])
  return F ? <GameView key={F.id + ':' + transfer} F={F} transfer={transfer} /> : null
}

interface BagInfo { n: number; total: number; count: number; open: boolean }

function GameView({ F, transfer }: { F: Figure; transfer: boolean }) {
  const save = useSave(s => s.save), figs = useFigs()
  const [, force] = useReducer((x: number) => x + 1, 0)
  const st = useRef<Progress>(null as unknown as Progress)
  if (!st.current) { st.current = G.resumeOrNew(F, getSave().prog[F.id]); G.ensureMini(F, st.current) }
  const S = st.current
  const [hint, setHint] = useState(false)
  const [bag, setBag] = useState<BagInfo | null>(null)
  const [win, setWin] = useState<(G.WinResult & { F: Figure }) | null>(null)
  const [buy, setBuy] = useState(0)
  const [waitTray, setWaitTray] = useState(false)
  const [flying, setFlying] = useState<string | null>(null)
  const [fresh, setFresh] = useState(0)
  const busy = useRef(false), wrong = useRef(0), timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const afterSync = useRef<(() => void)[]>([]), demoShown = useRef(false), alive = useRef(true)
  const stageRef = useRef<HTMLElement>(null), trayRef = useRef<HTMLDivElement>(null), modelRef = useRef<HTMLDivElement>(null)
  const stage = useRect(stageRef), tray = useRect(trayRef), modelBox = useRect(modelRef)
  const later = (fn: () => void, ms: number) => { const t = setTimeout(() => { if (alive.current) fn() }, ms); timers.current.push(t); return t }
  const keep = useCallback(() => { const s = st.current; mutate(sv => { sv.prog[F.id] = s }) }, [F.id])
  const guided = G.isGuidedLevel(F), N = F.steps.length, done = G.isDone(F, S), cb = G.curBag(F, S)
  const helped = hint || (!transfer && S.placed < G.HELP_STEPS)
  const view = stage.width ? computeView(F, S, stage, helped) : null
  ;(window as unknown as { __game: unknown }).__game = { id: F.id, N: F.steps.length, placed: S.placed, score: S.score, next: G.isDone(F, S) ? null : key(F.steps[S.placed]), busy: busy.current }   // para pruebas automáticas

  // ---- motor: prender la escena y dibujar después de cada cambio ----
  useEffect(() => {
    alive.current = true
    void engineReady().then(() => { if (alive.current) setVisible('build') })
    keep()
    return () => { alive.current = false; timers.current.forEach(clearTimeout); document.querySelector('.guide-hand')?.remove(); build()?.reset() }
  }, [keep])
  useEffect(() => {
    if (!view) return
    void engineReady().then(() => {
      const b = build(); if (!b || !alive.current) return
      b.sync(view)
      const q = afterSync.current; afterSync.current = []; q.forEach(fn => fn())
    })
  })

  // ---- sobres ----
  const checkBag = useCallback(() => {
    const s = st.current
    if (!G.waitingBag(F, s)) return
    const b = G.curBag(F, s); busy.current = true; say('Open the bag!')
    setBag({ n: b + 1, total: G.nBags(F), count: G.bagEnd(F, b) - F.bags[b], open: false })
  }, [F])
  useEffect(() => { checkBag() }, [checkBag])
  const openBagNow = () => {
    if (!bag || bag.open) return
    ac(); sRip(); buzz(25); setBag({ ...bag, open: true })
    later(() => { setBag(null); busy.current = false; G.openBag(F, st.current, G.curBag(F, st.current)); keep(); force() }, 450)
  }

  // ---- ayuda: la ficha que sigue brilla en la bandeja y en el tablero; el primer modelo muestra una manito ----
  const showHint = useCallback((demo = false) => {
    const s = st.current, k = key(F.steps[s.placed] || F.steps[0])
    const tile = trayRef.current?.querySelector<HTMLElement>(`.tile[data-k="${k}"]`)
    if (tile) nope(tile, 'guided-look')
    build()?.guide(s.placed)
    const b = build()?.stepRect(s.placed)
    if (!demo || !tile || !b || reduced()) return
    const a = tile.getBoundingClientRect(), x0 = a.left + a.width / 2, y0 = a.top + a.height / 2
    const to = `translate(${b.left + b.width / 2 - x0}px,${b.top + b.height / 2 - y0}px)`
    const hand = document.createElement('span'); hand.className = 'guide-hand'; hand.textContent = '👆'; hand.setAttribute('aria-hidden', 'true')
    Object.assign(hand.style, { left: x0 + 'px', top: y0 + 'px' }); document.body.appendChild(hand)
    hand.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, transform: to, offset: 0.85 }, { opacity: 0, transform: to }], { duration: 1400 }).onfinish = () => hand.remove()
  }, [F])
  useEffect(() => {
    if (guided && S.placed === 0 && !getSave().firstDemo && !demoShown.current && S.opened >= 0) {
      demoShown.current = true; mutate(s => { s.firstDemo = true })
      afterSync.current.push(() => later(() => showHint(true), 350))
    }
  })

  // ---- victoria ----
  const celebrate = () => {
    busy.current = true
    let res: G.WinResult | null = null
    mutate(s => { res = G.payWin(s, F, st.current) }, true)
    combo.n = 0
    const b = build(); b?.shine()
    const r = b?.boardRect()
    if (r) for (let i = 0; i < 5; i++) later(() => build()?.sparks(r.left + Math.random() * r.width, r.top + Math.random() * r.height, '#ffd84d', 8), i * 90)
    later(() => { sFan(); if (!guided) confetti(); build()?.go(F.anim) }, 400)
    later(() => setWin({ ...(res as unknown as G.WinResult), F }), guided ? 1100 : 2200)
  }

  // ---- la ficha llega a su lugar ----
  const finishPlace = (target: typeof F.steps[number]) => {
    const s = st.current
    setHint(false); setFlying(null)
    const placedAt = s.placed, res = G.place(F, s)
    keep(); sSnap(); combo.n++
    const nm = cap(EN_COL[target.c] + ' ' + enShape(target.k)); word(nm, COL[target.c][0], stageRef.current); say(nm + '!')
    if (!res.won && s.placed % 5 === 0) later(() => say(PRAISE[Math.random() * PRAISE.length | 0], true), 150)
    if (res.fresh) { sBag(); say('New bag!', true); setFresh(f => f + 1) }
    afterSync.current.push(() => {
      const b = build(); if (!b) return
      b.pop(placedAt)
      const r = b.stepRect(placedAt)
      if (r) b.sparks(r.left + r.width / 2, r.top + r.height, COL[target.c][0], 8 + Math.min(combo.n, 8))
      if (!guided) {
        const pr = r || stage; ptsPop('+' + res.pts, pr.left + pr.width / 2, pr.top - 10)
        const mile = G.MILESTONES[s.streak]
        if (mile) { later(() => say(mile, true), 200); later(() => word(mile.toUpperCase(), '#ffd84d', stageRef.current), 650); sFan() }
      }
      b.shake()
    })
    busy.current = false
    if (res.won) celebrate()
    else if (res.bagDone) { busy.current = true; sBag(); later(() => { busy.current = false; force(); checkBag() }, 700) }
    force()
  }
  const fly = (tile: HTMLElement, target: typeof F.steps[number]) => {
    busy.current = true
    const pc = tile.querySelector('canvas')!.getBoundingClientRect()
    setFlying(key(target)); sWhoosh()
    let finished = false
    const finish = () => { if (finished || !alive.current) return; finished = true; flight.stop(); finishPlace(target) }
    const flight = build()?.fly(target, F, { left: pc.left, top: pc.top + pc.height - target.h * PL * pc.width / target.w, width: pc.width, height: pc.height }, finish) || { stop() {} }
    later(finish, 800)            // si algo se traba, a los 800 ms se pone igual
  }

  // ---- toque en la bandeja ----
  const tapTile = (ev: React.MouseEvent<HTMLButtonElement>, k: string) => {
    ac(); const t = ev.currentTarget
    if (busy.current || t.disabled) return
    t.classList.add('press'); setTimeout(() => t.classList.remove('press'), 120)
    const r = G.tapTile(F, st.current, k, wrong.current)
    if (r.kind === 'ignored') return
    if (r.kind === 'wrong') {
      nope(t); sPop()
      if (r.guided) { showHint(); return }
      say('Oops! Try again.'); word('Oops!', '#ff8a1f', stageRef.current); combo.n = 0; buzz([30, 60, 30])
      const b = t.getBoundingClientRect(); ptsPop(r.lost ? '-' + r.lost : 'Miss', b.left + b.width / 2, b.top, true)
      keep(); wrong.current = Math.min(wrong.current + 1, 3)
      busy.current = true; setWaitTray(true); build()?.look(st.current.placed)
      later(() => { setWaitTray(false); busy.current = false }, r.lockMs)
      force(); return
    }
    wrong.current = 0; document.querySelector('.guide-hand')?.remove(); buzz(12)
    fly(t, r.target)
  }

  // ---- botones ----
  const leave = () => { ac(); useUI.getState().set({ screen: 'menu' }) }
  const again = () => {
    ac(); setWin(null); setHint(false)
    st.current = G.newState(F); keep(); busy.current = false
    if (transfer) useUI.getState().set({ transfer: false }); else { force(); checkBag() }
  }
  const nextF = win ? G.nextFigure(getSave(), figs, F) : null
  const goNext = () => { ac(); setWin(null); if (nextF) openFigure(nextF, guided && nextF.lvl === 1) }
  const nextLvl = !F.custom && !F.set ? F.lvl + 1 : 0
  const showLock = win && !nextF && nextLvl > 0 && nextLvl < LEVELS.length && !G.lvlUnlocked(save, nextLvl)

  // ---- bandeja: tamaño de las fichas para que quepan todas ----
  const order = done || S.opened < cb ? [] : S.order
  const tileH = order.length ? (tray.height - 20 - (order.length - 1) * 10) / order.length : 0, tileW = tray.width - 20
  let uc = 90
  for (const k of order) { const q = G.sampleOf(F, S, k); if (q) uc = Math.min(uc, tileW * 0.8 / q.w, tileH * 0.62 / (q.h * PL + 0.25)) }
  uc = Math.max(4, uc)
  const nextK = done ? null : key(F.steps[S.placed])
  // modelo de muestra (arriba a la izquierda) con el recuadro de la zona que se está armando
  const RS = F.rows * PL, mc = modelBox.width ? Math.min(modelBox.width * 0.84 / F.cols, modelBox.height * 0.8 / RS) : 0
  const zone = view && view.cam.z > 1 ? (() => {
    const ss = F.steps.slice(S.placed, Math.max(S.placed + 1, S.miniEnd ?? 0))
    const x0 = Math.min(...ss.map(s => s.x)), x1 = Math.max(...ss.map(s => s.x + s.w)), y1 = Math.max(...ss.map(s => s.y + s.h)), y0 = Math.min(...ss.map(s => s.y))
    return { left: x0 * mc - 3, top: (F.rows - y1) * mc * PL - 3, width: (x1 - x0) * mc + 6, height: (y1 - y0) * mc * PL + 6 }
  })() : null
  const target = view && nextK && S.opened >= cb ? stepRect(view, S.placed) : null

  return <div className="screen">
    <header className="bar">
      <button className="rbtn" aria-label="Modelos" onClick={leave}>🏠</button>
      <span className="name">{F.emo} {F.name}</span><span className="flex-1" />
      {G.hasBags(F) && <span className="pill">📦 {Math.min(cb + 1, G.nBags(F))}/{G.nBags(F)}</span>}
      <button className={'rbtn' + (hint ? ' on' : '')} aria-label="Mostrar pista" aria-pressed={hint} disabled={done}
        onClick={() => { if (busy.current) return; setHint(h => !h); if (!hint) afterSync.current.push(() => showHint()) }}>💡</button>
      {!guided && <span className="pill" aria-label="Puntos">🎯 {S.score || 0}</span>}
      <span className="pill">{done ? '⭐ ' + (save.stars[F.id] || 0) : '🧱 ' + (N - S.placed)}</span>
      <MusicButton /><SoundButton />
    </header>
    <main className="flex min-h-0 flex-1 gap-3 px-3 pb-3 max-sm:flex-col-reverse">
      <aside className="flex min-h-0 w-[30%] min-w-[150px] flex-col gap-3 max-sm:h-[38%] max-sm:w-full max-sm:flex-row">
        <div ref={modelRef} className="panel relative flex flex-[0_0_30%] items-center justify-center overflow-hidden max-sm:flex-[0_0_38%]">
          <span className="absolute left-2.5 top-1.5 text-xl opacity-80" aria-hidden="true">👀</span>
          {mc > 0 && <div className="relative"><FigureView steps={F.steps} rows={F.rows} cols={F.cols} w={mc * F.cols} h={mc * RS} />
            {zone && <div className="pointer-events-none absolute z-[9] rounded-md border-[3px] border-[#ff8a1f] shadow-[0_0_0_2000px_rgba(255,255,255,.45)]" style={zone} />}</div>}
        </div>
        <div ref={trayRef} key={fresh} className={'panel relative grid min-h-0 flex-1 gap-2.5 p-2.5 ' + (waitTray ? 'wait-tray ' : '') + (fresh ? 'fresh' : '')}
          style={{ gridAutoRows: '1fr' }} aria-label="Bandeja de fichas">
          {order.map(k => {
            const s = G.sampleOf(F, S, k); if (!s) return null
            const n = G.remaining(F, S, k), used = !n
            return <button key={k} data-k={k} className={'tile ' + (used ? 'used ' : '') + (k === nextK && helped && !used ? 'next' : '')}
              disabled={used} aria-label={cap(colName(s.c) + ' ' + enShape(s.k))} onClick={e => tapTile(e, k)}>
              <div className="pw" style={{ visibility: flying === k && n <= 1 ? 'hidden' : undefined }}><PieceView k={s.k} c={s.c} u={uc} /></div>
              {n > 1 && !G.isExtra(S, k) && <span className="cnt">×{n}</span>}
            </button>
          })}
          {waitTray && <div className="absolute inset-0 flex items-center justify-center text-6xl" aria-hidden="true">⏳</div>}
        </div>
      </aside>
      <section ref={stageRef} className="stage" aria-label="Tablero">
        {target && <button className="absolute z-10 rounded-lg" aria-label="Buscar la ficha de esta silueta"
          style={{ left: target.left - stage.left + target.width / 2 - Math.max(32, target.width) / 2, top: target.top - stage.top + target.height / 2 - Math.max(32, target.height) / 2, width: Math.max(32, target.width), height: Math.max(32, target.height) }}
          onClick={() => { if (!busy.current) showHint() }} />}
        {!guided && (S.streak || 0) >= 3 && <div key={S.streak} className="combo bump">🔥 ×{G.multOf(S.streak)} · {S.streak}</div>}
      </section>
    </main>

    {bag && <div className="ov" role="dialog" aria-label={`Sobre ${bag.n}`}>
      <button className="flex flex-col items-center gap-1.5 font-black text-white [text-shadow:0_2px_0_rgba(0,0,0,.25)]" onPointerDown={openBagNow} aria-label={`Abrir sobre ${bag.n}`}>
        <span className="text-[150px] leading-none drop-shadow-[0_8px_0_rgba(0,0,0,.2)]" style={{ animation: bag.open ? 'openBag .45s ease-in forwards' : 'wob 1.2s ease-in-out infinite' }}>📦</span>
        <span className="text-[34px]">Sobre {bag.n}</span><span className="text-lg opacity-90">de {bag.total} · {bag.count} fichas</span>
      </button>
    </div>}

    {win && <Modal label="¡Lo construiste!" className="box w-auto px-9 py-6 [animation:pop_.5s]">
      <div className="text-[90px] leading-none [animation:spinIn_.8s_ease-out]">⭐</div>
      <h2 className="text-[28px] font-black">{F.emo} ¡Lo construiste!</h2>
      <div className="mx-auto"><FigureView steps={F.steps} rows={F.rows} cols={F.cols} w={Math.min(20 * F.cols, 118)} h={Math.min(20 * F.rows * PL, 92)} /></div>
      <div className="text-2xl font-black text-[#2d8a2c]">+{win.earned} 🪙{win.bonus ? ` (incluye +${win.bonus} por puntos)` : ''}</div>
      {!guided && <details className="font-bold text-soft"><summary>Detalles</summary>🎯 {win.score} puntos{win.record ? ' · 🏆 ¡Récord!' : ` · Récord ${win.best}`}</details>}
      {nextF && guided && nextF.lvl === 1 && <div className="font-extrabold text-soft">El siguiente: ¡ahora sin ayuda! 💪</div>}
      {showLock && <div className="flex flex-col gap-1 rounded-2xl bg-pale p-3 font-extrabold">
        <span>🔒 Nivel {nextLvl} cuesta 🪙 {LEVEL_COST[nextLvl]}</span><span>Tienes 🪙 {save.coins}</span>
        {G.canBuy(save, nextLvl) ? <button className="pbtn gold" onClick={() => setBuy(nextLvl)}>🔓 Abrir nivel {nextLvl}</button>
          : <span className="text-[15px]">Te faltan 🪙 {LEVEL_COST[nextLvl] - save.coins} — ¡arma más modelos!</span>}
      </div>}
      <div className="flex items-center justify-center gap-[18px]">
        <button id="home2" autoFocus className="h-[72px] w-[72px] rounded-full bg-pale text-3xl shadow-[0_5px_0_#9ccde6]" aria-label="Modelos" onClick={leave}>🏠</button>
        <button className="h-[72px] w-[72px] rounded-full bg-pale text-3xl shadow-[0_5px_0_#9ccde6]" aria-label="Otra vez" onClick={again}>↻</button>
        {nextF && <button className="h-[100px] w-[100px] rounded-full bg-gold text-[44px] shadow-[0_6px_0_#d4a900]" aria-label="Siguiente" onClick={goNext}>▶</button>}
      </div>
    </Modal>}
    {buy > 0 && <BuyDialog n={buy} onClose={() => setBuy(0)} />}
  </div>
}
// para pruebas automáticas
export const _boardRect = boardRect
