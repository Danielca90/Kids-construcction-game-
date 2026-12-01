// efectos sobre la página (palabra en inglés, confeti, puntos que suben); se borran solos
import { getSave } from '../store/save'

export function word(text: string, color: string, host: HTMLElement | null) {
  if (!host || getSave().noEnglish) return
  host.querySelectorAll('.word').forEach(w => w.remove())
  const d = document.createElement('div'); d.className = 'word'; d.textContent = text; d.style.color = color || '#fff'
  host.appendChild(d); setTimeout(() => d.remove(), 1800)
}
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const cols = ['#e63b2e', '#ffc92a', '#7fd3f7', '#ff8a1f', '#4cb54a', '#b06cf0']
  for (let i = 0; i < 50; i++) {
    const d = document.createElement('div'); d.className = 'conf'
    d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[i % cols.length]
    d.style.animationDuration = (1.8 + Math.random() * 1.6) + 's'; d.style.animationDelay = Math.random() * 0.6 + 's'
    document.body.appendChild(d); setTimeout(() => d.remove(), 4200)
  }
}
export function ptsPop(txt: string, x: number, y: number, bad = false) {
  const d = document.createElement('div'); d.className = 'pts' + (bad ? ' bad' : ''); d.textContent = txt
  d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1050)
}
/** animación corta "no" en un elemento */
export function nope(el: Element | null, cls = 'nope') { if (!el) return; el.classList.remove(cls); void (el as HTMLElement).offsetWidth; el.classList.add(cls) }
