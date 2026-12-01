// ================== VIBRACIÓN ==================
// App nativa: Capacitor Haptics (iPhone y Android; el iPad no tiene motor de vibración).
// Navegador: navigator.vibrate (Android) o el truco del interruptor de iOS 18+.
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { getSave } from '../store/save'

let hapLabel: HTMLLabelElement | null = null
export function buzz(ms: number | number[] = 15) {
  if (getSave().noHaptic) return
  if (Capacitor.isNativePlatform()) {
    const total = Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms
    void Haptics.impact({ style: total > 40 ? ImpactStyle.Heavy : total > 14 ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {})
    return
  }
  try { if (navigator.vibrate) { navigator.vibrate(ms); return } } catch { /* nada */ }
  try {
    if (!hapLabel) {
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.id = 'hap'
      hapLabel = document.createElement('label'); hapLabel.htmlFor = 'hap'
      const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none'
      box.append(i, hapLabel); document.body.appendChild(box)
    }
    hapLabel.click()
  } catch { /* nada */ }
}
