// Real photos of the iconic nebulae (data: nebulaPhotos.js, baked by scripts/build-nebula-photos.mjs).
// Seen from roughly where the photo was taken (Earth side) → layered billboards: the starless photo split by
// brightness into 3 depth layers (dark dust in front, bright gas behind) → slight parallax as you move.
// An occluder at the back hides what's behind (the photo shows that sky itself) + writes depth so far stars stay hidden.
// From the side / up close the photo fades into a 3D sprite cloud shaped from the same photo (deepSpace handle).
// Insets: sharper close-ups (Hubble, VLT) replacing part of a wide photo (own occluder: still right once the wide one
// has faded up close). Textures load on approach, drop a while after leaving.
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { nebulaPhotos } from '../data/nebulaPhotos'
import { PC_KM, raDecToScene } from './galaxyFrame'
import { origin } from './floatingOrigin'
import { starUniforms } from './starMaterial'
import { createSpriteCloud, gauss, mulberry32 } from './deepSpace'
import { spaceConfig } from './spaceConfig'

const cfg = spaceConfig.galaxy.nebulaPhotos
const deepCfg = spaceConfig.galaxy.deepSpace
const ktxUrls = import.meta.glob('../assets/nebulae/*.ktx2', { query: '?url', import: 'default', eager: true })
const shapeUrls = import.meta.glob('../assets/nebulae/*.shape.png', { query: '?url', import: 'default', eager: true })
const DEG = Math.PI / 180
const GRID = 4 // cells per side of each layer quad
const smoothstep = THREE.MathUtils.smoothstep

// Projected in pc, not km: at w ~ 1e13 (km) perspective-correct varyings lose float precision (uv tears per
// triangle). Same direction → same pixels; the true log depth (w in km) is written per fragment.
const VERT = /* glsl */ `
#include <common>
attribute float layer;
uniform vec3 uCamHigh;
uniform vec3 uCamLow;
uniform vec3 uFacing; // toward the Sun (pc frame)
uniform float uStep;  // layer spacing, pc (shrinks up close)
varying vec2 vUv;
varying float vLayer;
varying float vW;
void main() {
  vUv = uv;
  vLayer = layer;
  // Layers 0..2 front → back; 3 = occluder/depth just behind the back layer.
  float depth = layer > 2.5 ? 1.15 : layer - 1.0;
  vec3 rel = (position - uFacing * depth * uStep - uCamHigh) - uCamLow;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * rel, 1.0);
  vW = gl_Position.w;
}
`

const LOG_DEPTH = /* glsl */ `
uniform float logDepthBufFC;
varying float vW;
const float PC_KM = ${PC_KM.toExponential(8)};
`
const WRITE_DEPTH = 'gl_FragDepth = log2(1.0 + vW * PC_KM) * logDepthBufFC * 0.5;'

