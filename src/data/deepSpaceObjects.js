// Real deep-space objects for Explore. Positions: RA/Dec (deg, J2000) + distance (pc).
// Nebula radius: pc (visual extent). Black hole mass: solar masses. Facts shown in HUD labels.

export const nebulae = [
  {
    key: 'orion',
    name: 'Oriontåken (M42)',
    type: 'emission',
    ra: 83.822, dec: -5.391, dist: 412, radius: 3.7, seed: 11, clusterStars: 6,
    facts: ['Avstand: ~1 344 lysår', 'Diameter: ~24 lysår', 'Nærmeste store stjernefødested', 'Synlig med blotte øye i Orions sverd'],
  },
  {
    key: 'eagle',
    name: 'Ørnetåken (M16)',
    type: 'emission',
    ra: 274.7, dec: -13.807, dist: 1740, radius: 9, seed: 23, clusterStars: 8,
    facts: ['Avstand: ~5 700 lysår', 'Hjem til «Skapelsens søyler»', 'Ung stjernehop NGC 6611', 'Alder: ~1–2 millioner år'],
  },
  {
    key: 'lagoon',
    name: 'Lagunetåken (M8)',
    type: 'emission',
    ra: 270.925, dec: -24.38, dist: 1250, radius: 14, seed: 37, clusterStars: 7,
    facts: ['Avstand: ~4 100 lysår', 'Størrelse: ~110 × 50 lysår', 'Mørke globuler med nye stjerner', 'Synlig med blotte øye'],
  },
  {
    key: 'carina',
    name: 'Carinatåken',
    type: 'emission',
    ra: 161.265, dec: -59.867, dist: 2300, radius: 45, seed: 41, clusterStars: 12, scale: 1.7,
    facts: ['Avstand: ~7 500 lysår', 'Diameter: ~460 lysår', 'Inneholder Eta Carinae', 'En av Melkeveiens største tåker'],
  },
  {
    key: 'rosette',
    name: 'Rosettåken',
    type: 'emission',
    ra: 97.98, dec: 4.95, dist: 1600, radius: 15, seed: 53, clusterStars: 6, hollow: true,
    facts: ['Avstand: ~5 200 lysår', 'Diameter: ~130 lysår', 'Hulrom blåst ut av hop NGC 2244', 'Formet som en rose'],
  },
  {
    key: 'crab',
    name: 'Krabbetåken (M1)',
    type: 'snr',
    ra: 83.633, dec: 22.0145, dist: 2000, radius: 1.7, seed: 61, fill: true,
    facts: ['Supernovarest fra år 1054', 'Avstand: ~6 500 lysår', 'Pulsar i sentrum: 30 omløp/s', 'Ekspanderer med ~1 500 km/s'],
  },
  {
    key: 'veil',
    name: 'Slørtåken',
    type: 'snr',
    ra: 312.75, dec: 30.67, dist: 735, radius: 18, seed: 67,
    facts: ['Supernovarest, ~10–20 000 år', 'Avstand: ~2 400 lysår', 'Diameter: ~110 lysår', 'Tynne, glødende filamenter'],
  },
  {
    key: 'ring',
    name: 'Ringtåken (M57)',
    type: 'planetary',
    ra: 283.396, dec: 33.029, dist: 790, radius: 0.25, seed: 71,
    facts: ['Planetarisk tåke', 'Avstand: ~2 600 lysår', 'Døende stjerne kaster av ytre lag', 'Hvit dverg i sentrum'],
  },
  {
    key: 'helix',
    name: 'Helixtåken',
    type: 'planetary',
    ra: 337.411, dec: -20.837, dist: 200, radius: 0.45, seed: 79,
    facts: ['Planetarisk tåke', 'Avstand: ~650 lysår', 'Kalt «Guds øye»', 'Slik kan Solen ende om ~5 mrd. år'],
  },
  {
    key: 'trifid',
    name: 'Trifidtåken (M20)',
    type: 'emission',
    ra: 270.675, dec: -22.971, dist: 1300, radius: 5, seed: 97, clusterStars: 4,
    facts: ['Avstand: ~4 100–5 200 lysår', 'Delt i tre av mørke støvbånd', 'Emisjons-, refleksjons- og mørk tåke i ett', 'Nabo til Lagunetåken på himmelen'],
  },
  {
    key: 'casa',
    name: 'Cassiopeia A',
    type: 'snr',
    ra: 350.85, dec: 58.815, dist: 3400, radius: 2.5, seed: 83,
    facts: ['Yngste kjente supernovarest i Melkeveien', 'Lyset fra eksplosjonen nådde oss ~1680', 'Avstand: ~11 000 lysår', 'En av de sterkeste radiokildene på himmelen'],
  },
  {
    key: 'vela',
    name: 'Velatåken',
    type: 'snr',
    ra: 128.5, dec: -45.8, dist: 287, radius: 19, seed: 89,
    facts: ['Supernovarest, ~11 000 år gammel', 'Avstand: ~940 lysår', 'Dekker ~8° av himmelen: 16 fullmåner på rad', 'Velapulsaren i sentrum'],
  },
  {
    key: 'catseye',
    name: 'Kattøyetåken (NGC 6543)',
    type: 'planetary',
    ra: 269.639, dec: 66.633, dist: 1000, radius: 0.15, seed: 101,
    facts: ['Planetarisk tåke', 'Avstand: ~3 300 lysår', 'Minst 11 konsentriske skall av gass', 'Et av Hubbles mest kjente bilder'],
  },
  {
    key: 'dumbbell',
    name: 'Manualtåken (M27)',
    type: 'planetary',
    ra: 299.9016, dec: 22.7211, dist: 417, radius: 0.45, seed: 127,
    facts: ['Planetarisk tåke i Reven', 'Første planetariske tåke som ble oppdaget (1764)', 'Avstand: ~1 360 lysår', 'Formet som et timeglass'],
  },
  {
    key: 'm17',
    name: 'Svanetåken (M17)',
    type: 'emission',
    ra: 275.196, dec: -16.171, dist: 1700, radius: 7.5, seed: 149, clusterStars: 5,
    facts: ['Kalles også Omegatåken', 'Et av Melkeveiens mest massive stjernefødesteder', 'Ung stjernehop: ~1 million år', 'Avstand: ~5 500 lysår'],
  },
  {
    key: 'ngc7000',
    name: 'Nord-Amerika-tåken (NGC 7000)',
    type: 'emission',
    ra: 314.75, dec: 44.33, dist: 795, radius: 14, seed: 151, clusterStars: 3,
    facts: ['Formet som Nord-Amerika', 'Mørkt støv danner «Mexicogolfen»', 'Rett ved Deneb i Svanen', 'Avstand: ~2 600 lysår'],
  },
  {
    key: 'heart',
    name: 'Hjertetåken (IC 1805)',
    type: 'emission',
    ra: 38.2, dec: 61.45, dist: 2300, radius: 25, seed: 157, clusterStars: 6, hollow: true,
    facts: ['Formet som et hjerte', 'Ung hop Melotte 15 i sentrum blåser ut gassen', 'Nabo til Sjeltåken i Kassiopeia', 'Avstand: ~7 500 lysår'],
  },
  // dark: cold dust cloud, dims what's behind it (no light of its own). backdrop: glowing gas behind (IC 434).
  {
    key: 'ic434',
    name: 'IC 434',
    type: 'emission',
    ra: 85.25, dec: -2.6, dist: 378, radius: 3.5, seed: 107, unlabeled: true, // lit edge of the same cloud, just behind
    facts: [],
  },
  {
    key: 'horsehead',
    name: 'Hestehodetåken',
    type: 'dark',
    ra: 85.245, dec: -2.458, dist: 375, radius: 0.9, seed: 109, column: true,
    facts: ['Mørk støvsky (Barnard 33)', 'Silhuett mot den glødende gassen i IC 434', 'Avstand: ~1 375 lysår', '~3,5 lysår høy'],
  },
  {
    key: 'coalsack',
    name: 'Kullsekken',
    type: 'dark',
    ra: 192.5, dec: -62.5, dist: 190, radius: 10, seed: 113,
    facts: ['Mørk støvsky ved Sydkorset', 'Skygger for Melkeveiens lys bak', 'Avstand: ~600 lysår', 'Kalt «Emuens hode» i aboriginsk astronomi'],
  },
]

