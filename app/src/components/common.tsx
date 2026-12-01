import { useEffect, useState } from 'react'
import { useSave, mutate } from '../store/save'
import { useUI } from '../store/ui'
import { ac, startMusic } from '../services/sound'

export function SoundButton() {
  const muted = useSave(s => s.save.muted)
  return <button className="rbtn" aria-label={muted ? 'Activar sonido' : 'Quitar sonido'} aria-pressed={!muted}
    onPointerDown={() => { mutate(s => { s.muted = !s.muted }); ac() }}>{muted ? '🔇' : '🔊'}</button>
}
export function MusicButton() {
  const music = useSave(s => s.save.music)
  return <button className={'rbtn' + (music ? '' : ' off')} aria-label="Música" aria-pressed={music}
    onPointerDown={e => { e.stopPropagation(); ac(); startMusic(); mutate(s => { s.music = !s.music }) }}>🎵</button>
}
export function BackButton({ onPress, label = 'Inicio', icon = '⬅️' }: { onPress: () => void; label?: string; icon?: string }) {
  return <button className="rbtn" aria-label={label} onClick={() => { ac(); onPress() }}>{icon}</button>
}
export function Toast() {
  const t = useUI(s => s.toast)
  const [shown, setShown] = useState<typeof t>(null)
  useEffect(() => { if (!t) return; setShown(t); const id = setTimeout(() => setShown(null), 2700); return () => clearTimeout(id) }, [t])
  return shown ? <div key={shown.id} className="toast" role="status">{shown.text}</div> : null
}
/** ventana modal simple: cierra con Escape o tocando afuera (si se permite) */
export function Modal({ children, onClose, label, className = 'box' }: { children: React.ReactNode; onClose?: () => void; label: string; className?: string }) {
  useEffect(() => {
    if (!onClose) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [onClose])
  return <div className="ov" role="dialog" aria-modal="true" aria-label={label} onPointerDown={e => { if (e.target === e.currentTarget) onClose?.() }}>
    <div className={className}>{children}</div>
  </div>
}
