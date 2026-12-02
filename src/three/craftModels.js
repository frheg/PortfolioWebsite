// Spacecraft models, true size in metres (scale 0.001 → km). Frame: +x = forward (satellites: flight direction;
// probes: high-gain dish → Earth), +y = up (away from Earth), +z = right. JWST: own frame (model −y = Sun side).
// First a primitive stand-in (instant); detailed NASA 3D Resources model (GLB, Draco) swaps in on first approach
// (upgradeCraft): re-centred, scaled to true size, axes mapped to our frame, meshes merged per material.
// buildCraft(key) → Group (own materials: per-instance shadow dimming) | null.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const glbUrls = import.meta.glob('../assets/craft/*.glb', { query: '?url', import: 'default', eager: true })
// Colours by material name (first match): [pattern, hex, metalness, roughness]. The ISS file is all one grey;
// JWST's are near-black + emissive (meant for another renderer) → real looks under our Sun light.
const ISS_COLORS = [
  [/^lambert7SG/, 0xb8823a, 0.45, 0.35], // solar array wings (gold-brown)
  [/^anisotropic1SG/, 0xa2a7ae, 0.75, 0.35], // truss
  [/^(apollohorns|soyuz_blinn4SG)/, 0xf1f1ec, 0.05, 0.75], // radiators
  [/^blinn3SG/, 0xcfd3d8, 0.5, 0.4], // silver blankets
  [/^(blinn1SG|lambert3SG|initialShading|lambert6SG|lambert4SG)/, 0xe6e3dc, 0.1, 0.6], // pressurised modules
  [/./, 0x9aa48c, 0.2, 0.6], // Soyuz / Progress, small parts
]
const JWST_COLORS = [
  [/omnimirror/, 0xcfd3d8, 0.8, 0.2],
  [/mirror_blinn/, 0xd9a83a, 0.75, 0.2], // 18 gold-coated segments
  [/shld_silv|silver/, 0xc3c7cd, 0.7, 0.3],
  [/shld_pink|pink|pmli/, 0xb998ad, 0.45, 0.35], // sunshield, Sun side (Kapton, pink-silver)
  [/gold/, 0xc8a24a, 0.6, 0.3],
  [/sacells/, 0x1b2440, 0.3, 0.4],
  [/whitepaint/, 0xeeeeee, 0.05, 0.6],
  [/alu|alum|ssm/, 0x9aa3ad, 0.7, 0.35],
  [/./, 0x2c2c31, 0.25, 0.5], // black blankets, graphite, paint
]

// file, scale to metres, model→frame rotation (Euler), parts to drop (node or material name), colours.
const NASA = {
  iss: { file: 'iss', scale: 2.38, rot: [0, 0, -Math.PI / 2], drop: /^(bendedtru|pCylinder|bendedtruss_bli1)/, colors: ISS_COLORS }, // model y = along modules → +x
  hst: { file: 'hubble', scale: 0.0251, rot: [0, 0, -Math.PI / 2] }, // model y = optical axis → +x
  voyager1: { file: 'voyager', scale: 1, rot: [0, 0, -Math.PI / 2] }, // model +y = dish → +x (Earth)
  voyager2: { file: 'voyager', scale: 1, rot: [0, 0, -Math.PI / 2] },
  jwst: { file: 'jwst', scale: 0.96, rot: [0, 0, 0], colors: JWST_COLORS }, // kept: −y = sunshield's Sun side, +x = mirror
}

// Recoloured copy of a model material (no texture): colour, metal, roughness from the table; no self-glow.
function recolor(material, colors) {
  const name = material.name.split(':').pop()
  const hit = colors.find(([re]) => re.test(name))
  const m = new THREE.MeshStandardMaterial({ name: material.name, color: hit[1], metalness: hit[2], roughness: hit[3] })
  return m
}

let cellTextures = null
// Solar cell grids: blue (Hubble, Tiangong) and gold-brown (ISS wings).
function cells() {
  if (cellTextures) return cellTextures
  const make = (bg, line) => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 64, 64)
    ctx.strokeStyle = line
    ctx.lineWidth = 2
    for (let i = 0; i <= 64; i += 16) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, 64)
      ctx.moveTo(0, i)
      ctx.lineTo(64, i)
      ctx.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  }
  cellTextures = { blue: make('#16224a', '#5a6a9a'), gold: make('#5a4020', '#a8844a') }
  return cellTextures
}