// Star clusters. open: name only (members are real catalog stars), or with count (beyond the catalog's 1 kpc):
// generated young stars. globular: generated old stars. Generated: Plummer sphere, radius = half-light radius pc,
// + integrated glow from afar. supergiants: fraction of evolved giants among generated open-cluster stars.
export const starClusters = [
  {
    key: 'pleiades', name: 'Pleiadene (M45)', type: 'open',
    ra: 56.75, dec: 24.117, dist: 136, radius: 4,
    facts: ['Åpen stjernehop, ~100 millioner år gammel', 'Kalt «Sju søstre» — 6–7 synlige med blotte øye', 'Avstand: ~444 lysår', 'Over 1 000 stjerner i alt'],
  },
  {
    key: 'hyades', name: 'Hyadene', type: 'open',
    ra: 66.75, dec: 15.87, dist: 47, radius: 5,
    facts: ['Nærmeste åpne stjernehop', 'Avstand: ~153 lysår', 'Danner V-en i Tyren (Aldebaran står foran)', '~625 millioner år gammel'],
  },
  {
    key: 'm44', name: 'Bikuben (M44)', type: 'open',
    ra: 130.1, dec: 19.67, dist: 187, radius: 3.5,
    facts: ['Åpen stjernehop i Krepsen, ~600 millioner år gammel', 'Tåkete flekk for blotte øye: kalt «Praesepe» (krybben)', 'Avstand: ~610 lysår', 'Galileo talte 40 stjerner der i 1609'],
  },
  {
    key: 'm7', name: 'Ptolemaios-hopen (M7)', type: 'open',
    ra: 268.463, dec: -34.793, dist: 280, radius: 3,
    facts: ['Åpen stjernehop ved Skorpionens hale', 'Beskrevet av Ptolemaios rundt år 130', 'Avstand: ~980 lysår', '~200 millioner år gammel'],
  },
  {
    key: 'hper', name: 'Dobbelthopen: h Persei', type: 'open',
    ra: 34.75, dec: 57.133, dist: 2300, radius: 3, count: 3000, supergiants: 0.004, seed: 163,
    facts: ['Halvparten av Dobbelthopen (NGC 869)', 'Ung hop: ~13 millioner år', 'Synlig med blotte øye mellom Perseus og Kassiopeia', 'Avstand: ~7 500 lysår'],
  },
  {
    key: 'chiper', name: 'Dobbelthopen: χ Persei', type: 'open',
    ra: 35.583, dec: 57.15, dist: 2300, radius: 3, count: 2500, supergiants: 0.005, seed: 167,
    facts: ['Halvparten av Dobbelthopen (NGC 884)', 'Flere røde superkjemper', 'De to hopene ligger bare ~150 lysår fra hverandre', 'Avstand: ~7 500 lysår'],
  },
  {
    key: 'jewelbox', name: 'Smykkeskrinet (NGC 4755)', type: 'open',
    ra: 193.4, dec: -60.36, dist: 1950, radius: 2, count: 1500, supergiants: 0.006, seed: 173,
    facts: ['Åpen stjernehop rett ved Sydkorset', 'Blå superkjemper og én rød: som smykker', 'Bare ~14 millioner år gammel', 'Avstand: ~6 400 lysår'],
  },
  {
    key: 'm11', name: 'Villandhopen (M11)', type: 'open',
    ra: 282.77, dec: -6.27, dist: 1900, radius: 2.5, count: 6000, supergiants: 0, seed: 179,
    facts: ['En av de rikeste åpne hopene: ~2 900 stjerner', 'Ligner en flokk flygende villender', 'Avstand: ~6 200 lysår', '~220 millioner år gammel'],
  },
  {
    key: 'omegacen', name: 'Omega Centauri', type: 'globular',
    ra: 201.697, dec: -47.4795, dist: 5430, radius: 7.9, count: 40_000, seed: 131,
    facts: ['Største kulehop i Melkeveien: ~10 millioner stjerner', 'Trolig kjernen av en oppslukt dverggalakse', 'Mellomstort sort hull i sentrum', 'Avstand: ~17 700 lysår'],
  },
  {
    key: '47tuc', name: '47 Tucanae', type: 'globular',
    ra: 6.024, dec: -72.081, dist: 4450, radius: 4.1, count: 25_000, seed: 137,
    facts: ['Nest klareste kulehop på himmelen', 'Over 20 millisekundpulsarer', 'Ved Den lille magellanske sky på himmelen', 'Avstand: ~14 500 lysår'],
  },
  {
    key: 'm13', name: 'Herkuleshopen (M13)', type: 'globular',
    ra: 250.4235, dec: 36.4613, dist: 7100, radius: 3.5, count: 20_000, seed: 139,
    facts: ['Klareste kulehop på nordhimmelen', '~300 000 stjerner, ~12 milliarder år gamle', 'Mål for Arecibo-meldingen (1974)', 'Avstand: ~22 000 lysår'],
  },
  {
    key: 'm22', name: 'M22', type: 'globular',
    ra: 279.1, dec: -23.905, dist: 3200, radius: 3.1, count: 20_000, seed: 181,
    facts: ['Kulehop i Skytten, en av de nærmeste', 'Første kulehop som ble oppdaget (1665)', 'To mulige sorte hull i sentrum', 'Avstand: ~10 400 lysår'],
  },
  {
    key: 'm4', name: 'M4', type: 'globular',
    ra: 245.897, dec: -26.526, dist: 2200, radius: 2.9, count: 15_000, seed: 191,
    facts: ['Nærmeste kulehop: ~7 200 lysår', 'Rett ved Antares på himmelen', 'Noen av de eldste kjente hvite dvergene', 'Pulsar med en planet (PSR B1620−26)'],
  },
  // Andromeda (M31). NGC 206: on the disk plane (distance where the line of sight meets it).
  {
    key: 'g1', name: 'G1 (Mayall II)', type: 'globular',
    ra: 8.19375, dec: 39.5778, dist: 765_000, radius: 3.5, count: 20_000, seed: 193,
    facts: ['Klareste kulehop i Den lokale gruppen', '~10 millioner × Solens masse', 'Kan ha et mellomstort sort hull i sentrum', 'Kanskje kjernen av en oppslukt dverggalakse'],
  },
  {
    key: 'ngc206', name: 'NGC 206', type: 'open',
    ra: 10.1304, dec: 40.7392, dist: 764_712, radius: 300, count: 6000, supergiants: 0.008, seed: 197,
    facts: ['Største stjernesky i Andromedagalaksen', 'Hundrevis av stjerner yngre enn 10 millioner år', '~4 000 lysår på tvers'],
  },
]

