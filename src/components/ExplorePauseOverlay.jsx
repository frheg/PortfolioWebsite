import { Suspense, lazy, useState, useSyncExternalStore } from 'react'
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

// Search/teleport list reads the live 3D registries → loads with the 3D side, on first open.
const ExploreDirectory = lazy(() => import('./ExploreDirectory'))

// Tabs: one short panel at a time → the menu fits without scrolling (phone + desktop). Last tab kept per session.
const TABS = [
  { id: 'explore', label: 'Utforsk' },
  { id: 'settings', label: 'Innstillinger', short: 'Valg' },
  { id: 'pages', label: 'Sider' },
  { id: 'help', label: 'Kontroller' },
]
let lastTab = 'explore'

function HelpPanel() {
  return (
    <div className="space-y-1 text-[0.66rem] uppercase tracking-[0.14em] text-cyan-100/65">
      <div className="space-y-1 md:hidden phone:block">
        <p>Dra på skjermen · se deg rundt</p>
        <p>▲ ▼ · fram / bak   ◀ ▶ · sving</p>
        <p>↑ ↓ · tilt   Dra ▲ oppover · boost</p>
        <p>− + ved farten · fartsgrense</p>
      </div>
      <div className="hidden space-y-1 md:block phone:hidden">
        <p>Bevegelse · W / S · Piltaster · K / J</p>
        <p>Sving · A / D · Piltaster · H / L</p>
        <p>Se · Mus   Tilt · E / Q</p>
        <p>Boost · Mellomrom   Visning · C</p>
        <p>Fartsgrense · [ ] eller hjul   Presis · Shift</p>
        <p className="text-cyan-400/50">Pause · P eller Esc</p>
      </div>
    </div>
  )
}

export default function ExplorePauseOverlay() {
  const paused = useSyncExternalStore(
    subscribeExplorePause,
    isExplorePaused,
    isExplorePaused
  )
  const [tab, setTab] = useState(lastTab)
  const pick = (id) => {
    lastTab = id
    setTab(id)
  }

  if (!paused) return null

  return (
    /* Full-screen backdrop (inset-0) so there is no gap, but z-30 keeps it
       below the navbar (z-40) so the nav is never blurred or dimmed. */
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm"
      aria-label="Utforskningsmodus satt på pause"
    >
      <div className="pointer-events-auto mx-3 flex max-h-[92dvh] w-full max-w-md flex-col rounded-2xl border border-white/10 bg-slate-950/88 px-4 py-4 shadow-[0_24px_64px_rgba(17,17,27,0.7)] backdrop-blur-xl sm:px-5 md:max-w-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-left">
            <h2 className="text-[0.62rem] uppercase tracking-[0.32em] text-cyan-400/75">Pause · Utforskning</h2>
            <ExploreDateReadout className="mt-0.5 block truncate text-[0.6rem] uppercase tracking-[0.14em] text-cyan-100/55" />
          </div>
          <button
            type="button"
            onClick={resumeExplore}
            className="shrink-0 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-[0.66rem] font-semibold uppercase tracking-[0.24em] text-cyan-200 transition-all hover:border-cyan-300/50 hover:bg-cyan-400/20 active:scale-95"
          >
            Fortsett
          </button>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-black/20 p-1" role="tablist" aria-label="Pausemeny">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => pick(t.id)}
              className={`truncate rounded-lg px-1 py-1.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] sm:text-[0.6rem] sm:tracking-[0.14em] ${
                tab === t.id ? 'bg-cyan-400/15 text-cyan-100' : 'text-cyan-100/55 hover:text-cyan-100'
              }`}
            >
              {t.short ? (
                <>
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </>
              ) : (
                t.label
              )}
            </button>
          ))}
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" role="tabpanel">
          {tab === 'explore' ? (
            <Suspense fallback={<p className="py-6 text-[0.66rem] uppercase tracking-[0.16em] text-cyan-100/50">Laster …</p>}>
              <ExploreDirectory />
            </Suspense>
          ) : null}
          {tab === 'settings' ? (
            <div className="space-y-2">
              <ExploreTimeControl />
              <ExploreQualityControl />
              <ExploreInfoControl />
            </div>
          ) : null}
          {tab === 'pages' ? <ExplorePauseNav /> : null}
          {tab === 'help' ? <HelpPanel /> : null}
        </div>

        <p className="mt-3 hidden text-[0.56rem] uppercase tracking-[0.18em] text-white/25 md:block phone:hidden">
          P · fortsett   C · visning
        </p>
      </div>
    </div>
  )
}
