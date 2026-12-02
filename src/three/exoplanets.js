// Exoplanets (data: exoplanets.js) on their real orbits around the host star. A system is built when the camera
// comes within activatePc of its host and dropped when it leaves. Kepler orbits on sim time; orbital plane from the
// measured inclination vs the sky (transiting planets: edge-on from Earth), node + periapsis seeded per system.
// Stand-in surfaces: solar-system maps × tint, lit by the host's colour (bodyLod lightFrom), hot worlds glow.
// Faint orbit lines (hidden in the clean view), debris disks, labels + facts, collision while active.
import * as THREE from 'three'
import { exoplanetSystems } from '../data/exoplanets'
import { pulsars, starSystems } from '../data/deepSpaceObjects'
import { createBodyLod } from './bodyLod'
import { AU_KM, PC_KM, raDecToScene, temperatureToRgb } from './galaxyFrame'
import { origin, trackAnchor, untrackAnchor } from './floatingOrigin'
import { getSimulatedDateMs } from './ephemerisTime'
import { getDeepBodies, setDeepBodies, setPoiGroup } from './solarSystemRuntime'
import { starUniforms } from './starMaterial'
import { getInfoLevel } from './infoLevel'
import { mulberry32 } from './deepSpace'
import { spaceConfig } from './spaceConfig'
import mercuryUrl from '../assets/Models/solar/mercury/mercury.webp'
import marsUrl from '../assets/Models/solar/mars/mars.webp'
import moonUrl from '../assets/Models/solar/moon/moon.webp'
import jupiterUrl from '../assets/Models/solar/jupiter/jupiter.webp'
import saturnUrl from '../assets/Models/solar/saturn/saturno/saturn.webp'
import uranusUrl from '../assets/Models/solar/uranus/uranus.webp'
import neptuneUrl from '../assets/Models/solar/neptune/neptune.webp'
import ioUrl from '../assets/Models/solar/moons/io.webp'
import europaUrl from '../assets/Models/solar/moons/europa.webp'
import ganymedeUrl from '../assets/Models/solar/moons/ganymede.webp'
import callistoUrl from '../assets/Models/solar/moons/callisto.webp'

const cfg = spaceConfig.galaxy.exoplanets
const TEX = { mercury: mercuryUrl, mars: marsUrl, moon: moonUrl, jupiter: jupiterUrl, saturn: saturnUrl, uranus: uranusUrl, neptune: neptuneUrl, io: ioUrl, europa: europaUrl, ganymede: ganymedeUrl, callisto: callistoUrl }
const EARTH_RADIUS_KM = 6371
const JUPITER_R_EARTH = 11.21
const JUPITER_M_EARTH = 317.8
const DAY_MS = 86_400_000
const DEG = Math.PI / 180

const fmt = (n, digits = 0) => n.toLocaleString('nb-NO', { maximumFractionDigits: digits })
const smoothstep = THREE.MathUtils.smoothstep

function hostPc(host, catalog) {
  if (host.catalog) {
    const hit = catalog.names.find((n) => n.n === host.catalog)
    if (!hit) return null
    const p = catalog.positions
    return new THREE.Vector3(p[hit.i * 3], p[hit.i * 3 + 1], p[hit.i * 3 + 2])
  }
  const def = host.system ? starSystems.find((s) => s.key === host.system) : pulsars.find((s) => s.key === host.pulsar)
  return def ? new THREE.Vector3(...raDecToScene(def.ra, def.dec, def.dist)) : null
}

function planetFacts(p) {
  const giant = p.r > 6
  const year = p.P < 1 ? `${fmt(p.P * 24, 1)} timer` : p.P < 730 ? `${fmt(p.P, p.P < 10 ? 1 : 0)} dager` : `${fmt(p.P / 365.25, 1)} år`
  return [
    ...p.facts,
    giant ? `Radius: ${fmt(p.r / JUPITER_R_EARTH, 2)} × Jupiter` : `Radius: ${fmt(p.r, 2)} × Jorden`,
    p.m > 50 ? `Masse: ${fmt(p.m / JUPITER_M_EARTH, 2)} × Jupiter` : `Masse: ${fmt(p.m, 2)} × Jorden`,
    `Et år: ${year}`,
    `Avstand til stjernen: ${fmt(p.a, p.a < 1 ? 3 : 1)} AU`,
    ...(p.teq ? [`Temperatur: ~${fmt(Math.round(p.teq / 10) * 10)} K`] : []),
  ]
}

