import { useSyncExternalStore } from 'react'
import {
  isExplorePaused,
  subscribeExplorePause,
  resumeExplore,
} from '../three/exploreState'
import ExploreDateReadout from './ExploreDateReadout'
import ExploreTimeControl from './ExploreTimeControl'
import ExploreQualityControl from './ExploreQualityControl'
import ExploreInfoControl from './ExploreInfoControl'
import ExplorePauseNav from './ExplorePauseNav'

export default function ExplorePauseOverlay() {
  const paused = useSyncExternalStore(
    subscribeExplorePause,
    isExplorePaused,
    isExplorePaused
  )

  if (!paused) return null

  return (
    /* Full-screen backdrop (inset-0) so there is no gap, but z-30 keeps it
       below the navbar (z-40) so the nav is never blurred or dimmed. */
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm"
      aria-label="Utforskningsmodus satt på pause"
    >
      <div
        className="pointer-events-auto mx-4 max-h-[88dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-slate-950/88 px-5 py-5 text-center sm:px-8 sm:py-8 phone:px-5 phone:py-4 shadow-[0_24px_64px_rgba(17,17,27,0.7)] backdrop-blur-xl"
      >
        <p className="text-[0.6rem] uppercase tracking-[0.35em] text-cyan-400/70">Utforskningsmodus</p>
        <h2 className="mt-1 text-2xl font-light uppercase tracking-[0.25em] text-cyan-100">
          Pause
        </h2>
        <ExploreDateReadout className="mt-2 block text-[0.62rem] uppercase tracking-[0.14em] text-cyan-100/55" />

        <div className="my-4 h-px bg-white/8 sm:my-6" />

        <div className="space-y-1 text-[0.68rem] uppercase tracking-[0.16em] text-cyan-100/60 md:hidden phone:block">
          <p>Dra på skjermen · se deg rundt</p>
          <p>▲ ▼ · fram / bak   ◀ ▶ · sving</p>
          <p>↑ ↓ · tilt   Dra ▲ oppover · boost</p>
        </div>
        <div className="hidden space-y-1 text-[0.68rem] uppercase tracking-[0.16em] text-cyan-100/60 md:block phone:hidden">
          <p>Bevegelse · W / S · Piltaster · K / J</p>
          <p>Sving · A / D · Piltaster · H / L</p>
          <p>Se · Mus</p>
          <p>Tilt · E / Q    Boost · Mellomrom</p>
          <p>Visning · C</p>
          <p className="mt-2 text-cyan-400/50">Pause · P eller Esc</p>
        </div>

        <div className="my-4 h-px bg-white/8 sm:my-6" />

        <ExploreTimeControl />

        <div className="my-4 h-px bg-white/8 sm:my-6" />

        <ExploreQualityControl />

        <div className="my-4 h-px bg-white/8 sm:my-6" />

        <ExploreInfoControl />

        <div className="my-4 h-px bg-white/8 sm:my-6" />

        <p className="mb-3 text-[0.6rem] uppercase tracking-[0.28em] text-cyan-100/50">Gå til</p>
        <ExplorePauseNav />

        <div className="my-4 h-px bg-white/8 sm:my-6" />

        <button
          type="button"
          onClick={resumeExplore}
          className="w-full rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-6 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-cyan-200 transition-all hover:bg-cyan-400/20 hover:border-cyan-300/50 active:scale-95"
        >
          Fortsett
        </button>
        <p className="mt-3 hidden text-[0.58rem] uppercase tracking-[0.18em] text-white/25 md:block phone:hidden">
          eller trykk P for å fortsette
        </p>
      </div>
    </div>
  )
}
