// Live satellites: CelesTrak GP (OMM JSON) → SGP4 (satellite.js) at the *simulated* time.
// Frame: Earth tilt group (equatorial, no spin). TEME/ECI (x, y, z=north) → local (x, z, -y).
// Round-robin propagation budget per frame + velocity extrapolation → thousands at 60 fps.
// Earth shadow: cylinder behind Earth (sun-ward axis), soft edge → sats fade into eclipse.
// Named ones get a real-size model up close (craftModels.js): flight-oriented, dimmed in eclipse, dot hidden.
// Data cached 6 h in localStorage (CelesTrak asks: don't re-download more often than needed).
import * as THREE from 'three'
import { json2satrec, propagate } from 'satellite.js'
import { spaceConfig } from './spaceConfig'
import { getSimulatedDateMs } from './ephemerisTime'
import { setPoiGroup } from './solarSystemRuntime'
import { scaledPoints } from './frameGovernor'
import { origin as camOrigin, trackAnchor, untrackAnchor } from './floatingOrigin'
import { starUniforms } from './starMaterial'
import { buildCraft, disposeCraft, setCraftLight, upgradeCraft } from './craftModels'

const cfg = spaceConfig.solarSystem.satellites
const CACHE_MS = 6 * 3600 * 1000
const RETRY_MS = 10 * 60 * 1000

let dotTexture = null
function getDot() {
  if (dotTexture) return dotTexture
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.8)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 32, 32)
  dotTexture = new THREE.CanvasTexture(c)
  return dotTexture
}

async function loadGroup(name) {
  const key = `celestrak:${name}`
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (cached && Date.now() - cached.t < CACHE_MS) return cached.data
  } catch {
    // no storage → fetch
  }
  // Relay: edge-cached copy (no CelesTrak rate limits). Else direct.
  const relay = spaceConfig.relay.url
  const res = await fetch(relay ? `${relay}/sats/${name}` : `https://celestrak.org/NORAD/elements/gp.php?GROUP=${name}&FORMAT=json`)
  if (!res.ok) throw new Error(`celestrak ${res.status}`)
  const data = await res.json()
  try {
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), data }))
  } catch {
    // quota (Starlink is big) → session only
  }
  return data
}

// ECI (km) → Earth tilt-group local.
const eciToLocal = (p, out, i) => {
  out[i] = p.x
  out[i + 1] = p.z
  out[i + 2] = -p.y
}

const _q = new THREE.Quaternion()
const _sun = new THREE.Vector3()
const SHADOW_FLOOR = 0.06 // eclipsed brightness (earthshine-ish)

const _x = new THREE.Vector3()
const _y = new THREE.Vector3()
const _z = new THREE.Vector3()
const _m = new THREE.Matrix4()

// Eclipse brightness at a tilt-local position (sun dir local, Earth radius R).
function sunlit(x, y, z, sx, sy, sz, R) {
  const along = x * sx + y * sy + z * sz
  if (along >= 0) return 1
  const perp = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along))
  const t = Math.min(1, Math.max(0, (perp - R * 0.985) / (R * 0.03)))
  return SHADOW_FLOOR + (1 - SHADOW_FLOOR) * t * t * (3 - 2 * t)
}

