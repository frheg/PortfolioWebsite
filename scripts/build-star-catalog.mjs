// Dev-time: HYG v4.1 CSV → public/data/stars.bin + star-names.json (+ constellations.json). Runtime stays client-only.
// Usage: node scripts/build-star-catalog.mjs <hygdata_v41.csv> [constellations.lines.json constellations.json]
// Sources: https://github.com/astronexus/HYG-Database (CC BY-SA 4.0);
//   constellation figures: https://github.com/ofrohn/d3-celestial data/ (BSD-3-Clause, © 2015 Olaf Frohn).
//
// stars.bin layout (little endian, SoA):
//   u32 magic 'STR1' | u32 count | f32 pos[count*3] (scene pc) | f32 absMag[count]
//   | u16 tempK[count] | u8 rgb[count*3] (linear, max channel 255)
// constellations.json: [{ id, rank, label: [raDeg, decDeg], seg: [i0, i1, i2, i3, ...] }] (star index pairs)
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { equatorialToScene, bvToTemperature, temperatureToRgb } from '../src/three/galaxyFrame.js'

const MAX_DIST_PC = 1000 // beyond: parallax noise, procedural fills in
const DEFAULT_BV = 0.65
const MATCH_DEG = 0.3 // figure vertex → star (d3-celestial uses Hipparcos positions: all within 0.01°)

// Figure stars with no usable HYG parallax (luminous supergiants). Distance pc from the literature (2026 Wikipedia /
// Gaia DR3-based studies); name where HYG has neither proper name nor Bayer/Flamsteed designation.
const EXTRA = {
  5165: { dist: 57 }, // β Phe, Hipparcos reanalysis 17.6 mas
  89341: { dist: 1560 }, // Polis (μ Sgr), Sgr OB1 / Gaia DR3 companions
  54463: { dist: 2330, name: 'x Carinae' }, // V382 Car, yellow hypergiant
  37677: { dist: 630 }, // 3 Pup
  107259: { dist: 940 }, // μ Cep (Garnet Star), Cep OB2
  22783: { dist: 1700 }, // α Cam, Gaia DR3 0.59 mas
  31216: { dist: 820 }, // 13 Mon, Gaia EDR3
  54751: { dist: 2820, name: 'y Carinae' }, // V533 Car
  56243: { dist: 2880 }, // ο¹ Cen, yellow hypergiant
  54461: { dist: 2300, name: 'V371 Carinae' }, // near the Carina Nebula
}

// Exoplanet hosts with neither proper name nor designation in HYG → named so they label, promote and get planets.
const HOST_NAMES = { 98505: 'HD 189733', 108859: 'HD 209458', 114189: 'HR 8799' }

const GREEK = {
  Alp: 'α', Bet: 'β', Gam: 'γ', Del: 'δ', Eps: 'ε', Zet: 'ζ', Eta: 'η', The: 'θ', Iot: 'ι', Kap: 'κ', Lam: 'λ', Mu: 'μ',
  Nu: 'ν', Xi: 'ξ', Omi: 'ο', Pi: 'π', Rho: 'ρ', Sig: 'σ', Tau: 'τ', Ups: 'υ', Phi: 'φ', Chi: 'χ', Psi: 'ψ', Ome: 'ω',
}
const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹']

const [input, linesPath, metaPath] = process.argv.slice(2)
if (!input || Boolean(linesPath) !== Boolean(metaPath)) {
  throw new Error('usage: build-star-catalog.mjs <hygdata_v41.csv> [constellations.lines.json constellations.json]')
}
const outDir = path.resolve('public/data')
fs.mkdirSync(outDir, { recursive: true })

// Minimal CSV split: HYG quotes only simple strings, no embedded commas.
const split = (line) => line.split(',').map((f) => f.replace(/^"|"$/g, ''))

const rl = readline.createInterface({ input: fs.createReadStream(input) })
let header = null
const stars = []
for await (const line of rl) {
  const f = split(line)
  if (!header) {
    header = Object.fromEntries(f.map((name, i) => [name, i]))
    continue
  }
  const id = Number(f[header.id])
  const extra = EXTRA[f[header.hip]]
  const dist = extra?.dist ?? Number(f[header.dist])
  if (id === 0 || !(dist > 0) || (dist >= MAX_DIST_PC && !extra)) continue // Sol rendered separately
  const mag = Number(f[header.mag])
  const absMag = extra ? mag - 5 * Math.log10(dist) + 5 : Number(f[header.absmag])
  if (!Number.isFinite(absMag)) continue
  const bvRaw = f[header.ci]
  const bv = bvRaw === '' ? DEFAULT_BV : Number(bvRaw)
  const ra = Number(f[header.ra]) * 15
  const dec = Number(f[header.dec])
  const r = (Math.PI / 180) * ra
  const d = (Math.PI / 180) * dec
  const eq = extra
    ? [dist * Math.cos(d) * Math.cos(r), dist * Math.cos(d) * Math.sin(r), dist * Math.sin(d)]
    : [Number(f[header.x]), Number(f[header.y]), Number(f[header.z])]
  stars.push({
    pos: equatorialToScene(...eq),
    absMag,
    temp: Math.round(Math.min(Math.max(bvToTemperature(Number.isFinite(bv) ? bv : DEFAULT_BV), 1500), 50000)),
    proper: f[header.proper] || extra?.name || HOST_NAMES[f[header.hip]] || '',
    hip: f[header.hip],
    hd: f[header.hd],
    bayer: f[header.bayer],
    flam: f[header.flam],
    ra,
    dec,
    mag,
  })
}

