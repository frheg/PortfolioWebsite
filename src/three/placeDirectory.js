// Everything you can travel to, by category (pause menu "Utforsk"): built from the live registries (bodies, POIs)
// + exoplanet data; Earth's 34 000 towns/features searched lazily (places-earth.json). Entry target → waypoint
// (resolve() each frame, by key: POIs come and go) or teleport (arrivalPose(): where to put the camera, what to face).
import * as THREE from 'three'
import { getPoiBodies, getSolarCollisionBodies } from './solarSystemRuntime'
import { getEarthFrame } from './earthTerrain'
import { origin } from './floatingOrigin'
import { AU_KM } from './galaxyFrame'
import { planetFacts } from '../data/planetFacts'
import { exoplanetSystems } from '../data/exoplanets'

export const CATEGORIES = [
  { id: 'solar', label: 'Solsystemet' },
  { id: 'places', label: 'Steder' },
  { id: 'craft', label: 'Romfartøy' },
  { id: 'stars', label: 'Stjerner' },
  { id: 'constellations', label: 'Stjernebilder' },
  { id: 'exoplanets', label: 'Eksoplaneter' },
  { id: 'nebulae', label: 'Tåker' },
  { id: 'clusters', label: 'Stjernehoper' },
  { id: 'extreme', label: 'Sorte hull og pulsarer' },
  { id: 'galaxies', label: 'Galakser' },
]

const nameByKey = Object.fromEntries(planetFacts.map((p) => [p.key, p.name]))
const solarOrder = new Map(planetFacts.map((p, i) => [p.key, i]))
// Key → POI, rebuilt when the POI list changes (setPoiGroup makes a new array): many lookups per frame/row.
let poiList = null
let poiMap = new Map()
const poiByKey = (key) => {
  const list = getPoiBodies()
  if (list !== poiList) {
    poiList = list
    poiMap = new Map(list.map((p) => [p.key, p]))
  }
  return poiMap.get(key)
}
const bodyByKey = (key) => getSolarCollisionBodies().find((b) => b.key === key)

function poiCategory(p) {
  if (p.key.startsWith('promoted') || p.kind === 'player' || p.kind === 'planet') return null
  switch (p.kind) {
    case 'star':
      return 'stars'
    case 'constellation':
      return 'constellations'
    case 'nebula':
      return 'nebulae'
    case 'cluster':
      return p.key.startsWith('lu_') ? 'galaxies' : 'clusters'
    case 'galaxy':
      return 'galaxies'
    case 'blackhole':
    case 'pulsar':
      return 'extreme'
    case 'probe':
    case 'satellite':
      return 'craft'
    case 'comet':
      return 'solar'
    case 'place':
      return 'places'
    default:
      return null
  }
}

// Craft with real-size models (craftModels.js): arrive a couple of lengths away (m).
const CRAFT_SIZE_M = { sat_iss: 109, sat_css: 55, sat_hst: 13, sat_envisat: 26, probe_voyager1: 13, probe_voyager2: 13, probe_newhorizons: 3, probe_jwst: 21 }
// Off the Sun line (deg): JWST from the side → lit sunshield and the mirror both in view.
const CRAFT_ANGLE = { probe_jwst: 75 }

const ARRIVE = { stars: 'deep', nebulae: 'deep', clusters: 'deep', galaxies: 'deep', extreme: 'deep', constellations: 'sky', places: 'place', craft: 'body', solar: 'body' }

