import { useSyncExternalStore } from 'react'
import { isExplorePaused, subscribeExplorePause } from '../three/exploreState'

export default function ExploreHelpHint() {
  const paused = useSyncExternalStore(subscribeExplorePause, isExplorePaused, isExplorePaused)

  // Only show the hint while paused — hide it during active exploration
  if (!paused) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-40 hidden px-4 sm:top-5 md:block phone:hidden">
      <div className="mx-auto flex max-w-6xl justify-start">
        <div className="max-w-[19rem] rounded-2xl border border-white/10 bg-slate-950/78 px-3.5 py-3 text-[0.68rem] uppercase tracking-[0.14em] text-cyan-100/82 shadow-[0_16px_44px_rgba(17,17,27,0.5)] backdrop-blur-xl sm:max-w-[22rem] sm:text-[0.72rem]">
          <p className="font-semibold tracking-[0.2em] text-cyan-200/92">Utforskningsmodus</p>
          <p className="mt-1 hidden leading-6 text-cyan-100/72 md:block">
            Bevegelse: W/S, piltaster, K/J. Sving: A/D, piltaster, H/L eller flytt musen. Tilt: E/Q. Boost: Mellomrom. Fartsgrense: [ ] eller hjul, Shift = presis. Visning: C.
          </p>
          <p className="mt-1 leading-6 text-cyan-100/72 md:hidden">
            Dra for å se deg rundt. Bruk skjermkontrollene for å bevege og svinge. Dra fremover-knappen oppover for å booste.
          </p>
        </div>
      </div>
    </div>
  )
}