const mat = (color, metalness = 0.1, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, flatShading: true, ...extra })
const solar = (kind, lx, lz) => {
  const t = cells()[kind].clone()
  t.repeat.set(lx / 2.5, lz / 2.5)
  t.needsUpdate = true
  return mat(0xffffff, 0.35, 0.35, { map: t })
}

function add(group, geometry, material, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  group.add(m)
  return m
}
const HALF_PI = Math.PI / 2
// Cylinder along x / z (CylinderGeometry is along y).
const cylX = (g, r, x0, x1, material, y = 0, z = 0, seg = 18) => add(g, new THREE.CylinderGeometry(r, r, x1 - x0, seg), material, [(x0 + x1) / 2, y, z], [0, 0, HALF_PI])
const cylZ = (g, r, z0, z1, material, x = 0, y = 0, seg = 18) => add(g, new THREE.CylinderGeometry(r, r, z1 - z0, seg), material, [x, y, (z0 + z1) / 2], [HALF_PI, 0, 0])
const box = (g, sx, sy, sz, material, pos) => add(g, new THREE.BoxGeometry(sx, sy, sz), material, pos)
// Parabolic dish facing +x, diameter d.
function dish(g, d, material, pos) {
  const pts = []
  const r = d / 2
  const f = d * 0.45
  for (let i = 0; i <= 10; i += 1) {
    const x = (i / 10) * r
    pts.push(new THREE.Vector2(x, (x * x) / (4 * f)))
  }
  const m = add(g, new THREE.LatheGeometry(pts, 28), material, pos, [0, 0, -HALF_PI])
  m.material.side = THREE.DoubleSide
  return m
}

function iss() {
  const g = new THREE.Group()
  const white = mat(0xe6e6e2, 0.05, 0.7)
  const truss = mat(0x9ea3aa, 0.7, 0.45)
  const radiator = mat(0xf4f4f0, 0.0, 0.8)
  box(g, 4.5, 4.5, 100, truss, [0, 3, 0]) // integrated truss, port–starboard
  for (const zc of [-50, -35, 35, 50]) {
    for (const sx of [-1, 1]) box(g, 33, 0.12, 11.6, solar('gold', 33, 11.6), [sx * 19, 3, zc]) // solar array wings
    box(g, 2.5, 2.5, 3, truss, [0, 3, zc])
  }
  for (const zc of [-22, 22]) box(g, 13, 0.12, 9, radiator, [0, -8, zc]) // heat radiators
  // Pressurised modules along the flight direction, labs off Harmony.
  cylX(g, 2.1, -40, -27, white) // Zvezda
  cylX(g, 2.05, -27, -14, white) // Zarya
  cylX(g, 2.3, -14, -7, white) // Unity
  cylX(g, 2.15, -7, 1.5, white) // Destiny
  cylX(g, 2.2, 1.5, 8.7, white) // Harmony
  cylZ(g, 2.2, 2, 9, white, 5) // Columbus
  cylZ(g, 2.2, -13, -2, white, 5) // Kibo
  box(g, 5, 1.2, 5, truss, [5, 0, -16]) // Kibo exposed facility
  cylZ(g, 2.2, -9, -2, white, -10) // Tranquility
  add(g, new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, 0, HALF_PI), mat(0xc9ccd2, 0.4, 0.3), [-10, -2.4, -6], [Math.PI, 0, 0]) // Cupola
  for (const sz of [-1, 1]) box(g, 3, 0.1, 10, solar('blue', 3, 10), [-37, 0, sz * 7.5]) // Zvezda arrays
  cylX(g, 1.35, -47, -40, mat(0xb9bdb0, 0.2, 0.6)) // docked Progress
  g.userData.size = 109
  return g
}

