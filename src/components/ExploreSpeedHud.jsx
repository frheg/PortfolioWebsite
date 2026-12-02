// Tiny always-on HUD for Explore mode: shows the camera's real-world-scaled
// flight speed. Reuses the per-frame speed useScrollCamera already publishes
// (see cameraRuntime.js) — no new tracking needed, just a unit conversion.
// Direct DOM text mutation each frame (no React state) to avoid a 60fps
// re-render, matching the pattern already used by PlanetLabels/FlythroughCards.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { getCameraSpeed } from '../three/cameraRuntime'
import { spaceConfig } from '../three/spaceConfig'
import { isExplorePaused, subscribeExplorePause } from '../three/exploreState'
import { getSpeedScale, getThrottle, stepThrottle, subscribeExploreInput } from '../three/exploreControls'

const fmtPct = (v) => `${(v * 100).toLocaleString('nb-NO', { maximumFractionDigits: v < 0.1 ? 1 : 0 })} %`

const EARTH_RADIUS_KM = 6371
const earthDef = spaceConfig.solarSystem.bodies.find((body) => body.key === 'earth')
// Same anchoring idea as ephemeris.js's AU scale: derive a real-world scale
// from the one body whose real size we know, rather than inventing a number.
const KM_PER_SCENE_UNIT = EARTH_RADIUS_KM / earthDef.radius
const LIGHT_SPEED_KM_PER_H = 299792.458 * 3600

export default function ExploreSpeedHud() {
  const textRef = useRef(null)
  const paused = useSyncExternalStore(subscribeExplorePause, isExplorePaused, isExplorePaused)
  // Throttle × precision (Shift): shown when below 100 %.
  const scale = useSyncExternalStore(subscribeExploreInput, getSpeedScale, getSpeedScale)
  const throttle = useSyncExternalStore(subscribeExploreInput, getThrottle, getThrottle)

  useEffect(() => {
    let frameId

    const tick = () => {
      const kmPerHour = getCameraSpeed() * KM_PER_SCENE_UNIT * 3600
      const el = textRef.current
      if (el) {
        el.textContent =
          kmPerHour >= LIGHT_SPEED_KM_PER_H
            ? `${(kmPerHour / LIGHT_SPEED_KM_PER_H).toFixed(2)}c`
            : `${Math.round(kmPerHour).toLocaleString('nb-NO')} km/t`
      }
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [])

  if (paused) return null

  return (
    <div className="pointer-events-none fixed left-4 top-[3.1rem] z-40 flex justify-start md:inset-x-0 md:left-0 md:top-5 md:justify-center phone:inset-x-auto phone:left-4 phone:top-[3.1rem] phone:justify-start">
      <div className="flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/70 px-3 py-1 text-[0.66rem] md:px-4 md:py-1.5 md:text-[0.76rem] phone:px-1 phone:py-0.5 phone:text-[0.66rem] font-semibold uppercase tracking-[0.08em] text-cyan-100 shadow-[0_10px_30px_rgba(17,17,27,0.5)] backdrop-blur-xl">
        {/* Touch: throttle buttons (keyboard: [ ] / − +, mouse wheel; Shift = precision). */}
        <button
          type="button"
          data-explore-control
          aria-label="Lavere fartsgrense"
          onClick={() => stepThrottle(-1)}
          className="pointer-events-auto hidden h-6 w-6 items-center justify-center rounded-full text-sm active:bg-white/10 phone:inline-flex"
        >
          −
        </button>
        <span ref={textRef}>0 km/t</span>
        {scale < 1 ? (
          <span className="text-amber-200/80" title="Fartsgrense (gass)">
            · {fmtPct(scale)}
            {scale < throttle ? ' ⇧' : ''}
          </span>
        ) : null}
        <button
          type="button"
          data-explore-control
          aria-label="Høyere fartsgrense"
          onClick={() => stepThrottle(1)}
          className="pointer-events-auto hidden h-6 w-6 items-center justify-center rounded-full text-sm active:bg-white/10 phone:inline-flex"
        >
          +
        </button>
      </div>
    </div>
  )
}
