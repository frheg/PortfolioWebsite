// Hides its HUD children in the clean view (info level 3). visibility (inherited through display: contents), not
// display: none → children keep their size (canvas instruments) and rAF loops; hidden elements take no clicks.
import { useSyncExternalStore } from 'react'
import { getInfoLevel, subscribeInfoLevel } from '../three/infoLevel'

export default function ExploreInfoGate({ children }) {
  const level = useSyncExternalStore(subscribeInfoLevel, getInfoLevel, getInfoLevel)
  return <div style={{ display: 'contents', visibility: level === 3 ? 'hidden' : 'visible' }}>{children}</div>
}
