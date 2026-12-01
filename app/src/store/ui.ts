// navegación y avisos de la interfaz (no se guardan en el disco)
import { create } from 'zustand'
import type { Group } from '../game/guided'

export type Screen = 'welcome' | 'home' | 'menu' | 'game' | 'editor' | 'chars' | 'trace' | 'world'
interface UI {
  screen: Screen
  group: Group                     // grupo del menú de modelos
  figId: string | null             // modelo que se está armando
  transfer: boolean                // modelo abierto desde "otra vez sin ayuda"
  editorMode: 'free' | 'papa'
  parents: boolean                 // panel de papás abierto
  toast: { text: string; id: number } | null
  go: (s: Screen) => void
  set: (p: Partial<UI>) => void
  showToast: (text: string) => void
}
export const useUI = create<UI>((set) => ({
  screen: 'home', group: 1, figId: null, transfer: false, editorMode: 'free', parents: false, toast: null,
  go: screen => set({ screen }),
  set: p => set(p),
  showToast: text => set({ toast: { text, id: Date.now() } }),
}))
export const toast = (t: string) => useUI.getState().showToast(t)