// Single notable stars not in the HYG catalog (too faint). absMag: V. temp: K. radiusSun: measured radius
// (V-band size estimate is far too small for cool red dwarfs: most of their light is infrared).
export const starSystems = [
  {
    key: 'trappist1', name: 'TRAPPIST-1',
    ra: 346.6223, dec: -5.0414, dist: 12.43, absMag: 18.3, temp: 2566, radiusSun: 0.1192,
    facts: ['Rød dverg med sju jordstore planeter', 'Tre av dem i den beboelige sonen', 'Planetene går rundt på 1,5–19 dager', 'Avstand: ~40 lysår'],
  },
  // Exoplanet hosts too faint for HYG (planets: exoplanets.js). NASA Exoplanet Archive: position, distance, V, Teff, radius.
  {
    key: 'wasp12', name: 'WASP-12',
    ra: 97.636645, dec: 29.6722662, dist: 427.2, absMag: 3.42, temp: 6265, radiusSun: 1.69,
    facts: ['Gulhvit stjerne som spiser sin egen planet', 'Avstand: ~1 390 lysår'],
  },
  {
    key: 'kepler186', name: 'Kepler-186',
    ra: 298.652736, dec: 43.9549884, dist: 177.6, absMag: 8.89, temp: 3755, radiusSun: 0.523,
    facts: ['Rød dverg med fem steinplaneter', 'Avstand: ~580 lysår'],
  },
  {
    key: 'kepler452', name: 'Kepler-452',
    ra: 296.003752, dec: 44.2775861, dist: 551.7, absMag: 4.83, temp: 5757, radiusSun: 1.11,
    facts: ['Sollignende stjerne, ~6 milliarder år gammel', 'Avstand: ~1 800 lysår'],
  },
  {
    key: 'k218', name: 'K2-18',
    ra: 172.560141, dec: 7.5878315, dist: 38.03, absMag: 10.58, temp: 3457, radiusSun: 0.411,
    facts: ['Rød dverg i Løven', 'Avstand: ~124 lysår'],
  },
  // Andromeda's disk: distance where the line of sight meets it (NE side tilted toward us).
  {
    key: 'm31v1', name: 'Hubbles V1',
    ra: 10.36375, dec: 41.16956, dist: 757_582, absMag: -5.4, temp: 5800, radiusSun: 150,
    facts: ['Cepheiden Edwin Hubble fant i Andromeda (1923)', 'Beviste at Andromeda er en egen galakse, langt utenfor Melkeveien', 'Pulserer med en periode på 31,4 dager'],
  },
]

