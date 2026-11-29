import type { BuildingDef, BuildingType } from '../engine/types';

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  reception: {
    id: 'reception',
    name: 'Recepcja',
    icon: 'reception',
    zone: 'parcel',
    desc: 'Punkt meldunkowy przy wjeździe i szlabanie. Rozbudowa odblokowuje obiekty VIP oraz wyższe poziomy ulepszeń.',
    cost: 0,
    upkeep: 40,
    canBuild: false,
    canDemolish: false,
    levelNames: ['Mała Recepcja', 'Recepcja z Biurem', 'Centrum Powitalne'],
    upgradeCosts: [0, 5500, 14000],
    levelPerks: [
      'Limit 6 oczekujących rezerwacji, standardowa zaliczka 30%.',
      'Odblokowuje Parcelę Premium, Restaurację i ulepszenia Lvl 3. Limit 9 rezerwacji, +15% zapytań, zaliczka 35%.',
      'Wymaga oceny 4.0. Limit 12 rezerwacji, +30% zapytań, zaliczka 40%, +0.06 oceny dziennie, +10% ruchu na Free Zonie.'
    ]
  },
  parcel_std: {
    id: 'parcel_std',
    name: 'Parcela Standard',
    icon: 'caravan',
    zone: 'parcel',
    desc: 'Numerowana parcela z żywopłotem i słupkiem prądowym. Goście rezerwują ją z wyprzedzeniem.',
    cost: 2800,
    upkeep: 30,
    canBuild: true,
    canDemolish: true,
    isParcel: true,
    levelNames: ['Parcela z Prądem', 'Parcela Komfort', 'Parcela z Tarasem'],
    upgradeCosts: [0, 3400, 6800],
    levelPerks: [
      'Bazowa stawka za noc (100%), przyłącze prądu.',
      '+20% wyższa stawka za noc, pełny żywopłot i utwardzony podjazd.',
      '+40% wyższa stawka za noc, drewniany taras i wyższa akceptacja cen.'
    ]
  },
  parcel_prem: {
    id: 'parcel_prem',
    name: 'Parcela Premium',
    icon: 'caravan',
    zone: 'parcel',
    desc: 'Duża parcela VIP z przyłączem wody i prądu dla kamperów oraz rodzin. Wysokie stawki dobowe.',
    cost: 6500,
    upkeep: 70,
    reqReceptionLvl: 2,
    canBuild: true,
    canDemolish: true,
    isParcel: true,
    levelNames: ['Parcela VIP', 'Parcela VIP+ Woda', 'Parcela Glamping VIP'],
    upgradeCosts: [0, 5800, 11500],
    levelPerks: [
      'Bazowa stawka VIP (100%), stanowisko dla dużych kamperów.',
      '+20% stawki za noc, przyłącze wody i ozdobne krzewy.',
      '+40% stawki za noc, prywatna pergola z balią ogrodową oraz +0.03 oceny dziennie.'
    ]
  },
  free_meadow: {
    id: 'free_meadow',
    name: 'Pole Free Zony',
    icon: 'tent',
    zone: 'free',
    desc: 'Otwarta łąka namiotowa bez rezerwacji. Szybka rotacja ekip i wysokie wpływy przy dobrej pogodzie.',
    cost: 2100,
    upkeep: 25,
    canBuild: true,
    canDemolish: true,
    isFreeZone: true,
    levelNames: ['Dzika Łąka', 'Łąka z Ogniskiem', 'Słoneczna Polana'],
    upgradeCosts: [0, 2500, 5200],
    levelPerks: [
      'Miejsce dla 3 ekip jednocześnie, standardowa opłata wjazdowa.',
      'Miejsce dla 4 ekip jednocześnie, +15% wyższa opłata, +15% szybszy napływ.',
      'Miejsce dla 5 ekip jednocześnie, +30% wyższa opłata, +30% napływu i drewniana wiata.'
    ]
  },
  sanitary: {
    id: 'sanitary',
    name: 'Sanitariaty',
    icon: 'shower',
    zone: 'any',
    desc: 'Toalety i gorące prysznice. Kluczowe dla higieny i oceny kempingu. Wymagają regularnego sprzątania.',
    cost: 3500,
    upkeep: 55,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Kontener Sanitarny', 'Nowoczesne Łazienki', 'Pawilon SPA i Łazienki'],
    upgradeCosts: [0, 4000, 8500],
    levelPerks: [
      'Podstawowe zaplecze higieniczne, ręczne sprzątanie 120 zł (bazowo).',
      'Brudzą się o 30% wolniej, ręczne sprzątanie 90 zł (bazowo).',
      'Brudzą się o 55% wolniej, sprzątanie 70 zł (bazowo), +0.04 oceny dziennie przy czystości powyżej 70%.'
    ]
  },
  bar: {
    id: 'bar',
    name: 'Bar Kempingowy',
    icon: 'drink',
    zone: 'any',
    desc: 'Chłodne napoje, kawa i przekąski. Najlepiej zarabia w upał. Wymaga Obsługi Gastro dla pełnej wydajności.',
    cost: 4800,
    upkeep: 95,
    canBuild: true,
    canDemolish: true,
    isGastro: true,
    levelNames: ['Kiosk z Napojami', 'Bar z Tarasem', 'Beach Bar Premium'],
    upgradeCosts: [0, 5200, 11000],
    levelPerks: [
      'Bazowe przychody z napojów i przekąsek (100%).',
      '+30% przychodów z baru oraz drewniany taras z parasolem.',
      '+60% przychodów z baru, strefa leżaków oraz +0.03 oceny dziennie.'
    ]
  },
  restaurant: {
    id: 'restaurant',
    name: 'Restauracja',
    icon: 'utensils',
    zone: 'any',
    desc: 'Domowe obiady i kolacje dla rodzin oraz załóg kamperowych. Najwyższe przychody gastronomiczne.',
    cost: 9500,
    upkeep: 155,
    reqReceptionLvl: 2,
    canBuild: true,
    canDemolish: true,
    isGastro: true,
    levelNames: ['Małe Bistro', 'Karczma Kempingowa', 'Restauracja Regionalna'],
    upgradeCosts: [0, 9000, 17500],
    levelPerks: [
      'Bazowe przychody z obiadów i kolacji (100%).',
      '+30% przychodów oraz letni ogródek ze stolikami.',
      '+60% przychodów, kuchnia szefa oraz +0.05 oceny dziennie.'
    ]
  },
  shop: {
    id: 'shop',
    name: 'Sklepik',
    icon: 'basket',
    zone: 'any',
    desc: 'Świeże pieczywo rano, lód i kartusze gazowe. Stabilny dodatkowy przychód niezależnie od pogody.',
    cost: 3600,
    upkeep: 60,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Budka z Pieczywem', 'Mini Market', 'Delikatesy Biwakowe'],
    upgradeCosts: [0, 4000, 7800],
    levelPerks: [
      'Bazowe przychody ze sprzedaży pieczywa i drobiazgów (100%).',
      '+30% przychodów, szerszy asortyment i stoisko z owocami.',
      '+60% przychodów oraz częstsze zakupy gości.'
    ]
  },
  playground: {
    id: 'playground',
    name: 'Strefa Relaksu',
    icon: 'children',
    zone: 'any',
    desc: 'Plac zabaw i hamaki wśród drzew. Podnosi ocenę kempingu i przyciąga więcej rezerwacji rodzinnych.',
    cost: 3400,
    upkeep: 40,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Plac Zabaw', 'Strefa Hamaków', 'Park Rodzinny'],
    upgradeCosts: [0, 3800, 7500],
    levelPerks: [
      '+0.04 dziennie do oceny kempingu.',
      '+0.07 dziennie do oceny oraz +8% więcej zapytań o rezerwacje.',
      '+0.11 dziennie do oceny, +16% więcej zapytań i trampolina z brodzikiem.'
    ]
  }
};
