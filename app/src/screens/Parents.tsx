// ================== PANEL DE PAPÁS ==================
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSave, mutate, getSave, sanitize } from '../store/save'
import { useUI } from '../store/ui'
import { Modal } from '../components/common'
import { checkEntry, lockedFor, newChallenge, setCode, MAX_FAILS } from '../services/parentGate'
import { levelsForAge } from './Welcome'
import { sFan, sTap } from '../services/sound'
import { buzz } from '../services/haptics'
import { say } from '../services/voice'
import { nope } from '../components/effects'

export default function Parents() {
  const [inside, setInside] = useState(false)
  const close = () => useUI.getState().set({ parents: false })
  return <Modal label="Solo papás" onClose={close} className="box w-[min(440px,94vw)]">
    <h3>Solo papás</h3>
    {inside ? <Panel /> : <Gate onOk={() => setInside(true)} />}
    <button className="pbtn ghost" onClick={close}>Cerrar</button>
  </Modal>
}

function Gate({ onOk }: { onOk: () => void }) {
  const hasCode = useSave(s => !!s.save.parent.codeHash)
  const challenge = useMemo(newChallenge, [])
  const [pin, setPin] = useState(''), [wait, setWait] = useState(lockedFor())
  const dots = useRef<HTMLDivElement>(null)
  const len = hasCode ? 4 : challenge.answer.length
  useEffect(() => { if (!wait) return; const t = setInterval(() => setWait(lockedFor()), 500); return () => clearInterval(t) }, [wait])
  const press = async (k: string) => {
    if (lockedFor()) return
    const next = k === '⌫' ? pin.slice(0, -1) : pin.length < len ? pin + k : pin
    setPin(next)
    if (next.length === len) {
      if (await checkEntry(next, challenge)) { sTap(); onOk(); return }
      nope(dots.current); buzz(40); setTimeout(() => setPin(''), 450); setWait(lockedFor())
    }
  }
  const fails = useSave(s => s.save.parent.fails)
  return <div className="flex flex-col gap-2">
    <p className="text-lg font-extrabold">{hasCode ? 'Escribe la clave de papás' : `¿Cuánto es ${challenge.a} × ${challenge.b}?`}</p>
    <div ref={dots} className="flex h-6 justify-center gap-3" aria-label={`${pin.length} de ${len}`}>
      {Array.from({ length: len }, (_, i) => <i key={i} className={'block h-[18px] w-[18px] rounded-full border-[3px] ' + (i < pin.length ? 'border-ink bg-ink' : 'border-line')} />)}
    </div>
    {wait > 0 ? <p className="rounded-2xl bg-[#ffe3e0] p-3 font-extrabold">🔒 Demasiados intentos. Espera {Math.ceil(wait / 1000)} s.</p>
      : fails % MAX_FAILS > 0 && <p className="text-sm font-bold text-soft">Quedan {MAX_FAILS - fails % MAX_FAILS} intentos antes de esperar.</p>}
    <div className="mt-1.5 grid grid-cols-3 gap-2.5">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => k
        ? <button key={i} disabled={wait > 0} className="h-[58px] rounded-2xl bg-pale text-[26px] font-extrabold shadow-[0_3px_0_#9ccde6]" aria-label={k === '⌫' ? 'Borrar' : k} onClick={() => press(k)}>{k}</button>
        : <span key={i} />)}
    </div>
    {hasCode && <Forgot />}
  </div>
}

/** olvidó la clave: se puede quitar respondiendo una pregunta más difícil (dos multiplicaciones) */
function Forgot() {
  const [open, setOpen] = useState(false), [ans, setAns] = useState('')
  const q = useMemo(() => { const a = newChallenge(), b = newChallenge(); return { txt: `${a.a} × ${a.b} + ${b.a} × ${b.b}`, ans: String(+a.answer + +b.answer) } }, [])
  if (!open) return <button className="pbtn ghost" onClick={() => setOpen(true)}>¿Olvidaste la clave?</button>
  return <div className="flex flex-col gap-2 rounded-2xl bg-pale p-3 font-bold">
    <span>Para quitar la clave, responde: ¿cuánto es {q.txt}?</span>
    <input inputMode="numeric" value={ans} onChange={e => setAns(e.target.value.replace(/\D/g, ''))} aria-label="Respuesta"
      className="mx-auto w-32 rounded-xl border-[3px] border-line p-2 text-center text-2xl font-black" />
    <button className="pbtn gold" disabled={!ans} onClick={async () => { if (ans === q.ans && !lockedFor()) { await setCode(null); sFan(); setOpen(false) } else setAns('') }}>Quitar la clave</button>
  </div>
}