// Pulsars: neutron stars with sweeping beams. periodS: real spin. Beams drawn at a slow visual rate.
export const pulsars = [
  {
    key: 'crab', name: 'Krabbepulsaren',
    ra: 83.633, dec: 22.0145, dist: 2000, periodS: 0.0337, seed: 3,
    facts: ['Nøytronstjerne, ~20 km i diameter', 'Roterer 30 ganger i sekundet', 'Født i supernovaen år 1054'],
  },
  {
    key: 'velapsr', name: 'Velapulsaren',
    ra: 128.836, dec: -45.176, dist: 287, periodS: 0.0893, seed: 5,
    facts: ['Roterer 11 ganger i sekundet', 'Gjør plutselige hopp i farten («glitcher»)', 'En av de klareste gammakildene på himmelen'],
  },
  {
    key: 'sgr1806', name: 'SGR 1806-20', magnetar: true,
    ra: 272.164, dec: -20.411, dist: 8700, periodS: 7.55, seed: 7,
    facts: ['Magnetar: magnetfelt ~10¹¹ tesla', 'Kjempeutbrudd 27. desember 2004 nådde Jordens atmosfære', 'Roterer én gang hvert 7,5 sekund', 'Avstand: ~28 000 lysår'],
  },
  {
    key: 'lich', name: 'Lich (PSR B1257+12)',
    ra: 195.0149029, dec: 12.6823534, dist: 600, periodS: 0.006219, seed: 11,
    facts: ['Millisekundpulsar: roterer 161 ganger i sekundet', 'Her ble de første eksoplanetene funnet (1992)', 'Avstand: ~2 000 lysår'],
  },
]