function tiangong() {
  const g = new THREE.Group()
  const white = mat(0xe8e8e4, 0.05, 0.7)
  cylX(g, 1.4, -8.3, -2, white) // Tianhe small cabin
  cylX(g, 2.1, -2, 8.3, white) // Tianhe large cabin
  add(g, new THREE.SphereGeometry(1.4, 14, 10), white, [9.6, 0, 0]) // docking node
  cylZ(g, 2.1, 2, 20, white, 9.6) // Wentian
  cylZ(g, 2.1, -20, -2, white, 9.6) // Mengtian
  for (const zc of [-19, 19]) for (const sx of [-1, 1]) box(g, 27, 0.1, 4.2, solar('blue', 27, 4.2), [9.6 + sx * 15.5, 0, zc]) // big flexible wings
  for (const sz of [-1, 1]) box(g, 12, 0.1, 3, solar('blue', 12, 3), [-5, 0, sz * 4]) // core wings
  g.userData.size = 55
  return g
}

function hubble() {
  const g = new THREE.Group()
  const foil = mat(0xc9ccd2, 0.85, 0.28)
  cylX(g, 2.1, -6.6, 6.6, foil, 0, 0, 24) // tube + aft shroud
  add(g, new THREE.CylinderGeometry(2.2, 2.2, 0.08, 24), foil, [6.9, 1.4, 0], [0, 0, 0.6]) // aperture door, open
  for (const sz of [-1, 1]) {
    box(g, 7.1, 0.05, 2.6, solar('blue', 7.1, 2.6), [-1.2, 0, sz * 4.1])
    cylZ(g, 0.06, sz > 0 ? 2.1 : -2.8, sz > 0 ? 2.8 : -2.1, foil, -1.2)
  }
  for (const sy of [-1, 1]) dish(g, 1.3, mat(0xeeeeee, 0.1, 0.5), [-1, sy * 3.2, 0])
  g.userData.size = 13.2
  return g
}

function envisat() {
  const g = new THREE.Group()
  const gold = mat(0xc8a24a, 0.65, 0.35)
  box(g, 10, 4.6, 4.6, gold, [0, 0, 0])
  box(g, 14, 0.1, 5, solar('blue', 14, 5), [-12.5, 0, 0])
  box(g, 10, 0.3, 1.3, mat(0xdedede, 0.2, 0.6), [0, -2.6, 0]) // ASAR radar antenna (nadir)
  g.userData.size = 26
  return g
}

function voyager() {
  const g = new THREE.Group()
  const white = mat(0xf0f0ee, 0.05, 0.6)
  const metal = mat(0xa8adb5, 0.7, 0.4)
  dish(g, 3.66, white, [0.6, 0, 0]) // high-gain antenna → Earth
  add(g, new THREE.CylinderGeometry(0.9, 0.9, 0.47, 10), mat(0x2a2a2e, 0.3, 0.5), [0, 0, 0], [0, 0, HALF_PI]) // decagonal bus
  for (let k = 0; k < 3; k += 1) cylZ(g, 0.2, -2.2 - k * 0.55, -1.7 - k * 0.55, metal, -0.3) // RTGs
  cylZ(g, 0.025, 0.9, 13, metal, -0.3) // magnetometer boom
  cylZ(g, 0.05, -3.4, -1.2, metal, -0.6, 0.4) // science boom
  box(g, 0.6, 0.5, 0.6, mat(0x6c6f76, 0.5, 0.5), [-0.6, 0.4, -3.5]) // scan platform
  g.userData.size = 13
  return g
}

function newHorizons() {
  const g = new THREE.Group()
  const gold = mat(0xc8a24a, 0.65, 0.35)
  const tri = new THREE.CylinderGeometry(1.2, 1.2, 0.7, 3)
  add(g, tri, gold, [0, 0, 0], [0, 0, HALF_PI])
  dish(g, 2.1, mat(0xf0f0ee, 0.05, 0.6), [0.45, 0, 0])
  cylZ(g, 0.25, -2.2, -1.1, mat(0x4a4c52, 0.5, 0.5), -0.2) // RTG
  g.userData.size = 2.7
  return g
}

function jwst() {
  const g = new THREE.Group()
  const shield = mat(0xb9a8c8, 0.5, 0.4)
  for (let k = 0; k < 5; k += 1) box(g, 21 - k * 0.6, 0.05, 14 - k * 0.4, shield, [-3, 0.35 * k, 0]) // 5-layer sunshield
  const gold = mat(0xd4a83a, 0.9, 0.25)
  add(g, new THREE.CylinderGeometry(3.25, 3.25, 0.3, 6), gold, [3, 4.2, 0], [0, 0, HALF_PI]) // 6.5 m mirror (+x)
  g.userData.size = 21
  return g
}

