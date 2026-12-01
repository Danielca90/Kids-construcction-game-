// =====================================================================
//  TRAZOS — como la hoja del libro: seguir la línea punteada con el dedo o el Apple Pencil.
//  Con el Pencil se mide la presión (PointerEvent.pressure): si aprieta demasiado, la línea se pone roja y un
//  amigo le pide "¡más suave!". Con el dedo no hay presión (el iPad no la mide): se traza igual, sin medidor.
//  Los trazos viven en un espacio de 100 × 70 que se escala a la pantalla.
// =====================================================================
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSave, mutate } from '../store/save'
import { useUI, toast } from '../store/ui'
import { PRAISE } from '../data/english'
import { BackButton } from '../components/common'
import { confetti, word } from '../components/effects'
import { ac, sFan, sPop, sSnap, sTap, tone } from '../services/sound'
import { say } from '../services/voice'

type Pt = [number, number]
interface Sheet { id: string; emo: string; name: string; en: string; path?: (t: number) => Pt; color?: boolean }
export const SHEETS: Sheet[] = [
  { id: 'arco', emo: '🌈', name: 'Arcos', en: 'Arches', path: t => [20 + 60 * t, 58 - 46 * Math.sin(Math.PI * t)] },
  { id: 'puente', emo: '🌉', name: 'Puentes', en: 'Bridges', path: t => [20 + 60 * t, 12 + 46 * Math.sin(Math.PI * t)] },
  { id: 'ola', emo: '🌊', name: 'Olas', en: 'Waves', path: t => [10 + 80 * t, 35 - 12 * Math.sin(4 * Math.PI * t)] },
  { id: 'montana', emo: '⛰️', name: 'Montañas', en: 'Mountains', path: t => { const k = t * 4, i = Math.floor(Math.min(k, 3.999)), f = k - i; return [10 + 80 * t, i % 2 ? 14 + 42 * f : 56 - 42 * f] } },
  { id: 'recta', emo: '📏', name: 'Rectas', en: 'Lines', path: t => [14 + 72 * t, 35] },
  { id: 'circulo', emo: '⭕', name: 'Círculo', en: 'Circle', path: t => [50 + 26 * Math.sin(2 * Math.PI * t), 35 - 26 * Math.cos(2 * Math.PI * t)] },
  { id: 'espiral', emo: '🌀', name: 'Espiral', en: 'Spiral', path: t => { const a = t * Math.PI * 4.5, r = 3 + 26 * t; return [50 + r * Math.cos(a), 35 + r * Math.sin(a)] } },
  { id: 'colorear', emo: '🖍️', name: 'Colorear', en: 'Coloring', color: true },
]
const REPS = 3, N = 160, TOL = 6.5, DONE_AT = 0.82
const COLS = ['#e63b2e', '#2f6fdb', '#4cb54a', '#fac80a', '#ff8a1f', '#8a4fc7', '#7c4e2a']
export const LIMITS = [{ n: 'suave', max: 0.55 }, { n: 'normal', max: 0.7 }, { n: 'fuerte', max: 0.85 }]
interface Stroke { c: string; pen: boolean; p: [number, number, number, boolean][]; id: number; strongT: number }

/** cada repetición cambia un poco de tamaño y lugar para que no sean idénticas */
const xf = (rep: number) => { const s = [1, 0.8, 0.9][rep % 3], dx = [0, -6, 6][rep % 3], dy = [0, 4, -3][rep % 3]; return (p: Pt): Pt => [50 + (p[0] - 50) * s + dx, 35 + (p[1] - 35) * s + dy] }
export function guide(sheet: number, rep: number): Pt[] {
  const S = SHEETS[sheet], pts: Pt[] = []
  if (S.id === 'recta') { const kind = rep % 3; for (let i = 0; i <= N; i++) { const t = i / N; pts.push(kind === 0 ? [14 + 72 * t, 35] : kind === 1 ? [50, 8 + 54 * t] : [20 + 60 * t, 58 - 46 * t]) } return pts }
  const f = xf(rep); for (let i = 0; i <= N; i++) pts.push(f(S.path!(i / N))); return pts
}
/** qué parte de la línea ya está cubierta por la tinta (0..1) */
export function coverage(G: Pt[], ink: { p: [number, number, ...unknown[]][] }[]) {
  const hits = new Array(G.length).fill(false)
  for (const s of ink) for (const p of s.p) for (let i = 0; i < G.length; i++) { if (hits[i]) continue; const dx = G[i][0] - p[0], dy = G[i][1] - p[1]; if (dx * dx + dy * dy < TOL * TOL) hits[i] = true }
  return hits.filter(Boolean).length / G.length
}

