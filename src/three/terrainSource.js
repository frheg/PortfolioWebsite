// Terrain heights for the workers (terrain + buildings). Terrarium RGB → km above sea level (ocean floor → 0).
// Main source: Mapterhorn — global Copernicus GLO-30 to z12, national lidar deeper (Norway 1 m: z16; 512 px tiles).
// A level that isn't there answers 404 → use the deepest ancestor that is (and remember the gap, so its
// children skip straight past it). Any other failure → fallback source (AWS Terrain Tiles) at ≤ its max zoom.
// Returns { data: { h, width, height }, tz, tx, ty }: the source tile actually used (an ancestor of z/x/y).
import { tileFetch } from './tileStore'

const CACHE_MAX = 16 // decoded tiles per worker (512² floats = 1 MB each)
const cache = new Map() // url → Promise<data>, LRU
const missing = new Set() // 'z/x/y' known absent → so are all its descendants

const fill = (template, z, x, y) => template.replace('{z}', z).replace('{x}', x).replace('{y}', y)

class NotFound extends Error {}

async function decode(res) {
  // No colour management / premultiply: the bytes are elevation, not colour.
  const bitmap = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bitmap, 0, 0)
  const { data, width, height } = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
  bitmap.close()
  const h = new Float32Array(width * height)
  for (let i = 0; i < h.length; i += 1) {
    h[i] = Math.max(0, data[i * 4] * 256 + data[i * 4 + 1] + data[i * 4 + 2] / 256 - 32768) / 1000
  }
  return { h, width, height }
}

function load(url, tile) {
  const hit = cache.get(url)
  if (hit) {
    cache.delete(url)
    cache.set(url, hit)
    return hit
  }
  // Shared by many tiles → not aborted per tile.
  const promise = tileFetch(url, tile).then((res) => {
    if (res.status === 404) throw new NotFound(url)
    if (!res.ok) throw new Error(`terrain ${res.status}`)
    return decode(res)
  })
  cache.set(url, promise)
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value)
  promise.catch(() => cache.delete(url))
  return promise
}

const isMissing = (z, x, y) => {
  for (let k = z; k > 0; k -= 1) if (missing.has(`${k}/${x >> (z - k)}/${y >> (z - k)}`)) return true
  return false
}

/** src: { url, maxZ, fallbackUrl, fallbackMaxZ }. */
export async function loadTerrain(z, x, y, src) {
  for (let tz = Math.min(z, src.maxZ); tz >= 0; tz -= 1) {
    const tx = x >> (z - tz)
    const ty = y >> (z - tz)
    if (isMissing(tz, tx, ty)) continue
    try {
      return { data: await load(fill(src.url, tz, tx, ty), { z: tz, x: tx, y: ty }), tz, tx, ty }
    } catch (error) {
      if (!(error instanceof NotFound)) break // down / blocked → fallback
      missing.add(`${tz}/${tx}/${ty}`)
    }
  }
  if (!src.fallbackUrl) throw new Error('terrain unavailable')
  const tz = Math.min(z, src.fallbackMaxZ)
  const tx = x >> (z - tz)
  const ty = y >> (z - tz)
  return { data: await load(fill(src.fallbackUrl, tz, tx, ty), { z: tz, x: tx, y: ty }), tz, tx, ty }
}
