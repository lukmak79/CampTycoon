import type { LocationDef } from '../engine/types';

export const LOCATIONS: LocationDef[] = [
  {
    level: 1,
    name: 'Dolina Rzeki',
    shortName: 'Dolina',
    waterLabel: 'RZEKA',
    buyoutCost: 0,
    reqReceptionLvl: 1,
    reqRating: 0,
    costMult: 1.0,
    upkeepMult: 1.0,
    taxRate: 0.06,
    weatherHarshness: 1.0,
    priceStrictness: 1.0,
    startMoney: 8500,
    freeZoneStartCol: 4,
    layoutSummary: 'Klasyczne zakole rzeki (4 kolumny parceli, 2 kolumny łąki, 7 drzew)',
    perkTitle: 'Osłonięta dolina',
    perkDesc: 'Deszcz o 40% rzadziej płoszy namiotowiczów, a wycinka drzew i naprawy są najtańsze.',
    waterTiles: [],
    treeTiles: [
      [1, 0],
      [1, 3],
      [1, 5],
      [3, 0],
      [4, 1],
      [4, 5],
      [5, 0]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_std' },
      { r: 2, c: 2, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 4, campers: 1 }
    ],
    desc: 'Przyjazny kemping startowy nad spokojną rzeką. Zbalansowany układ 4+2 i łagodna pogoda pozwalają swobodnie rozwinąć pole.',
    biome: {
      id: 'river',
      waterStops: ['#1d6d91', '#2e95ba', '#53b8d6'],
      shoreStops: ['#e9d8ac', '#d7c28e'],
      foamColor: '#93d9ec',
      parcelGrassPrimary: '#77a959',
      parcelGrassStripe: '#7eb15f',
      freeMeadowStops: ['#9cc05e', '#8fb654', '#a5c465'],
      contourStroke: '#b9d678',
      boatVariant: 'kayak',
      shoreFeature: 'reeds',
      treePalette: ['#2d5a32', '#3b7340', '#468548', '#599d55'],
      placePhrase: 'nad rzeką'
    }
  },
  {
    level: 2,
    name: 'Kraina Mazur',
    shortName: 'Mazury',
    waterLabel: 'JEZIORO',
    buyoutCost: 12000,
    reqReceptionLvl: 2,
    reqRating: 3.9,
    costMult: 1.2,
    upkeepMult: 1.1,
    taxRate: 0.08,
    weatherHarshness: 1.1,
    priceStrictness: 1.04,
    startMoney: 10500,
    freeZoneStartCol: 3,
    layoutSummary: 'Zatoka żeglarska wcinająca się w brzeg (układ 3+3 z szeroką przystanią namiotową)',
    perkTitle: 'Przystań żeglarska',
    perkDesc: 'Ruch na polach Free Zony +25% oraz +20% wyższe obroty w Barze dzięki załogom z jeziora.',
    waterTiles: [
      [1, 2],
      [1, 3]
    ],
    treeTiles: [
      [1, 0],
      [1, 5],
      [3, 0],
      [3, 3],
      [4, 1],
      [4, 4],
      [5, 0],
      [5, 4],
      [5, 5]
    ],
    starterParcels: [
      { r: 2, c: 0, type: 'parcel_std' },
      { r: 2, c: 1, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 5, campers: 2 }
    ],
    desc: 'Mazurski półwysep z własną zatoką jachtową i poszerzoną Free Zoną (3 kolumny). Bonus prestiżu +12% do przychodów.',
    biome: {
      id: 'lake',
      waterStops: ['#164e78', '#2570a4', '#489cc9'],
      shoreStops: ['#e5d3a8', '#cfb985'],
      foamColor: '#bae6fd',
      parcelGrassPrimary: '#6ea257',
      parcelGrassStripe: '#77ab5f',
      freeMeadowStops: ['#93bb59', '#84ad4d', '#9dc262'],
      contourStroke: '#b4d375',
      boatVariant: 'sailboat',
      shoreFeature: 'marina',
      treePalette: ['#265336', '#336c45', '#448254', '#63a36d'],
      placePhrase: 'na Mazurach'
    }
  },
  {
    level: 3,
    name: 'Wybrzeże Bałtyku',
    shortName: 'Bałtyk',
    waterLabel: 'BAŁTYK',
    buyoutCost: 24000,
    reqReceptionLvl: 3,
    reqRating: 4.2,
    costMult: 1.4,
    upkeepMult: 1.22,
    taxRate: 0.1,
    weatherHarshness: 1.25,
    priceStrictness: 1.08,
    startMoney: 13000,
    freeZoneStartCol: 4,
    layoutSummary: 'Szeroka zatoka plażowa z wieżą ratownika i pas nadmorskich sosen (11 drzew)',
    perkTitle: 'Szczyt sezonu plażowego',
    perkDesc: 'W Słoneczne dni i Upał +25% zapytań o rezerwacje i utargu gastro oraz +35% zysku z Parkingu.',
    waterTiles: [
      [1, 4],
      [1, 5]
    ],
    treeTiles: [
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 0],
      [4, 0],
      [4, 2],
      [4, 5],
      [5, 0],
      [5, 4],
      [6, 5]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_std' },
      { r: 3, c: 1, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 5, campers: 2 }
    ],
    desc: 'Nadmorski pas wydm z plażą strzeżoną i gęstym borem sosnowym. Opłata klimatyczna 10%, stały bonus prestiżu +24%.',
    biome: {
      id: 'baltic',
      waterStops: ['#13405e', '#1f648a', '#3d8cb0'],
      shoreStops: ['#f3e5be', '#e2ce9b'],
      foamColor: '#e0f2fe',
      parcelGrassPrimary: '#7ca65c',
      parcelGrassStripe: '#84ae64',
      freeMeadowStops: ['#a4bf64', '#96b258', '#aec76f'],
      contourStroke: '#c3d985',
      boatVariant: 'cutter',
      shoreFeature: 'windbreaks',
      treePalette: ['#244d38', '#2f6348', '#3c7657', '#538e6c'],
      placePhrase: 'nad Bałtykiem'
    }
  },
  {
    level: 4,
    name: 'Bieszczadzka Dzicz',
    shortName: 'Bieszczady',
    waterLabel: 'POTOK',
    buyoutCost: 38000,
    reqReceptionLvl: 3,
    reqRating: 4.4,
    costMult: 1.65,
    upkeepMult: 1.35,
    taxRate: 0.12,
    weatherHarshness: 1.38,
    priceStrictness: 1.12,
    startMoney: 16000,
    freeZoneStartCol: 3,
    layoutSummary: 'Górski potok z kładką po lewej i gęsta puszcza karpacka (układ 3+3, 13 świerków)',
    perkTitle: 'Dzika przyroda Bieszczad',
    perkDesc: 'Każde zachowane drzewo podnosi dzienny przyrost oceny (+0.01/szt., do +0.08), a namioty nie uciekają w zwykłym deszczu.',
    waterTiles: [
      [1, 0],
      [2, 0]
    ],
    treeTiles: [
      [1, 2],
      [1, 3],
      [1, 5],
      [2, 3],
      [2, 5],
      [3, 0],
      [3, 5],
      [4, 0],
      [4, 2],
      [4, 5],
      [5, 0],
      [5, 4],
      [6, 0]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_std' },
      { r: 3, c: 1, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 4, campers: 2 }
    ],
    desc: 'Leśna polana wzdłuż rwącego potoku, gdzie wycinkę warto planować z głową. Bonus prestiżu +36% do wszystkich przychodów.',
    biome: {
      id: 'mountains',
      waterStops: ['#1c5d6e', '#2c8496', '#56b2bf'],
      shoreStops: ['#c9c2b2', '#b3ab98'],
      foamColor: '#cffafe',
      parcelGrassPrimary: '#6d9950',
      parcelGrassStripe: '#76a258',
      freeMeadowStops: ['#97b453', '#8aa748', '#a3bd5d'],
      contourStroke: '#b8cf74',
      boatVariant: 'raft',
      shoreFeature: 'boulders',
      treePalette: ['#1f462c', '#295b3a', '#366e48', '#4b875b'],
      placePhrase: 'w Bieszczadach'
    }
  },
  {
    level: 5,
    name: 'Alpy VIP Resort',
    shortName: 'Alpy VIP',
    waterLabel: 'FIORD',
    buyoutCost: 55000,
    reqReceptionLvl: 3,
    reqRating: 4.6,
    costMult: 1.9,
    upkeepMult: 1.5,
    taxRate: 0.14,
    weatherHarshness: 1.5,
    priceStrictness: 1.16,
    startMoney: 20000,
    freeZoneStartCol: 5,
    layoutSummary: 'Półwysep między zatokami fiordu (układ 5+1 pod kampery VIP, na starcie Parcela Premium P1)',
    perkTitle: 'Kurort klasy VIP',
    perkDesc: 'Parcele Premium i Restauracja generują +20% przychodu, a goście rezerwują dłuższe pobyty (2 do 5 nocy).',
    waterTiles: [
      [1, 0],
      [1, 5]
    ],
    treeTiles: [
      [1, 1],
      [1, 4],
      [2, 0],
      [2, 4],
      [3, 0],
      [3, 4],
      [4, 0],
      [4, 3],
      [5, 0],
      [5, 4],
      [6, 0],
      [6, 5]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_prem' },
      { r: 2, c: 2, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 5, campers: 2 },
      { r: 3, c: 5, campers: 1 }
    ],
    desc: 'Prestiżowy półwysep otoczony szmaragdowymi zatokami fiordu z 5 kolumnami pod kampery i gotową Parcelą Premium na start. Bonus prestiżu +48%.',
    biome: {
      id: 'alps',
      waterStops: ['#0f526b', '#157a94', '#3eb3c8'],
      shoreStops: ['#d6d3cb', '#bfbbb0'],
      foamColor: '#ecfeff',
      parcelGrassPrimary: '#659859',
      parcelGrassStripe: '#6ea162',
      freeMeadowStops: ['#8cb865', '#7ea958', '#96c16f'],
      contourStroke: '#b2d68b',
      boatVariant: 'yacht',
      shoreFeature: 'peaks',
      treePalette: ['#193d2d', '#22523d', '#2d684e', '#418264'],
      placePhrase: 'w Alpach'
    }
  }
];
