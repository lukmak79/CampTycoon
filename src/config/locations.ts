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
    taxRate: 0.07,
    weatherHarshness: 1.0,
    priceStrictness: 1.0,
    startMoney: 5400,
    layoutSummary: 'Szerokie zakole rzeki na północy (5 kolumn parceli, 2 kolumny łąki)',
    perkTitle: 'Osłonięta dolina',
    perkDesc: 'Deszcz o 40% rzadziej płoszy namiotowiczów, a wycinka drzew i naprawy są najtańsze.',
    waterTiles: [],
    freeTiles: [
      [1, 5], [1, 6],
      [2, 5], [2, 6],
      [3, 5], [3, 6],
      [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 5], [6, 6],
      [7, 5], [7, 6]
    ],
    treeTiles: [
      [1, 0],
      [1, 3],
      [1, 6],
      [3, 0],
      [4, 1],
      [4, 6],
      [5, 0],
      [6, 4],
      [6, 6]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_std' },
      { r: 2, c: 2, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 5, campers: 2 },
      { r: 3, c: 5, campers: 1 }
    ],
    desc: 'Rozległy kemping startowy nad spokojną rzeką (siatka 7x9). Łagodna pogoda i dużo miejsca pod domki oraz przystań kajakową.',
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
      placePhrase: 'nad rzeką',
      rentalRegionalName: 'Przystań Kajakowa'
    }
  },
  {
    level: 2,
    name: 'Kraina Mazur',
    shortName: 'Mazury',
    waterLabel: 'JEZIORO MAZURSKIE',
    buyoutCost: 26000,
    reqReceptionLvl: 2,
    reqRating: 4.0,
    costMult: 1.25,
    upkeepMult: 1.2,
    taxRate: 0.09,
    weatherHarshness: 1.12,
    priceStrictness: 1.05,
    startMoney: 8200,
    layoutSummary: 'Półwysep otoczony jeziorem od północy i wschodu z dużą mariną T-kształtną',
    perkTitle: 'Przystań żeglarska',
    perkDesc: 'Ruch na polach Free Zony +25% oraz +20% wyższe obroty w Barze i Wypożyczalni dzięki żeglarzom.',
    waterTiles: [
      [1, 5], [1, 6],
      [2, 6],
      [3, 6]
    ],
    freeTiles: [
      [1, 3], [1, 4],
      [2, 4], [2, 5],
      [3, 4], [3, 5],
      [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 5], [6, 6],
      [7, 6]
    ],
    treeTiles: [
      [1, 0],
      [1, 3],
      [3, 0],
      [3, 5],
      [4, 1],
      [4, 6],
      [5, 0],
      [5, 4],
      [6, 0],
      [6, 6],
      [7, 0]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_std' },
      { r: 2, c: 2, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 4, campers: 2 }
    ],
    desc: 'Malowniczy półwysep oblany wodami jeziora z północy i wschodu, z drewnianym molo żeglarskim i tarasem namiotowym nad zatoką. Bonus prestiżu +10%.',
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
      placePhrase: 'na Mazurach',
      rentalRegionalName: 'Czarter Żaglówek i Rowerków'
    }
  },
  {
    level: 3,
    name: 'Wybrzeże Bałtyku',
    shortName: 'Bałtyk',
    waterLabel: 'MORZE BAŁTYCKIE',
    buyoutCost: 58000,
    reqReceptionLvl: 3,
    reqRating: 4.25,
    costMult: 1.52,
    upkeepMult: 1.42,
    taxRate: 0.11,
    weatherHarshness: 1.26,
    priceStrictness: 1.09,
    startMoney: 11500,
    layoutSummary: 'Układ tarasowy góra/dół: wydmy Free Zony przy samej plaży i szeroki sosnowy pas parceli niżej',
    perkTitle: 'Szczyt sezonu plażowego',
    perkDesc: 'W Słoneczne dni i Upał +25% zapytań o rezerwacje i utargu gastro oraz +35% zysku z Parkingu.',
    waterTiles: [
      [1, 0],
      [1, 6]
    ],
    freeTiles: [
      [1, 1], [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6]
    ],
    treeTiles: [
      [2, 0],
      [2, 6],
      [3, 0],
      [3, 5],
      [3, 6],
      [4, 0],
      [4, 4],
      [4, 6],
      [5, 0],
      [5, 5],
      [6, 1],
      [6, 6]
    ],
    starterParcels: [
      { r: 3, c: 2, type: 'parcel_std' },
      { r: 3, c: 3, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 2, campers: 2 },
      { r: 2, c: 4, campers: 2 }
    ],
    desc: 'Szeroka nadmorska plaża z latarnią morską i wieżą ratownika. Pierwsza linia za wydmami to słoneczna Free Zona, a poniżej ciągnie się pas kamperowy. Prestiż +20%.',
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
      placePhrase: 'nad Bałtykiem',
      rentalRegionalName: 'Baza Desek SUP i Gofrownia'
    }
  },
  {
    level: 4,
    name: 'Bieszczadzka Dzicz',
    shortName: 'Bieszczady',
    waterLabel: 'GÓRSKI POTOK',
    buyoutCost: 105000,
    reqReceptionLvl: 3,
    reqRating: 4.45,
    costMult: 1.82,
    upkeepMult: 1.68,
    taxRate: 0.13,
    weatherHarshness: 1.4,
    priceStrictness: 1.13,
    startMoney: 15000,
    layoutSummary: 'Rwący potok z drewnianym mostem przecinający środek polany na dwa brzegi',
    perkTitle: 'Dzika przyroda Bieszczad',
    perkDesc: 'Każde zachowane drzewo podnosi dzienny przyrost oceny (+0.01/szt., do +0.08), a namioty nie uciekają w zwykłym deszczu.',
    waterTiles: [
      [1, 3],
      [2, 3],
      [3, 3],
      [4, 3]
    ],
    freeTiles: [
      [1, 4], [1, 5], [1, 6],
      [2, 4], [2, 5], [2, 6],
      [3, 4], [3, 5], [3, 6],
      [4, 4], [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 5], [6, 6],
      [7, 6]
    ],
    treeTiles: [
      [1, 0],
      [1, 2],
      [1, 6],
      [2, 0],
      [2, 6],
      [3, 0],
      [3, 6],
      [4, 0],
      [4, 2],
      [4, 6],
      [5, 0],
      [5, 4],
      [6, 0],
      [6, 6]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_std' },
      { r: 3, c: 1, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 5, campers: 2 }
    ],
    desc: 'Górska dolina przedzielona na pół kamienistym potokiem z mostkiem z bali. Zachodni brzeg mieści parcele, a wschodni dzikie obozowisko wśród świerków. Prestiż +30%.',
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
      placePhrase: 'w Bieszczadach',
      rentalRegionalName: 'Baza Rowerów MTB i Pontonów'
    }
  },
  {
    level: 5,
    name: 'Alpy VIP Resort',
    shortName: 'Alpy VIP',
    waterLabel: 'ALPEJSKI FIORD',
    buyoutCost: 168000,
    reqReceptionLvl: 3,
    reqRating: 4.65,
    costMult: 2.15,
    upkeepMult: 1.95,
    taxRate: 0.16,
    weatherHarshness: 1.52,
    priceStrictness: 1.17,
    startMoney: 20000,
    layoutSummary: 'Kamienny półwysep VIP otoczony wodami fiordu z trzech stron (na starcie Parcela Premium P1)',
    perkTitle: 'Kurort klasy VIP',
    perkDesc: 'Parcele Premium, Domki Glampingowe i Restauracja generują +20% przychodu, a goście rezerwują 2 do 5 nocy.',
    waterTiles: [
      [1, 0], [2, 0], [3, 0],
      [1, 6], [2, 6], [3, 6]
    ],
    freeTiles: [
      [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 6],
      [7, 6]
    ],
    treeTiles: [
      [1, 1],
      [1, 5],
      [3, 1],
      [3, 5],
      [4, 0],
      [4, 4],
      [5, 0],
      [5, 4],
      [6, 0],
      [6, 5],
      [7, 0]
    ],
    starterParcels: [
      { r: 2, c: 2, type: 'parcel_prem' },
      { r: 2, c: 3, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 4, c: 5, campers: 2 },
      { r: 5, c: 6, campers: 1 }
    ],
    desc: 'Spektakularny półwysep wrzynający się między dwa ramiona szmaragdowego fiordu pod ośnieżonymi szczytami Alp. Bonus prestiżu +40%.',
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
      placePhrase: 'w Alpach',
      rentalRegionalName: 'Alpejska Sauna i Gorące Banie'
    }
  },
  {
    level: 6,
    name: 'Chorwacka Zatoka',
    shortName: 'Chorwacja',
    waterLabel: 'ADRIATYK',
    buyoutCost: 260000,
    reqReceptionLvl: 3,
    reqRating: 4.7,
    costMult: 2.55,
    upkeepMult: 2.25,
    taxRate: 0.18,
    weatherHarshness: 1.45,
    priceStrictness: 1.2,
    startMoney: 26000,
    layoutSummary: 'Słoneczny cypel nad turkusowym Adriatykiem z zatoczką po zachodniej stronie',
    perkTitle: 'Adriatyckie słońce',
    perkDesc: 'W słoneczne dni goście chętniej korzystają z Barów, Restauracji i Przystani (+50% prestiżu lokacji).',
    waterTiles: [
      [1, 0], [1, 1],
      [2, 0]
    ],
    freeTiles: [
      [1, 5], [1, 6],
      [2, 5], [2, 6],
      [3, 5], [3, 6],
      [4, 5], [4, 6],
      [5, 6]
    ],
    treeTiles: [
      [1, 2], [2, 1], [3, 0], [4, 0], [5, 0], [6, 0], [5, 5], [6, 6], [7, 0]
    ],
    starterParcels: [
      { r: 2, c: 2, type: 'parcel_prem' },
      { r: 2, c: 3, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 2, c: 5, campers: 2 },
      { r: 3, c: 5, campers: 1 }
    ],
    desc: 'Śródziemnomorski kemping wśród sosen piniowych i wapiennych skał nad krystaliczną zatoką Adriatyku. Bonus prestiżu +50%.',
    biome: {
      id: 'baltic',
      waterStops: ['#0e7490', '#06b6d4', '#67e8f9'],
      shoreStops: ['#f5ebd6', '#e7d5b0'],
      foamColor: '#ecfeff',
      parcelGrassPrimary: '#76a454',
      parcelGrassStripe: '#82af5f',
      freeMeadowStops: ['#a4be5d', '#93b04d', '#b1c96b'],
      contourStroke: '#d4df87',
      boatVariant: 'yacht',
      shoreFeature: 'windbreaks',
      treePalette: ['#245736', '#2f6d45', '#428554', '#5c9c69'],
      placePhrase: 'nad Adriatykiem',
      rentalRegionalName: 'Baza Skuterów i Pontonów'
    }
  },
  {
    level: 7,
    name: 'Fiordy Norwegii',
    shortName: 'Norwegia',
    waterLabel: 'FIORD PÓŁNOCY',
    buyoutCost: 390000,
    reqReceptionLvl: 3,
    reqRating: 4.75,
    costMult: 3.0,
    upkeepMult: 2.6,
    taxRate: 0.2,
    weatherHarshness: 1.65,
    priceStrictness: 1.22,
    startMoney: 34000,
    layoutSummary: 'Skalny półwysep między dwoma ramionami północnego fiordu (z wysokimi bonusami glampingu)',
    perkTitle: 'Północne zorze',
    perkDesc: 'Domki Glampingowe i Parcele Premium osiągają najwyższe obłożenie przez cały sezon (+60% prestiżu).',
    waterTiles: [
      [1, 0], [2, 0], [3, 0],
      [1, 6], [2, 6], [3, 6]
    ],
    freeTiles: [
      [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 5], [6, 6]
    ],
    treeTiles: [
      [1, 1], [1, 5], [3, 1], [3, 5], [4, 0], [5, 0], [6, 0], [7, 0], [7, 6]
    ],
    starterParcels: [
      { r: 2, c: 2, type: 'parcel_prem' },
      { r: 2, c: 4, type: 'parcel_prem' }
    ],
    starterMeadows: [
      { r: 4, c: 5, campers: 2 },
      { r: 5, c: 6, campers: 1 }
    ],
    desc: 'Surowa, zjawiskowa dolina nad głębokim fiordem Skandynawii. Wymaga solidnej konserwacji, ale przyciąga zamożnych podróżników. Bonus prestiżu +60%.',
    biome: {
      id: 'alps',
      waterStops: ['#0c4a6e', '#0284c7', '#7dd3fc'],
      shoreStops: ['#cbd5e1', '#94a3b8'],
      foamColor: '#f0f9ff',
      parcelGrassPrimary: '#528759',
      parcelGrassStripe: '#5b9262',
      freeMeadowStops: ['#79a462', '#6b9655', '#87b270'],
      contourStroke: '#a7cc8f',
      boatVariant: 'yacht',
      shoreFeature: 'peaks',
      treePalette: ['#153729', '#1e4a38', '#2a614b', '#3a7a60'],
      placePhrase: 'nad Fiordem',
      rentalRegionalName: 'Sauna nad Fiordem i Kajaki'
    }
  },
  {
    level: 8,
    name: 'Toskańskie Wzgórza',
    shortName: 'Toskania',
    waterLabel: 'JEZIORO TRASYMENO',
    buyoutCost: 560000,
    reqReceptionLvl: 3,
    reqRating: 4.8,
    costMult: 3.5,
    upkeepMult: 3.0,
    taxRate: 0.22,
    weatherHarshness: 1.4,
    priceStrictness: 1.25,
    startMoney: 44000,
    layoutSummary: 'Słoneczne tarasy nad włoskim jeziorem z rozległą strefą gastronomiczną i winnicą',
    perkTitle: 'Kuchnia i winnica',
    perkDesc: 'Restauracja, Bar oraz Sklepik notują rekordowe marże, a goście zostają na długie pobyty (+70% prestiżu).',
    waterTiles: [
      [1, 5], [1, 6],
      [2, 6],
      [3, 6]
    ],
    freeTiles: [
      [1, 3], [1, 4],
      [2, 4], [2, 5],
      [3, 4], [3, 5],
      [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 5], [6, 6],
      [7, 6]
    ],
    treeTiles: [
      [1, 0], [2, 0], [3, 0], [4, 1], [5, 0], [6, 0], [6, 6], [7, 0]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_prem' },
      { r: 2, c: 2, type: 'parcel_std' }
    ],
    starterMeadows: [
      { r: 3, c: 4, campers: 2 },
      { r: 4, c: 5, campers: 2 }
    ],
    desc: 'Włoskie wzgórza porośnięte cyprysami nad ciepłym jeziorem Trasymeno. Prawdziwy raj dla miłośników glampingu i dobrej kuchni. Bonus prestiżu +70%.',
    biome: {
      id: 'lake',
      waterStops: ['#155e75', '#0891b2', '#67e8f9'],
      shoreStops: ['#ede0c4', '#d8c39b'],
      foamColor: '#ecfeff',
      parcelGrassPrimary: '#7ca34f',
      parcelGrassStripe: '#86ad58',
      freeMeadowStops: ['#b0be57', '#9fb047', '#bec965'],
      contourStroke: '#dbe183',
      boatVariant: 'sailboat',
      shoreFeature: 'marina',
      treePalette: ['#2b592c', '#376e37', '#498545', '#649e58'],
      placePhrase: 'w Toskanii',
      rentalRegionalName: 'Winnica i Rowery Elektryczne'
    }
  },
  {
    level: 9,
    name: 'Szkockie Wyżyny',
    shortName: 'Szkocja',
    waterLabel: 'LOCH NESS',
    buyoutCost: 800000,
    reqReceptionLvl: 3,
    reqRating: 4.85,
    costMult: 4.1,
    upkeepMult: 3.5,
    taxRate: 0.24,
    weatherHarshness: 1.75,
    priceStrictness: 1.28,
    startMoney: 56000,
    layoutSummary: 'Rozległa polana nad tajemniczym jeziorem Loch Ness z kamienistym brzegiem',
    perkTitle: 'Legenda Loch Ness',
    perkDesc: 'Turyści z całego świata płacą najwyższe stawki za noclegi i rejsy po jeziorze (+80% prestiżu).',
    waterTiles: [
      [1, 3],
      [2, 3],
      [3, 3],
      [4, 3]
    ],
    freeTiles: [
      [1, 4], [1, 5], [1, 6],
      [2, 4], [2, 5], [2, 6],
      [3, 4], [3, 5], [3, 6],
      [4, 4], [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 5], [6, 6],
      [7, 6]
    ],
    treeTiles: [
      [1, 0], [1, 1], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [6, 6], [7, 0]
    ],
    starterParcels: [
      { r: 2, c: 1, type: 'parcel_prem' },
      { r: 2, c: 2, type: 'parcel_prem' }
    ],
    starterMeadows: [
      { r: 2, c: 4, campers: 2 },
      { r: 3, c: 5, campers: 2 }
    ],
    desc: 'Mgliste wrzosowiska i głębokie wody szkockich wyżyn. Wymagająca pogoda nagradzana jest ogromnym napływem zamożnych kamperowiczów. Bonus prestiżu +80%.',
    biome: {
      id: 'mountains',
      waterStops: ['#1e3a5f', '#1d4ed8', '#60a5fa'],
      shoreStops: ['#c7bfb0', '#aba292'],
      foamColor: '#dbeafe',
      parcelGrassPrimary: '#5e884d',
      parcelGrassStripe: '#679355',
      freeMeadowStops: ['#8ba651', '#7d9845', '#99b35e'],
      contourStroke: '#b2c873',
      boatVariant: 'raft',
      shoreFeature: 'boulders',
      treePalette: ['#1c3e2b', '#265239', '#34684a', '#487f5d'],
      placePhrase: 'w Szkocji',
      rentalRegionalName: 'Wypożyczalnia Łodzi i Łowisko'
    }
  },
  {
    level: 10,
    name: 'Lazurowe Wybrzeże VIP',
    shortName: 'Lazurowe',
    waterLabel: 'MORZE ŚRÓDZIEMNE',
    buyoutCost: 1150000,
    reqReceptionLvl: 3,
    reqRating: 4.9,
    costMult: 4.8,
    upkeepMult: 4.0,
    taxRate: 0.26,
    weatherHarshness: 1.55,
    priceStrictness: 1.32,
    startMoney: 75000,
    layoutSummary: 'Finałowy luksusowy kurort na Riwierze otoczony szafirowym morzem z trzech stron',
    perkTitle: 'Klejnot Riwiery',
    perkDesc: 'Najbardziej prestiżowy kemping w Europie: maksymalne przychody z parceli Premium, Glampingu i Mariny (+90% prestiżu).',
    waterTiles: [
      [1, 0], [2, 0], [3, 0],
      [1, 6], [2, 6], [3, 6]
    ],
    freeTiles: [
      [4, 5], [4, 6],
      [5, 5], [5, 6],
      [6, 6],
      [7, 6]
    ],
    treeTiles: [
      [1, 1], [1, 5], [3, 1], [3, 5], [4, 0], [5, 0], [6, 0], [7, 0]
    ],
    starterParcels: [
      { r: 2, c: 2, type: 'parcel_prem' },
      { r: 2, c: 3, type: 'parcel_std' },
      { r: 2, c: 4, type: 'parcel_prem' }
    ],
    starterMeadows: [
      { r: 4, c: 5, campers: 3 },
      { r: 5, c: 6, campers: 2 }
    ],
    desc: 'Absolutny szczyt kempingowego imperium na słonecznej Riwierze. Jachty, ekskluzywne domki glampingowe i najwyższe stawki w całej Europie. Bonus prestiżu +90%.',
    biome: {
      id: 'alps',
      waterStops: ['#1e40af', '#0284c7', '#38bdf8'],
      shoreStops: ['#f5efe0', '#e2d7be'],
      foamColor: '#f0f9ff',
      parcelGrassPrimary: '#6ca358',
      parcelGrassStripe: '#75ad60',
      freeMeadowStops: ['#97c165', '#89b458', '#a4cc73'],
      contourStroke: '#c3df8f',
      boatVariant: 'yacht',
      shoreFeature: 'peaks',
      treePalette: ['#1c4d33', '#276343', '#367d56', '#4a986c'],
      placePhrase: 'na Riwierze',
      rentalRegionalName: 'Klub Jachtowy VIP i Spa'
    }
  }
];
