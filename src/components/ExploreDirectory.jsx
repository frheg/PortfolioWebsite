// Pause menu "Utforsk": search + categories over everything you can travel to, waypoint (amber pointer) or teleport.
// Lazy-loaded with the 3D side (placeDirectory reads the live registries). Query + category remembered per session.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { CATEGORIES, buildDirectory, distanceTo, searchEarthPlaces } from '../three/placeDirectory'
import { clearWaypoint, formatDistance, getWaypoint, requestTeleport, setWaypoint, subscribeWaypoint } from '../three/navigation'
import { resumeExplore } from '../three/exploreState'
import { getPoiBodies, subscribePoiBodies } from '../three/solarSystemRuntime'

const MAX_ROWS = 120
const NEAR_ROWS = 40
const catLabel = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]))
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const memo = { query: '', cat: 'near' }

function rank(entries, query) {
  const f = fold(query.trim())
  if (!f) return entries
  return entries
    .map((e) => {
      const name = fold(e.name)
      const i = name.indexOf(f)
      // Exact name, then prefix, then word start / anywhere, then category/host match.
      const score = name === f ? 0 : i === 0 ? 1 : i > 0 && /[\s(-]/.test(name[i - 1]) ? 2 : i > 0 ? 3 : e.sub && fold(e.sub).includes(f) ? 4 : -1
      return { e, score }
    })
    .filter((x) => x.score >= 0)
    // Same score: the curated directory before Earth's 34 000 search places, then nearest.
    .sort((a, b) => a.score - b.score || (a.e.arrive === 'earth') - (b.e.arrive === 'earth') || a.e.dist - b.e.dist)
    .map((x) => x.e)
}

export default function ExploreDirectory() {
  // Rebuilt when POIs register/leave (the menu can open before everything has loaded).
  const pois = useSyncExternalStore(subscribePoiBodies, getPoiBodies, getPoiBodies)
  const entries = useMemo(() => buildDirectory(pois), [pois])
  const [query, setQuery] = useState(memo.query)
  const [cat, setCat] = useState(memo.cat)
  const [earth, setEarth] = useState([])
  const [tick, setTick] = useState(0) // distances refresh
  const waypoint = useSyncExternalStore(subscribeWaypoint, getWaypoint, getWaypoint)

  useEffect(() => {
    memo.query = query
    memo.cat = cat
  }, [query, cat])

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  // Earth's towns/features: searched (not listed), debounced.
  useEffect(() => {
    if (query.trim().length < 2 || (cat !== 'near' && cat !== 'places')) {
      setEarth([])
      return undefined
    }
    let live = true
    const id = window.setTimeout(() => {
      searchEarthPlaces(query)
        .then((hits) => live && setEarth(hits))
        .catch(() => live && setEarth([]))
    }, 200)
    return () => {
      live = false
      window.clearTimeout(id)
    }
  }, [query, cat])

  const counts = useMemo(() => {
    const c = {}
    entries.forEach((e) => (c[e.cat] = (c[e.cat] ?? 0) + 1))
    return c
  }, [entries])

  const rows = useMemo(() => {
    const all = [...entries, ...earth].map((e) => ({ ...e, dist: distanceTo(e) }))
    const inCat = cat === 'near' ? all : all.filter((e) => e.cat === cat)
    if (query.trim()) return rank(inCat, query)
    if (cat === 'near') return inCat.sort((a, b) => a.dist - b.dist).slice(0, NEAR_ROWS)
    if (cat === 'solar') return inCat.sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.dist - b.dist)
    if (cat === 'constellations') return inCat.sort((a, b) => a.name.localeCompare(b.name, 'nb'))
    return inCat.sort((a, b) => a.dist - b.dist)
    // tick: re-measure distances while the menu is open
  }, [entries, earth, cat, query, tick]) // eslint-disable-line react-hooks/exhaustive-deps

  const teleport = (entry) => {
    requestTeleport(entry)
    resumeExplore()
  }
  const toggleWaypoint = (entry) => (waypoint?.key === entry.key ? clearWaypoint() : setWaypoint(entry))

  const chips = [{ id: 'near', label: 'Nærmest' }, ...CATEGORIES.filter((c) => counts[c.id] || c.id === 'places')]

  return (
    <div className="flex min-h-0 flex-col gap-2 text-left">
      {waypoint ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-1.5">
          <p className="min-w-0 truncate text-[0.62rem] uppercase tracking-[0.14em] text-amber-200">
            ◆ Veipunkt: {waypoint.name} · {formatDistance(distanceTo(waypoint))}
          </p>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => teleport(waypoint)} className="rounded-lg px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-amber-100 hover:bg-amber-300/15">
              Reis
            </button>
            <button type="button" onClick={clearWaypoint} className="rounded-lg px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-amber-100/70 hover:bg-amber-300/15">
              Fjern
            </button>
          </div>
        </div>
      ) : null}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Søk: planet, stjerne, tåke, by, fjell …"
        aria-label="Søk etter steder"
        className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[0.75rem] text-cyan-50 placeholder:text-cyan-100/35 focus:border-cyan-300/40 focus:outline-none"
      />

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Kategorier">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={cat === c.id}
            onClick={() => setCat(c.id)}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.12em] transition ${
              cat === c.id ? 'border-cyan-300/50 bg-cyan-400/15 text-cyan-100' : 'border-white/10 bg-white/5 text-cyan-100/60 hover:border-cyan-300/30'
            }`}
          >
            {c.label}
            {counts[c.id] ? <span className="ml-1 text-cyan-100/35">{counts[c.id]}</span> : null}
          </button>
        ))}
      </div>

      <ul className="max-h-[38dvh] min-h-[6rem] overflow-y-auto overscroll-contain pr-1 md:max-h-[44dvh]">
        {rows.slice(0, MAX_ROWS).map((e) => {
          const active = waypoint?.key === e.key
          return (
            <li key={e.key} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5">
              <div className="min-w-0 flex-1">
                <p className={`truncate text-[0.74rem] ${active ? 'text-amber-200' : 'text-cyan-50'}`}>{e.name}</p>
                <p className="truncate text-[0.56rem] uppercase tracking-[0.12em] text-cyan-100/45">
                  {e.sub ?? catLabel[e.cat]}
                  {Number.isFinite(e.dist) ? ` · ${formatDistance(e.dist)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleWaypoint(e)}
                aria-label={active ? `Fjern veipunkt ${e.name}` : `Sett veipunkt: ${e.name}`}
                title={active ? 'Fjern veipunkt' : 'Sett veipunkt'}
                className={`h-7 w-7 shrink-0 rounded-lg border text-[0.7rem] transition active:scale-95 ${
                  active ? 'border-amber-300/50 bg-amber-300/20 text-amber-200' : 'border-white/10 bg-white/5 text-cyan-100/60 hover:border-amber-300/40 hover:text-amber-200'
                }`}
              >
                ◆
              </button>
              <button
                type="button"
                onClick={() => teleport(e)}
                aria-label={`Reis til ${e.name}`}
                className="shrink-0 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-cyan-100 transition hover:bg-cyan-400/20 active:scale-95"
              >
                Reis
              </button>
            </li>
          )
        })}
        {rows.length === 0 ? <li className="px-2 py-3 text-[0.68rem] text-cyan-100/50">Ingen treff.</li> : null}
        {rows.length > MAX_ROWS ? (
          <li className="px-2 py-2 text-[0.6rem] uppercase tracking-[0.12em] text-cyan-100/40">
            Viser {MAX_ROWS} av {rows.length} · søk for å finne flere
          </li>
        ) : null}
      </ul>
    </div>
  )
}