// galacticCenter: true → placed at Sgr A* (frame constant), ra/dec ignored.
// faceSun: disk normal toward the Sun, tilted this many deg (seen near face-on, like M87*); else tilt (Euler).
// beaconMag: far beacon abs mag (default 1). labelRangePc: name visible within (default 3000).
export const blackHoles = [
  {
    key: 'sgra',
    name: 'Sagittarius A*',
    galacticCenter: true,
    mass: 4.3e6, disk: true, tilt: [1.2, 0.4], seed: 3, portal: true, // horizon → wormhole home
    facts: ['Supermassivt sort hull', 'Masse: ~4,3 millioner × Solen', 'Melkeveiens sentrum, ~26 700 lysår unna', 'Avbildet av Event Horizon Telescope 2022'],
  },
  {
    key: 'cygx1',
    name: 'Cygnus X-1',
    ra: 299.59, dec: 35.2, dist: 2220,
    mass: 21, disk: true, tilt: [1.3, -0.3], seed: 5,
    facts: ['Første bekreftede sorte hull (1971)', 'Masse: ~21 × Solen', 'Spiser av blå superkjempe', 'Avstand: ~7 200 lysår'],
  },
  {
    key: 'v404',
    name: 'V404 Cygni',
    ra: 306.016, dec: 33.867, dist: 2390,
    mass: 9, disk: true, tilt: [0.9, 0.6], seed: 7,
    facts: ['Røntgendobbeltstjerne', 'Masse: ~9 × Solen', 'Kraftige utbrudd 1989 og 2015', 'Avstand: ~7 800 lysår'],
  },
  {
    key: 'gaiabh1',
    name: 'Gaia BH1',
    ra: 262.172, dec: -0.581, dist: 480,
    mass: 9.6, disk: false, seed: 9,
    facts: ['Nærmeste kjente sorte hull', 'Masse: ~9,6 × Solen', 'Sovende — ingen akkresjonsskive', 'Avstand: ~1 560 lysår'],
  },
  {
    key: 'gaiabh3',
    name: 'Gaia BH3',
    ra: 294.83, dec: 14.93, dist: 590,
    mass: 33, disk: false, seed: 13,
    facts: ['Tyngste stjernemassive i Melkeveien', 'Masse: ~33 × Solen', 'Funnet av Gaia 2024', 'Avstand: ~1 930 lysår'],
  },
  {
    // dist = Virgo centre (where localUniverse draws the M87 galaxy); measured 16.8 ± 0.8 Mpc.
    key: 'm87',
    name: 'M87*',
    ra: 187.7059, dec: 12.3911, dist: 16_500_000,
    mass: 6.5e9, disk: true, faceSun: 17, seed: 17, beaconMag: -12, labelRangePc: 4_000_000,
    facts: ['Første sorte hull som ble avbildet (EHT, 2019)', 'Masse: ~6,5 milliarder × Solen', 'Horisonten er større enn Plutos bane', 'Avstand: ~54 millioner lysår'],
  },
  {
    key: 'omegacen',
    name: 'Omega Centauri-hullet',
    ra: 201.697, dec: -47.4795, dist: 5430,
    mass: 8200, disk: false, seed: 19,
    facts: ['Mellomstort sort hull, funnet 2024', 'Masse: minst 8 200 × Solen', 'Sitter i kulehopen Omega Centauri', 'Nærmere enn Sgr A*: ~17 700 lysår'],
  },
  {
    key: 'm31',
    name: 'M31* (Andromedas sorte hull)',
    ra: 10.684708, dec: 41.26875, dist: 765_000,
    mass: 1.4e8, seed: 31, beaconMag: 4, labelRangePc: 30_000,
    facts: ['Supermassivt sort hull: ~140 millioner × Solens masse', 'Sitter i en dobbel kjerne: en skive av gamle stjerner i bane rundt det', 'Rolig: sluker nesten ingenting nå', 'Avstand: ~2,5 millioner lysår'],
  },
]

