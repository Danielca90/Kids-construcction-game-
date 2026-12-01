import { getSave, mutate } from '../store/save'
import { LEVEL_COST } from '../data/figures'
import { canBuy } from '../game/guided'
import { Modal } from './common'
import { confetti } from './effects'
import { sCoin, sFan } from '../services/sound'
import { say } from '../services/voice'

/** abrir un nivel con monedas */
export function BuyDialog({ n, onClose, onBought }: { n: number; onClose: () => void; onBought?: () => void }) {
  const buy = () => {
    if (!canBuy(getSave(), n)) return
    mutate(s => { s.coins -= LEVEL_COST[n]; s.lvlOwned.push(n) }, true)
    sFan(); sCoin(); say('Level ' + n + ' unlocked!'); confetti(); onClose(); onBought?.()
  }
  return <Modal label={`Abrir nivel ${n}`} onClose={onClose}>
    <div className="text-[64px] leading-none">🔓</div>
    <h3>Abrir nivel {n}</h3>
    <div className="text-2xl font-black">🪙 {LEVEL_COST[n]}</div>
    <div className="flex items-center justify-center gap-5">
      <button className="h-[72px] w-[72px] rounded-full bg-pale text-3xl shadow-[0_5px_0_#9ccde6]" aria-label="No" onClick={onClose}>✕</button>
      <button className="h-24 w-24 rounded-full bg-gold text-[40px] shadow-[0_6px_0_#d4a900]" aria-label="Sí, abrir" onClick={buy}>✓</button>
    </div>
  </Modal>
}