// Shared: soft frame edge, brightness bands (linear luminance) → layer weights.
const COMMON = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uShape;
uniform float uFade;
varying vec2 vUv;
varying float vLayer;
float edgeFade(vec2 uv, float f) {
  vec2 e = min(uv, 1.0 - uv);
  return smoothstep(0.0, f, min(e.x, e.y));
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`

const COLOR_FRAG = /* glsl */ `
#include <common>
${LOG_DEPTH}
${COMMON}
uniform float uGain;
uniform mat3 uInsetXf;  // this uv → inset uv
uniform float uInsetFade;
void main() {
  ${WRITE_DEPTH}
  vec3 c = texture2D(uMap, vUv).rgb;
  // Bands from a blurred mip: soft layer edges → no dark seams when parallax shifts the layers apart.
  float L = luma(textureLod(uMap, vUv, 3.5).rgb);
  float wf = 1.0 - smoothstep(0.015, 0.07, L); // dark → front
  float wb = smoothstep(0.07, 0.3, L);         // bright → back
  float w = vLayer < 0.5 ? wf : (vLayer > 1.5 ? wb : max(0.0, 1.0 - wf - wb));
  vec2 iuv = (uInsetXf * vec3(vUv, 1.0)).xy;
  float inset = uInsetFade * edgeFade(iuv, 0.2);
  gl_FragColor = vec4(c * w * edgeFade(vUv, 0.12) * (1.0 - inset) * uGain * uFade, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

// dst × (1 − α): glow or dust hides the sky glow behind. depthOnly: dust only (emission gas is see-through for
// stars, dark clouds aren't), α ≥ 0.5 → depth → stars behind fail the test.
const OCCLUDE_FRAG = /* glsl */ `
#include <common>
${LOG_DEPTH}
${COMMON}
uniform float uOcclusion;
uniform float uDepthOnly;
void main() {
  ${WRITE_DEPTH}
  float L = luma(texture2D(uMap, vUv).rgb);
  float dust = texture2D(uShape, vec2(vUv.x, 1.0 - vUv.y)).a;
  float cover = uDepthOnly > 0.5 ? dust : clamp(max(smoothstep(0.003, 0.03, L), dust), 0.0, 1.0);
  float a = uFade * uOcclusion * edgeFade(vUv, 0.12) * cover;
  if (uDepthOnly > 0.5 && a < 0.5) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`

const _rel = new THREE.Vector3()
const _v = new THREE.Vector3()

// Plane basis for a photo: right/up as printed (north `north`° left of vertical, east left), facing the Sun.
function photoFrame(photo, dist) {
  const center = new THREE.Vector3(...raDecToScene(photo.ra, photo.dec, dist))
  const facing = center.clone().normalize().negate()
  const flat = (v) => v.addScaledVector(facing, -v.dot(facing)).normalize()
  const north = flat(new THREE.Vector3(...raDecToScene(photo.ra, photo.dec + 0.01, dist)).sub(center))
  const east = flat(new THREE.Vector3(...raDecToScene(photo.ra + 0.01 / Math.cos(photo.dec * DEG), photo.dec, dist)).sub(center))
  const west = east.negate()
  const c = Math.cos(photo.north * DEG)
  const s = Math.sin(photo.north * DEG)
  const up = north.clone().multiplyScalar(c).addScaledVector(west, s)
  const right = west.clone().multiplyScalar(c).addScaledVector(north, -s)
  const halfW = dist * Math.tan((photo.fov[0] / 60) * DEG * 0.5)
  const halfH = dist * Math.tan((photo.fov[1] / 60) * DEG * 0.5)
  return { center, facing, right, up, halfW, halfH, dist }
}

// 3 colour layers + one back quad for occluder/depth, all in the plane (pc local to centre); the vertex shader
// pushes them apart along −facing by layer × uStep.
function buildGeometry(frame) {
  const { right, up, halfW, halfH } = frame
  const pos = []
  const uv = []
  const layer = []
  const index = []
  // Small grid: keeps each triangle modest (interpolation + clipping).
  const quad = (l) => {
    const base = pos.length / 3
    for (let j = 0; j <= GRID; j += 1) {
      for (let i = 0; i <= GRID; i += 1) {
        const u = i / GRID
        const v = j / GRID
        _v.copy(right).multiplyScalar((u * 2 - 1) * halfW).addScaledVector(up, (v * 2 - 1) * halfH)
        pos.push(_v.x, _v.y, _v.z)
        uv.push(u, v)
        layer.push(l)
      }
    }
    for (let j = 0; j < GRID; j += 1) {
      for (let i = 0; i < GRID; i += 1) {
        const a = base + j * (GRID + 1) + i
        index.push(a, a + 1, a + GRID + 2, a, a + GRID + 2, a + GRID + 1)
      }
    }
  }
  const make = (quads) => {
    pos.length = uv.length = layer.length = index.length = 0
    quads()
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setAttribute('layer', new THREE.Float32BufferAttribute(layer, 1))
    g.setIndex(index)
    return g
  }
  return {
    color: make(() => [0, 1, 2].forEach(quad)),
    back: make(() => quad(3)),
  }
}

function rteMesh(geometry, material, center) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.visible = false
  const u = material.uniforms
  mesh.onBeforeRender = () => {
    _rel.set(origin.x / PC_KM - center.x, origin.y / PC_KM - center.y, origin.z / PC_KM - center.z)
    u.uCamHigh.value.set(Math.fround(_rel.x), Math.fround(_rel.y), Math.fround(_rel.z))
    u.uCamLow.value.set(_rel.x - u.uCamHigh.value.x, _rel.y - u.uCamHigh.value.y, _rel.z - u.uCamHigh.value.z)
  }
  return mesh
}

// Photo-shaped sprite cloud for one target nebula (local pc to its chunk). glow: density ∝ √L, colour carries the
// rest (∝ L overall); dust: density ∝ dust². Depth: same banding as the layers (bright behind) + scatter.
function shapedCloud(frame, spread, img, mode, handle, count, seed) {
  const { width: tw, height: th, data } = img
  const lin = (v) => Math.pow(v / 255, 2.2)
  const edge = (u, v) => (1 - smoothstep(Math.abs(u), 0.75, 1)) * (1 - smoothstep(Math.abs(v), 0.75, 1))
  const weight = new Float64Array(tw * th)
  let total = 0
  for (let y = 0; y < th; y += 1) {
    for (let x = 0; x < tw; x += 1) {
      const p = y * tw + x
      const L = 0.2126 * lin(data[p * 4]) + 0.7152 * lin(data[p * 4 + 1]) + 0.0722 * lin(data[p * 4 + 2])
      const e = edge(((x + 0.5) / tw) * 2 - 1, 1 - ((y + 0.5) / th) * 2)
      weight[p] = (mode === 'dust' ? (data[p * 4 + 3] / 255) ** 2 : Math.sqrt(L)) * e
      total += weight[p]
    }
  }
  if (!(total > 0)) return null
  const cdf = new Float64Array(tw * th)
  let acc = 0
  for (let p = 0; p < weight.length; p += 1) cdf[p] = acc += weight[p] / total

  const rand = mulberry32(seed)
  const { center, right, up, facing, halfW, halfH } = frame
  const offset = new THREE.Vector3(center.x - handle.chunk.x, center.y - handle.chunk.y, center.z - handle.chunk.z)
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const tints = new Float32Array(count * 4)
  const texel = (2 * halfW) / tw
  let overlap = 0
  for (let i = 0; i < count; i += 1) {
    const r = rand()
    let lo = 0
    let hi = cdf.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cdf[mid] < r) lo = mid + 1
      else hi = mid
    }
    const x = lo % tw
    const y = (lo / tw) | 0
    const u = ((x + rand()) / tw) * 2 - 1
    const v = 1 - ((y + rand()) / th) * 2
    const rgb = [lin(data[lo * 4]), lin(data[lo * 4 + 1]), lin(data[lo * 4 + 2])]
    const L = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    const depth =
      mode === 'dust'
        ? -0.8 * spread * halfW + gauss(rand) * 0.12 * halfW
        : (smoothstep(L, 0.015, 0.3) - 0.5) * 2 * spread * halfW + gauss(rand) * 0.18 * halfW
    _v.copy(offset).addScaledVector(right, u * halfW).addScaledVector(up, v * halfH).addScaledVector(facing, -depth)
    positions.set([_v.x, _v.y, _v.z], i * 3)
    sizes[i] = texel * (1.6 + rand() * 1.6)
    if (mode === 'dust') tints.set([1, 1, 1, 1], i * 4)
    else {
      const k = 1 / Math.max(Math.sqrt(L), 1e-3)
      tints.set([rgb[0] * k, rgb[1] * k, rgb[2] * k, 1], i * 4)
    }
    overlap += (sizes[i] / halfW) ** 2
  }
  const gain = mode === 'dust' ? deepCfg.darkOpacity : (cfg.cloudGain * deepCfg.nebulaGain) / Math.max(overlap, 1)
  return createSpriteCloud(positions, sizes, tints, handle.chunk, gain, mode === 'dust')
}

