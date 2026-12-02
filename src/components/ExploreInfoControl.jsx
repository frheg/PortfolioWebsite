// Info level picker (pause menu), same as C: what's drawn on top of the scene.
import { useSyncExternalStore } from 'react'
import { INFO_LEVELS, getInfoLevel, setInfoLevel, subscribeInfoLevel } from '../three/infoLevel'

export default function ExploreInfoControl() {
  const level = useSyncExternalStore(subscribeInfoLevel, getInfoLevel, getInfoLevel)
  return (
    <div>
      <p className="mb-3 text-[0.68rem] uppercase tracking-[0.28em] text-cyan-100/50">
        Visning <span className="hidden text-cyan-100/35 md:inline phone:hidden">· C</span>
      </p>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Informasjon på skjermen">
        {INFO_LEVELS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={level === id}
            onClick={() => setInfoLevel(id)}
            className={`rounded-xl border px-3 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.18em] transition active:scale-95 ${
              level === id
                ? 'border-cyan-300/50 bg-cyan-400/15 text-cyan-100'
                : 'border-white/10 bg-white/5 text-cyan-100/60 hover:border-cyan-300/30'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[0.6rem] uppercase tracking-[0.14em] text-cyan-100/40">
        {level === 1 ? 'Stjernebilder, navn og HUD' : level === 2 ? 'Uten stjernebilder og stedsnavn' : 'Bare scenen'}
      </p>
    </div>
  )
}
