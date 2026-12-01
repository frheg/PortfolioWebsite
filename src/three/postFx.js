// HDR post chain. Scene → float target (+depth) → [atmospheres] → [lens] → bloom → composite → screen.
// Composite: radial warp streaks (fast flight) + tone mapping + sRGB. Passes ping-pong two float targets.
import * as THREE from 'three'
import { getRenderScale } from './frameGovernor'
import { spaceConfig } from './spaceConfig'

const cfg = spaceConfig.postFx
const STREAK_TAPS = 8 // per pass (two passes, ×8 spacing → 64 effective steps)
const STREAK_MAX_LEN = cfg.streakMaxLength.toFixed(3)

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

// Dual-filter (Kawase) bloom: cheap, wide, stable.
const DOWN_FRAG = /* glsl */ `
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uThreshold; // < 0 → no prefilter
varying vec2 vUv;
// Soft threshold: keep the part of each pixel above uThreshold (by max channel).
vec3 pre(vec3 c) {
  if (uThreshold < 0.0) return c;
  float l = max(c.r, max(c.g, c.b));
  return c * max(l - uThreshold, 0.0) / max(l, 1e-4);
}
void main() {
  vec3 c = pre(texture2D(uSrc, vUv).rgb) * 4.0;
  c += pre(texture2D(uSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb);
  c += pre(texture2D(uSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb);
  c += pre(texture2D(uSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb);
  c += pre(texture2D(uSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb);
  gl_FragColor = vec4(min(c / 8.0, vec3(64.0)), 1.0);
}
`

const UP_FRAG = /* glsl */ `
uniform sampler2D uSrc;
uniform sampler2D uPrev;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uSrc, vUv + uTexel * vec2(-2.0, 0.0)).rgb;
  c += texture2D(uSrc, vUv + uTexel * vec2(2.0, 0.0)).rgb;
  c += texture2D(uSrc, vUv + uTexel * vec2(0.0, -2.0)).rgb;
  c += texture2D(uSrc, vUv + uTexel * vec2(0.0, 2.0)).rgb;
  c += texture2D(uSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb * 2.0;
  c += texture2D(uSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb * 2.0;
  c += texture2D(uSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb * 2.0;
  c += texture2D(uSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb * 2.0;
  gl_FragColor = vec4(c / 12.0 + texture2D(uPrev, vUv).rgb, 1.0);
}
`

// Warp streaks: radial blur toward the vanishing point (direction of travel), half res, two passes.
// Pass 1 covers the first 1/8 of the streak, pass 2 (reading pass 1) the whole length at 8× the spacing →
// pass 1 fills pass 2's gaps: continuous streak from 16 taps. Taps jittered per pixel (no banding), weighted
// toward the head (the object stays put, its trail fades toward the centre). Pass 1 adds bloom → glows streak too.
const STREAK_FRAG = /* glsl */ `
uniform sampler2D uSrc;
uniform sampler2D uBloom;
uniform float uBloomStrength; // pass 1: bloom mixed in; pass 2: 0
uniform vec2 uCenter;
uniform float uLen;           // streak length / distance to centre
uniform float uSpan;          // fraction of the full length this pass covers
uniform float uAspect;
varying vec2 vUv;
const float TAPS = ${STREAK_TAPS}.0;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 toC = uCenter - vUv;
  float r = length(toC * vec2(uAspect, 1.0)); // screen-proportional distance → cap is the same on both axes
  float L = min(r * uLen, ${STREAK_MAX_LEN}) * uSpan;
  vec2 stepUv = toC / max(r, 1e-5) * L / TAPS;
  float j = ign(gl_FragCoord.xy);
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < ${STREAK_TAPS}; i++) {
    float t = float(i) + j;
    vec2 uv = vUv + stepUv * t;
    float w = 1.0 - 0.8 * t / TAPS;
    vec3 s = texture2D(uSrc, uv).rgb;
    if (uBloomStrength > 0.0) s += texture2D(uBloom, uv).rgb * uBloomStrength;
    acc += s * w;
    wsum += w;
  }
  gl_FragColor = vec4(acc / wsum, 1.0);
}
`

const COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D uSrc;
uniform sampler2D uBloom;
uniform sampler2D uStreak;
uniform float uBloomStrength;
uniform vec2 uWarpCenter;
uniform float uWarp;
uniform float uTunnel;  // boost tunnel vision 0..1
uniform float uMist;    // speed mist 0..1 (blurred bloom pyramid as haze)
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec3 bloom = texture2D(uBloom, vUv).rgb;
  vec3 c = texture2D(uSrc, vUv).rgb + bloom * uBloomStrength;
  if (uWarp > 0.001) {
    // Streaked image takes over away from the vanishing point; centre stays sharp (where you're heading).
    float r = length((vUv - uWarpCenter) * vec2(uAspect, 1.0));
    float m = smoothstep(0.03, 0.4, r) * clamp(uWarp * 1.4, 0.0, 1.0);
    c = mix(c, texture2D(uStreak, vUv).rgb * 1.08, m * 0.9);
  }
  if (uMist > 0.001) {
    // Soft veil: lean toward the blurred image + faint cool haze, edges more than center (flight-through-dust feel).
    vec2 q = vUv - 0.5;
    float edge = smoothstep(0.05, 0.7, length(q));
    c = mix(c, bloom * 1.6 + vec3(0.018, 0.022, 0.035), uMist * (0.25 + 0.45 * edge));
  }
  if (uTunnel > 0.001) {
    // Tunnel vision: soft radial dim + faint cool edge glow (aspect-correct, 0 center → 1 corner).
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = length(q) / length(vec2(uAspect, 1.0) * 0.5);
    float v = smoothstep(0.3, 1.05, r);
    c *= 1.0 - uTunnel * 0.55 * v * v;
    c += vec3(0.45, 0.5, 1.0) * uTunnel * 0.03 * v;
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export function createFullscreen() {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const geometry = new THREE.PlaneGeometry(2, 2)
  const mesh = new THREE.Mesh(geometry)
  mesh.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(mesh)
  return {
    draw(renderer, material, target) {
      mesh.material = material
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    },
    dispose() {
      geometry.dispose()
    },
  }
}

const pass = (fragmentShader, uniforms, extra = {}) =>
  new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra })

export function createPostFx(quality) {
  const fs = createFullscreen()
  const size = new THREE.Vector2()
  const hdr = { type: THREE.HalfFloatType, depthBuffer: false }

  let samples = quality.msaa
  const makeSceneTarget = () => {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples })
    t.depthTexture = new THREE.DepthTexture(4, 4)
    t.depthTexture.type = THREE.UnsignedIntType
    return t
  }
  let sceneTarget = makeSceneTarget()
  const ping = [new THREE.WebGLRenderTarget(4, 4, hdr), new THREE.WebGLRenderTarget(4, 4, hdr)]
  const mips = Array.from({ length: cfg.bloomLevels }, () => new THREE.WebGLRenderTarget(4, 4, hdr))
  const ups = Array.from({ length: cfg.bloomLevels - 1 }, () => new THREE.WebGLRenderTarget(4, 4, hdr))
  const streaks = [new THREE.WebGLRenderTarget(4, 4, hdr), new THREE.WebGLRenderTarget(4, 4, hdr)] // half res

  const downMat = pass(DOWN_FRAG, { uSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: -1 } })
  const upMat = pass(UP_FRAG, { uSrc: { value: null }, uPrev: { value: null }, uTexel: { value: new THREE.Vector2() } })
  const streakMat = pass(STREAK_FRAG, {
    uSrc: { value: null },
    uBloom: { value: null },
    uBloomStrength: { value: 0 },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uLen: { value: 0 },
    uSpan: { value: 1 },
    uAspect: { value: 1 },
  })
  const compositeMat = pass(COMPOSITE_FRAG, {
    uSrc: { value: null },
    uBloom: { value: null },
    uStreak: { value: null },
    uBloomStrength: { value: 0 },
    uWarpCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uWarp: { value: 0 },
    uTunnel: { value: 0 },
    uMist: { value: 0 },
    uAspect: { value: 1 },
  })
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  black.needsUpdate = true

  // Internal res = canvas × dynamic render scale. Canvas never resizes for it; composite upscales.
  const resize = (renderer) => {
    renderer.getDrawingBufferSize(size)
    const scale = getRenderScale()
    size.set(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
    if (quality.msaa !== samples) {
      samples = quality.msaa
      sceneTarget.dispose()
      sceneTarget = makeSceneTarget()
    }
    if (sceneTarget.width === size.x && sceneTarget.height === size.y) return
    sceneTarget.setSize(size.x, size.y)
    ping.forEach((t) => t.setSize(size.x, size.y))
    streaks.forEach((t) => t.setSize(Math.max(1, Math.round(size.x / 2)), Math.max(1, Math.round(size.y / 2))))
    let w = size.x
    let h = size.y
    mips.forEach((t, i) => {
      w = Math.max(1, Math.round(w / 2))
      h = Math.max(1, Math.round(h / 2))
      t.setSize(w, h)
      if (i < ups.length) ups[i].setSize(w, h)
    })
  }

  // Space = black. Explicit (three writes clear colors sRGB-encoded even into linear targets).
  const clearBlack = new THREE.Color(0x000000)

  /** Bind scene target. Caller renders sky + world into it. */
  const begin = (renderer) => {
    resize(renderer)
    renderer.setRenderTarget(sceneTarget)
    renderer.setClearColor(clearBlack, 1)
    renderer.clear()
    return sceneTarget
  }

  /**
   * passes: [{ material, prepare(srcTexture, depthTexture) }] applied in order (ping-pong).
   * warp: { strength, center: Vector2 uv, tunnel 0..1 }.
   */
  const finish = (renderer, passes, warp) => {
    let src = sceneTarget.texture
    let p = 0
    for (const fx of passes) {
      fx.prepare(src, sceneTarget.depthTexture, size)
      fs.draw(renderer, fx.material, ping[p])
      src = ping[p].texture
      p = 1 - p
    }

    let bloomTex = black
    if (quality.bloom) {
      let input = src
      mips.forEach((t, i) => {
        downMat.uniforms.uSrc.value = input
        downMat.uniforms.uTexel.value.set(1 / t.width, 1 / t.height)
        downMat.uniforms.uThreshold.value = i === 0 ? cfg.bloomThreshold : -1
        fs.draw(renderer, downMat, t)
        input = t.texture
      })
      // Up: from smallest, add into next-larger level.
      let up = mips[mips.length - 1].texture
      for (let i = ups.length - 1; i >= 0; i -= 1) {
        upMat.uniforms.uSrc.value = up
        upMat.uniforms.uPrev.value = mips[i].texture
        upMat.uniforms.uTexel.value.set(1 / ups[i].width, 1 / ups[i].height)
        fs.draw(renderer, upMat, ups[i])
        up = ups[i].texture
      }
      bloomTex = up
    }

    const bloomStrength = quality.bloom ? cfg.bloomStrength : 0
    const aspect = size.x / Math.max(size.y, 1)
    if (warp.strength > 0.001) {
      // Pass 1: first 1/8 of the length from the scene (+ bloom). Pass 2: full length from pass 1.
      const u = streakMat.uniforms
      u.uCenter.value.copy(warp.center)
      u.uLen.value = warp.strength * cfg.streakLength
      u.uAspect.value = aspect
      u.uSrc.value = src
      u.uBloom.value = bloomTex
      u.uBloomStrength.value = bloomStrength
      u.uSpan.value = 1 / STREAK_TAPS
      fs.draw(renderer, streakMat, streaks[0])
      u.uSrc.value = streaks[0].texture
      u.uBloomStrength.value = 0
      u.uSpan.value = 1
      fs.draw(renderer, streakMat, streaks[1])
    }

    compositeMat.uniforms.uSrc.value = src
    compositeMat.uniforms.uBloom.value = bloomTex
    compositeMat.uniforms.uStreak.value = streaks[1].texture
    compositeMat.uniforms.uBloomStrength.value = bloomStrength
    compositeMat.uniforms.uWarp.value = warp.strength
    compositeMat.uniforms.uWarpCenter.value.copy(warp.center)
    compositeMat.uniforms.uTunnel.value = warp.tunnel ?? 0
    compositeMat.uniforms.uMist.value = warp.mist ?? 0
    compositeMat.uniforms.uAspect.value = aspect
    fs.draw(renderer, compositeMat, null)
  }

  const dispose = () => {
    sceneTarget.dispose()
    ping.forEach((t) => t.dispose())
    mips.forEach((t) => t.dispose())
    ups.forEach((t) => t.dispose())
    streaks.forEach((t) => t.dispose())
    ;[downMat, upMat, streakMat, compositeMat].forEach((m) => m.dispose())
    black.dispose()
    fs.dispose()
  }

  return { begin, finish, dispose }
}
