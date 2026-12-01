// =====================================================================
//  MODO LIBRE (niño) y MODO PAPÁ (crear modelos para armar). El dibujo lo hace FreeScene (Phaser);
//  aquí se manejan los toques, la paleta y las ventanas.
// =====================================================================
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSave, getSave, mutate, saveOk } from '../store/save'
import { useUI } from '../store/ui'
import { CAT, COL, FIXCOL, PL, pcCol, BASE_COLORS } from '../data/pieces'
import { BAG_FROM, lvlFor, type SavedPiece } from '../data/figures'
import { PRAISE, cap, colName, enShape, pieceName } from '../data/english'
import * as E from '../game/editor'
import { engineReady, scene, setVisible } from '../game/engine'
import type { FreeScene } from '../game/scenes/FreeScene'
import { BackButton, Modal, MusicButton } from '../components/common'
import { PieceView } from '../components/PieceView'
import { Mixer } from '../components/Mixer'
import { word } from '../components/effects'
import { ac, sPop, sSnap, sTap, sFan } from '../services/sound'
import { buzz } from '../services/haptics'
import { say } from '../services/voice'

const free = () => scene<FreeScene>('free')
type Rect = { left: number; top: number; width: number; height: number }
interface Drag { kind: 'new' | 'move'; k: string; c: string; i: number; x0: number; y0: number; moved: boolean }

