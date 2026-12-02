// Real photos of the iconic nebulae (and Andromeda), drawn as layered billboards where we see them from (scripts/build-nebula-photos.mjs
// → src/assets/nebulae/<key>.ktx2 starless photo, <key>.shape.png small colour + dust map for the side-view cloud).
// ra/dec: image centre (deg, J2000). fov: [w, h] arcmin. north: deg left of vertical (negative: right).
// targets: nebula key → 'glow' | 'dust': that nebula's cloud is shaped from this photo inside its footprint;
//   galaxy key → 'galaxy': the galaxy's sprites give way inside the footprint while the photo shows. px: bake size.
// feather: soften ragged mosaic edges (bake).
// inset: sharper close-up drawn over (and replacing) part of another photo. spread: layer depth × half width.
// credit: full credit line (mandatory, CC BY 4.0), shown with the nebula's facts. url/page: source (build + README).
const ra = (h, m, s) => (h + m / 60 + s / 3600) * 15
const dec = (sign, d, m, s) => sign * (d + m / 60 + s / 3600)
const commons = (path) => `https://upload.wikimedia.org/wikipedia/commons/${path}`
const hubble = (id) => `https://cdn.esahubble.org/archives/images/large/${id}.jpg`
const eso = (id) => `https://cdn.eso.org/images/large/${id}.jpg`