// Neighbor galaxies. dist + radius: pc. inclination: disk tilt vs line of sight (0 = face-on),
// pa: position angle of major axis on sky (N→E), deg. type: spiral | barred | irregular.
export const galaxies = [
  {
    key: 'm31',
    name: 'Andromedagalaksen (M31)',
    type: 'spiral',
    ra: 10.6847, dec: 41.2687, dist: 765_000, radius: 30_000,
    inclination: 77, pa: 38, arms: 2, pitch: 10, ring: 0.42, seed: 31, weight: 1,
    facts: ['Nærmeste store spiralgalakse', 'Avstand: ~2,5 millioner lysår', '~1 billion stjerner', 'Kolliderer med Melkeveien om ~4,5 mrd. år'],
  },
  {
    key: 'm33',
    name: 'Triangelgalaksen (M33)',
    type: 'spiral',
    ra: 23.4621, dec: 30.6599, dist: 869_000, radius: 9_000,
    inclination: 55, pa: 23, arms: 2, pitch: 24, seed: 33, weight: 0.45,
    facts: ['Tredje største i Den lokale gruppen', 'Avstand: ~2,7 millioner lysår', '~40 milliarder stjerner'],
  },
  {
    key: 'lmc',
    name: 'Den store magellanske sky',
    type: 'barred',
    ra: 80.894, dec: -69.756, dist: 49_970, radius: 5_500,
    inclination: 35, pa: 170, seed: 50, weight: 0.6, tarantula: [0.3, 0.2],
    facts: ['Satellittgalakse til Melkeveien', 'Avstand: ~163 000 lysår', 'Hjem til Taranteltåken (30 Doradus)', 'Supernova 1987A eksploderte her'],
  },
  {
    key: 'smc',
    name: 'Den lille magellanske sky',
    type: 'irregular',
    ra: 13.187, dec: -72.829, dist: 62_100, radius: 3_200,
    inclination: 60, pa: 45, seed: 62, weight: 0.35,
    facts: ['Dverggalakse, satellitt til Melkeveien', 'Avstand: ~200 000 lysår', '~7 milliarder stjerner'],
  },
]

