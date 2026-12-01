import type { Figure } from '../data/figures'
import { mutate } from '../store/save'
import { useUI } from '../store/ui'
import { groupOf } from '../game/guided'

/** abre un modelo para armarlo (sigue donde iba si hay avance guardado) */
export function openFigure(F: Figure, transfer = false) {
  mutate(s => { s.last = F.id })
  useUI.getState().set({ screen: 'game', figId: F.id, transfer, group: groupOf(F) })
}