export default function Trace() {
  const traceStars = useSave(s => s.save.trace), limitIdx = useSave(s => s.save.traceLimit)
  const [sheet, setSheet] = useState(0), [rep, setRep] = useState(0), [col, setCol] = useState(0)
  const [meter, setMeter] = useState<{ pr: number; strong: boolean } | null>(null), [warn, setWarn] = useState(0)
  const stageRef = useRef<HTMLElement>(null), guideRef = useRef<HTMLCanvasElement>(null), inkRef = useRef<HTMLCanvasElement>(null)
  const ink = useRef<Stroke[]>([]), cur = useRef<Stroke | null>(null), pen = useRef(false), done = useRef(false)
  const stats = useRef({ samples: 0, strong: 0 }), warnT = useRef(0)
  const S = SHEETS[sheet]
  const map = () => { const c = inkRef.current!, s = Math.min(c.width / 100, c.height / 70) * 0.94; return { s, ox: (c.width - 100 * s) / 2, oy: (c.height - 70 * s) / 2 } }
  const limit = LIMITS[limitIdx].max

  // ---- dibujo ----
  const drawGuide = useCallback(() => {
    const c = guideRef.current; if (!c) return; const g = c.getContext('2d')!, m = map(); g.clearRect(0, 0, c.width, c.height)
    const X = (v: number) => m.ox + v * m.s, Y = (v: number) => m.oy + v * m.s
    g.lineCap = 'round'; g.lineJoin = 'round'
    if (S.color) {                                     // hoja para colorear: el pasamanos del libro
      g.strokeStyle = '#333'; g.lineWidth = m.s * 0.7
      g.beginPath(); g.moveTo(X(4), Y(58)); g.lineTo(X(96), Y(58)); g.stroke()
      for (const r of [40, 32, 24]) { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60, x = X(50 - r * Math.cos(a)), y = Y(58 - r * Math.sin(a)); i ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke() }
      for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10; g.beginPath(); g.moveTo(X(50 - 24 * Math.cos(a)), Y(58 - 24 * Math.sin(a))); g.lineTo(X(50 - 32 * Math.cos(a)), Y(58 - 32 * Math.sin(a))); g.stroke() }
      g.beginPath(); g.arc(X(50), Y(51), m.s * 6, 0, 7); g.stroke()
      for (const dx of [-2.5, 0, 2.5]) { g.beginPath(); g.arc(X(50 + dx), Y(49.5), m.s * 0.9, 0, 7); g.stroke() }
      g.beginPath(); g.arc(X(50), Y(55.5), m.s * 2.5, Math.PI * 1.15, Math.PI * 1.85); g.stroke()
      g.beginPath(); g.arc(X(12), Y(12), m.s * 5, 0, 7); g.stroke()
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(X(12 + 7 * Math.cos(a)), Y(12 + 7 * Math.sin(a))); g.lineTo(X(12 + 10 * Math.cos(a)), Y(12 + 10 * Math.sin(a))); g.stroke() }
      for (const x of [10, 22, 74, 86]) { g.beginPath(); g.moveTo(X(x), Y(58)); g.lineTo(X(x + 1.5), Y(54)); g.lineTo(X(x + 3), Y(58)); g.lineTo(X(x + 4.5), Y(54.5)); g.lineTo(X(x + 6), Y(58)); g.stroke() }
      return
    }
    const P = guide(sheet, rep).map(p => [X(p[0]), Y(p[1])] as Pt)
    const line = () => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke() }
    g.strokeStyle = 'rgba(124,207,91,.18)'; g.lineWidth = m.s * 9; line()                          // camino ancho permitido
    g.setLineDash([m.s * 2.2, m.s * 1.8]); g.strokeStyle = '#5fbf6a'; g.lineWidth = m.s * 1.3; line(); g.setLineDash([])
    const a = P[0], b = P[Math.min(8, P.length - 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0])  // inicio con flecha
    g.fillStyle = '#2d9a3a'; g.beginPath(); g.arc(a[0], a[1], m.s * 2.6, 0, 7); g.fill()
    g.save(); g.translate(a[0], a[1]); g.rotate(ang); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(m.s * 1.6, 0); g.lineTo(-m.s, -m.s * 1.3); g.lineTo(-m.s, m.s * 1.3); g.fill(); g.restore()
    const z = P[P.length - 1]; g.fillStyle = '#ffd84d'; g.strokeStyle = '#c99a00'; g.lineWidth = m.s * 0.5; g.beginPath(); g.arc(z[0], z[1], m.s * 2.2, 0, 7); g.fill(); g.stroke()
  }, [S, sheet, rep])
  const stroke = (g: CanvasRenderingContext2D, s: Stroke, from: number) => {
    const m = map(); g.lineCap = 'round'; g.lineJoin = 'round'
    for (let i = Math.max(1, from); i < s.p.length; i++) {
      const a = s.p[i - 1], b = s.p[i]; g.strokeStyle = b[3] ? '#ff2d55' : s.c; g.globalAlpha = 0.88; g.lineWidth = m.s * (s.pen ? 0.8 + b[2] * 2.6 : 1.9)
      g.beginPath(); g.moveTo(m.ox + a[0] * m.s, m.oy + a[1] * m.s); g.lineTo(m.ox + b[0] * m.s, m.oy + b[1] * m.s); g.stroke()
    }
    g.globalAlpha = 1
  }
  const redrawInk = () => { const c = inkRef.current; if (!c) return; const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); ink.current.forEach(s => stroke(g, s, 0)) }
  const size = useCallback(() => {
    const st = stageRef.current; if (!st) return; const r = st.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
    for (const c of [guideRef.current, inkRef.current]) if (c) { c.width = Math.max(10, r.width * d); c.height = Math.max(10, r.height * d) }
    drawGuide(); redrawInk()
  }, [drawGuide])
  useEffect(() => { size(); const ro = new ResizeObserver(size); if (stageRef.current) ro.observe(stageRef.current); return () => ro.disconnect() }, [size])

  const openSheet = (i: number) => { setSheet(i); setRep(0); ink.current = []; stats.current = { samples: 0, strong: 0 }; done.current = false; say(SHEETS[i].en); word(SHEETS[i].en, '#fff', stageRef.current) }
  useEffect(() => { openSheet(0) }, [])       // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { ink.current = []; redrawInk() }, [sheet, rep])  // eslint-disable-line react-hooks/exhaustive-deps

  const nextRep = () => {
    sFan(); confetti(); say(PRAISE[Math.random() * PRAISE.length | 0])
    if (rep + 1 >= REPS) {        // hoja terminada: estrellas según la fuerza (si hubo Pencil) y monedas
      const { samples, strong } = stats.current, soft = samples ? 1 - strong / samples : 1, stars = !pen.current ? 3 : soft > 0.9 ? 3 : soft > 0.7 ? 2 : 1
      mutate(s => { s.trace[S.id] = Math.max(s.trace[S.id] || 0, stars); s.coins += 2 }, true)
      setTimeout(() => { toast(`${'⭐'.repeat(stars)}  +2 🪙` + (pen.current ? `  · Fuerza suave ${Math.round(soft * 100)}%` : '')); setRep(0); stats.current = { samples: 0, strong: 0 } }, 900)
      return
    }
    setTimeout(() => setRep(r => r + 1), 900)
  }
  // ---- dedo o Pencil ----
  const toLogic = (e: { clientX: number; clientY: number }) => { const c = inkRef.current!, r = c.getBoundingClientRect(), d = c.width / r.width, m = map(); return [((e.clientX - r.left) * d - m.ox) / m.s, ((e.clientY - r.top) * d - m.oy) / m.s] }
  const add = (e: React.PointerEvent) => {
    const s = cur.current; if (!s) return
    const native = e.nativeEvent, evs = native.getCoalescedEvents ? native.getCoalescedEvents() : [native], list = evs.length ? evs : [native]
    for (const ev of list) {
      const [x, y] = toLogic(ev), pr = s.pen ? ev.pressure || 0 : 0, strong = s.pen && pr > limit
      s.p.push([x, y, pr, strong]); if (s.pen) { stats.current.samples++; if (strong) stats.current.strong++ }
      if (strong) { if (!s.strongT) s.strongT = performance.now(); else if (performance.now() - s.strongT > 350) gentle() } else s.strongT = 0
      if (s.pen) setMeter({ pr, strong })
    }
    stroke(inkRef.current!.getContext('2d')!, s, s.p.length - list.length)
  }
  const gentle = () => { const now = performance.now(); if (now - warnT.current < 2200) return; warnT.current = now; setWarn(w => w + 1); say('Gently! Soft hands.'); tone(330, 0, 0.18, 'sine', 0.12) }
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    ac(); if (e.pointerType === 'pen') pen.current = true
    if (pen.current && e.pointerType === 'touch') return          // con Pencil, la palma no pinta
    if (done.current) return
    cur.current = { c: S.color ? COLS[col] : '#e63b2e', pen: e.pointerType === 'pen', p: [], id: e.pointerId, strongT: 0 }; ink.current.push(cur.current)
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* nada */ }
    add(e); e.preventDefault()
  }
  const end = (e: React.PointerEvent) => {
    if (!cur.current || e.pointerId !== cur.current.id) return; cur.current = null; setMeter(null)
    if (S.color) return
    const cv = coverage(guide(sheet, rep), ink.current)
    if (cv >= DONE_AT && !done.current) { done.current = true; sSnap(); setTimeout(() => { done.current = false; nextRep() }, 250) }
    else if (cv > 0.2) tone(520 + cv * 300, 0, 0.08, 'sine', 0.1)
  }

  return <div className="screen">
    <header className="bar">
      <BackButton onPress={() => useUI.getState().go('home')} /><span className="name">{S.emo} {S.name}</span><span className="flex-1" />
      {meter && <div className="flex items-center gap-2" aria-label="Fuerza del lápiz"><span className="text-2xl">{meter.strong ? '😣' : meter.pr > 0.05 ? '😊' : '🙂'}</span>
        <div className="relative h-4 w-32 overflow-hidden rounded-full bg-white shadow-inner"><i className="absolute inset-y-0 right-0 bg-[#ffd0d6]" style={{ left: limit * 100 + '%' }} />
          <b className={'absolute inset-y-0 w-1.5 rounded ' + (meter.strong ? 'bg-[#ff2d55]' : 'bg-ink')} style={{ left: Math.min(100, meter.pr * 100) + '%' }} /></div></div>}
      <button className="wbtn" onClick={() => { ac(); sTap(); const n = (limitIdx + 1) % LIMITS.length; mutate(s => { s.traceLimit = n }); toast('Fuerza máxima: ' + LIMITS[n].n) }}>🔧 {LIMITS[limitIdx].n}</button>
      <button className="rbtn" aria-label="Deshacer" onClick={() => { ac(); sTap(); ink.current.pop(); redrawInk() }}>↶</button>
      <button className="rbtn" aria-label="Borrar" onClick={() => { ac(); sPop(); ink.current = []; redrawInk() }}>🧽</button>
    </header>
    <main className="flex min-h-0 flex-1 gap-3 px-3 pb-3 max-sm:flex-col-reverse">
      <aside className="panel grid min-h-0 w-[22%] min-w-[130px] auto-rows-fr gap-2 overflow-y-auto p-2.5 max-sm:h-24 max-sm:w-full max-sm:auto-cols-[90px] max-sm:grid-flow-col max-sm:overflow-x-auto">
        {SHEETS.map((s, i) => <button key={s.id} className={'tile flex-col text-3xl ' + (i === sheet ? 'sel' : '')} aria-pressed={i === sheet} onClick={() => { ac(); sTap(); openSheet(i) }}>
          {s.emo}<span className="text-xs font-extrabold">{s.name}</span>{traceStars[s.id] ? <b className="text-xs">{'⭐'.repeat(Math.min(3, traceStars[s.id]))}</b> : null}</button>)}
      </aside>
      <section ref={stageRef} className="stage" style={{ background: '#fffdf6' }} aria-label="Hoja para trazar">
        <canvas ref={guideRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        <canvas ref={inkRef} className="absolute inset-0 h-full w-full touch-none" onPointerDown={down}
          onPointerMove={e => { if (cur.current && e.pointerId === cur.current.id) add(e) }} onPointerUp={end} onPointerCancel={end} />
        {!S.color && <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2" aria-label={`Vez ${rep + 1} de ${REPS}`}>
          {Array.from({ length: REPS }, (_, i) => <i key={i} className={'block h-4 w-4 rounded-full ' + (i < rep ? 'bg-[#4cb54a]' : i === rep ? 'bg-gold ring-2 ring-[#c99a00]' : 'bg-line')} />)}</div>}
        {S.color && <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-white/90 p-2 shadow">
          {COLS.map((c, i) => <button key={c} className={'sw h-10 w-10' + (i === col ? ' sel' : '')} style={{ background: c }} aria-label={'Crayón ' + (i + 1)} onClick={() => { ac(); sTap(); setCol(i) }} />)}</div>}
        {warn > 0 && <div key={warn} className="pointer-events-none absolute left-1/2 top-1/3 flex -translate-x-1/2 flex-col items-center rounded-3xl bg-white/95 px-6 py-3 shadow-xl" style={{ animation: 'toast 2.2s ease forwards' }}>
          <span className="text-5xl">😣</span><b className="text-2xl">¡Más suave!</b><small className="font-bold text-soft">Soft hands</small></div>}
      </section>
    </main>
  </div>
}