/** All entries (live POIs + bodies + exoplanets). Call when the menu opens; resolve() stays valid. */
export function buildDirectory() {
  const out = []
  getSolarCollisionBodies().forEach((b) => {
    if (b.kind !== 'body' || !nameByKey[b.key] || b.key === 'ufo') return
    out.push({ key: b.key, name: nameByKey[b.key], cat: 'solar', arrive: b.key === 'sun' ? 'sun' : 'body', radius: b.radius, order: solarOrder.get(b.key), resolve: () => bodyByKey(b.key)?.position ?? null })
  })
  getPoiBodies().forEach((p) => {
    const cat = poiCategory(p)
    if (!cat) return
    out.push({
      key: p.key,
      name: p.name,
      cat,
      arrive: p.kind === 'pulsar' ? 'pulsar' : p.kind === 'blackhole' ? 'blackhole' : ARRIVE[cat],
      radius: p.radius ?? 0,
      bodyKey: p.bodyKey,
      sub: p.kind === 'place' ? nameByKey[p.bodyKey] : undefined,
      resolve: () => poiByKey(p.key)?.position ?? null,
    })
  })
  exoplanetSystems.forEach((sys) => {
    const hostKey = hostPoiKey(sys)
    sys.planets.forEach((pl) => {
      const liveKey = `exo_${sys.key}_${pl.key}`
      out.push({
        key: liveKey,
        name: pl.name,
        cat: 'exoplanets',
        arrive: 'exo',
        radius: pl.r * 6371,
        orbitKm: pl.a * AU_KM,
        sub: hostName(sys),
        // Live planet once its system is built (near the host), else the host star.
        resolve: () => poiByKey(liveKey)?.position ?? hostPosition(hostKey),
        resolveHost: () => hostPosition(hostKey),
      })
    })
  })
  return out
}

function hostName(sys) {
  return sys.host.catalog ?? sys.host.system ?? sys.host.pulsar
}

// Host star → POI key lookup (stars group by name; star systems / pulsars by key).
function hostPoiKey(sys) {
  if (sys.host.system) return { key: `sys_${sys.host.system}` }
  if (sys.host.pulsar) return { key: `psr_${sys.host.pulsar}` }
  return { name: sys.host.catalog }
}
function hostPosition(ref) {
  const p = ref.key ? poiByKey(ref.key) : getPoiBodies().find((b) => b.kind === 'star' && b.name === ref.name)
  return p?.position ?? null
}

