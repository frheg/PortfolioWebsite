// Render quality picker (pause menu). Live-applied, remembered per device.
import { useSyncExternalStore } from 'react'
import { QUALITY_LEVELS, getQualityLevel, setQualityLevel, subscribeQuality } from '../three/qualityRuntime'
import ExploreSegmented from './ExploreSegmented'

export default function ExploreQualityControl() {
  const level = useSyncExternalStore(subscribeQuality, getQualityLevel, getQualityLevel)
  return (
    <ExploreSegmented label="Grafikk" ariaLabel="Grafikkvalitet" options={QUALITY_LEVELS} value={level} onChange={setQualityLevel} />
  )
}
