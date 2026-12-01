// bienvenida para papás (solo la primera vez): edad del niño, qué le gusta y clave opcional
import { useState } from 'react'
import { mutate } from '../store/save'
import { setCode } from '../services/parentGate'
import { MAX_LEVEL } from '../data/figures'
import { sFan, sTap } from '../services/sound'

/** niveles que se abren solos según la edad (los demás se compran con monedas) */
export const levelsForAge = (age: number | null) => age === null ? 1 : Math.max(1, Math.min(MAX_LEVEL, age - 2))

export default function Welcome() {
  const [step, setStep] = useState(0)
  const [age, setAge] = useState<number | null>(null)
  const [pref, setPref] = useState<'armar' | 'crear' | null>(null)
  const [code, setCodeTxt] = useState('')
  const finish = async (withCode: boolean) => {
    if (withCode && /^\d{4}$/.test(code)) await setCode(code)
    mutate(s => {
      s.parent.age = age; s.parent.pref = pref; s.onboarded = true
      const n = levelsForAge(age); for (let l = 1; l <= n; l++) if (!s.lvlOwned.includes(l)) s.lvlOwned.push(l)
    }, true)
    sFan()
  }
  return <div className="screen items-center justify-center overflow-y-auto">
    <div className="box w-[min(520px,94vw)]" role="dialog" aria-label="Bienvenida para papás">
      <div className="text-6xl">🧱</div>
      <h1 className="text-3xl font-black">¡Hola! Esto es Fichitas</h1>
      <p className="font-bold text-soft">Unas preguntas para los papás antes de jugar.</p>
      {step === 0 && <>
        <h3>¿Cuántos años tiene el niño?</h3>
        <div className="grid grid-cols-5 gap-2">
          {[2, 3, 4, 5, 6, 7, 8, 9, 10].map(a => <button key={a} className={'pbtn ' + (age === a ? 'gold' : '')} aria-pressed={age === a}
            onClick={() => { sTap(); setAge(a) }}>{a === 10 ? '10+' : a}</button>)}
        </div>
        <button className="pbtn gold" disabled={age === null} onClick={() => setStep(1)}>Siguiente ▶</button>
      </>}
      {step === 1 && <>
        <h3>¿Qué le gusta más?</h3>
        <div className="grid grid-cols-2 gap-3">
          <button className={'pbtn text-xl ' + (pref === 'armar' ? 'gold' : '')} aria-pressed={pref === 'armar'} onClick={() => { sTap(); setPref('armar') }}>🐻<br />Armar modelos</button>
          <button className={'pbtn text-xl ' + (pref === 'crear' ? 'gold' : '')} aria-pressed={pref === 'crear'} onClick={() => { sTap(); setPref('crear') }}>🦊<br />Crear libre</button>
        </div>
        <button className="pbtn gold" disabled={!pref} onClick={() => setStep(2)}>Siguiente ▶</button>
      </>}
      {step === 2 && <>
        <h3>Clave de papás (opcional)</h3>
        <p className="text-sm font-bold text-soft">Protege el panel de papás. Si no pones una, se pide resolver una multiplicación.</p>
        <input inputMode="numeric" pattern="\d*" maxLength={4} value={code} aria-label="Clave de 4 números"
          onChange={e => setCodeTxt(e.target.value.replace(/\D/g, '').slice(0, 4))}
          className="mx-auto w-40 rounded-2xl border-[3px] border-line p-3 text-center text-3xl font-black tracking-[.4em]" placeholder="····" />
        <button className="pbtn gold" disabled={code.length > 0 && code.length < 4} onClick={() => finish(true)}>{code.length === 4 ? '✓ Guardar y jugar' : '▶ Jugar sin clave'}</button>
      </>}
      <p className="text-xs font-bold text-soft">Fichitas no tiene anuncios, no pide datos y funciona sin internet.</p>
    </div>
  </div>
}