/** earth: bodyMap entry (world, tiltGroup). scene: real-size models (world-anchored → no float jitter up close). */
export function createSatellites(earth, isMobile, scene) {
  const root = new THREE.Group()
  earth.tiltGroup.add(root)
  const sets = []
  const named = [] // { rec, poi, local: Vector3 }
  const seen = new Set() // NORAD ids drawn
  let disposed = false

  const addSet = (def, omms) => {
    // Groups overlap (ISS in stations + visual) → each sat once.
    const wanted = omms.filter(
      (o) => !seen.has(o.NORAD_CAT_ID) && (!def.onlyLabeled || cfg.labeled.some((spec) => new RegExp(spec.match).test(o.OBJECT_NAME)))
    )
    wanted.forEach((o) => seen.add(o.NORAD_CAT_ID))
    const list = isMobile && def.mobileLimit ? wanted.slice(0, def.mobileLimit) : wanted
    if (!list.length) return
    const recs = []
    const names = []
    for (const omm of list) {
      try {
        recs.push(json2satrec(omm))
        names.push(omm.OBJECT_NAME)
      } catch {
        // malformed element set → skip
      }
    }
    const n = recs.length
    const pos = new Float32Array(n * 3)
    const vel = new Float32Array(n * 3)
    const tSat = new Float64Array(n).fill(NaN) // sim ms of last propagation
    const geometry = new THREE.BufferGeometry()
    const attr = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('position', attr)
    const light = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('color', light)
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
    const points = new THREE.Points(
      geometry,
      scaledPoints(
        new THREE.PointsMaterial({
          color: def.color,
          size: def.sizePx,
          opacity: def.opacity ?? 1,
          sizeAttenuation: false,
          map: getDot(),
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    )
    points.frustumCulled = false
    root.add(points)
    sets.push({ def, recs, names, pos, vel, tSat, attr, light, points, cursor: 0 })

    for (const spec of cfg.labeled) {
      const i = names.findIndex((nm) => new RegExp(spec.match).test(nm))
      if (i < 0 || named.some((x) => x.spec === spec)) continue
      const model = scene ? buildCraft(spec.key) : null
      if (model) {
        model.scale.setScalar(0.001) // m → km
        model.visible = false
        scene.add(model)
      }
      named.push({
        spec,
        rec: recs[i],
        set: null,
        index: i,
        model,
        world: new THREE.Vector3(),
        local: new THREE.Vector3(),
        poi: {
          key: `sat_${spec.key}`,
          kind: 'satellite',
          name: spec.name,
          position: new THREE.Vector3(),
          delta: new THREE.Vector3(), // moved this frame → camera rides along within carryKm
          carryKm: cfg.carryKm,
          radius: 0.05,
          labelRange: cfg.labelRangeKm,
          factsRange: 3000,
          facts: spec.facts,
        },
      })
    }
    const set = sets[sets.length - 1]
    set.hideDot = new Set()
    named.forEach((x) => {
      if (!x.set && x.rec && set.recs[x.index] === x.rec) x.set = set
      if (x.model) trackAnchor(x.model, x.world)
    })
    setPoiGroup('satellites', named.map((x) => x.poi))
  }

  // One load per group; on failure back off (never hammer CelesTrak — they rate-limit by IP).
  const loaded = new Set()
  const retryAt = new Map()
  const ensure = (def) => {
    if (loaded.has(def.group) || Date.now() < (retryAt.get(def.group) ?? 0)) return
    loaded.add(def.group)
    loadGroup(def.group)
      .then((omms) => !disposed && addSet(def, omms))
      .catch(() => {
        loaded.delete(def.group)
        retryAt.set(def.group, Date.now() + RETRY_MS)
      })
  }
  cfg.groups.filter((g) => !g.lazy).forEach(ensure)

  // ISS orbit track (one period around now).
  const trackGeo = new THREE.BufferGeometry()
  trackGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cfg.trackPoints * 3), 3))
  const track = new THREE.Line(trackGeo, new THREE.LineBasicMaterial({ color: 0xfab387, transparent: true, opacity: 0.45, depthWrite: false }))
  track.frustumCulled = false
  root.add(track)
  let trackAt = -Infinity

  const p = { x: 0, y: 0, z: 0 }
  const tmp = new Float32Array(3)

  const update = () => {
    const camDist = camOrigin.distanceTo(earth.world)
    root.visible = camDist < cfg.visibleKm
    if (!root.visible) return
    cfg.groups.filter((g) => g.lazy && camDist < g.loadWithinKm).forEach(ensure)
    // Subtle from afar (globe stays readable), full when in orbit among them.
    const near = 1 - THREE.MathUtils.smoothstep(camDist, cfg.opacityNearKm, cfg.opacityNearKm * 3)
    for (const s of sets) s.points.material.opacity = (s.def.opacity ?? 1) + (1 - (s.def.opacity ?? 1)) * near

    const nowMs = getSimulatedDateMs()
    const date = new Date(nowMs)
    // Sun dir in tilt-local frame (lod.sunDir: world, Earth → Sun).
    earth.tiltGroup.getWorldQuaternion(_q)
    _sun.copy(earth.lod.sunDir.value).applyQuaternion(_q.invert())
    const R = earth.def.radius
    const sx = _sun.x
    const sy = _sun.y
    const sz = _sun.z
    let budget = isMobile ? cfg.budgetMobile : cfg.budget
    for (const s of sets) {
      const n = s.recs.length
      const steps = Math.min(n, budget)
      budget -= steps
      for (let k = 0; k < steps; k += 1) {
        const i = s.cursor
        s.cursor = (s.cursor + 1) % n
        const pv = propagate(s.recs[i], date)
        if (!pv || !pv.position) continue
        eciToLocal(pv.position, s.pos, i * 3)
        eciToLocal(pv.velocity, s.vel, i * 3)
        s.tSat[i] = nowMs
      }
      // Everyone: extrapolate from last fix (km/s · s).
      const out = s.attr.array
      const { light } = s
      for (let i = 0; i < n; i += 1) {
        if (Number.isNaN(s.tSat[i])) {
          out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = 0
          continue
        }
        const dt = (nowMs - s.tSat[i]) / 1000
        out[i * 3] = s.pos[i * 3] + s.vel[i * 3] * dt
        out[i * 3 + 1] = s.pos[i * 3 + 1] + s.vel[i * 3 + 1] * dt
        out[i * 3 + 2] = s.pos[i * 3 + 2] + s.vel[i * 3 + 2] * dt
        // Eclipse: behind Earth + inside shadow cylinder.
        const x = out[i * 3]
        const y = out[i * 3 + 1]
        const z = out[i * 3 + 2]
        const b = s.hideDot?.has(i) ? 0 : sunlit(x, y, z, sx, sy, sz, R)
        light.array[i * 3] = light.array[i * 3 + 1] = light.array[i * 3 + 2] = b
      }
      s.attr.needsUpdate = true
      light.needsUpdate = true
      s.points.geometry.setDrawRange(0, n)
    }

    // Labeled: exact propagation every frame, world pos for labels.
    earth.tiltGroup.getWorldQuaternion(_q)
    const focal = starUniforms.uFocalPx.value
    for (const x of named) {
      const pv = propagate(x.rec, date)
      if (!pv || !pv.position) continue
      eciToLocal(pv.position, tmp, 0)
      x.local.set(tmp[0], tmp[1], tmp[2])
      _x.copy(x.poi.position)
      x.poi.position.copy(x.local).applyQuaternion(_q).add(earth.world)
      if (x.placed) x.poi.delta.subVectors(x.poi.position, _x)
      x.placed = true
      if (!x.model) continue
      // Model: on within modelRangeKm; dot off once the model is a few px.
      const dist = camOrigin.distanceTo(x.poi.position)
      const px = ((x.model.userData.size / 1000) / Math.max(dist, 1e-6)) * focal
      x.model.visible = dist < cfg.modelRangeKm
      if (px > cfg.modelDotOffPx) x.set?.hideDot.add(x.index)
      else x.set?.hideDot.delete(x.index)
      if (!x.model.visible) continue
      upgradeCraft(x.model, x.spec.key) // detailed NASA model on first approach (once)
      x.world.copy(x.poi.position)
      // Orientation: +x along velocity, +y away from Earth (LVLH); Hubble: inertial.
      _y.copy(x.local).normalize().applyQuaternion(_q)
      if (x.spec.key === 'hst') x.model.quaternion.set(0.2, 0.5, 0.1, 0.84).normalize()
      else {
        eciToLocal(pv.velocity, tmp, 0)
        _x.set(tmp[0], tmp[1], tmp[2]).applyQuaternion(_q)
        _x.addScaledVector(_y, -_x.dot(_y)).normalize()
        _z.crossVectors(_x, _y)
        x.model.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z))
      }
      setCraftLight(x.model, Math.max(sunlit(x.local.x, x.local.y, x.local.z, sx, sy, sz, R), 0.05))
    }

    // Track: refresh when sim time moved > 20 s or jumped.
    const iss = named.find((x) => x.spec.key === 'iss')
    if (iss && Math.abs(nowMs - trackAt) > 20000) {
      trackAt = nowMs
      const periodMs = ((2 * Math.PI) / iss.rec.no) * 60000 // no: rad/min
      const arr = trackGeo.attributes.position.array
      for (let k = 0; k < cfg.trackPoints; k += 1) {
        const pv = propagate(iss.rec, new Date(nowMs + (k / (cfg.trackPoints - 1) - 0.5) * periodMs))
        if (!pv || !pv.position) continue
        p.x = pv.position.x
        p.y = pv.position.y
        p.z = pv.position.z
        eciToLocal(p, arr, k * 3)
      }
      trackGeo.attributes.position.needsUpdate = true
    }
    track.visible = Boolean(iss) && camDist < cfg.trackVisibleKm
  }

  const dispose = () => {
    disposed = true
    earth.tiltGroup.remove(root)
    named.forEach((x) => {
      if (!x.model) return
      untrackAnchor(x.model)
      scene.remove(x.model)
      disposeCraft(x.model)
    })
    sets.forEach((s) => {
      s.points.geometry.dispose()
      s.points.material.dispose()
    })
    trackGeo.dispose()
    track.material.dispose()
    setPoiGroup('satellites', [])
  }

  return { update, dispose }
}
