// Info level picker (pause menu), same as C: what's drawn on top of the scene.
import { useSyncExternalStore } from 'react'
import { INFO_LEVELS, getInfoLevel, setInfoLevel, subscribeInfoLevel } from '../three/infoLevel'
import ExploreSegmented from './ExploreSegmented'

export default function ExploreInfoControl() {
  const level = useSyncExternalStore(subscribeInfoLevel, getInfoLevel, getInfoLevel)
  return (
    <ExploreSegmented label="Visning" hint="· C" ariaLabel="Informasjon på skjermen" options={INFO_LEVELS} value={level} onChange={setInfoLevel} />
  )
}
