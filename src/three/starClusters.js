// Star clusters. Open within catalog reach (Pleiades, Hyades, M44, M7): name only, members are real catalog stars.
// Open beyond it (count set: Double Cluster, Jewel Box, M11): generated young population, same build as globulars.
// Globular: generated old population in a Plummer sphere (real centre, distance, half-light radius) — resolved stars
// up close (giants first: they're the bright ones), plus a warm integrated glow so the cluster reads as a smudge from afar.
import * as THREE from 'three'
import { spaceConfig } from './spaceConfig'
import { starClusters } from '../data/deepSpaceObjects'
import { PC_KM, raDecToScene, temperatureToRgb } from './galaxyFrame'
import { createSpriteCloud, mulberry32 } from './deepSpace'
import { createStarPoints } from './starMaterial'
import { getDeepBodies, setDeepBodies, setPoiGroup } from './solarSystemRuntime'

const cfg = spaceConfig.galaxy.starClusters
const GLOW = { globular: [1.0, 0.86, 0.66], open: [0.8, 0.88, 1.0] }

// Plummer radius at mass fraction u (scale a = half-light radius / 1.305), truncated at 10a.
function plummerR(rand, a) {
  const u = Math.min(rand(), 0.99)
  return Math.min(a / Math.sqrt(Math.pow(u, -2 / 3) - 1), 10 * a)
}

function randomDir(rand) {
  const z = rand() * 2 - 1
  const t = rand() * Math.PI * 2
  const s = Math.sqrt(1 - z * z)
  return [s * Math.cos(t), s * Math.sin(t), z]
}

// Old (~12 Gyr) population, abs mag V + Teff: red giant branch, blue horizontal branch, turnoff, main sequence.
function oldStar(rand) {
  const u = rand()
  if (u < 0.06) return { M: -2.5 + rand() * 3, T: 3900 + rand() * 1000 } // red giants
  if (u < 0.09) return { M: 0.3 + rand() * 0.5, T: 7500 + rand() * 4000 } // horizontal branch
  if (u < 0.45) return { M: 3 + rand() * 1.5, T: 5600 + rand() * 900 } // turnoff / subgiants
  return { M: 4.5 + rand() * 3.5, T: 4200 + rand() * 1400 } // main sequence
}

// Young (≤ few 100 Myr) open cluster: blue-white main sequence, a few evolved supergiants (def.supergiants: fraction).
function youngStar(rand, supergiants = 0.005) {
  const u = rand()
  if (u < supergiants) return { M: -6 + rand() * 2.5, T: 3500 + rand() * 900 } // red supergiants
  if (u < supergiants * 2) return { M: -6.5 + rand() * 2, T: 14000 + rand() * 10000 } // blue supergiants
  if (u < 0.1) return { M: -2 + rand() * 2, T: 11000 + rand() * 11000 } // B
  if (u < 0.3) return { M: 0 + rand() * 2, T: 7500 + rand() * 3000 } // A
  if (u < 0.55) return { M: 2 + rand() * 2, T: 6000 + rand() * 1500 } // F
  return { M: 4 + rand() * 4, T: 3900 + rand() * 2100 } // G–K
}

function buildCluster(def, isMobile) {
  const center = raDecToScene(def.ra, def.dec, def.dist)
  const chunk = { x: center[0], y: center[1], z: center[2] }
  const rand = mulberry32(def.seed)
  const a = def.radius / 1.305

  const n = Math.round(def.count * (isMobile ? cfg.mobileFactor : 1))
  const pos = new Float32Array(n * 3)
  const mag = new Float32Array(n)
  const temp = new Float32Array(n)
  const col = new Uint8Array(n * 3)
  for (let i = 0; i < n; i += 1) {
    const r = plummerR(rand, a)
    const d = randomDir(rand)
    pos.set([d[0] * r, d[1] * r, d[2] * r], i * 3)
    const s = def.type === 'globular' ? oldStar(rand) : youngStar(rand, def.supergiants)
    mag[i] = s.M
    temp[i] = s.T
    col.set(temperatureToRgb(s.T).map((c) => Math.round(c * 255)), i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('absMag', new THREE.BufferAttribute(mag, 1))
  geo.setAttribute('temp', new THREE.BufferAttribute(temp, 1))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true))
  const stars = createStarPoints(geo, chunk)

  // Integrated light: soft sprites, same profile. Fades by itself once inside (sprite shader).
  const m = cfg.glowSprites
  const gPos = new Float32Array(m * 3)
  const gSize = new Float32Array(m)
  const gTint = new Float32Array(m * 4)
  let overlap = 0
  for (let i = 0; i < m; i += 1) {
    const r = plummerR(rand, a)
    const d = randomDir(rand)
    gPos.set([d[0] * r, d[1] * r, d[2] * r], i * 3)
    gSize[i] = a * (0.5 + rand() * 0.6)
    gTint.set([...GLOW[def.type], 1], i * 4)
    overlap += (gSize[i] / def.radius) ** 2
  }
  const glow = createSpriteCloud(gPos, gSize, gTint, chunk, cfg.glowGain / Math.max(overlap, 1))
  return { stars, glow }
}

function clusterPoi(def) {
  const radiusKm = def.radius * PC_KM
  return {
    key: `cl_${def.key}`,
    kind: 'cluster',
    name: def.name,
    position: new THREE.Vector3(...raDecToScene(def.ra, def.dec, def.dist)).multiplyScalar(PC_KM),
    radius: radiusKm,
    labelRange: Infinity,
    factsRange: radiusKm * 6,
    // Name while it reads as an object: not from across the galaxy, not from inside.
    labelVisibility: (distKm) => {
      const k = distKm / radiusKm
      return (1 - THREE.MathUtils.smoothstep(k, 1500, 3000)) * THREE.MathUtils.smoothstep(k, 1.2, 2.5)
    },
    facts: def.facts,
  }
}

export function createStarClusters(scene, isMobile) {
  const built = starClusters.filter((c) => c.count).map((def) => buildCluster(def, isMobile))
  built.forEach(({ stars, glow }) => scene.add(glow, stars))

  const pois = starClusters.map(clusterPoi)
  setPoiGroup('starClusters', pois)
  // Generated clusters: brake on approach, fly through freely (like galaxies).
  const bodies = pois
    .filter((_, i) => starClusters[i].count)
    .map((p) => ({ key: p.key, kind: 'body', soft: true, position: p.position, radius: 0 }))
  setDeepBodies([...getDeepBodies(), ...bodies])

  const dispose = () => {
    built.forEach(({ stars, glow }) => {
      scene.remove(glow, stars)
      ;[glow, stars].forEach((p) => {
        p.geometry.dispose()
        p.material.dispose()
      })
    })
    setPoiGroup('starClusters', [])
    setDeepBodies(getDeepBodies().filter((b) => !bodies.includes(b)))
  }
  return { dispose }
}