// Brightest first → names index stable-ish, nearest-query friendly.
stars.sort((a, b) => a.absMag - b.absMag)

const n = stars.length
const posBytes = n * 12
const magBytes = n * 4
const tempBytes = n * 2
const rgbBytes = n * 3
const buf = Buffer.alloc(8 + posBytes + magBytes + tempBytes + rgbBytes)
buf.write('STR1', 0, 'ascii')
buf.writeUInt32LE(n, 4)
let o = 8
for (const s of stars) for (const c of s.pos) o = buf.writeFloatLE(c, o)
for (const s of stars) o = buf.writeFloatLE(s.absMag, o)
for (const s of stars) o = buf.writeUInt16LE(s.temp, o)
for (const s of stars) for (const c of temperatureToRgb(s.temp)) o = buf.writeUInt8(Math.round(c * 255), o)
fs.writeFileSync(path.join(outDir, 'stars.bin'), buf)

// Figure stars get a name too (Bayer → Flamsteed → HD), so they label + promote like the named ones.
const figureName = new Map() // star index → designation
if (linesPath) {
  const lines = JSON.parse(fs.readFileSync(linesPath, 'utf8')).features
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')).features
  const genitive = Object.fromEntries(meta.map((m) => [m.id, m.properties.gen]))
  const designation = (s, con) => {
    const b = s.bayer.match(/^([A-Za-z]+)-?(\d)?$/)
    if (b && GREEK[b[1]]) return `${GREEK[b[1]]}${b[2] ? SUP[Number(b[2])] : ''} ${genitive[con]}`
    if (s.flam) return `${s.flam} ${genitive[con]}`
    return s.hd ? `HD ${s.hd}` : `HIP ${s.hip}`
  }

  const bright = stars.map((s, i) => ({ s, i })).filter(({ s }) => s.mag <= 7.5)
  const DEG = Math.PI / 180
  const nearestStar = (raDeg, dec) => {
    let best = -1
    let bestSep = MATCH_DEG
    for (const { s, i } of bright) {
      if (Math.abs(s.dec - dec) > bestSep) continue
      const c = Math.sin(dec * DEG) * Math.sin(s.dec * DEG) + Math.cos(dec * DEG) * Math.cos(s.dec * DEG) * Math.cos((raDeg - s.ra) * DEG)
      const sep = Math.acos(Math.min(1, c)) / DEG
      if (sep < bestSep) {
        bestSep = sep
        best = i
      }
    }
    return best
  }

  let missing = 0
  const out = lines.map((feature, k) => {
    const seen = new Set()
    const seg = []
    for (const poly of feature.geometry.coordinates) {
      const ids = poly.map(([lon, lat]) => nearestStar((lon + 360) % 360, lat))
      for (let j = 1; j < ids.length; j += 1) {
        const [a, b] = [ids[j - 1], ids[j]]
        if (a < 0 || b < 0) {
          missing += 1
          continue
        }
        const key = a < b ? `${a}:${b}` : `${b}:${a}`
        if (a === b || seen.has(key)) continue
        seen.add(key)
        seg.push(a, b)
      }
      for (const i of ids) if (i >= 0 && !stars[i].proper && !figureName.has(i)) figureName.set(i, designation(stars[i], feature.id))
    }
    const [lon, lat] = meta[k].geometry.coordinates // same order as the lines file (Serpens: head, tail)
    return { id: feature.id, rank: Number(feature.properties.rank), label: [(lon + 360) % 360, lat], seg }
  })
  if (missing) throw new Error(`${missing} figure segments without a matching star`)
  fs.writeFileSync(path.join(outDir, 'constellations.json'), JSON.stringify(out))
  console.log(`constellations: ${out.length}, segments: ${out.reduce((t, c) => t + c.seg.length / 2, 0)}, designations: ${figureName.size}`)
}

const names = stars.flatMap((s, i) => {
  const name = s.proper || figureName.get(i)
  return name ? [{ i, n: name }] : []
})
fs.writeFileSync(path.join(outDir, 'star-names.json'), JSON.stringify(names))

console.log(`stars: ${n}, named: ${names.length}, bin: ${(buf.length / 1e6).toFixed(2)} MB`)
