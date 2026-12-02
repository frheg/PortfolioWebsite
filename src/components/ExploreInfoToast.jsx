// Brief "Visning: …" note when the info level changes (C / pause menu).
import { useEffect, useRef, useState } from 'react'
import { INFO_LEVEL_NAMES, getInfoLevel, subscribeInfoLevel } from '../three/infoLevel'

const SHOW_MS = 1600

export default function ExploreInfoToast() {
  const [level, setLevel] = useState(null) // null → hidden
  const timer = useRef(0)

  useEffect(() => {
    const unsubscribe = subscribeInfoLevel(() => {
      setLevel(getInfoLevel())
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setLevel(null), SHOW_MS)
    })
    return () => {
      unsubscribe()
      window.clearTimeout(timer.current)
    }
  }, [])

  if (!level) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[18%] z-40 flex justify-center px-4" role="status">
      <p className="rounded-full border border-white/10 bg-slate-950/70 px-4 py-1.5 text-[0.66rem] uppercase tracking-[0.28em] text-cyan-100/85 backdrop-blur-md">
        Visning: {INFO_LEVEL_NAMES[level]}
        <span className="ml-2 text-cyan-100/40">{level}/3</span>
      </p>
    </div>
  )
}
