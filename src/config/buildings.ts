import type { BuildingDef, BuildingType } from '../engine/types';

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  reception: {
    id: 'reception',
    name: 'Recepcja',
    icon: 'reception',
    zone: 'parcel',
    desc: 'Punkt meldunkowy przy wjeździe i szlabanie. Rozbudowa odblokowuje obiekty VIP oraz wyższe poziomy ulepszeń.',
    cost: 0,
    upkeep: 25,
    canBuild: false,
    canDemolish: false,
    levelNames: ['Mała Recepcja', 'Recepcja z Biurem', 'Centrum Powitalne'],
    upgradeCosts: [0, 3600, 8800],
    levelPerks: [
      'Limit 6 oczekujących rezerwacji, standardowa zaliczka 30%.',
      'Odblokowuje Parcelę Premium, Restaurację i ulepszenia Lvl 3. Limit 9 rezerwacji, +15% zapytań, zaliczka 35%.',
      'Wymaga oceny 4.0. Limit 12 rezerwacji, +30% zapytań, zaliczka 40%, +0.06 oceny dziennie, +10% ruchu na Free Zonie.'
    ]
  },
  parking: {
    id: 'parking',
    name: 'Parking za Szlabanem',
    icon: 'parking',
    zone: 'parcel',
    desc: 'Strefa postojowa tuż za bramą wjazdową dla aut gości namiotowych i klientów gastronomii. Przynosi zysk z opłat postojowych.',
    cost: 0,
    upkeep: 15,
    canBuild: false,
    canDemolish: false,
    levelNames: ['Zatoczka Parkingowa', 'Utwardzony Parking', 'Parking Solarny EV'],
    upgradeCosts: [0, 2600, 5600],
    levelPerks: [
      'Mieści 4 auta gości. Każde zaparkowane auto przynosi opłatę postojową w ciągu dnia.',
      'Mieści 7 aut, +40% wyższe wpływy z parkometru oraz +10% większy napływ ekip na Free Zonę.',
      'Mieści 10 aut, +90% wyższe wpływy postojowe, +20% napływu na Free Zonę, wiata solarna EV i +0.04 oceny dziennie.'
    ]
  },
  parcel_std: {
    id: 'parcel_std',
    name: 'Parcela Standard',
    icon: 'caravan',
    zone: 'parcel',
    desc: 'Numerowana parcela z żywopłotem i słupkiem prądowym. Goście rezerwują ją z wyprzedzeniem.',
    cost: 1600,
    upkeep: 18,
    canBuild: true,
    canDemolish: true,
    isParcel: true,
    levelNames: ['Parcela z Prądem', 'Parcela Komfort', 'Parcela z Tarasem'],
    upgradeCosts: [0, 1900, 3800],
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
    cost: 4200,
    upkeep: 42,
    reqReceptionLvl: 2,
    canBuild: true,
    canDemolish: true,
    isParcel: true,
    levelNames: ['Parcela VIP', 'Parcela VIP+ Woda', 'Parcela Glamping VIP'],
    upgradeCosts: [0, 3600, 7200],
    levelPerks: [
      'Bazowa stawka VIP (100%), stanowisko dla dużych kamperów.',
      '+20% stawki za noc, przyłącze wody i ozdobne krzewy.',
      '+40% stawki za noc, prywatna pergola z balią ogrodową oraz +0.03 oceny dziennie.'
    ]
  },
  glamping: {
    id: 'glamping',
    name: 'Domki i Glamping',
    icon: 'cabin',
    zone: 'any',
    desc: 'Całoroczne drewniane domki Brda i kopuły glampingowe. Goście meldują się bez rezerwacji i nigdy nie uciekają w deszczu ani podczas burzy.',
    cost: 3400,
    upkeep: 42,
    canBuild: true,
    canDemolish: true,
    isGlamping: true,
    levelNames: ['Domek Letniskowy Brda', 'Kopuła Glampingowa', 'Apartament Leśny z Balią'],
    upgradeCosts: [0, 2600, 4600],
    levelPerks: [
      'Mieści 2 załogi jednocześnie, pełna odporność na deszcz i burzę (+40% popytu w niepogodę).',
      'Mieści 3 załogi jednocześnie, +25% wyższa stawka dobowa i +0.04 oceny dziennie.',
      'Mieści 4 załogi jednocześnie, +50% wyższa stawka dobowa, gorąca balia i +0.08 oceny dziennie.'
    ]
  },
  free_meadow: {
    id: 'free_meadow',
    name: 'Pole Free Zony',
    icon: 'tent',
    zone: 'free',
    desc: 'Otwarta łąka namiotowa bez rezerwacji. Szybka rotacja ekip i wysokie wpływy przy dobrej pogodzie.',
    cost: 1200,
    upkeep: 15,
    canBuild: true,
    canDemolish: true,
    isFreeZone: true,
    levelNames: ['Dzika Łąka', 'Łąka z Ogniskiem', 'Słoneczna Polana'],
    upgradeCosts: [0, 1500, 3200],
    levelPerks: [
      'Miejsce dla 3 ekip jednocześnie, standardowa opłata wjazdowa.',
      'Miejsce dla 4 ekip jednocześnie, +15% wyższa opłata, +15% szybszy napływ.',
      'Miejsce dla 5 ekip jednocześnie, +30% wyższa opłata, +30% napływu i drewniana wiata.'
    ]
  },
  rental: {
    id: 'rental',
    name: 'Przystań i Wypożyczalnia',
    icon: 'kayak',
    zone: 'any',
    desc: 'Regionalna atrakcja rekreacyjna dopasowana do lokalizacji (kajaki, żaglówki, deski SUP, rowery MTB lub sauna alpejska). Ożywia wodę i generuje bilety.',
    cost: 2600,
    upkeep: 34,
    canBuild: true,
    canDemolish: true,
    isRental: true,
    levelNames: ['Wypożyczalnia Sprzętu', 'Centrum Sportów i Rekreacji', 'Kompleks Przygodowy VIP'],
    upgradeCosts: [0, 2200, 4200],
    levelPerks: [
      'Sprzedaje bilety aktywnym gościom i wypuszcza sprzęt pływający na wodę.',
      '+35% wyższy przychód z wypożyczeń, więcej sprzętu na wodzie i +0.04 oceny dziennie.',
      '+70% przychodu z wypożyczeń, +10% zapytań o rezerwacje i +0.08 oceny dziennie.'
    ]
  },
  sanitary: {
    id: 'sanitary',
    name: 'Sanitariaty',
    icon: 'shower',
    zone: 'any',
    desc: 'Toalety i gorące prysznice. Kluczowe dla higieny i oceny kempingu. Wymagają regularnego sprzątania.',
    cost: 2200,
    upkeep: 35,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Kontener Sanitarny', 'Nowoczesne Łazienki', 'Pawilon SPA i Łazienki'],
    upgradeCosts: [0, 2500, 5400],
    levelPerks: [
      'Podstawowe zaplecze higieniczne, ręczne sprzątanie 80 zł (bazowo).',
      'Brudzą się o 30% wolniej, ręczne sprzątanie 60 zł (bazowo).',
      'Brudzą się o 55% wolniej, sprzątanie 45 zł (bazowo), +0.04 oceny dziennie przy czystości powyżej 70%.'
    ]
  },
  bar: {
    id: 'bar',
    name: 'Bar Kempingowy',
    icon: 'drink',
    zone: 'any',
    desc: 'Chłodne napoje, kawa i przekąski. Najlepiej zarabia w upał. Z Obsługą Gastro osiąga pełne 100% obrotów.',
    cost: 2800,
    upkeep: 55,
    canBuild: true,
    canDemolish: true,
    isGastro: true,
    levelNames: ['Kiosk z Napojami', 'Bar z Tarasem', 'Beach Bar Premium'],
    upgradeCosts: [0, 3200, 6800],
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
    cost: 5800,
    upkeep: 95,
    reqReceptionLvl: 2,
    canBuild: true,
    canDemolish: true,
    isGastro: true,
    levelNames: ['Małe Bistro', 'Karczma Kempingowa', 'Restauracja Regionalna'],
    upgradeCosts: [0, 5600, 11000],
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
    cost: 2100,
    upkeep: 35,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Budka z Pieczywem', 'Mini Market', 'Delikatesy Biwakowe'],
    upgradeCosts: [0, 2400, 4800],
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
    cost: 1900,
    upkeep: 25,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Plac Zabaw', 'Strefa Hamaków', 'Park Rodzinny'],
    upgradeCosts: [0, 2200, 4500],
    levelPerks: [
      '+0.04 dziennie do oceny kempingu.',
      '+0.07 dziennie do oceny oraz +8% więcej zapytań o rezerwacje.',
      '+0.11 dziennie do oceny, +16% więcej zapytań i trampolina z brodzikiem.'
    ]
  }
};
