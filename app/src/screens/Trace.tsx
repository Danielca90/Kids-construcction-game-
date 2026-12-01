import { useUI } from '../store/ui'
import { BackButton } from '../components/common'
export default function Trace() {
  return <div className="screen"><header className="bar"><BackButton onPress={() => useUI.getState().go('home')} /><span className="name">Trace</span></header></div>
}
