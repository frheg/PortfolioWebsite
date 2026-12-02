// Constellation figures: faint lines between the real catalog stars + names, seen from near Earth only.
// Lines join each star's direction from the eye (pc positions, RTE like the star points), drawn on a far sky shell:
// depth-tested → the ground and planets hide them; they stop short of each star. Faded by distance from Earth
// (full in orbit, gone by the Moon), by a sunlit sky, and by the info level (C).
// Data: public/data/constellations.json (scripts/build-star-catalog.mjs; d3-celestial figures, BSD-3).
import * as THREE from 'three'
import { spaceConfig } from './spaceConfig'
import { PC_KM, raDecToScene } from './galaxyFrame'
import { origin } from './floatingOrigin'
import { starUniforms } from './starMaterial'
import { getSolarCollisionBodies, setPoiGroup } from './solarSystemRuntime'
import { getInfoLevel } from './infoLevel'
import { constellationNames } from '../data/constellationNames'

const cfg = spaceConfig.galaxy.constellations
const SKY_KM = 1e18 // shell radius: beyond everything that writes depth, well inside the far plane

const VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 other;
uniform vec3 uCamHigh;
uniform vec3 uCamLow;
uniform float uGap;
varying float vAlpha;

void main() {
  vec3 a = normalize((position - uCamHigh) - uCamLow);
  vec3 b = normalize((other - uCamHigh) - uCamLow);
  float ang = acos(clamp(dot(a, b), -1.0, 1.0));
  vec3 dir = normalize(mix(a, b, min(uGap / max(ang, 1e-9), 0.45)));
  vAlpha = smoothstep(2.2 * uGap, 4.0 * uGap, ang); // too short on screen → gone
  vec3 v = mat3(viewMatrix) * (dir * ${SKY_KM.toExponential()});
  gl_Position = projectionMatrix * vec4(v, 1.0);
  #include <logdepthbuf_vertex>
}
`

const FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(uColor * uOpacity * vAlpha, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export async function loadConstellations() {
  const res = await fetch(`${import.meta.env.BASE_URL}data/constellations.json`)
  if (!res.ok) throw new Error('constellations fetch failed')
  return res.json()
}

const smoothstep = THREE.MathUtils.smoothstep
const _rel = new THREE.Vector3()
const _oc = new THREE.Vector3()
const _sun = new THREE.Vector3()

/** catalog: loadStarCatalog() result. figures: loadConstellations(). memberOf: star index → constellation name. */
export function createConstellations(scene, catalog, figures) {
  const { positions } = catalog
  const count = figures.reduce((n, f) => n + f.seg.length, 0)
  const pos = new Float32Array(count * 3)
  const other = new Float32Array(count * 3)
  const memberOf = new Map()
  let v = 0
  for (const f of figures) {
    for (let j = 0; j < f.seg.length; j += 2) {
      const [a, b] = [f.seg[j], f.seg[j + 1]]
      pos.set(positions.subarray(a * 3, a * 3 + 3), v * 3)
      other.set(positions.subarray(b * 3, b * 3 + 3), v * 3)
      pos.set(positions.subarray(b * 3, b * 3 + 3), v * 3 + 3)
      other.set(positions.subarray(a * 3, a * 3 + 3), v * 3 + 3)
      v += 2
    }
    for (const i of f.seg) if (!memberOf.has(i)) memberOf.set(i, constellationNames[f.id] ?? f.id)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geometry.setAttribute('other', new THREE.BufferAttribute(other, 3))
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uCamHigh: { value: new THREE.Vector3() },
      uCamLow: { value: new THREE.Vector3() },
      uGap: { value: 0.01 },
      uColor: { value: new THREE.Color(...cfg.color) },
      uOpacity: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const lines = new THREE.LineSegments(geometry, material)
  lines.frustumCulled = false // pc-space geometry
  lines.matrixAutoUpdate = false
  lines.visible = false
  const hi = material.uniforms.uCamHigh.value
  const lo = material.uniforms.uCamLow.value
  lines.onBeforeRender = () => {
    _rel.copy(origin).divideScalar(PC_KM) // catalog chunk = Sun
    hi.set(Math.fround(_rel.x), Math.fround(_rel.y), Math.fround(_rel.z))
    lo.set(_rel.x - hi.x, _rel.y - hi.y, _rel.z - hi.z)
  }
  scene.add(lines)

  // Names: far points in the figure's label direction. Hidden below the horizon (ray hits Earth).
  const earth = { position: new THREE.Vector3(), radius: 0, valid: false }
  let fade = 0
  const aboveHorizon = (dir) => {
    if (!earth.valid) return 1
    _oc.subVectors(origin, earth.position)
    const b = _oc.dot(dir)
    return b < 0 && b * b - (_oc.lengthSq() - earth.radius * earth.radius) > 0 ? 0 : 1
  }
  setPoiGroup(
    'constellations',
    figures.map((f, k) => {
      const dir = new THREE.Vector3(...raDecToScene(f.label[0], f.label[1]))
      const rankK = cfg.labelOpacity[f.rank - 1] ?? 0.7
      return {
        key: `con_${k}`,
        kind: 'constellation',
        bodyKey: 'earth', // shown from the ground too (Earth focus)
        name: constellationNames[f.id] ?? f.id,
        position: dir.clone().multiplyScalar(SKY_KM),
        radius: 0,
        labelRange: Infinity,
        labelVisibility: () => (fade > 0.01 ? fade * rankK * aboveHorizon(dir) : 0),
        facts: [],
      }
    })
  )

  /** isExplore: free flight only (scroll pages pass Earth too). */
  const update = (deltaSeconds, isExplore) => {
    const bodies = getSolarCollisionBodies()
    const e = bodies.find((b) => b.key === 'earth')
    let target = 0
    earth.valid = Boolean(e)
    if (e && isExplore && getInfoLevel() === 1) {
      earth.position.copy(e.position)
      earth.radius = e.radius
      _oc.subVectors(origin, e.position)
      const d = _oc.length()
      const near = 1 - smoothstep(d, cfg.fadeStartKm, cfg.fadeEndKm)
      // Sun elevation at the camera (sin) → bright sky low down hides them.
      const sun = bodies.find((b) => b.key === 'sun')
      if (sun) _sun.copy(sun.position)
      else _sun.set(0, 0, 0)
      _sun.sub(e.position).normalize()
      const day = smoothstep(_oc.dot(_sun) / Math.max(d, 1e-9), -0.1, 0.05) * (1 - smoothstep(d - e.radius, ...cfg.dayAltKm))
      target = near * (1 - day)
    }
    fade += (target - fade) * (1 - Math.exp(-cfg.fadeRate * deltaSeconds))
    if (target === 0 && fade < 0.002) fade = 0
    material.uniforms.uOpacity.value = cfg.opacity * fade
    material.uniforms.uGap.value = cfg.gapPx / starUniforms.uFocalPx.value
    lines.visible = fade > 0
  }

  const dispose = () => {
    scene.remove(lines)
    geometry.dispose()
    material.dispose()
    setPoiGroup('constellations', [])
  }

  return { update, dispose, memberOf }
}