export default function Editor() {
  const mode = useUI(s => s.editorMode), save = useSave(s => s.save)
  const papa = mode === 'papa', D = E.dims(mode)
  const pieces: SavedPiece[] = papa ? save.draft.pieces : save.free
  const [k, setK] = useState('b2'), [c, setC] = useState('r')
  const [rm, setRm] = useState(false), [sel, setSel] = useState(-1), [moving, setMoving] = useState(-1)
  const [expanded, setExpanded] = useState(false), [feedback, setFeedback] = useState('')
  const [dlg, setDlg] = useState<null | 'clear' | 'mixer' | 'save'>(null)
  const hist = useRef<string[]>(papa ? [] : E.validHistory(getSave().freeUndo))
  const [, setHistN] = useState(hist.current.length)
  const stageRef = useRef<HTMLElement>(null), [stage, setStage] = useState<Rect>({ left: 0, top: 0, width: 0, height: 0 })
  const drag = useRef<Drag | null>(null), fbTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const L = E.edLayout(stage, D.cols, D.rows)
  const shapes = papa || expanded ? D.shapes : E.QUICK_SHAPES
  const colors = papa ? BASE_COLORS.concat(save.mix.map(m => m.k)) : expanded ? E.C_SIMPLE.concat(save.mix.map(m => m.k)) : E.QUICK_COLORS

  useLayoutEffect(() => {
    const el = stageRef.current; if (!el) return
    const upd = () => { const b = el.getBoundingClientRect(); setStage({ left: b.left, top: b.top, width: b.width, height: b.height }) }
    upd(); const ro = new ResizeObserver(upd); ro.observe(el); addEventListener('resize', upd); return () => { ro.disconnect(); removeEventListener('resize', upd) }
  }, [])
  useEffect(() => { void engineReady().then(() => setVisible('free')); return () => free()?.reset() }, [])
  useEffect(() => { if (stage.width) void engineReady().then(() => free()?.sync({ pieces, L, cols: D.cols, rows: D.rows, sel, moving, stage })) })

  // ---- guardar cambios con historial para deshacer ----
  const setPieces = (next: SavedPiece[], snapshot = true) => {
    if (snapshot) { E.pushHistory(hist.current, pieces); setHistN(hist.current.length) }
    mutate(s => { if (papa) s.draft.pieces = next; else { s.free = next; s.freeUndo = hist.current.slice() } })
  }
  const blocked = () => { sPop(); setFeedback('✋ No cabe aquí'); clearTimeout(fbTimer.current); fbTimer.current = setTimeout(() => setFeedback(''), 1100) }
  const place = (kk: string, spot: { x: number; y: number }) => {
    const col = pcCol(kk, c), next = [...pieces, { k: kk, c: col, x: spot.x, y: spot.y }]
    buzz(12); setPieces(next); sSnap()
    requestAnimationFrame(() => free()?.pop(next.length - 1, COL[col][0]))
    if (next.length % 10 === 0) say(PRAISE[Math.random() * PRAISE.length | 0], true)
  }
  /** dedo → esquina de abajo-izquierda de la ficha (la ficha se ve 30 px arriba del dedo mientras se arrastra) */
  const spotFor = (kk: string, cx: number, cy: number, lifted: boolean, skip = -1) => {
    const T = CAT[kk], { bx, by } = E.toBoard(L, cx, lifted ? cy - 30 : cy)
    return E.snapSpot(pieces, kk, bx - T.w / 2, lifted ? by : by - T.h / 2, D.cols, D.rows, skip)
  }
  const announce = (kk: string, col: string) => { const nm = pieceName(kk, col, !!FIXCOL[kk]); say(nm); word(nm, FIXCOL[kk] ? '#fff' : COL[col][0], stageRef.current) }
  const selShape = (kk: string) => { ac(); sTap(); setK(kk); setRm(false); setSel(-1); announce(kk, c) }

  // ---- arrastrar (una ficha nueva desde la bandeja, o una ya puesta) ----
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current; if (!d) return
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 10) return
      if (!d.moved) { d.moved = true; ac(); if (d.kind === 'new') { setK(d.k); setRm(false) } else { setSel(-1); setMoving(d.i) } }
      free()?.setDrag({ k: d.k, c: d.c, cx: e.clientX, cy: e.clientY })
      const spot = spotFor(d.k, e.clientX, e.clientY, true, d.kind === 'move' ? d.i : -1)
      free()?.setPreview(spot ? { k: d.k, c: d.c, ...spot } : null)
    }
    const up = (e: PointerEvent) => {
      const d = drag.current; if (!d) return; drag.current = null
      free()?.setDrag(null); free()?.setPreview(null); setMoving(-1)
      if (!d.moved) {
        if (d.kind === 'new') selShape(d.k)
        else { const ns = sel === d.i ? -1 : d.i; setSel(ns); sTap(); if (ns >= 0) { const p = pieces[ns]; say(pieceName(p.k, p.c, !!FIXCOL[p.k])) } }
        return
      }
      const spot = spotFor(d.k, e.clientX, e.clientY, true, d.kind === 'move' ? d.i : -1)
      if (!spot) { blocked(); return }
      if (d.kind === 'new') { place(d.k, spot); say(pieceName(d.k, d.c, !!FIXCOL[d.k])) }
      else { const next = pieces.map((p, j) => j === d.i ? { ...p, ...spot } : p); setPieces(next); sSnap(); buzz(12) }
    }
    const cancel = () => { drag.current = null; free()?.setDrag(null); free()?.setPreview(null); setMoving(-1) }
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', cancel)
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel) }
  })
  const stageDown = (e: React.PointerEvent) => {
    ac(); if ((e.target as HTMLElement).closest('[data-arrows]')) return
    const { bx, by } = E.toBoard(L, e.clientX, e.clientY), hit = E.pieceAt(pieces, bx, by)
    if (rm) { if (hit >= 0) { setPieces(pieces.filter((_, j) => j !== hit)); sPop() } return }
    if (hit >= 0) { const p = pieces[hit]; drag.current = { kind: 'move', k: p.k, c: p.c, i: hit, x0: e.clientX, y0: e.clientY, moved: false }; return }
    if (sel >= 0) { setSel(-1); return }
    const spot = spotFor(k, e.clientX, e.clientY, false)
    if (!spot) { blocked(); return }
    place(k, spot)
  }
  const arrow = (mv: 'L' | 'R' | 'U' | 'D' | 'X' | 'OK') => {
    ac(); if (sel < 0 || !pieces[sel]) return
    if (mv === 'OK') { setSel(-1); sTap(); return }
    if (mv === 'X') { setPieces(pieces.filter((_, j) => j !== sel)); setSel(-1); sPop(); return }
    const to = E.arrowMove(pieces, sel, mv, D.cols, D.rows)
    if (!to) { free()?.shakePiece(sel); blocked(); return }
    setPieces(pieces.map((p, j) => j === sel ? { ...p, ...to } : p)); sTap(); buzz(8)
  }
  const undo = () => { ac(); setSel(-1); const h = hist.current.pop(); if (!h) return; setHistN(hist.current.length); setPieces(JSON.parse(h), false); sPop() }
  const title = papa ? (save.draft.id ? '👨‍🔧 Editando: ' + (save.custom.find(x => x.id === save.draft.id)?.name || '') : '👨‍🔧 Modelo nuevo') : '🎨 Modo libre'

  // tamaño de las fichas en la bandeja
  const tileW = 120
  return <div className="screen">
    <header className="bar flex-wrap">
      <BackButton onPress={() => useUI.getState().go('home')} /><span className="name">{title}</span><span className="flex-1" />
      <span className="pill">🧱 {pieces.length}</span>
      <MusicButton />
      <button className="rbtn" aria-label="Deshacer" disabled={!hist.current.length} onClick={undo}>↶</button>
      <button className={'rbtn' + (rm ? ' on' : '')} aria-label="Quitar una ficha" aria-pressed={rm} onClick={() => { ac(); setSel(-1); setRm(r => !r) }}>🧽</button>
      <button className="rbtn" aria-label="Borrar todo" disabled={!pieces.length} onClick={() => { ac(); setDlg('clear') }}>🗑️</button>
      {papa && <button className="wbtn" onClick={() => { ac(); if (!save.free.length) return; setPieces(structuredClone(save.free)); sSnap() }}>📥<span className="max-sm:hidden"> Traer modo libre</span></button>}
      {papa && <button className="wbtn gold" disabled={!pieces.length} onClick={() => { ac(); setDlg('save') }}>💾<span className="max-sm:hidden"> Guardar</span></button>}
    </header>
    <main className="flex min-h-0 flex-1 gap-3 px-3 pb-3 max-sm:flex-col-reverse">
      <aside className="flex min-h-0 w-[30%] min-w-[160px] max-w-[360px] flex-col gap-3 max-sm:h-[34%] max-sm:w-full max-sm:max-w-none">
        <div className="panel grid flex-[0_0_auto] grid-cols-5 gap-2 overflow-y-auto p-3 max-sm:grid-cols-8" style={{ maxHeight: '40%' }} role="group" aria-label="Colores">
          {colors.map(col => <button key={col} className={'sw' + (col === c ? ' sel' : '') + (/^[TUVY]$/.test(col) ? ' trans' : '')} style={{ background: COL[col][0] }}
            aria-label={cap(colName(col))} aria-pressed={col === c} onClick={() => { ac(); sTap(); setC(col); setRm(false); say(cap(colName(col))); word(cap(colName(col)), COL[col][0], stageRef.current) }} />)}
          {(papa || expanded) && <button className="sw flex items-center justify-center text-[22px]" style={{ background: 'conic-gradient(#d9281c,#fac80a,#00a33a,#0055bf,#8a4fc7,#d9281c)' }}
            aria-label="Mezclar colores" onClick={() => { ac(); sTap(); setDlg('mixer') }}>🎨</button>}
        </div>
        <div className="panel grid min-h-0 flex-1 auto-rows-[minmax(70px,1fr)] grid-cols-2 gap-2.5 overflow-y-auto p-2.5 max-sm:auto-cols-[110px] max-sm:grid-flow-col max-sm:grid-rows-1 max-sm:overflow-x-auto" role="group" aria-label="Fichas">
          {shapes.map(kk => {
            const T = CAT[kk], u = Math.min(28, tileW * 0.7 / Math.min(T.w, 4), 60 / (T.h * PL + 0.25), tileW * 0.85 / T.w)
            return <button key={kk} data-k={kk} className={'tile touch-none ' + (kk === k && !rm ? 'sel' : '')} aria-label={cap(enShape(kk))} aria-pressed={kk === k && !rm}
              onPointerDown={e => { drag.current = { kind: 'new', k: kk, c: pcCol(kk, c), i: -1, x0: e.clientX, y0: e.clientY, moved: false } }}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selShape(kk) } }}>
              <PieceView k={kk} c={pcCol(kk, c)} u={u} /></button>
          })}
        </div>
        {!papa && <button className="pbtn py-2.5 text-base" aria-expanded={expanded} onClick={() => {
          ac(); setExpanded(x => { if (x) { if (!E.QUICK_SHAPES.includes(k)) setK('b2'); if (!E.QUICK_COLORS.includes(c)) setC('r') } return !x })
        }}>{expanded ? '➖ Menos piezas y colores' : '➕ Más piezas y colores'}</button>}
      </aside>
      <section ref={stageRef} className={'stage touch-none' + (rm ? ' cursor-pointer' : '')} onPointerDown={stageDown} aria-label="Tablero libre">
        {feedback && <div role="status" className="absolute bottom-3 left-1/2 z-[21] -translate-x-1/2 rounded-full bg-white px-3 py-2 font-black shadow">{feedback}</div>}
        {!saveOk() && <div role="alert" className="absolute inset-x-2 top-2 z-[24] rounded-xl bg-[#ffe3e0] p-2 font-extrabold">⚠️ El aparato no pudo guardar la construcción.</div>}
        {sel >= 0 && pieces[sel] && <div data-arrows className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 gap-2 rounded-full bg-white/90 p-1.5 shadow-lg [&>button]:h-12 [&>button]:w-12 [&>button]:rounded-full [&>button]:bg-pale [&>button]:text-xl [&>button]:font-black">
          <button aria-label="Izquierda" onClick={() => arrow('L')}>◀</button><button aria-label="Arriba" onClick={() => arrow('U')}>▲</button>
          <button aria-label="Abajo" onClick={() => arrow('D')}>▼</button><button aria-label="Derecha" onClick={() => arrow('R')}>▶</button>
          <button aria-label="Quitar" className="!bg-[#ffe3e0]" onClick={() => arrow('X')}>🗑️</button><button aria-label="Listo" className="!bg-gold" onClick={() => arrow('OK')}>✓</button>
        </div>}
      </section>
    </main>
    {dlg === 'clear' && <Modal label="¿Borrar todo?" onClose={() => setDlg(null)}>
      <h3>🗑️ ¿Borrar todo?</h3><p className="text-xl font-extrabold">🧱 {pieces.length} {pieces.length === 1 ? 'ficha' : 'fichas'}</p>
      <p className="font-bold text-soft">Se puede recuperar con ↶</p>
      <div className="flex justify-center gap-3">
        <button className="pbtn" autoFocus onClick={() => setDlg(null)}>No</button>
        <button className="pbtn warn" onClick={() => { setDlg(null); setSel(-1); setRm(false); setPieces([]); sPop() }}>Sí, borrar</button>
      </div>
    </Modal>}
    {dlg === 'mixer' && <Mixer onClose={() => setDlg(null)} onPick={col => { setC(col); setRm(false); setDlg(null) }} />}
    {dlg === 'save' && <SaveModel pieces={pieces} onClose={() => setDlg(null)} />}
  </div>
}