async function loadShape(url) {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bitmap.width, bitmap.height) : document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

/** nebulae: photo target handles (key → handle): deepSpace nebulae + neighbour galaxies. */
export function createNebulaPhotos(scene, renderer, nebulae, isMobile) {
  const loader = new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}basis/`).setWorkerLimit(1)
  let ktxOk = true
  try {
    loader.detectSupport(renderer)
  } catch {
    ktxOk = false
  }
  let disposed = false
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  blank.needsUpdate = true

  const byKey = new Map()
  const photos = nebulaPhotos.map((photo) => {
    const parentDef = photo.inset ? nebulaPhotos.find((p) => p.key === photo.inset) : null
    const frame = photoFrame(photo, photo.dist ?? parentDef.dist)
    const { color, back } = buildGeometry(frame)
    const shared = {
      uCamHigh: { value: new THREE.Vector3() },
      uCamLow: { value: new THREE.Vector3() },
      uFacing: { value: frame.facing.clone() },
      uStep: { value: photo.spread * frame.halfW },
      uMap: { value: blank },
      uShape: { value: blank },
      uFade: { value: 0 },
    }
    const colorMat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uGain: { value: cfg.gain }, uInsetXf: { value: new THREE.Matrix3() }, uInsetFade: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: COLOR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const occludeMat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uOcclusion: { value: cfg.occlusion }, uDepthOnly: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: OCCLUDE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    const depthMat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uOcclusion: { value: cfg.occlusion }, uDepthOnly: { value: 1 } },
      vertexShader: VERT,
      fragmentShader: OCCLUDE_FRAG,
      colorWrite: false,
    })
    const meshes = [rteMesh(color, colorMat, frame.center), rteMesh(back, occludeMat, frame.center), rteMesh(back, depthMat, frame.center)]
    // Before the stars (they're depth-tested against the photo's depth), after the sky glow (separate pass).
    meshes.forEach((m, i) => {
      m.renderOrder = -20 + (i === 0 ? 1 : 0)
      scene.add(m)
    })
    const state = { photo, frame, meshes, shared, colorMat, texture: null, loading: false, fade: 0, farS: 0, parent: null, insets: [] }
    byKey.set(photo.key, state)
    return state
  })

  // Galaxies: their glow gives way inside the photo frame (faded by setPhotoFade).
  for (const s of photos) {
    Object.entries(s.photo.targets ?? {}).forEach(([key, mode]) => {
      if (mode === 'galaxy') nebulae.get(key)?.setFootprint(s.frame)
    })
  }

  // Parent uv → inset uv (planes nearly coincide: affine).
  for (const s of photos) {
    if (!s.photo.inset) continue
    const parent = byKey.get(s.photo.inset)
    s.parent = parent
    parent.insets.push(s)
    const P = parent.frame
    const I = s.frame
    const toInset = (u, v) => {
      _v.copy(P.center).addScaledVector(P.right, (u * 2 - 1) * P.halfW).addScaledVector(P.up, (v * 2 - 1) * P.halfH).sub(I.center)
      return [_v.dot(I.right) / (2 * I.halfW) + 0.5, _v.dot(I.up) / (2 * I.halfH) + 0.5]
    }
    const o = toInset(0, 0)
    const ex = toInset(1, 0)
    const ey = toInset(0, 1)
    parent.colorMat.uniforms.uInsetXf.value.set(ex[0] - o[0], ey[0] - o[0], o[0], ex[1] - o[1], ey[1] - o[1], o[1], 0, 0, 1)
  }

  // Shape maps → photo-shaped clouds for the target nebulae + footprints (procedural sprites give way).
  const count = Math.round(deepCfg.nebulaSprites * (isMobile ? deepCfg.mobileFactor : 1))
  photos.forEach((s, k) => {
    const url = shapeUrls[`../assets/nebulae/${s.photo.key}.shape.png`]
    if (!url) return
    loadShape(url)
      .then((img) => {
        if (disposed) return
        const tex = new THREE.DataTexture(new Uint8Array(img.data.buffer.slice(0)), img.width, img.height)
        tex.magFilter = THREE.LinearFilter
        tex.minFilter = THREE.LinearFilter
        tex.needsUpdate = true
        s.shared.uShape.value = tex
        s.shapeTexture = tex
        const { center, right, up, halfW, halfH } = s.frame
        Object.entries(s.photo.targets ?? {}).forEach(([key, mode], j) => {
          const handle = nebulae.get(key)
          if (!handle) return
          if (mode === 'galaxy') return handle.setFootprintMap?.(tex) // galaxies: no photo-shaped cloud
          const cloud = shapedCloud(s.frame, s.photo.spread, img, mode, handle, count, 7919 * (k + 1) + j)
          if (!cloud) return
          scene.add(cloud)
          handle.setPhotoCloud(cloud)
          const q = new THREE.Vector3()
          handle.setFootprint((x, y, z) => {
            q.set(x + handle.chunk.x - center.x, y + handle.chunk.y - center.y, z + handle.chunk.z - center.z)
            const u = Math.abs(q.dot(right) / halfW)
            const v = Math.abs(q.dot(up) / halfH)
            return (1 - smoothstep(u, 0.75, 1)) * (1 - smoothstep(v, 0.75, 1))
          })
        })
      })
      .catch((error) => console.warn(`Nebula shape ${s.photo.key} unavailable:`, error))
  })

  const load = (s) => {
    const url = ktxUrls[`../assets/nebulae/${s.photo.key}.ktx2`]
    if (!ktxOk || !url || s.loading || s.texture) return
    s.loading = true
    loader.load(
      url,
      (tex) => {
        s.loading = false
        if (disposed || !s.wanted) return tex.dispose()
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
        s.texture = tex
        s.shared.uMap.value = tex
      },
      undefined,
      (error) => {
        s.loading = false
        console.warn(`Nebula photo ${s.photo.key} unavailable:`, error)
      }
    )
  }
  const release = (s) => {
    s.texture?.dispose()
    s.texture = null
    s.shared.uMap.value = blank
  }

  const update = (deltaSeconds) => {
    const focal = starUniforms.uFocalPx.value
    const k = 1 - Math.exp(-cfg.fadeRate * deltaSeconds)
    for (const s of photos) {
      const { center, facing, halfW } = s.frame
      _rel.set(origin.x / PC_KM - center.x, origin.y / PC_KM - center.y, origin.z / PC_KM - center.z)
      const d = _rel.length()
      const sizePx = (halfW / d) * focal
      const facingK = _rel.dot(facing) / d
      const view = smoothstep(facingK, Math.cos(cfg.sideDeg[1] * DEG), Math.cos(cfg.sideDeg[0] * DEG)) * smoothstep(d / halfW, ...cfg.nearHalfWidths)
      // Load once it's a real thing on screen (insets: bigger), drop after a while far / behind / small.
      s.wanted = view > 0 && sizePx > (s.parent ? cfg.insetLoadPx : cfg.loadPx)
      if (s.wanted) {
        s.farS = 0
        load(s)
      } else if (s.texture && (s.farS += deltaSeconds) > cfg.releaseS) release(s)
      const target = s.texture ? view * smoothstep(sizePx, cfg.minPx, cfg.minPx * 4) * (s.parent ? smoothstep(sizePx, cfg.insetLoadPx, cfg.insetLoadPx * 2) : 1) : 0
      s.fade += (target - s.fade) * k
      if (target === 0 && s.fade < 0.002) s.fade = 0
      s.shared.uFade.value = s.fade
      // Full parallax from afar; layers close up as you near the plane (else they fly apart around the camera).
      s.shared.uStep.value = s.photo.spread * halfW * (0.15 + 0.85 * smoothstep(d / halfW, 0.7, 3))
      s.meshes.forEach((m) => (m.visible = s.fade > 0))
    }
    for (const s of photos) {
      if (s.parent) continue
      s.colorMat.uniforms.uInsetFade.value = s.insets.reduce((m, i) => Math.max(m, i.fade), 0)
      // The photo-shaped cloud stays hidden while the photo or a close-up of it shows.
      const shown = Math.max(s.fade, s.colorMat.uniforms.uInsetFade.value)
      Object.keys(s.photo.targets ?? {}).forEach((key) => nebulae.get(key)?.setPhotoFade(shown))
    }
  }

  const dispose = () => {
    disposed = true
    for (const s of photos) {
      s.meshes.forEach((m) => scene.remove(m))
      s.meshes[0].geometry.dispose()
      s.meshes[1].geometry.dispose()
      s.meshes.forEach((m) => m.material.dispose())
      release(s)
      s.shapeTexture?.dispose()
    }
    blank.dispose()
    loader.dispose()
  }

  return { update, dispose }
}
