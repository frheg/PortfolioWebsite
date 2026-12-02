// Exoplanet systems. Orbits + sizes: NASA Exoplanet Archive (pscomppars, December 2026); IAU names where given.
// host: { catalog: HYG name } | { system: starSystems key } | { pulsar: pulsars key }. starMass: M☉, teff: K (light colour).
// Planets: a AU, P days, e, i deg (vs the sky; 90 = edge-on from Earth, null = unknown), r R⊕, m M⊕, teq K.
// look: stand-in surface map (solar system) × tint, glow: own light (molten / hot young giants).
// disks: debris belts (AU), in the planets' plane.
export const exoplanetSystems = [
  {
    key: 'proxima', host: { catalog: 'Proxima Centauri' }, starMass: 0.122, teff: 2900,
    planets: [
      { key: 'd', name: 'Proxima d', a: 0.02881, P: 5.12338, e: 0, i: null, r: 0.692, m: 0.26, teq: 282, look: { tex: 'mercury', tint: [1, 0.92, 0.85] },
        facts: ['Bare ~1/4 av Jordens masse: blant de letteste kjente', 'Funnet 2022 (ESPRESSO)'] },
      { key: 'b', name: 'Proxima b', a: 0.04848, P: 11.18465, e: 0, i: null, r: 1.02, m: 1.055, teq: 218, look: { tex: 'mars', tint: [0.85, 0.78, 0.74] },
        facts: ['Nærmeste kjente planet utenfor solsystemet', 'I den beboelige sonen: flytende vann kan være mulig', 'Stjernen sender ut kraftige utbrudd'] },
    ],
  },
  {
    key: 'barnard', host: { catalog: "Barnard's Star" }, starMass: 0.162, teff: 3195,
    planets: [
      { key: 'd', name: 'Barnard d', a: 0.0188, P: 2.3402, e: 0.04, i: null, r: 0.694, m: 0.263, teq: 483, look: { tex: 'mercury', tint: [0.82, 0.76, 0.7] },
        facts: ['Bekreftet 2025: én av fire små steinplaneter'] },
      { key: 'b', name: 'Barnard b', a: 0.0229, P: 3.1542, e: 0.03, i: null, r: 0.72, m: 0.299, teq: 438, look: { tex: 'mercury', tint: [1, 0.9, 0.8] },
        facts: ['Første planet funnet ved Barnards stjerne (2024)', 'For varm for flytende vann'] },
      { key: 'c', name: 'Barnard c', a: 0.0274, P: 4.1244, e: 0.08, i: null, r: 0.743, m: 0.335, teq: 400, look: { tex: 'moon', tint: [1, 0.88, 0.78] },
        facts: ['Bekreftet 2025 (MAROON-X)'] },
      { key: 'e', name: 'Barnard e', a: 0.0381, P: 6.7392, e: 0.04, i: null, r: 0.637, m: 0.193, teq: 340, look: { tex: 'moon', tint: [0.9, 0.85, 0.82] },
        facts: ['Den letteste: ~1/5 av Jordens masse', 'Bekreftet 2025 (MAROON-X)'] },
    ],
  },
  {
    key: 'trappist1', host: { system: 'trappist1' }, starMass: 0.0898, teff: 2566,
    planets: [
      { key: 'b', name: 'TRAPPIST-1 b', a: 0.01154, P: 1.510826, e: 0.0062, i: 89.728, r: 1.116, m: 1.374, teq: 398, look: { tex: 'mercury', tint: [0.8, 0.7, 0.65] },
        facts: ['JWST: trolig ingen tykk atmosfære (2023)', 'Et år varer 36 timer'] },
      { key: 'c', name: 'TRAPPIST-1 c', a: 0.0158, P: 2.421937, e: 0.0065, i: 89.778, r: 1.097, m: 1.308, teq: 340, look: { tex: 'moon', tint: [0.9, 0.8, 0.72] },
        facts: ['JWST: ingen tykk CO₂-atmosfære som Venus (2023)'] },
      { key: 'd', name: 'TRAPPIST-1 d', a: 0.02227, P: 4.049219, e: 0.0084, i: 89.896, r: 0.788, m: 0.388, teq: 286, look: { tex: 'europa', tint: [0.95, 0.92, 0.9] },
        facts: ['Innerst ved kanten av den beboelige sonen'] },
      { key: 'e', name: 'TRAPPIST-1 e', a: 0.02925, P: 6.101013, e: 0.0051, i: 89.793, r: 0.92, m: 0.692, teq: 250, look: { tex: 'ganymede', tint: [0.85, 0.9, 1] },
        facts: ['I den beboelige sonen', 'Trolig steinete, nesten Jordens størrelse', 'Et av de beste målene i letingen etter liv'] },
      { key: 'f', name: 'TRAPPIST-1 f', a: 0.03849, P: 9.20754, e: 0.0101, i: 89.74, r: 1.045, m: 1.039, teq: 218, look: { tex: 'europa', tint: [0.85, 0.92, 1] },
        facts: ['I den beboelige sonen', 'Kan være dekket av is eller hav'] },
      { key: 'g', name: 'TRAPPIST-1 g', a: 0.04683, P: 12.352446, e: 0.0021, i: 89.742, r: 1.129, m: 1.321, teq: 197, look: { tex: 'ganymede', tint: [0.9, 0.95, 1] },
        facts: ['Ytterst i den beboelige sonen'] },
      { key: 'h', name: 'TRAPPIST-1 h', a: 0.06189, P: 18.772866, e: 0.0057, i: 89.805, r: 0.755, m: 0.326, teq: 172, look: { tex: 'callisto', tint: [0.95, 0.95, 1] },
        facts: ['Ytterst og kaldest av de sju'] },
    ],
  },
  {
    key: 'peg51', host: { catalog: 'Helvetios' }, starMass: 1.07, teff: 5761,
    planets: [
      { key: 'b', name: 'Dimidium (51 Pegasi b)', a: 0.052, P: 4.2307966, e: 0.0063, i: 49.8, r: 14.1, m: 193.9, teq: 1329, look: { tex: 'jupiter', tint: [1, 0.75, 0.55], glow: [0.1, 0.025, 0] },
        facts: ['Første planet funnet rundt en sollignende stjerne (1995)', 'Ga Nobelprisen i fysikk 2019 (Mayor og Queloz)', 'Varm Jupiter: et år varer 4,2 dager'] },
    ],
  },
  {
    key: 'cnc55', host: { catalog: 'Copernicus' }, starMass: 0.905, teff: 5172,
    planets: [
      { key: 'e', name: 'Janssen (55 Cancri e)', a: 0.01544, P: 0.7365474, e: 0.05, i: 83.59, r: 1.875, m: 7.99, teq: 1958, look: { tex: 'io', tint: [0.38, 0.27, 0.24], glow: [1.1, 0.32, 0.07] },
        facts: ['Lavaverden: overflaten kan være smeltet stein', 'Et år varer under 18 timer', 'JWST fant tegn til en atmosfære (2024)'] },
      { key: 'b', name: 'Galileo (55 Cancri b)', a: 0.118, P: 14.651552, e: 0.0029, i: 89.73, r: 13.9, m: 264, teq: 700, look: { tex: 'jupiter', tint: [0.92, 0.82, 0.72] },
        facts: ['Funnet 1996'] },
      { key: 'c', name: 'Brahe (55 Cancri c)', a: 0.247, P: 44.3936, e: 0.088, i: 89.73, r: 8.51, m: 54.5, teq: 499, look: { tex: 'saturn', tint: [0.95, 0.9, 0.82] },
        facts: ['Omtrent Saturns masse'] },
      { key: 'f', name: 'Harriot (55 Cancri f)', a: 0.802, P: 260.58, e: 0.063, i: 89.73, r: 7.59, m: 44.8, teq: 277, look: { tex: 'saturn', tint: [0.92, 0.92, 0.88] },
        facts: ['Gasskjempe i den beboelige sonen'] },
      { key: 'd', name: 'Lipperhey (55 Cancri d)', a: 5.6, P: 4799, e: 0.0913, i: 89.73, r: 13, m: 1232, teq: 105, look: { tex: 'jupiter', tint: [0.95, 0.93, 0.9] },
        facts: ['Jupiterlik kjempe langt ute', 'Et år varer ~13 år'] },
    ],
  },
  {
    key: 'hd189733', host: { catalog: 'HD 189733' }, starMass: 0.79, teff: 5052,
    planets: [
      { key: 'b', name: 'HD 189733 b', a: 0.03126, P: 2.21857567, e: 0, i: 85.71, r: 12.67, m: 359, teq: 1209, look: { tex: 'neptune', tint: [0.55, 0.75, 1.25], glow: [0.08, 0.02, 0] },
        facts: ['Koboltblå gasskjempe', 'Regner trolig glass sidelengs i vind på ~8 700 km/t', 'JWST fant hydrogensulfid (2024): lukter råtne egg'] },
    ],
  },
  {
    key: 'hd209458', host: { catalog: 'HD 209458' }, starMass: 1.23, teff: 6091,
    planets: [
      { key: 'b', name: 'Osiris (HD 209458 b)', a: 0.04707, P: 3.52474859, e: 0, i: 86.71, r: 15.58, m: 232, teq: 1459, look: { tex: 'jupiter', tint: [0.72, 0.66, 0.74], glow: [0.14, 0.04, 0.01] },
        facts: ['Første planet sett passere foran stjernen sin (1999)', 'Første eksoplanet med målt atmosfære (2001)', 'Mister atmosfære: en hale av hydrogen'] },
    ],
  },
  {
    key: 'wasp12', host: { system: 'wasp12' }, starMass: 1.325, teff: 6265,
    planets: [
      { key: 'b', name: 'WASP-12 b', a: 0.0234, P: 1.091418901, e: 0.0447, i: 81.8, r: 22.03, m: 467, teq: 2601, look: { tex: 'jupiter', tint: [0.1, 0.085, 0.08], glow: [0.32, 0.06, 0.012] },
        facts: ['Blir spist av stjernen: banen krymper hvert år', 'Ødelagt om ~3 millioner år', 'Nesten svart: reflekterer nesten ikke lys'] },
    ],
  },
  {
    key: 'hr8799', host: { catalog: 'HR 8799' }, starMass: 1.5, teff: 7400,
    planets: [
      { key: 'e', name: 'HR 8799 e', a: 16.4, P: 20815.6, e: 0.15, i: 25, r: 13.1, m: 3178, teq: 1150, look: { tex: 'jupiter', tint: [0.82, 0.56, 0.46], glow: [0.22, 0.06, 0.015] },
        facts: ['Ung, varm kjempe: ~10 × Jupiters masse', 'Funnet 2010'] },
      { key: 'd', name: 'HR 8799 d', a: 24, P: 37000, e: 0.6, i: 38.63, r: 13, m: 3000, teq: 1300, look: { tex: 'jupiter', tint: [0.85, 0.58, 0.46], glow: [0.24, 0.065, 0.015] },
        facts: ['Ung, varm kjempe: ~9 × Jupiters masse'] },
      { key: 'c', name: 'HR 8799 c', a: 38, P: 69000, e: 0.5, i: 29.43, r: 13, m: 3000, teq: 1200, look: { tex: 'jupiter', tint: [0.8, 0.6, 0.5], glow: [0.22, 0.06, 0.015] },
        facts: ['Ung, varm kjempe: ~9 × Jupiters masse'] },
      { key: 'b', name: 'HR 8799 b', a: 68, P: 170000, e: 0, i: 30.27, r: 13, m: 2000, teq: 1200, look: { tex: 'jupiter', tint: [0.86, 0.62, 0.5], glow: [0.2, 0.055, 0.012] },
        facts: ['Et år varer ~465 år'] },
    ],
    systemFacts: ['Første fotografi av et planetsystem (2008)'],
  },
  {
    key: 'betapic', host: { catalog: 'β Pictoris' }, starMass: 1.789, teff: 8039,
    planets: [
      { key: 'c', name: 'β Pictoris c', a: 2.7, P: 1202, e: 0.307, i: 88.93, r: 12.5, m: 2765, teq: 1250, look: { tex: 'jupiter', tint: [0.86, 0.62, 0.5], glow: [0.24, 0.065, 0.015] },
        facts: ['Funnet 2019', 'Første planet avbildet med interferometri (GRAVITY, 2020)'] },
      { key: 'b', name: 'β Pictoris b', a: 10.07, P: 8682, e: 0.105, i: 88.99, r: 18.5, m: 2765, teq: 1612, look: { tex: 'jupiter', tint: [0.9, 0.62, 0.48], glow: [0.3, 0.085, 0.02] },
        facts: ['Fotografert direkte (2008)', 'Ung kjempe: systemet er bare ~20 millioner år'] },
    ],
    disks: [{ inner: 20, outer: 250, color: [1, 0.9, 0.78], gain: 1 }],
    systemFacts: ['Støvskive vi ser nesten rett fra kanten'],
  },
  {
    key: 'epseri', host: { catalog: 'Ran' }, starMass: 0.82, teff: 5020,
    planets: [
      { key: 'b', name: 'Ægir (ε Eridani b)', a: 3.53, P: 2680, e: 0.06, i: 40, r: 13.8, m: 318, teq: 112, look: { tex: 'jupiter', tint: [0.9, 0.88, 0.86] },
        facts: ['Nærmeste Jupiter-lignende planet: 10,5 lysår'] },
    ],
    disks: [{ inner: 55, outer: 80, color: [0.95, 0.88, 0.8], gain: 0.6 }],
    systemFacts: ['Støvbelter som et ungt solsystem'],
  },
  {
    key: 'pollux', host: { catalog: 'Pollux' }, starMass: 2, teff: 4893,
    planets: [
      { key: 'b', name: 'Thestias (Pollux b)', a: 1.64, P: 589.64, e: 0.02, i: null, r: 13.3, m: 731, teq: 550, look: { tex: 'jupiter', tint: [0.95, 0.84, 0.74] },
        facts: ['Gasskjempe rundt en oransje kjempestjerne', 'Funnet 2006', 'Et år varer 590 dager'] },
    ],
  },
  {
    key: 'kepler186', host: { system: 'kepler186' }, starMass: 0.544, teff: 3755,
    planets: [
      { key: 'b', name: 'Kepler-186 b', a: 0.0343, P: 3.8867907, e: 0, i: 89.6, r: 1.07, m: 1.24, teq: 571, look: { tex: 'mercury', tint: [0.9, 0.8, 0.72] }, facts: [] },
      { key: 'c', name: 'Kepler-186 c', a: 0.0451, P: 7.267302, e: 0, i: 89.9, r: 1.25, m: 2.1, teq: 464, look: { tex: 'moon', tint: [0.95, 0.85, 0.75] }, facts: [] },
      { key: 'd', name: 'Kepler-186 d', a: 0.0781, P: 13.342996, e: 0, i: 89.1, r: 1.4, m: 2.54, teq: 379, look: { tex: 'mars', tint: [0.9, 0.8, 0.76] }, facts: [] },
      { key: 'e', name: 'Kepler-186 e', a: 0.11, P: 22.407704, e: 0, i: 89.84, r: 1.27, m: 2.15, teq: 319, look: { tex: 'mars', tint: [0.85, 0.8, 0.8] }, facts: [] },
      { key: 'f', name: 'Kepler-186 f', a: 0.432, P: 129.9441, e: 0.04, i: 89.96, r: 1.17, m: 1.71, teq: 177, look: { tex: 'mars', tint: [0.8, 0.78, 0.85] },
        facts: ['Første jordstore planet funnet i en beboelig sone (2014)', 'Får bare ~1/3 av lyset Jorden får'] },
    ],
  },
  {
    key: 'kepler452', host: { system: 'kepler452' }, starMass: 1.037, teff: 5757,
    planets: [
      { key: 'b', name: 'Kepler-452 b', a: 1.046, P: 384.843, e: 0, i: 89.806, r: 1.63, m: 3.29, teq: 265, look: { tex: 'mars', tint: [0.82, 0.82, 0.86] },
        facts: ['Kalt «Jordens fetter» (2015)', 'Et år varer 385 dager, rundt en sollignende stjerne', 'Om den finnes, er senere blitt omdiskutert'] },
    ],
  },
  {
    key: 'k218', host: { system: 'k218' }, starMass: 0.359, teff: 3457,
    planets: [
      { key: 'c', name: 'K2-18 c', a: 0.06, P: 8.962, e: 0.47, i: null, r: 2.65, m: 7.51, teq: 363, look: { tex: 'uranus', tint: [0.92, 0.9, 0.86] },
        facts: ['Indre nabo, funnet via stjernens vingling (2017)'] },
      { key: 'b', name: 'K2-18 b', a: 0.1429, P: 32.939623, e: 0.2, i: 89.5785, r: 2.37, m: 8.92, teq: 284, look: { tex: 'neptune', tint: [0.8, 0.98, 1] },
        facts: ['Mulig havplanet under en hydrogenatmosfære', 'JWST fant metan og karbondioksid (2023)', 'Omdiskutert spor av dimetylsulfid (DMS)'] },
    ],
  },
  {
    key: 'lich', host: { pulsar: 'lich' }, starMass: 1.4, teff: 0,
    planets: [
      { key: 'b', name: 'Draugr (PSR B1257+12 b)', a: 0.19, P: 25.262, e: 0, i: 50, r: 0.338, m: 0.02, teq: 0, look: { tex: 'moon', tint: [0.6, 0.6, 0.66] },
        facts: ['Funnet 1994: ~1,6 × Månens masse', 'Badet i stråling fra pulsaren'] },
      { key: 'c', name: 'Poltergeist (PSR B1257+12 c)', a: 0.36, P: 66.5419, e: 0.0186, i: 53, r: 1.91, m: 4.3, teq: 0, look: { tex: 'mercury', tint: [0.62, 0.62, 0.7] },
        facts: ['Blant de første eksoplanetene som ble oppdaget (1992)'] },
      { key: 'd', name: 'Phobetor (PSR B1257+12 d)', a: 0.46, P: 98.2114, e: 0.0264, i: 47, r: 1.8, m: 3.9, teq: 0, look: { tex: 'mercury', tint: [0.6, 0.6, 0.68] },
        facts: ['Blant de første eksoplanetene som ble oppdaget (1992)'] },
    ],
  },
]

/** Host star facts: system notes + planet count. match: { catalog } | { system } | { pulsar } (one key). */
export function exoplanetHostFacts(match) {
  const [field, value] = Object.entries(match)[0]
  const sys = exoplanetSystems.find((s) => s.host[field] === value)
  if (!sys) return []
  const n = sys.planets.length
  return [...(sys.systemFacts ?? []), n === 1 ? `Har én kjent planet: ${sys.planets[0].name}` : `Har ${n} kjente planeter`]
}