function SaveModel({ pieces, onClose }: { pieces: SavedPiece[]; onClose: () => void }) {
  const save = getSave(), cur = save.custom.find(x => x.id === save.draft.id)
  const [name, setName] = useState(cur?.name || ''), [emo, setEmo] = useState(cur?.emo || '🚗')
  const n = pieces.length
  return <Modal label="Guardar modelo" onClose={onClose}>
    <h3>Guardar modelo</h3>
    <input autoFocus maxLength={24} value={name} placeholder="Nombre del modelo" aria-label="Nombre del modelo" onChange={e => setName(e.target.value)}
      className="rounded-2xl border-[3px] border-line px-3 py-2.5 text-xl font-extrabold" />
    <div className="grid grid-cols-6 gap-1.5">{E.E_EMOS.map(x => <button key={x} aria-pressed={x === emo} className={'h-12 rounded-xl text-[26px] ' + (x === emo ? 'bg-gold' : 'bg-[#f2f8fc]')} onClick={() => setEmo(x)}>{x}</button>)}</div>
    <div className="font-extrabold text-soft">🧱 {n} fichas · Nivel {lvlFor(n)}{n > BAG_FROM ? ' · 📦 en sobres' : ''}</div>
    <button className="pbtn gold" onClick={() => {
      mutate(s => {
        let m = s.custom.find(x => x.id === s.draft.id)
        if (!m) { m = { id: 'c' + Date.now(), name: '', emo, pieces: [] }; s.custom.push(m) }
        m.name = name.trim().slice(0, 24) || 'Modelo de papá'; m.emo = emo; m.pieces = structuredClone(pieces)
        delete s.prog[m.id]; s.draft = { id: m.id, pieces: structuredClone(m.pieces) }
      }, true)
      sFan(); onClose()
    }}>💾 Guardar</button>
    <button className="pbtn ghost" onClick={onClose}>Cancelar</button>
  </Modal>
}
