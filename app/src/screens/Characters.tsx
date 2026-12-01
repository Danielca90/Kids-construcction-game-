import { useUI } from '../store/ui'
import { BackButton } from '../components/common'
export default function Characters() {
  return <div className="screen"><header className="bar"><BackButton onPress={() => useUI.getState().go('home')} /><span className="name">Characters</span></header></div>
}
