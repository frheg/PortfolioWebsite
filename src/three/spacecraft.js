// Interstellar probes (Voyager 1/2, New Horizons) + the heliopause they crossed.
// Probes: JPL Horizons heliocentric state (ecliptic J2000, AU, AU/day) at EPOCH, coasting in a straight line —
// they're far past their last flybys, so this holds to well under 0.1 AU for years. Beacon dot + label;
// real-size model up close (craftModels.js), dish toward Earth. + James Webb around Sun–Earth L2.
// Heliosphere: faint rim-lit shell, nose toward the interstellar wind, tail drawn out (shape is a sketch;
// the crossing markers sit where the Voyagers actually crossed).
import * as THREE from 'three'
import { scaledPoints } from './frameGovernor'
import { origin, trackAnchor, untrackAnchor } from './floatingOrigin'
import { getSolarCollisionBodies, setPoiGroup } from './solarSystemRuntime'
import { starUniforms } from './starMaterial'
import { buildCraft, disposeCraft, upgradeCraft } from './craftModels'
import { AU_KM } from './galaxyFrame'

const MODEL_RANGE_KM = 50_000
const _x = new THREE.Vector3()
const _y = new THREE.Vector3()
const _z = new THREE.Vector3()
const _m = new THREE.Matrix4()

const EPOCH_J2000_DAYS = (Date.UTC(2026, 11, 1) - Date.UTC(2000, 0, 1, 12)) / 86400000 // 2026-12-01 00:00

export const PROBES = [
  {
    key: 'voyager1', name: 'Voyager 1',
    r: [-32.23593607, -137.30413138, 99.34160619], v: [-1.195095e-3, -7.861239e-3, 5.678084e-3],
    crossed: { au: 121.6, date: '25. august 2012' },
    facts: ['Skutt opp 5. september 1977', 'Lengst unna av alt menneskeskapt', 'Ett lysdøgn fra Jorden: 18. november 2026', 'Har med seg gullplata med lyder og bilder fra Jorden'],
  },
  {
    key: 'voyager2', name: 'Voyager 2',
    r: [40.03835980, -105.79340842, -90.10199188], v: [2.427687e-3, -5.394393e-3, -6.535460e-3],
    crossed: { au: 119.0, date: '5. november 2018' },
    facts: ['Skutt opp 20. august 1977', 'Eneste sonde som har besøkt Uranus og Neptun', 'På vei sørover, ut av ekliptikkplanet'],
  },
  {
    key: 'newhorizons', name: 'New Horizons',
    r: [21.03413283, -62.71575201, 2.30783165], v: [3.064429e-3, -7.209828e-3, 2.837263e-4],
    facts: ['Skutt opp 19. januar 2006', 'Første besøk hos Pluto: 14. juli 2015', 'Fløy forbi Arrokoth 1. januar 2019, fjerneste objekt besøkt'],
  },
]

// James Webb: halo orbit around Sun–Earth L2 (1,5 million km beyond Earth; loop ~6 months, rounded amplitudes).
const JWST = {
  key: 'jwst', name: 'James Webb-teleskopet', l2Km: 1_500_000, haloKm: [800_000, 250_000], periodDays: 182,
  facts: ['Største romteleskop: 6,5 m speil av 18 gullbelagte segmenter', 'Går i bane rundt L2, 1,5 millioner km fra Jorden', 'Solskjermen (tennisbane-stor) holder teleskopet på −233 °C', 'Skutt opp 25. desember 2021'],
}

// Heliopause nose: upwind of the interstellar flow (ecliptic λ 255.4°, β 5.2°), ~120 AU.
const NOSE_LON = 255.4
const NOSE_LAT = 5.2
const NOSE_AU = 120
const TAIL_FACTOR = 1.5 // r(θ) = nose · (1 + this·((1 − cos θ)/2)^1.5) → ×2.5 straight downwind
const VISIBLE_FROM_AU = [35, 90] // shell fades in with distance from the Sun

const eclToScene = (x, y, z, out) => out.set(x * AU_KM, z * AU_KM, -y * AU_KM)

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