// Beyond the Local Group's big three: scale context (intro flight + explore). ra/dec deg, dist + radius pc.
// type: s spiral (blue-white) | e elliptical/dwarf spheroidal (warm) | i irregular (blue).
// Dwarfs: real Local Group members (McConnachie 2012, rounded). M31/M33/LMC/SMC live in `galaxies`.
export const localDwarfs = [
  ['M32', 10.674, 40.865, 785_000, 1_000, 'e'], ['M110', 10.092, 41.685, 824_000, 2_500, 'e'],
  ['NGC 185', 9.741, 48.337, 617_000, 1_500, 'e'], ['NGC 147', 8.3, 48.509, 676_000, 1_500, 'e'],
  ['Andromeda I', 11.415, 38.04, 727_000, 700, 'e'], ['Andromeda II', 19.124, 33.419, 652_000, 1_000, 'e'],
  ['NGC 6822', 296.236, -14.803, 459_000, 1_500, 'i'], ['IC 1613', 16.199, 2.118, 755_000, 1_800, 'i'],
  ['IC 10', 5.072, 59.304, 794_000, 1_000, 'i'], ['WLM', 0.492, -15.461, 933_000, 1_500, 'i'],
  ['Leo A', 149.86, 30.746, 798_000, 600, 'i'], ['Sextans A', 152.753, -4.693, 1_432_000, 1_200, 'i'],
  ['Sextans B', 150.0, 5.333, 1_426_000, 1_000, 'i'], ['NGC 3109', 150.78, -26.16, 1_300_000, 3_000, 'i'],
  ['Pegasus dIrr', 352.151, 14.743, 920_000, 800, 'i'], ['Phoenix', 27.776, -44.445, 415_000, 400, 'i'],
  ['Tucana', 340.457, -64.419, 887_000, 300, 'e'], ['Fornax dSph', 39.997, -34.449, 147_000, 1_000, 'e'],
  ['Sculptor dSph', 15.039, -33.709, 86_000, 500, 'e'], ['Leo I', 152.117, 12.307, 254_000, 400, 'e'],
  ['Leo II', 168.37, 22.152, 233_000, 250, 'e'], ['Carina', 100.403, -50.966, 105_000, 400, 'e'],
  ['Draco', 260.052, 57.915, 76_000, 300, 'e'], ['Ursa Minor', 227.285, 67.222, 76_000, 400, 'e'],
  ['Sextans dSph', 153.262, -1.615, 86_000, 700, 'e'],
]

// Nearby groups: real main members (rounded), + `extra` generated dwarfs within `spread` pc of the first member.
export const nearbyGroups = [
  {
    key: 'm81', name: 'M81-gruppen', spread: 350_000, extra: 20,
    members: [['M81', 148.888, 69.065, 3_600_000, 14_000, 's'], ['M82', 148.968, 69.68, 3_500_000, 6_000, 'i'], ['NGC 2403', 114.214, 65.603, 3_200_000, 9_000, 's'], ['NGC 3077', 150.83, 68.734, 3_800_000, 3_000, 'i']],
    facts: ['Nærmeste gruppe utenfor vår egen', 'Avstand: ~12 millioner lysår'],
  },
  {
    key: 'sculptor', name: 'Skulptørgruppen', spread: 800_000, extra: 15,
    members: [['NGC 253', 11.888, -25.288, 3_500_000, 13_000, 's'], ['NGC 300', 13.723, -37.684, 2_000_000, 7_000, 's'], ['NGC 55', 3.723, -39.197, 2_100_000, 8_000, 'i'], ['NGC 7793', 359.458, -32.591, 3_900_000, 5_000, 's']],
    facts: ['Løs gruppe rett bak Den lokale gruppen', 'Avstand: ~7–13 millioner lysår'],
  },
  {
    key: 'cena', name: 'Centaurus A-gruppen', spread: 500_000, extra: 25,
    members: [['Centaurus A', 201.365, -43.019, 3_800_000, 15_000, 'e'], ['M83', 204.254, -29.866, 4_700_000, 12_000, 's'], ['NGC 4945', 196.364, -49.468, 3_700_000, 12_000, 's'], ['NGC 5102', 199.733, -36.63, 3_400_000, 4_000, 'e']],
    facts: ['Rundt radiogalaksen Centaurus A', 'Avstand: ~12–15 millioner lysår'],
  },
  {
    key: 'ic342', name: 'IC 342-gruppen', spread: 400_000, extra: 10,
    members: [['IC 342', 56.702, 68.096, 3_300_000, 12_000, 's'], ['Maffei 1', 39.148, 59.655, 3_000_000, 8_000, 'e'], ['Maffei 2', 40.479, 59.604, 3_400_000, 7_000, 's']],
    facts: ['Delvis skjult bak Melkeveiens støv', 'Avstand: ~10 millioner lysår'],
  },
]