export const nebulaPhotos = [
  {
    key: 'horsehead', page: 'https://noirlab.edu/public/images/noao0126a/',
    url: commons('4/45/The_Horsehead_Nebula-IC434_%28noao0126a%29.jpg'),
    ra: ra(5, 40, 54.98), dec: dec(-1, 2, 43, 6.04), fov: [56.58, 57.53], north: 89.7, dist: 375,
    targets: { ic434: 'glow', horsehead: 'dust' }, spread: 0.12,
    credit: 'T.A. Rector (NOIRLab/NSF/AURA) and Hubble Heritage Team (STScI/AURA/NASA)',
  },
  {
    key: 'horseheadDetail', page: 'https://www.eso.org/public/images/eso0202a/', url: eso('eso0202a'),
    ra: ra(5, 40, 58.99), dec: dec(-1, 2, 27, 29.64), fov: [6.53, 6.72], north: 89.9, inset: 'horsehead', spread: 0.15,
    credit: 'ESO',
  },
  {
    key: 'eagle', page: 'https://www.eso.org/public/images/eso0926a/', url: eso('eso0926a'),
    ra: ra(18, 18, 48.01), dec: dec(-1, 13, 49, 11.83), fov: [32.08, 32.08], north: 0, dist: 1740,
    targets: { eagle: 'glow' }, spread: 0.2,
    credit: 'ESO',
  },
  {
    key: 'pillars', page: 'https://esahubble.org/images/heic1501a/', url: hubble('heic1501a'),
    ra: ra(18, 18, 52.72), dec: dec(-1, 13, 50, 21.97), fov: [4.53, 4.72], north: 35, inset: 'eagle', spread: 0.2,
    credit: 'NASA, ESA/Hubble and the Hubble Heritage Team',
  },
  {
    key: 'orion', page: 'https://esahubble.org/images/heic0601a/', url: hubble('heic0601a'),
    ra: ra(5, 35, 9.73), dec: dec(-1, 5, 24, 50.32), fov: [30.03, 30.03], north: 0, dist: 412,
    targets: { orion: 'glow' }, spread: 0.2,
    credit: 'NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team',
  },
  {
    key: 'lagoon', page: 'https://www.eso.org/public/images/eso1403a/', url: eso('eso1403a'),
    ra: ra(18, 3, 36.99), dec: dec(-1, 24, 23, 12.97), fov: [58.12, 39.74], north: -0.1, dist: 1250,
    targets: { lagoon: 'glow' }, spread: 0.2,
    credit: 'ESO/VPHAS+ team',
  },
  {
    key: 'trifid', page: 'https://www.eso.org/public/images/eso0930a/', url: eso('eso0930a'),
    ra: ra(18, 2, 41.95), dec: dec(-1, 22, 58, 16.17), fov: [13.89, 22.82], north: 0.2, dist: 1300,
    targets: { trifid: 'glow' }, spread: 0.2,
    credit: 'ESO',
  },
  {
    key: 'carina', page: 'https://www.eso.org/public/images/eso1250a/', url: eso('eso1250a'),
    ra: ra(10, 45, 5.7), dec: dec(-1, 59, 51, 47.65), fov: [61.82, 66.34], north: 0, dist: 2300,
    targets: { carina: 'glow' }, spread: 0.2,
    credit: 'ESO. Acknowledgement: VPHAS+ Consortium/Cambridge Astronomical Survey Unit',
  },
  {
    key: 'rosette', page: 'https://noirlab.edu/public/images/noao-rosette/',
    url: commons('d/d3/Rosette_Nebula%2C_NGC_2237_%28noao-rosette%29.jpg'),
    ra: ra(6, 33, 12.22), dec: dec(1, 5, 13, 12.3), fov: [67.35, 67.28], north: 2, dist: 1600,
    targets: { rosette: 'glow' }, spread: 0.2,
    credit: 'N.A. Sharp/NOIRLab/NSF/AURA',
  },
  {
    key: 'crab', page: 'https://esahubble.org/images/heic0515a/', url: hubble('heic0515a'),
    ra: ra(5, 34, 32.53), dec: dec(1, 22, 0, 54.87), fov: [6.41, 6.41], north: 0, dist: 2000,
    targets: { crab: 'glow' }, spread: 0.07,
    credit: 'NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble)',
  },
  {
    key: 'ring', page: 'https://esahubble.org/images/heic1310a/', url: hubble('heic1310a'),
    ra: ra(18, 53, 35.21), dec: dec(1, 33, 1, 44.13), fov: [2.1, 2.1], north: 11.7, dist: 790,
    targets: { ring: 'glow' }, spread: 0.04,
    credit: 'NASA, ESA, and C. Robert O’Dell (Vanderbilt University)',
  },
  {
    key: 'helix', page: 'https://esahubble.org/images/heic0307a/', url: hubble('heic0307a'),
    ra: ra(22, 29, 39.82), dec: dec(-1, 20, 50, 19.81), fov: [26.64, 26.64], north: 0.4, dist: 200,
    targets: { helix: 'glow' }, spread: 0.04,
    credit: 'NASA, NOAO, ESA, the Hubble Helix Nebula Team, M. Meixner (STScI), and T.A. Rector (NRAO)',
  },
  {
    key: 'dumbbell', page: 'https://www.eso.org/public/images/eso9846a/', url: eso('eso9846a'),
    ra: ra(19, 59, 36.41), dec: dec(1, 22, 43, 16), fov: [6.76, 6.82], north: 0, dist: 417,
    targets: { dumbbell: 'glow' }, spread: 0.04,
    credit: 'ESO/I. Appenzeller, W. Seifert, O. Stahl, M. Zamani',
  },
  {
    key: 'catseye', page: 'https://esahubble.org/images/heic0414a/', url: hubble('heic0414a'),
    ra: ra(17, 58, 33.26), dec: dec(1, 66, 37, 58.15), fov: [1.17, 1.17], north: 144.6, dist: 1000,
    targets: { catseye: 'glow' }, spread: 0.04,
    credit: 'ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)',
  },
  {
    key: 'm31', page: 'https://esahubble.org/images/heic2501a/', url: 'https://cdn.esahubble.org/archives/images/publicationjpg/heic2501a.jpg',
    ra: ra(0, 43, 43.78), dec: dec(1, 41, 23, 8.92), fov: [140.6, 32.88], north: -125, dist: 765_000,
    targets: { m31: 'galaxy' }, spread: 0.03, px: 4096, feather: true,
    credit: 'NASA, ESA, B. Williams (University of Washington)',
  },
]

/** Mandatory photo credits (CC BY 4.0) for everything a photo (or its inset) covers. */
export function photoCredits(key) {
  const covers = (photo) => Boolean(photo.targets?.[key])
  return nebulaPhotos
    .filter((photo) => covers(photo) || (photo.inset && covers(nebulaPhotos.find((p) => p.key === photo.inset))))
    .map((photo) => `Bilde: ${photo.credit}`)
}