// Debris disk: flat annulus (AU), soft radial profile + clumps, additive.
const DISK_VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}
`
const DISK_FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform float uInner;
uniform float uOuter;
uniform float uGain;
varying vec2 vPos;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  #include <logdepthbuf_fragment>
  float r = length(vPos);
  float t = (r - uInner) / (uOuter - uInner);
  // Dust thins outward (∝ r⁻¹·⁵), soft inner edge, fades out by the outer radius.
  float a = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.45, 1.0, t)) * pow(uInner / max(r, uInner), 1.5);
  float n = noise(vec2(atan(vPos.y, vPos.x) * 9.0, r / uOuter * 40.0)) * 0.5 + noise(vPos / uOuter * 30.0) * 0.5;
  gl_FragColor = vec4(uColor * a * (0.55 + 0.45 * n) * uGain, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export function createExoplanets(scene, catalog) {
  const loader = new THREE.TextureLoader()
  const textures = new Map() // key → { texture, users }
  const acquireTexture = (key) => {
    let entry = textures.get(key)
    if (!entry) {
      const texture = loader.load(TEX[key])
      texture.colorSpace = THREE.SRGBColorSpace
      entry = { texture, users: 0 }
      textures.set(key, entry)
    }
    entry.users += 1
    return entry.texture
  }
  const releaseTexture = (key) => {
    const entry = textures.get(key)
    if (!entry || (entry.users -= 1) > 0) return
    entry.texture.dispose()
    textures.delete(key)
  }

  const systems = exoplanetSystems
    .map((def) => {
      const pc = hostPc(def.host, catalog)
      if (!pc) {
        console.warn(`Exoplanet host not found: ${JSON.stringify(def.host)}`)
        return null
      }
      return { def, world: pc.clone().multiplyScalar(PC_KM), los: pc.clone().normalize(), live: null }
    })
    .filter(Boolean)

  const pois = () => setPoiGroup('exoplanets', systems.flatMap((s) => (s.live ? s.live.pois : [])))

  // Orbit frame: line of sight L (Sun → host). Sky-plane node direction seeded per system; each planet's normal is
  // the sky normal (−L) turned about the node by its inclination (90° → edge-on from Earth).
  const orbitBasis = (s, p, rand) => {
    const L = s.los
    const s1 = new THREE.Vector3().crossVectors(L, Math.abs(L.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize()
    const s2 = new THREE.Vector3().crossVectors(L, s1)
    const node = s1.multiplyScalar(Math.cos(s.node)).addScaledVector(s2, Math.sin(s.node))
    const incl = (p.i ?? 30 + rand() * 60) * DEG
    const normal = L.clone().negate().applyAxisAngle(node, incl)
    const peri = node.clone().applyAxisAngle(normal, rand() * Math.PI * 2)
    return { normal, P: peri, Q: new THREE.Vector3().crossVectors(normal, peri) }
  }

  const activate = (s) => {
    const def = s.def
    const rand = mulberry32(def.key.split('').reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261))
    s.node = rand() * Math.PI * 2
    const light = def.teff ? temperatureToRgb(def.teff).map((c) => c * cfg.lightIntensity) : cfg.pulsarLight
    const orbits = new THREE.Group()
    trackAnchor(orbits, s.world)
    scene.add(orbits)
    const planets = def.planets.map((p) => {
      const basis = orbitBasis(s, p, rand)
      const world = new THREE.Vector3()
      const radius = p.r * EARTH_RADIUS_KM
      const anchor = new THREE.Group()
      const tiltGroup = new THREE.Group()
      tiltGroup.rotation.z = (rand() - 0.5) * 0.4
      anchor.add(tiltGroup)
      const lod = createBodyLod(
        { key: `exo_${def.key}_${p.key}`, radius, beaconPx: cfg.beaconPx, beaconColor: cfg.beaconColor, lightFrom: s.world, lightColor: light, tint: p.look.tint, glow: p.look.glow },
        acquireTexture(p.look.tex),
        anchor,
        tiltGroup
      )
      trackAnchor(anchor, world)
      scene.add(anchor)
      // Orbit line (km, host-relative).
      const pts = []
      const b = p.a * Math.sqrt(1 - p.e * p.e)
      for (let k = 0; k <= cfg.orbitSegments; k += 1) {
        const E = (k / cfg.orbitSegments) * Math.PI * 2
        const x = p.a * (Math.cos(E) - p.e)
        const y = b * Math.sin(E)
        pts.push(basis.P.clone().multiplyScalar(x * AU_KM).addScaledVector(basis.Q, y * AU_KM))
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: cfg.orbitColor, transparent: true, opacity: cfg.orbitOpacity, depthWrite: false })
      )
      line.frustumCulled = false
      orbits.add(line)
      const body = { key: `exo_${def.key}_${p.key}`, kind: 'body', position: world, radius }
      const poi = {
        key: `exo_${def.key}_${p.key}`,
        kind: 'planet',
        name: p.name,
        position: world,
        radius,
        labelRange: Math.max(p.a * AU_KM * cfg.labelRangeOrbits, cfg.labelRangeMinAu * AU_KM),
        facts: planetFacts(p),
      }
      return { p, basis, world, anchor, lod, line, body, poi, phase: rand() * Math.PI * 2, locked: p.P < cfg.lockedBelowDays }
    })
    const disks = (def.disks ?? []).map((d) => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(d.inner, d.outer, 160, 6),
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: new THREE.Color(...d.color) }, uInner: { value: d.inner }, uOuter: { value: d.outer }, uGain: { value: cfg.diskGain * d.gain } },
          vertexShader: DISK_VERT,
          fragmentShader: DISK_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      )
      mesh.scale.setScalar(AU_KM)
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), planets[planets.length - 1].basis.normal)
      mesh.frustumCulled = false
      orbits.add(mesh)
      return mesh
    })
    s.live = { planets, orbits, disks, pois: planets.map((x) => x.poi), bodies: planets.map((x) => x.body) }
    setDeepBodies([...getDeepBodies(), ...s.live.bodies])
    pois()
  }

  const deactivate = (s) => {
    const live = s.live
    s.live = null
    live.planets.forEach((x) => {
      untrackAnchor(x.anchor)
      scene.remove(x.anchor)
      x.lod.dispose()
      x.line.geometry.dispose()
      x.line.material.dispose()
      releaseTexture(x.p.look.tex)
    })
    live.disks.forEach((m) => {
      m.geometry.dispose()
      m.material.dispose()
    })
    untrackAnchor(live.orbits)
    scene.remove(live.orbits)
    setDeepBodies(getDeepBodies().filter((b) => !live.bodies.includes(b)))
    pois()
  }

  const _o = new THREE.Vector3()
  let nextCheck = 0
  const update = (deltaSeconds) => {
    const now = performance.now() // wall clock: frame dt is capped (slow frames would delay activation)
    if (now >= nextCheck) {
      nextCheck = now + cfg.checkIntervalS * 1000
      for (const s of systems) {
        const d = _o.copy(origin).sub(s.world).length() / PC_KM
        if (!s.live && d < cfg.activatePc) activate(s)
        else if (s.live && d > cfg.activatePc * 1.3) deactivate(s)
      }
    }
    const days = getSimulatedDateMs() / DAY_MS
    const showOrbits = getInfoLevel() < 3
    for (const s of systems) {
      if (!s.live) continue
      const hostDist = _o.copy(origin).sub(s.world).length()
      for (const x of s.live.planets) {
        const { p, basis } = x
        // Kepler: mean → eccentric anomaly (Newton).
        const M = ((days / p.P) % 1) * Math.PI * 2 + x.phase
        let E = M
        for (let k = 0; k < 6; k += 1) E -= (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E))
        const xo = p.a * (Math.cos(E) - p.e)
        const yo = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E)
        x.world.copy(s.world).addScaledVector(basis.P, xo * AU_KM).addScaledVector(basis.Q, yo * AU_KM)
        // Tidally locked close-in planets keep one face to the star; others turn slowly.
        if (x.locked) x.lod.mesh.rotation.y = -Math.atan2(yo, xo)
        else x.lod.mesh.rotation.y += deltaSeconds * 0.05
        x.lod.update(x.world, origin, starUniforms.uFocalPx.value)
        // Orbit line: faint, fades out once the orbit is a speck or the camera is far beyond it.
        const k = 1 - smoothstep(hostDist / (p.a * AU_KM), cfg.orbitFade[0], cfg.orbitFade[1])
        x.line.visible = showOrbits && k > 0.01
        x.line.material.opacity = cfg.orbitOpacity * k
      }
    }
  }

  const dispose = () => {
    systems.forEach((s) => s.live && deactivate(s))
    setPoiGroup('exoplanets', [])
  }

  return { update, dispose }
}
