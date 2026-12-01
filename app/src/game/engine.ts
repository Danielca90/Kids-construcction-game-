// =====================================================================
//  ANFITRIÓN DE PHASER: un solo juego para toda la app, en un lienzo transparente que cubre la pantalla.
//  El lienzo nunca recibe toques (pointer-events:none): React los recibe y llama a la escena activa.
//  Lienzo 2D y no WebGL: con fichas casi quietas pesa menos, no se queda sin memoria de video en iPads
//  viejos y no atrasa los relojes del juego (con WebGL a 3x el candado de 1,5 s se atrasaba 0,3 s).
// =====================================================================
import Phaser from 'phaser'
import { BuildScene } from './scenes/BuildScene'
import { FreeScene } from './scenes/FreeScene'
import { WorldScene } from './scenes/WorldScene'

export type SceneKey = 'build' | 'free' | 'world'
let game: Phaser.Game | null = null
let readyResolve: () => void
const ready = new Promise<void>(r => { readyResolve = r })
export const dpr = () => Math.min(window.devicePixelRatio || 1, 3)
let speed = 1

export function bootEngine() {
  if (game) return ready
  const d = dpr()
  game = new Phaser.Game({
    type: Phaser.CANVAS, parent: document.body, width: Math.round(innerWidth * d), height: Math.round(innerHeight * d),
    transparent: true, banner: false, autoFocus: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / d }, render: { antialias: true },
    scene: [BuildScene, FreeScene, WorldScene],
    callbacks: {
      postBoot: g => {
        const c = g.canvas; c.id = 'motor'; c.setAttribute('aria-hidden', 'true'); fit()
        for (const s of g.scene.getScenes(true)) g.scene.sleep(s.scene.key)
        setVisible(null); readyResolve()
      },
    },
  })
  window.addEventListener('resize', fit)
  return ready
}
function fit() {
  if (!game || !game.canvas) return
  const d = dpr(), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d)
  if (game.scale.width !== w || game.scale.height !== h) game.scale.resize(w, h)
  Object.assign(game.canvas.style, { width: innerWidth + 'px', height: innerHeight + 'px' })
  for (const s of game.scene.getScenes(false)) s.cameras.main.setSize(w, h)
}
let active: SceneKey | null = null
/** muestra una escena (o ninguna) y duerme las demás para no gastar batería */
export function setVisible(key: SceneKey | null) {
  active = key
  if (!game || !game.canvas) return
  for (const s of game.scene.getScenes(false)) {
    const k = s.scene.key as SceneKey
    // run = arranca la escena si nunca arrancó, o la despierta si estaba dormida
    if (k === key) { if (!s.scene.isActive()) game.scene.run(k) } else if (s.scene.isActive()) game.scene.sleep(k)
  }
  game.canvas.style.display = key ? '' : 'none'
  if (key) game.loop.wake(); else game.loop.sleep()
}
export const activeScene = () => active
export function scene<T extends Phaser.Scene>(key: SceneKey): T | null {
  return game ? game.scene.getScene(key) as T : null
}
export const engineReady = () => ready
/** acelera los relojes de Phaser (pruebas automáticas) */
export function setSpeed(x: number) {
  speed = x || 1
  if (game) for (const s of game.scene.getScenes(false)) { s.tweens.timeScale = speed; s.time.timeScale = speed }
}
export const getSpeed = () => speed
// para las pruebas automáticas
;(window as unknown as { __engine: unknown }).__engine = { setSpeed, scene, activeScene }
