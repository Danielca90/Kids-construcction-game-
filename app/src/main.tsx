import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import './styles.css'
import App from './App'
import { loadSave, flushSave } from './store/save'
import { bootEngine } from './game/engine'
import { ac, startMusic } from './services/sound'
import { wakeVoice } from './services/voice'

// el audio y la voz solo arrancan después del primer toque (iOS)
document.addEventListener('pointerdown', () => { ac(); startMusic(); wakeVoice() }, { capture: true, passive: true })
// guardar ya al ir a segundo plano
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave() })
if (Capacitor.isNativePlatform()) {
  void CapApp.addListener('pause', flushSave)
  void import('@capacitor/status-bar').then(({ StatusBar }) => StatusBar.hide().catch(() => {}))
  void import('@capacitor/splash-screen').then(({ SplashScreen }) => SplashScreen.hide().catch(() => {}))
}

void loadSave().then(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
  void bootEngine()
})