// Famous individual galaxies, named. inGroup: already drawn as a nearbyGroups member (label only), else own sprite.
export const namedGalaxies = [
  {
    key: 'm82', name: 'Cigargalaksen (M82)', ra: 148.968, dec: 69.68, dist: 3_500_000, radius: 6_000, type: 'i', inGroup: true,
    facts: ['Stjernefødsel ~10 × raskere enn i Melkeveien', 'Supervind blåser gass ut av galaksen', 'Avstand: ~12 millioner lysår'],
  },
  {
    key: 'centaurusa', name: 'Centaurus A', ra: 201.365, dec: -43.019, dist: 3_800_000, radius: 15_000, type: 'e', inGroup: true,
    facts: ['Nærmeste radiogalakse', 'Jetstråler ~1 million lysår lange', 'Sort hull på ~55 millioner solmasser', 'Avstand: ~12 millioner lysår'],
  },
  {
    key: 'm51', name: 'Malstrømgalaksen (M51)', ra: 202.4696, dec: 47.1953, dist: 8_580_000, radius: 12_000, type: 's',
    facts: ['Spiralgalakse i samspill med NGC 5195', 'Første galakse der spiralformen ble sett (1845)', 'Avstand: ~28 millioner lysår'],
  },
  {
    key: 'm104', name: 'Sombrerogalaksen (M104)', ra: 189.9976, dec: -11.6231, dist: 9_550_000, radius: 15_000, type: 'e',
    facts: ['Skarpt støvbånd sett nesten fra kanten', 'Sort hull på ~1 milliard solmasser', 'Avstand: ~31 millioner lysår'],
  },
  {
    key: 'm101', name: 'Pinwheel-galaksen (M101)', ra: 210.8023, dec: 54.3489, dist: 6_900_000, radius: 26_000, type: 's',
    facts: ['Nesten dobbelt så stor som Melkeveien', 'Supernova SN 2023ixf eksploderte her', 'Avstand: ~21 millioner lysår'],
  },
]

// Clusters: real centre + distance + rough size/count; members generated (seeded), ellipticals toward the core.
export const galaxyClusters = [
  { key: 'virgo', name: 'Virgohopen', ra: 187.706, dec: 12.391, dist: 16_500_000, coreRadius: 400_000, radius: 2_200_000, count: 1300, seed: 87, facts: ['~1 300–2 000 galakser', 'Avstand: ~54 millioner lysår', 'Kjempegalaksen M87 i sentrum', 'Trekker Den lokale gruppen mot seg'] },
  { key: 'fornax', name: 'Fornaxhopen', ra: 54.621, dec: -35.45, dist: 19_000_000, coreRadius: 200_000, radius: 1_000_000, count: 250, seed: 1399, facts: ['~60 store galakser + dverger', 'Avstand: ~62 millioner lysår'] },
]

// Field galaxies between groups: generated, ~real mean density of bright galaxies.
export const fieldGalaxies = { count: 1400, minDist: 5_000_000, maxDist: 45_000_000, seed: 4242 }