const SHELL_VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vNormalW;
varying vec3 vPosR;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosR = w.xyz; // render space: camera at 0
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
  #include <logdepthbuf_vertex>
}
`

const SHELL_FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform float uFade;
varying vec3 vNormalW;
varying vec3 vPosR;
void main() {
  #include <logdepthbuf_fragment>
  // Rim: brightest where the line of sight grazes the shell (long path through the thin boundary).
  float rim = 1.0 - abs(dot(normalize(vNormalW), normalize(-vPosR)));
  gl_FragColor = vec4(uColor * pow(rim, 4.0) * uFade, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function buildShell() {
  const geometry = new THREE.SphereGeometry(1, 96, 48)
  const nose = new THREE.Vector3()
  const lon = THREE.MathUtils.degToRad(NOSE_LON)
  const lat = THREE.MathUtils.degToRad(NOSE_LAT)
  eclToScene(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat), nose).normalize()
  const p = geometry.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i)
    const k = (1 - v.dot(nose)) / 2 // 0 at the nose, 1 straight downwind
    v.multiplyScalar(NOSE_AU * AU_KM * (1 + TAIL_FACTOR * Math.pow(k, 1.5)))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.computeVertexNormals()
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0.45, 0.6, 1.0).multiplyScalar(0.35) }, uFade: { value: 0 } },
    vertexShader: SHELL_VERT,
    fragmentShader: SHELL_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

export function createSpacecraft(scene) {
  const root = new THREE.Group()
  const sunWorld = new THREE.Vector3() // shell centred on the Sun (world 0)
  trackAnchor(root, sunWorld)
  scene.add(root)

  const shell = buildShell()
  root.add(shell)

  // One Points object, positions relative to the Sun (km fit float32 out to the heliopause).
  const geometry = new THREE.BufferGeometry()
  const DOTS = PROBES.length + 1 // + JWST (last)
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOTS * 3), 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DOTS * 3).fill(1), 3)) // 0 → dot off (model shows)
  const dots = new THREE.Points(
    geometry,
    scaledPoints(new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: getDot(), color: 0xdce4ff, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  )
  dots.frustumCulled = false
  root.add(dots)

  // Real-size models (metres → km), world-anchored; high-gain dish turned to Earth.
  const probes = PROBES.map((p) => ({
    def: p,
    model: buildCraft(p.key),
    world: new THREE.Vector3(),
    poi: { key: `probe_${p.key}`, kind: 'probe', name: p.name, position: new THREE.Vector3(), delta: new THREE.Vector3(), carryKm: 20, radius: 0.005, labelRange: 3000 * AU_KM, factsRange: 8 * AU_KM, facts: p.facts },
  }))

  // Heliopause crossings: along each Voyager's (radial) path at the measured distance.
  const crossings = PROBES.filter((p) => p.crossed).map((p) => {
    const dir = eclToScene(...p.r, new THREE.Vector3()).normalize()
    return {
      key: `hp_${p.key}`,
      kind: 'probe',
      name: `Heliopausen (${p.name})`,
      position: dir.multiplyScalar(p.crossed.au * AU_KM),
      radius: 0.005,
      labelRange: 600 * AU_KM,
      factsRange: 15 * AU_KM,
      facts: [`${p.name} krysset her ${p.crossed.date}, ${String(p.crossed.au).replace('.', ',')} AU fra Solen`, 'Grensen der solvinden møter gassen mellom stjernene', 'Utenfor: interstellart rom'],
    }
  })
  const jwst = {
    model: buildCraft(JWST.key),
    world: new THREE.Vector3(),
    poi: { key: `probe_${JWST.key}`, kind: 'probe', name: JWST.name, position: new THREE.Vector3(), delta: new THREE.Vector3(), carryKm: 20, radius: 0.01, labelRange: 2e7, factsRange: 2000, facts: JWST.facts },
  }
  ;[...probes, jwst].forEach(({ model, world }) => {
    if (!model) return
    model.scale.setScalar(0.001)
    model.visible = false
    trackAnchor(model, world)
    scene.add(model)
  })
  setPoiGroup('spacecraft', [...probes.map((p) => p.poi), jwst.poi, ...crossings])

  const update = (simDays) => {
    const dt = simDays - EPOCH_J2000_DAYS
    const arr = geometry.attributes.position.array
    const col = geometry.attributes.color.array
    const earth = getSolarCollisionBodies().find((b) => b.key === 'earth')
    probes.forEach(({ def, world, poi, model }, i) => {
      eclToScene(def.r[0] + def.v[0] * dt, def.r[1] + def.v[1] * dt, def.r[2] + def.v[2] * dt, world)
      if (poi.placed) poi.delta.subVectors(world, poi.position)
      poi.placed = true
      poi.position.copy(world)
      arr[i * 3] = world.x
      arr[i * 3 + 1] = world.y
      arr[i * 3 + 2] = world.z
      let dotOn = 1
      if (model) {
        const dist = origin.distanceTo(world)
        model.visible = dist < MODEL_RANGE_KM
        if (model.visible) upgradeCraft(model, def.key)
        if (model.visible && earth) {
          _x.subVectors(earth.position, world).normalize()
          _y.set(0, 1, 0).addScaledVector(_x, -_x.y).normalize()
          model.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z.crossVectors(_x, _y)))
        }
        if (((model.userData.size / 1000) / Math.max(dist, 1e-6)) * starUniforms.uFocalPx.value > 4) dotOn = 0
      }
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = dotOn
    })
    // JWST: Earth + L2 + halo loop; sunshield (model −y) to the Sun, mirror (+x) in the ecliptic.
    if (earth) {
      _x.copy(earth.position).normalize() // Sun → Earth = away from the Sun
      _z.crossVectors(_x, _y.set(0, 1, 0)).normalize()
      const ph = (simDays / JWST.periodDays) * Math.PI * 2
      _m.identity()
      const w = jwst.world
      const prev = jwst.poi.placed ? _y.copy(w) : null
      w.copy(earth.position).addScaledVector(_x, JWST.l2Km).addScaledVector(_z, Math.sin(ph) * JWST.haloKm[0])
      w.y += Math.cos(ph) * JWST.haloKm[1]
      if (prev) jwst.poi.delta.subVectors(w, prev)
      jwst.poi.placed = true
      jwst.poi.position.copy(w)
      const j = PROBES.length
      arr[j * 3] = w.x
      arr[j * 3 + 1] = w.y
      arr[j * 3 + 2] = w.z
      const dist = origin.distanceTo(w)
      jwst.model.visible = dist < MODEL_RANGE_KM
      if (jwst.model.visible) {
        upgradeCraft(jwst.model, JWST.key)
        _y.copy(w).normalize() // model +y: away from the Sun
        _x.set(0, 1, 0).cross(_y).normalize() // mirror axis in the ecliptic plane
        jwst.model.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z.crossVectors(_x, _y)))
      }
      col[j * 3] = col[j * 3 + 1] = col[j * 3 + 2] = (0.021 / Math.max(dist, 1e-6)) * starUniforms.uFocalPx.value > 4 ? 0 : 1
    }
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.color.needsUpdate = true
    const fromSunAU = origin.length() / AU_KM
    shell.material.uniforms.uFade.value = THREE.MathUtils.smoothstep(fromSunAU, VISIBLE_FROM_AU[0], VISIBLE_FROM_AU[1])
    shell.visible = shell.material.uniforms.uFade.value > 0.001
  }

  const dispose = () => {
    untrackAnchor(root)
    scene.remove(root)
    shell.geometry.dispose()
    shell.material.dispose()
    geometry.dispose()
    dots.material.dispose()
    ;[...probes, jwst].forEach(({ model }) => {
      if (!model) return
      untrackAnchor(model)
      scene.remove(model)
      disposeCraft(model)
    })
    setPoiGroup('spacecraft', [])
  }

  return { update, dispose }
}
