// Bake nebula photos (src/data/nebulaPhotos.js) → src/assets/nebulae/:
//   <key>.ktx2       starless photo, ≤ SIZE px (or photo.px), ETC1S, mips, sRGB
//   <key>.shape.png  ≤ SHAPE px: rgb = starless colour, a = dust (dark against nearby glow) → side-view cloud + occluder
// Stars are removed (the scene draws its own, in 3D): pixels well above the local median → filled from a wider median.
// Sky background set to black (the photo adds to our sky).
// Downloads cached in .texture-cache/nebulae/. Usage: node scripts/build-nebula-photos.mjs [key …] [--preview <dir>]
import { mkdir, writeFile, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
import { encodeToKTX2 } from 'ktx2-encoder'
import { nebulaPhotos } from '../src/data/nebulaPhotos.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'src/assets/nebulae')
const cacheDir = path.join(root, '.texture-cache/nebulae')
const SIZE = 2048
const SHAPE = 128

const args = process.argv.slice(2)
const previewAt = args.indexOf('--preview')
const previewDir = previewAt >= 0 ? args.splice(previewAt, 2)[1] : null
const noKtx = args.includes('--no-ktx')
const only = new Set(args.filter((a) => a !== '--no-ktx'))

const exists = (p) => access(p).then(() => true, () => false)

async function source({ key, url }) {
  const cached = path.join(cacheDir, `${key}${path.extname(new URL(url).pathname)}`)
  if (await exists(cached)) return cached
  const res = await fetch(url, { headers: { 'User-Agent': 'nebula-texture-bake/1.0 (build script)' } })
  if (!res.ok) throw new Error(`${key}: ${res.status} ${url}`)
  await writeFile(cached, Buffer.from(await res.arrayBuffer()))
  return cached
}

const raw = (img) => img.raw().toBuffer({ resolveWithObject: true })
const rgbOf = (buf, w, h) => sharp(buf, { raw: { width: w, height: h, channels: 3 } })

// Median at a reduced scale (wider window, cheap), back at full size.
async function median(buf, w, h, scale, k) {
  const sw = Math.max(8, Math.round(w * scale))
  const sh = Math.max(8, Math.round(h * scale))
  const small = await rgbOf(buf, w, h).resize(sw, sh, { fit: 'fill' }).median(k).raw().toBuffer()
  return rgbOf(small, sw, sh).resize(w, h, { fit: 'fill', kernel: 'cubic' }).raw().toBuffer()
}

const lum = (a, i) => 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

// Separable max filter (radius r) on a float plane.
function dilate(src, w, h, r) {
  const tmp = new Float32Array(src.length)
  const out = new Float32Array(src.length)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let m = 0
      for (let d = -r; d <= r; d += 1) m = Math.max(m, src[y * w + Math.min(w - 1, Math.max(0, x + d))])
      tmp[y * w + x] = m
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let m = 0
      for (let d = -r; d <= r; d += 1) m = Math.max(m, tmp[Math.min(h - 1, Math.max(0, y + d)) * w + x])
      out[y * w + x] = m
    }
  }
  return out
}