function Panel() {
  const save = useSave(s => s.save), ui = useUI()
  const [msg, setMsg] = useState(''), [sureReset, setSureReset] = useState(false), [sureDel, setSureDel] = useState<string | null>(null)
  const [code, setCodeTxt] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const openEditor = (id: string | null) => {
    mutate(s => { if (id) { const c = s.custom.find(x => x.id === id)!; s.draft = { id: c.id, pieces: structuredClone(c.pieces) } } else s.draft = { id: null, pieces: [] } })
    ui.set({ parents: false, screen: 'editor', editorMode: 'papa' })
  }
  const backup = async () => {
    const txt = JSON.stringify({ app: 'fichitas', fecha: new Date().toISOString(), save: getSave() })
    const name = 'fichitas-copia-' + new Date().toISOString().slice(0, 10) + '.json'
    try {
      const f = new File([txt], name, { type: 'application/json' })
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: 'Copia de Fichitas' }); setMsg('✅ Copia lista'); return }
    } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name; a.click(); setMsg('✅ Copia descargada') }
    catch { setMsg('No se pudo guardar la copia aquí') }
  }
  const restore = async (f: File | undefined) => {
    if (!f) return
    try {
      if (f.size > 5_000_000) throw 0
      const d = JSON.parse(await f.text()); if (d?.app !== 'fichitas' || !d.save) throw 0
      const ns = sanitize(d.save); ns.onboarded = true; ns.parent = { ...ns.parent, codeHash: getSave().parent.codeHash, salt: getSave().parent.salt, fails: 0, lockUntil: 0 }
      useSave.getState().replace(ns); sFan(); setMsg('✅ Progreso recuperado (' + String(d.fecha || '').slice(0, 10) + ')')
    } catch { setMsg('⚠️ Ese archivo no es una copia de Fichitas') }
    if (file.current) file.current.value = ''
  }
  const toggle = (label: string, on: boolean, fn: () => void) => <button className="pbtn text-left" aria-pressed={on} onClick={fn}>{label} — {on ? 'sí' : 'no'}</button>
  return <div className="flex flex-col gap-2.5">
    <button className="pbtn gold" onClick={() => openEditor(null)}>👨‍🔧 Construir un modelo</button>
    {save.custom.map(c => <div key={c.id} className="flex items-center gap-2 rounded-2xl bg-[#f2f8fc] px-2.5 py-2 text-left font-extrabold">
      <span className="flex-1">{c.emo} {c.name} · 🧱 {c.pieces.length}</span>
      <button className="h-9 w-10 rounded-xl bg-white shadow-[0_2px_0_#cfe3ef]" aria-label={`Editar ${c.name}`} onClick={() => openEditor(c.id)}>✏️</button>
      <button className="h-9 w-10 rounded-xl bg-white shadow-[0_2px_0_#cfe3ef]" aria-label={`Borrar ${c.name}`} onClick={() => {
        if (sureDel !== c.id) { setSureDel(c.id); return }
        mutate(s => { s.custom = s.custom.filter(x => x.id !== c.id); delete s.prog[c.id]; delete s.stars[c.id]; if (s.draft.id === c.id) s.draft = { id: null, pieces: [] } }, true); setSureDel(null)
      }}>{sureDel === c.id ? '❓' : '🗑️'}</button>
    </div>)}
    <label className="pbtn flex items-center justify-between gap-2 text-left">Edad
      <select className="rounded-xl bg-white p-1 text-lg font-black" value={save.parent.age ?? ''} onChange={e => {
        const age = e.target.value ? +e.target.value : null
        mutate(s => { s.parent.age = age; const n = levelsForAge(age); for (let l = 1; l <= n; l++) if (!s.lvlOwned.includes(l)) s.lvlOwned.push(l) }, true)
      }}><option value="">—</option>{[2, 3, 4, 5, 6, 7, 8, 9, 10].map(a => <option key={a} value={a}>{a === 10 ? '10+' : a} años</option>)}</select></label>
    <label className="pbtn flex items-center justify-between gap-2 text-left">Le gusta más
      <select className="rounded-xl bg-white p-1 text-lg font-black" value={save.parent.pref ?? ''} onChange={e => mutate(s => { s.parent.pref = (e.target.value || null) as 'armar' | 'crear' | null })}>
        <option value="">—</option><option value="armar">🐻 Armar</option><option value="crear">🦊 Crear</option></select></label>
    <div className="pbtn flex flex-col gap-2 text-left">
      <span>🔑 Clave de papás: {save.parent.codeHash ? 'puesta' : 'no (se pide multiplicar)'}</span>
      <div className="flex gap-2">
        <input inputMode="numeric" maxLength={4} value={code} placeholder="Nueva clave" aria-label="Nueva clave de 4 números"
          onChange={e => setCodeTxt(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-32 rounded-xl border-2 border-line bg-white p-1.5 text-center text-lg font-black" />
        <button className="wbtn gold" disabled={code.length !== 4} onClick={async () => { await setCode(code); setCodeTxt(''); setMsg('✅ Clave guardada') }}>Guardar</button>
        {save.parent.codeHash && <button className="wbtn" onClick={async () => { await setCode(null); setMsg('Clave quitada') }}>Quitar</button>}
      </div>
    </div>
    {toggle('🇺🇸 Inglés (palabras y voz)', !save.noEnglish, () => { mutate(s => { s.noEnglish = !s.noEnglish }); if (getSave().noEnglish === false) say("Hello! Let's build!") })}
    {toggle('📳 Vibración', !save.noHaptic, () => { mutate(s => { s.noHaptic = !s.noHaptic }); buzz(20) })}
    {toggle('🔓 Todos los niveles abiertos', save.unlockAll, () => { mutate(s => { s.unlockAll = !s.unlockAll }); sFan() })}
    <button className="pbtn" onClick={backup}>💾 Guardar copia de seguridad</button>
    <label className="pbtn cursor-pointer">📂 Recuperar copia<input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={e => restore(e.target.files?.[0])} /></label>
    <div className="min-h-5 font-extrabold text-[#2d8a2c]" role="status">{msg}</div>
    <button className="pbtn warn" onClick={() => {
      if (!sureReset) { setSureReset(true); return }
      mutate(s => { s.stars = {}; s.prog = {}; s.best = {}; s.last = null; s.coins = 0; s.lvlOwned = [1]; const n = levelsForAge(s.parent.age); for (let l = 2; l <= n; l++) s.lvlOwned.push(l) }, true)
      setSureReset(false); setMsg('✅ Avance borrado')
    }}>{sureReset ? '¿Seguro? Toca otra vez para borrar' : '🗑️ Borrar avance y estrellas'}</button>
    <p className="text-xs font-bold text-soft">Fichitas no tiene anuncios, ni compras, ni recoge datos. Todo se guarda solo en este aparato.</p>
  </div>
}