const BUILDERS = { iss, css: tiangong, hst: hubble, envisat, voyager1: voyager, voyager2: voyager, newhorizons: newHorizons, jwst }

/** Model for a craft key (metres; caller scales to km), or null. userData.size: largest extent (m). */
export function buildCraft(key) {
  const build = BUILDERS[key]
  if (!build) return null
  const g = build()
  g.traverse((o) => {
    if (o.isMesh) o.userData.baseColor = o.material.color.clone()
  })
  return g
}

let gltfLoader = null
const gltfCache = new Map() // file → Promise<prepared Group> (shared geometry; materials cloned per instance)

// Load + prepare once per file: drop stray parts, bake transforms, merge per material, centre, true scale, axes.
function loadPrepared(spec) {
  if (!gltfCache.has(spec.file)) {
    gltfLoader ??= new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(`${import.meta.env.BASE_URL}draco/`))
    const url = glbUrls[`../assets/craft/${spec.file}.glb`]
    gltfCache.set(
      spec.file,
      gltfLoader.loadAsync(url).then((gltf) => {
        const root = gltf.scene
        root.updateMatrixWorld(true)
        const byMaterial = new Map()
        const recolored = new Map() // original material → recoloured
        root.traverse((o) => {
          if (!o.isMesh || (spec.drop && (spec.drop.test(o.name) || spec.drop.test(o.material.name)))) return
          if (spec.colors) {
            if (!recolored.has(o.material)) recolored.set(o.material, recolor(o.material, spec.colors))
            o.material = recolored.get(o.material)
          }
          const geo = o.geometry.clone().applyMatrix4(o.matrixWorld)
          for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k)
          const sig = `${o.material.uuid}|${Object.keys(geo.attributes).sort().join(',')}|${geo.index ? 1 : 0}`
          if (!byMaterial.has(sig)) byMaterial.set(sig, { material: o.material, geos: [] })
          byMaterial.get(sig).geos.push(geo)
        })
        const inner = new THREE.Group()
        const box = new THREE.Box3()
        for (const { material, geos } of byMaterial.values()) {
          const merged = geos.length > 1 ? mergeGeometries(geos) : geos[0]
          if (!merged) continue
          merged.computeBoundingBox()
          box.union(merged.boundingBox)
          inner.add(new THREE.Mesh(merged, material))
        }
        const c = box.getCenter(new THREE.Vector3())
        inner.children.forEach((m) => m.geometry.translate(-c.x, -c.y, -c.z))
        inner.scale.setScalar(spec.scale)
        inner.rotation.set(...spec.rot)
        return inner
      })
    )
  }
  return gltfCache.get(spec.file)
}

/** Swap the stand-in for the detailed NASA model (once; no-op if none). */
export function upgradeCraft(group, key) {
  const spec = NASA[key]
  if (!spec || group.userData.upgrading) return
  group.userData.upgrading = true
  loadPrepared(spec)
    .then((prepared) => {
      if (group.userData.disposed) return
      const inner = prepared.clone()
      inner.traverse((o) => {
        if (!o.isMesh) return
        o.material = o.material.clone()
        o.material.side = THREE.DoubleSide // thin panels are often single-sided in these models
        o.userData.baseColor = o.material.color.clone()
        o.userData.shared = true // geometry shared between instances (Voyager 1/2)
      })
      const old = [...group.children]
      group.add(inner)
      old.forEach((o) => {
        group.remove(o)
        disposeCraft(o)
      })
      if (group.userData.light !== undefined) setCraftLight(group, group.userData.light)
    })
    .catch((error) => console.warn(`Craft model ${key} unavailable:`, error))
}

/** Shadow dimming (eclipse): 0 = dark, 1 = full sun. Materials are per model. */
export function setCraftLight(group, k) {
  group.userData.light = k
  group.traverse((o) => {
    if (o.isMesh) o.material.color.copy(o.userData.baseColor).multiplyScalar(k)
  })
}

export function disposeCraft(group) {
  group.userData.disposed = true
  group.traverse((o) => {
    if (!o.isMesh) return
    if (!o.userData.shared) o.geometry.dispose()
    o.material.map?.dispose()
    o.material.dispose()
  })
}