async function blurPlane(plane, w, h, sigma) {
  const bytes = Buffer.from(plane.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)))
  const out = await sharp(bytes, { raw: { width: w, height: h, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer()
  return Float32Array.from(out, (v) => v / 255)
}

// Stars: compact peaks over the local median (9 px) or over the wider one (≈36 px), found on a lightly blurred copy
// (pixel noise stays). Bright ones get a wider mask (halo, spikes).
async function removeStars(rgb, w, h) {
  const m1 = await median(rgb, w, h, 1, 9)
  const m2 = await median(rgb, w, h, 0.25, 9)
  const soft0 = await rgbOf(rgb, w, h).blur(0.8).raw().toBuffer()
  const n = w * h
  const mask = new Float32Array(n)
  const strong = new Float32Array(n)
  for (let p = 0, i = 0; p < n; p += 1, i += 3) {
    const L = lum(soft0, i)
    const tau = 4 + 0.05 * lum(m2, i)
    const e = Math.max(L - lum(m1, i), 0.8 * (L - lum(m2, i)))
    mask[p] = smooth(tau, 1.8 * tau, e)
    strong[p] = smooth(40, 90, e)
  }
  const wide = dilate(strong, w, h, 8)
  const near = dilate(mask, w, h, 3)
  const soft = await blurPlane(near.map((v, p) => Math.max(v, wide[p])), w, h, 1.5)
  const fill = await rgbOf(m2, w, h).blur(2).raw().toBuffer()
  const out = Buffer.alloc(rgb.length)
  for (let p = 0, i = 0; p < n; p += 1, i += 3) {
    const k = soft[p]
    for (let c = 0; c < 3; c += 1) out[i + c] = Math.round(rgb[i + c] * (1 - k) + fill[i + c] * k)
  }
  return out
}

// Sky background → black (per channel, 3rd percentile): the photo adds to our own sky, its frame edge vanishes.
function blackPoint(rgb) {
  const out = Buffer.alloc(rgb.length)
  for (let c = 0; c < 3; c += 1) {
    const hist = new Uint32Array(256)
    for (let i = c; i < rgb.length; i += 3) hist[rgb[i]] += 1
    let acc = 0
    let bp = 0
    while (bp < 254 && (acc += hist[bp]) < (rgb.length / 3) * 0.03) bp += 1
    for (let i = c; i < rgb.length; i += 3) out[i] = Math.round((Math.max(0, rgb[i] - bp) * 255) / (255 - bp))
  }
  return out
}

// Mosaics (ragged tile edges): fade out softly where the coverage ends instead of a sawtooth.
async function featherCoverage(rgb, w, h) {
  const covered = new Float32Array(w * h)
  for (let p = 0, i = 0; p < w * h; p += 1, i += 3) covered[p] = lum(rgb, i) > 6 ? 1 : 0
  const r = Math.max(2, Math.round(Math.max(w, h) * 0.006))
  const soft = await blurPlane(covered, w, h, r)
  const out = Buffer.alloc(rgb.length)
  for (let p = 0, i = 0; p < w * h; p += 1, i += 3) {
    const k = smooth(0.5, 1, soft[p]) // pulled in from the edge, then soft
    for (let c = 0; c < 3; c += 1) out[i + c] = Math.round(rgb[i + c] * k)
  }
  return out
}

// Dust: darker than the glow around it (local max of the blurred brightness), only where there is glow nearby.
async function dustMap(rgb, w, h) {
  const sw = 256
  const sh = Math.max(4, Math.round((h / w) * sw))
  const { data } = await raw(rgbOf(rgb, w, h).resize(sw, sh, { fit: 'fill' }).greyscale().blur(1.5).extractChannel(0))
  const lb = Float32Array.from(data, (v) => v / 255)
  // Glow around = heavily blurred brightness (× 1.8, ≥ local): compact stars/halos average away, extended glow stays.
  const wideGlow = await blurPlane(lb, sw, sh, 6)
  const surround = await blurPlane(wideGlow, sw, sh, 10) // round, unlike a square max filter
  const lmax = wideGlow.map((v, p) => Math.max(v, Math.min(1, surround[p] * 1.8)))
  const raw0 = lb.map((v, p) => Math.min(1, Math.max(0, (lmax[p] - v) / Math.max(lmax[p], 1e-3))) * smooth(0.08, 0.2, lmax[p]))
  const dust = await blurPlane(raw0, sw, sh, 1.5)
  return { dust, sw, sh }
}

const encode = (data, width, height) =>
  encodeToKTX2(Buffer.alloc(0), {
    imageDecoder: async () => ({ data: new Uint8Array(data.buffer, data.byteOffset, data.length), width, height }),
    enableDebug: false,
    isUASTC: false, // ETC1S: ~0.5 MB per 2k photo (UASTC ~2.4 MB); noise texture hides its block artefacts
    qualityLevel: 255,
    compressionLevel: 4,
    isPerceptual: true,
    generateMipmap: true,
    isSetKTX2SRGBTransferFunc: true,
    isYFlip: true, // TextureLoader flipY look: uv (0,0) = bottom left
  })

async function bake(photo) {
  const file = await source(photo)
  const meta = await sharp(file, { limitInputPixels: false }).metadata()
  const scale = Math.min(1, (photo.px ?? SIZE) / Math.max(meta.width, meta.height))
  const ceil4 = (v) => Math.max(4, Math.ceil(v / 4) * 4)
  const w = ceil4(meta.width * scale)
  const h = ceil4(meta.height * scale)
  const { data: rgb } = await raw(sharp(file, { limitInputPixels: false }).resize(w, h, { fit: 'fill' }).toColourspace('srgb').removeAlpha())
  let clean = blackPoint(await removeStars(rgb, w, h))
  if (photo.feather) clean = await featherCoverage(clean, w, h)

  const rgba = Buffer.alloc(w * h * 4, 255)
  for (let p = 0; p < w * h; p += 1) clean.copy(rgba, p * 4, p * 3, p * 3 + 3)
  if (!noKtx) await writeFile(path.join(outDir, `${photo.key}.ktx2`), await encode(rgba, w, h))

  const { dust, sw, sh } = await dustMap(clean, w, h)
  const tw = w >= h ? SHAPE : Math.round((w / h) * SHAPE)
  const th = w >= h ? Math.round((h / w) * SHAPE) : SHAPE
  const colour = await rgbOf(clean, w, h).resize(tw, th, { fit: 'fill' }).raw().toBuffer()
  const dustSmall = await sharp(Buffer.from(dust.map((v) => Math.round(v * 255))), { raw: { width: sw, height: sh, channels: 1 } })
    .resize(tw, th, { fit: 'fill' })
    .extractChannel(0)
    .raw()
    .toBuffer()
  const shape = Buffer.alloc(tw * th * 4)
  for (let p = 0; p < tw * th; p += 1) {
    colour.copy(shape, p * 4, p * 3, p * 3 + 3)
    shape[p * 4 + 3] = dustSmall[p]
  }
  await sharp(shape, { raw: { width: tw, height: th, channels: 4 } }).png({ compressionLevel: 9 }).toFile(path.join(outDir, `${photo.key}.shape.png`))

  if (previewDir) {
    await rgbOf(rgb, w, h).jpeg({ quality: 80 }).toFile(path.join(previewDir, `${photo.key}.orig.jpg`))
    await rgbOf(clean, w, h).jpeg({ quality: 80 }).toFile(path.join(previewDir, `${photo.key}.clean.jpg`))
    await sharp(Buffer.from(dust.map((v) => Math.round(v * 255))), { raw: { width: sw, height: sh, channels: 1 } }).png().toFile(path.join(previewDir, `${photo.key}.dust.png`))
  }
  console.log(`${photo.key}: ${meta.width}×${meta.height} → ${w}×${h}, shape ${tw}×${th}`)
}

await mkdir(outDir, { recursive: true })
await mkdir(cacheDir, { recursive: true })
if (previewDir) await mkdir(previewDir, { recursive: true })
for (const photo of nebulaPhotos) if (!only.size || only.has(photo.key)) await bake(photo)