// ── Earth places (search only) ──
let earthPlaces = null
let earthLoading = null
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function loadEarthPlaces() {
  earthLoading ??= fetch(`${import.meta.env.BASE_URL}data/places-earth.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('places fetch failed'))))
    .then(({ cities, features }) => {
      earthPlaces = [
        ...cities.map(([n, lat, lon, pop]) => ({ n, f: fold(n), lat, lon, elev: 0, kind: 'city', rank: pop })),
        ...features.map(([n, lat, lon, kind, rank, elevKm]) => ({ n, f: fold(n), lat, lon, elev: elevKm ?? 0, kind, rank: 1e9 / rank })),
      ]
    })
  return earthLoading
}

const EARTH_KIND = { city: 'By', mountain: 'Fjell', water: 'Hav og vann', region: 'Område', landmark: 'Landemerke' }

/** Earth towns/features matching q (prefix first, then by size), as directory entries. */
export async function searchEarthPlaces(q, limit = 40) {
  await loadEarthPlaces()
  const f = fold(q.trim())
  if (f.length < 2) return []
  const hits = []
  for (const p of earthPlaces) {
    const i = p.f.indexOf(f)
    if (i < 0) continue
    hits.push({ p, score: (i === 0 ? 2 : i > 0 && p.f[i - 1] === ' ' ? 1 : 0) * 1e12 + p.rank })
  }
  hits.sort((a, b) => b.score - a.score)
  return hits.slice(0, limit).map(({ p }) => ({
    key: `earth_${p.n}_${p.lat}_${p.lon}`,
    name: p.n,
    cat: 'places',
    arrive: 'earth',
    radius: 0,
    sub: `Jorden · ${EARTH_KIND[p.kind] ?? 'Sted'}`,
    earth: { elev: p.elev, kind: p.kind },
    resolve: () => earthPoint(p.lat, p.lon, p.elev),
  }))
}

const _q = new THREE.Quaternion()
// Earth lat/lon (deg) + height (km) → world km (spinning surface), or null when the Earth frame isn't live.
function earthPoint(lat, lon, hKm, out = new THREE.Vector3()) {
  const frame = getEarthFrame()
  const body = bodyByKey('earth')
  if (!body) return null
  const la = THREE.MathUtils.degToRad(lat)
  const lo = THREE.MathUtils.degToRad(lon)
  out.set(Math.cos(lo) * Math.cos(la), Math.sin(la), -Math.sin(lo) * Math.cos(la))
  if (frame) out.applyQuaternion(_q.copy(frame.quaternion))
  return out.multiplyScalar(body.radius + hKm).add(body.position)
}

/** Distance from the camera, km (Infinity if unresolvable). */
export function distanceTo(entry) {
  const p = entry.resolve()
  return p ? Math.hypot(p.x - origin.x, p.y - origin.y, p.z - origin.z) : Infinity
}

const _dir = new THREE.Vector3()
const _up = new THREE.Vector3()
const _north = new THREE.Vector3()
const _tmp = new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0)

// From the target toward the Sun (lit side / the side the photos face), turned off-axis by deg.
function sunSide(pos, deg, out) {
  out.copy(pos).negate()
  if (out.lengthSq() < 1e-6) out.set(0, 0.3, 1)
  out.normalize()
  const axis = _tmp.crossVectors(out, Y)
  if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0)
  return out.applyAxisAngle(axis.normalize(), THREE.MathUtils.degToRad(deg))
}

// Camera over a surface point: up from the body centre, pulled back along the local south, looking at the point.
function overSurface(ground, center, height, back, outPos, outLook) {
  _up.subVectors(ground, center).normalize()
  _north.copy(Y).addScaledVector(_up, -Y.dot(_up))
  if (_north.lengthSq() < 1e-6) _north.set(1, 0, 0)
  _north.normalize()
  outPos.copy(ground).addScaledVector(_up, height).addScaledVector(_north, -back)
  outLook.copy(ground)
}

/** Teleport pose for an entry → outPos (world km) + outLook (world point). False if it can't be placed now. */
export function arrivalPose(entry, outPos, outLook) {
  const pos = entry.resolve()
  if (!pos) return false
  const r = entry.radius
  switch (entry.arrive) {
    case 'sun':
      outPos.copy(pos).addScaledVector(_dir.set(0.2, 0.35, 1).normalize(), r * 8)
      outLook.copy(pos)
      return true
    case 'body': {
      const craft = CRAFT_SIZE_M[entry.key]
      outPos.copy(pos).addScaledVector(sunSide(pos, CRAFT_ANGLE[entry.key] ?? 35, _dir), craft ? (craft * 2.4) / 1000 : Math.max(r * 4, 0.4))
      outLook.copy(pos)
      return true
    }
    case 'deep': {
      // Stars: a few dozen radii; clouds, clusters, galaxies: a couple of radii.
      const d = entry.cat === 'stars' ? Math.max(r * 30, 2e6) : r * (entry.cat === 'nebulae' ? 2.2 : 2.8)
      outPos.copy(pos).addScaledVector(sunSide(pos, 12, _dir), d)
      outLook.copy(pos)
      return true
    }
    case 'blackhole':
      outPos.copy(pos).addScaledVector(sunSide(pos, 12, _dir), r * 60)
      outLook.copy(pos)
      return true
    case 'pulsar':
      outPos.copy(pos).addScaledVector(sunSide(pos, 30, _dir), r * 4)
      outLook.copy(pos)
      return true
    case 'exo': {
      const host = entry.resolveHost()
      if (!host) return false
      // Outside its orbit, from the Sun side and above the sky plane: the system builds on arrival.
      outPos.copy(host).addScaledVector(sunSide(host, 40, _dir), Math.max(entry.orbitKm * 2.5, 0.02 * AU_KM))
      outLook.copy(host)
      return true
    }
    case 'sky': {
      // Constellation: high over Earth on the side facing it, looking out along its direction.
      const earth = bodyByKey('earth')
      if (!earth) return false
      _dir.copy(pos).normalize()
      outPos.copy(earth.position).addScaledVector(_dir, earth.radius + 1500)
      outLook.copy(outPos).add(_dir)
      return true
    }
    case 'place': {
      const body = bodyByKey(entry.bodyKey)
      if (!body) return false
      const h = entry.bodyKey === 'earth' ? 4 : Math.max(body.radius * 0.015, 6)
      overSurface(pos, body.position, h, h * 2.2, outPos, outLook)
      return true
    }
    case 'earth': {
      const body = bodyByKey('earth')
      const { kind } = entry.earth
      const ground = pos
      // Towns: low over the roofs; mountains: above the summit; seas / regions: high enough to see them.
      const h = kind === 'city' ? 2.5 : kind === 'mountain' ? 3 : 60
      overSurface(ground, body.position, h, h * 2.4, outPos, outLook) // ground already at the summit for mountains
      return true
    }
    default:
      return false
  }
}
