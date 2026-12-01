import { useEffect } from 'react'
import { useUI } from './store/ui'
import { useSave } from './store/save'
import { setVisible } from './game/engine'
import { Toast } from './components/common'
import Welcome from './screens/Welcome'
import Home from './screens/Home'
import Menu from './screens/Menu'
import Game from './screens/Game'
import Editor from './screens/Editor'
import Characters from './screens/Characters'
import Trace from './screens/Trace'
import World from './screens/World'
import Parents from './screens/Parents'

export default function App() {
  const screen = useUI(s => s.screen), parents = useUI(s => s.parents)
  const onboarded = useSave(s => s.save.onboarded)
  const shown = onboarded ? screen : 'welcome'
  // las pantallas sin Phaser apagan el lienzo (cada pantalla con Phaser lo prende al abrir)
  useEffect(() => { if (!['game', 'editor', 'world'].includes(shown)) setVisible(null) }, [shown])
  return <>
    {shown === 'welcome' && <Welcome />}
    {shown === 'home' && <Home />}
    {shown === 'menu' && <Menu />}
    {shown === 'game' && <Game />}
    {shown === 'editor' && <Editor />}
    {shown === 'chars' && <Characters />}
    {shown === 'trace' && <Trace />}
    {shown === 'world' && <World />}
    {parents && <Parents />}
    <Toast />
  </>
}
