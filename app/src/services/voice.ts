// ================== VOZ EN INGLÉS ==================
// App nativa: plugin de texto a voz (el WebView de Android no trae voces). Navegador: speechSynthesis.
// Funciona sin internet con las voces que trae el aparato.
import { Capacitor } from '@capacitor/core'
import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { getSave } from '../store/save'

const native = Capacitor.isNativePlatform()
let enVoice: SpeechSynthesisVoice | null = null
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices()
    enVoice = vs.find(v => /en[-_]US/i.test(v.lang) && /Samantha|Ava|Allison|Google US English|Karen/i.test(v.name))
      || vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null
  } catch { /* sin voz */ }
}
if (!native) try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice } catch { /* sin voz */ }

let queue: Promise<unknown> = Promise.resolve()
export function say(text: string, enqueue = false) {
  const s = getSave(); if (s.muted || s.noEnglish) return
  if (native) {
    const speak = () => TextToSpeech.speak({ text, lang: 'en-US', rate: 0.85, pitch: 1.15, volume: 1, category: 'ambient' }).catch(() => {})
    if (enqueue) queue = queue.then(speak)
    else { void TextToSpeech.stop().catch(() => {}); queue = speak() }
    return
  }
  try {
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; if (enVoice) u.voice = enVoice; u.rate = 0.85; u.pitch = 1.15
    if (!enqueue) speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch { /* sin voz */ }
}
// iPad/iPhone solo dejan hablar si la primera voz sale de un toque: al primer toque se "despierta" en silencio
let ready = false
export function wakeVoice() {
  if (ready || native) return; ready = true
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'en-US'; speechSynthesis.speak(u); pickVoice() } catch { /* sin voz */ }
}
