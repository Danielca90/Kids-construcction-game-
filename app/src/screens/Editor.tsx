import { useUI } from '../store/ui'
import { BackButton } from '../components/common'
export default function Editor() {
  return <div className="screen"><header className="bar"><BackButton onPress={() => useUI.getState().go('home')} /><span className="name">Editor</span></header></div>
}
