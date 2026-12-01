// Facts shown as HUD labels when the player flies close to each body in Explore mode.
// Keys must match spaceConfig.solarSystem.bodies[].key and the 'ufo' entry.
export const planetFacts = [
  {
    key: 'sun',
    name: 'Solen',
    facts: [
      'Diameter: 1 391 000 km (109× jorden)',
      'Alder: ~4,6 milliarder år',
      'Overflatetemperatur: ~5 500 °C',
      'Rotasjon: ~25 jorddøgn (ved ekvator)',
      'Inneholder 99,86 % av all masse i solsystemet',
    ],
  },
  {
    key: 'mercury',
    name: 'Merkur',
    facts: [
      'Diameter: 4 879 km',
      'År: 88 jorddøgn',
      'Døgn: 59 jorddøgn',
      'Ingen nevneverdig atmosfære',
      'Overflatetemperatur: −180 °C til +430 °C',
    ],
  },
  {
    key: 'venus',
    name: 'Venus',
    facts: [
      'Diameter: 12 104 km',
      'År: 225 jorddøgn',
      'Døgn: 243 jorddøgn, lengre enn året',
      'Varmeste planet: snitt 465 °C',
      'Tett CO₂-atmosfære, enormt trykk',
    ],
  },
  {
    key: 'earth',
    name: 'Jorden',
    facts: [
      'Diameter: 12 742 km',
      'År: 365,25 dager',
      'Døgn: 24 timer',
      '71 % av overflaten dekket av vann',
      'Eneste kjente planet med liv',
    ],
  },
  {
    key: 'moon',
    name: 'Månen',
    facts: [
      'Diameter: 3 474 km',
      'Bane: 27,3 dager rundt jorden',
      'Tidevannslåst, samme side vender alltid mot oss',
      'Vannis bekreftet ved polene',
      'Avstand fra jorden: ~384 400 km',
    ],
  },
  {
    key: 'mars',
    name: 'Mars',
    facts: [
      'Diameter: 6 779 km',
      'År: 687 jorddøgn',
      'Døgn: 24 t 37 min',
      'Olympus Mons: høyeste vulkan (21 km)',
      'To måner: Phobos og Deimos',
    ],
  },
  {
    key: 'jupiter',
    name: 'Jupiter',
    facts: [
      'Diameter: 139 820 km (11× jorden)',
      'År: ~12 jordår',
      'Døgn: ~10 timer, raskest rotasjon',
      'Great Red Spot: storm over 350 år gammel',
      '95 kjente måner, inkl. Ganymedes (størst)',
    ],
  },
  {
    key: 'saturn',
    name: 'Saturn',
    facts: [
      'Diameter: 116 460 km',
      'År: ~29 jordår',
      'Døgn: ~10,7 timer',
      'Ringer: mest is-partikler og steinrester',
      'Mindre tett enn flytende vann',
    ],
  },
  {
    key: 'uranus',
    name: 'Uranus',
    facts: [
      'Diameter: 50 724 km',
      'År: ~84 jordår',
      'Døgn: ~17 timer',
      'Roterer på siden: 98° akse-helning',
      'Svakeste planet synlig med det blotte øye',
    ],
  },
  {
    key: 'neptune',
    name: 'Neptun',
    facts: [
      'Diameter: 49 244 km',
      'År: ~165 jordår',
      'Døgn: ~16 timer',
      'Sterkeste vinder i solsystemet: 2 100 km/t',
      'Månen Triton går i retrograd bane',
    ],
  },
  {
    key: 'pluto',
    name: 'Pluto',
    facts: [
      'Diameter: 2 377 km (1/5 av jorden)',
      'År: ~248 jordår',
      'Døgn: 6,4 jorddøgn',
      'Omklassifisert til dvergplanet i 2006',
      'Fem måner, størst er Charon (halvparten av Plutos størrelse)',
    ],
  },
  {
    key: 'io',
    name: 'Io',
    facts: ['Mest vulkansk aktive sted i solsystemet', '400+ aktive vulkaner, utbruddsskyer opptil ~400 km høye', 'Tidevannskrefter fra Jupiter varmer opp innmaten', 'Omløpstid: 1,8 døgn'],
  },
  {
    key: 'europa',
    name: 'Europa',
    facts: ['Saltvannshav under isen: mer vann enn alle jordens hav', 'Et av de beste stedene å lete etter liv', 'Isskorpe ~15–25 km tykk', 'Omløpstid: 3,6 døgn'],
  },
  {
    key: 'ganymede',
    name: 'Ganymedes',
    facts: ['Største måne i solsystemet, større enn Merkur', 'Eneste måne med eget magnetfelt', 'Har trolig et hav under isen', 'Omløpstid: 7,2 døgn'],
  },
  {
    key: 'callisto',
    name: 'Callisto',
    facts: ['Mest krateret flate i solsystemet', 'Overflaten er ~4 milliarder år gammel', 'Nedslagskrateret Valhalla er ~3 800 km bredt', 'Omløpstid: 16,7 døgn'],
  },
  {
    key: 'titan',
    name: 'Titan',
    facts: ['Eneste måne med tykk atmosfære', 'Innsjøer og elver av flytende metan', 'Huygens landet her i 2005', 'Omløpstid: 15,9 døgn'],
  },
  {
    key: 'enceladus',
    name: 'Enceladus',
    facts: ['Geysirer av vanndamp fra et hav under isen', 'Hviteste overflate i solsystemet', 'Mater Saturns E-ring med is', 'Bare ~500 km i diameter'],
  },
  {
    key: 'triton',
    name: 'Triton',
    facts: ['Går rundt Neptun baklengs: trolig et fanget objekt fra Kuiperbeltet', 'Geysirer av nitrogen', 'Et av de kaldeste stedene målt: −235 °C', 'Omløpstid: 5,9 døgn'],
  },
  {
    key: 'charon',
    name: 'Charon',
    facts: ['Halvparten så stor som Pluto', 'Pluto og Charon vender alltid samme side mot hverandre', 'Rødlig polkappe: Mordor Macula', 'Omløpstid: 6,4 døgn'],
  },
  {
    key: 'ufo',
    name: 'Ukjent Fartøy',
    facts: [
      'Opprinnelse: hemmeligstemplet',
      'Fremdrift: ukjent prinsipp',
      'Mannskapsliste: sladdet',
      'Bane: bevisst uforutsigbar',
      'Trusselvurdering: nysgjerrig',
    ],
  },
]
