import type { BuildingDef, BuildingType } from '../engine/types';

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  reception: {
    id: 'reception',
    name: 'Recepcja',
    icon: 'reception',
    zone: 'parcel',
    desc: 'Punkt meldunkowy przy wjeździe i szlabanie. Rozbudowa odblokowuje obiekty VIP oraz wyższe poziomy ulepszeń.',
    cost: 0,
    upkeep: 35,
    canBuild: false,
    canDemolish: false,
    levelNames: ['Mała Recepcja', 'Recepcja z Biurem', 'Centrum Powitalne'],
    upgradeCosts: [0, 5600, 15500],
    levelPerks: [
      'Limit 6 oczekujących rezerwacji, standardowa zaliczka 30%.',
      'Odblokowuje Parcelę Premium, Restaurację i ulepszenia Lvl 3. Limit 9 rezerwacji, +15% zapytań, zaliczka 35%.',
      'Wymaga oceny 4.0. Limit 12 rezerwacji, +30% zapytań, zaliczka 40%, +0.05 oceny dziennie, +10% ruchu na Free Zonie.'
    ]
  },
  parking: {
    id: 'parking',
    name: 'Parking za Szlabanem',
    icon: 'parking',
    zone: 'parcel',
    desc: 'Strefa postojowa tuż za bramą wjazdową dla aut gości namiotowych, domków i klientów gastro. Zbyt mały parking hamuje napływ nowych aut.',
    cost: 0,
    upkeep: 22,
    canBuild: false,
    canDemolish: false,
    levelNames: ['Zatoczka Parkingowa', 'Utwardzony Parking', 'Parking Solarny EV'],
    upgradeCosts: [0, 4200, 9600],
    levelPerks: [
      'Mieści 4 auta gości. Przepełnienie parkingu spowalnia meldunki namiotów i domków.',
      'Mieści 7 aut, +40% wyższe wpływy z parkometru oraz +10% większy napływ ekip na Free Zonę.',
      'Mieści 11 aut, +85% wyższe wpływy postojowe, +18% napływu na Free Zonę, wiata solarna EV i +0.03 oceny dziennie.'
    ]
  },
  parcel_std: {
    id: 'parcel_std',
    name: 'Parcela Standard',
    icon: 'caravan',
    zone: 'parcel',
    desc: 'Numerowana parcela z żywopłotem i słupkiem prądowym. Goście rezerwują ją z wyprzedzeniem.',
    cost: 1900,
    upkeep: 24,
    canBuild: true,
    canDemolish: true,
    isParcel: true,
    levelNames: ['Parcela z Prądem', 'Parcela Komfort', 'Parcela z Tarasem'],
    upgradeCosts: [0, 2700, 5800],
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
    cost: 5400,
    upkeep: 58,
    reqReceptionLvl: 2,
    canBuild: true,
    canDemolish: true,
    isParcel: true,
    levelNames: ['Parcela VIP', 'Parcela VIP+ Woda', 'Parcela Glamping VIP'],
    upgradeCosts: [0, 5200, 11200],
    levelPerks: [
      'Bazowa stawka VIP (100%), stanowisko dla dużych kamperów.',
      '+20% stawki za noc, przyłącze wody i ozdobne krzewy.',
      '+40% stawki za noc, prywatna pergola z balią ogrodową oraz +0.02 oceny dziennie.'
    ]
  },
  glamping: {
    id: 'glamping',
    name: 'Domki i Glamping',
    icon: 'cabin',
    zone: 'any',
    desc: 'Całoroczne drewniane domki Brda i kopuły glampingowe. Goście meldują się bez rezerwacji i nigdy nie uciekają w deszczu ani podczas burzy.',
    cost: 4800,
    upkeep: 64,
    canBuild: true,
    canDemolish: true,
    isGlamping: true,
    levelNames: ['Domek Letniskowy Brda', 'Kopuła Glampingowa', 'Apartament Leśny z Balią'],
    upgradeCosts: [0, 4500, 9200],
    levelPerks: [
      'Mieści 2 załogi jednocześnie, pełna odporność na deszcz i burzę (+35% popytu w niepogodę).',
      'Mieści 3 załogi jednocześnie, +25% wyższa stawka dobowa i +0.03 oceny dziennie.',
      'Mieści 4 załogi jednocześnie, +50% wyższa stawka dobowa, gorąca balia i +0.05 oceny dziennie.'
    ]
  },
  free_meadow: {
    id: 'free_meadow',
    name: 'Pole Free Zony',
    icon: 'tent',
    zone: 'free',
    desc: 'Otwarta łąka namiotowa bez rezerwacji. Szybka rotacja ekip i dobre wpływy przy słonecznej pogodzie.',
    cost: 1500,
    upkeep: 20,
    canBuild: true,
    canDemolish: true,
    isFreeZone: true,
    levelNames: ['Dzika Łąka', 'Łąka z Ogniskiem', 'Słoneczna Polana'],
    upgradeCosts: [0, 2200, 4800],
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
    desc: 'Regionalna atrakcja rekreacyjna dopasowana do lokalizacji (kajaki, żaglówki, deski SUP, rowery MTB lub sauna alpejska). Ożywia wodę i sprzedaje bilety.',
    cost: 3600,
    upkeep: 50,
    canBuild: true,
    canDemolish: true,
    isRental: true,
    levelNames: ['Wypożyczalnia Sprzętu', 'Centrum Sportów i Rekreacji', 'Kompleks Przygodowy VIP'],
    upgradeCosts: [0, 3800, 7800],
    levelPerks: [
      'Obsługuje do 8 gości jednocześnie i wypuszcza sprzęt pływający na wodę.',
      'Obsługuje do 14 gości, +25% przychodu z wypożyczeń i +0.03 oceny dziennie.',
      'Obsługuje do 22 gości, +50% przychodu, +8% zapytań o rezerwacje i +0.05 oceny dziennie.'
    ]
  },
  sanitary: {
    id: 'sanitary',
    name: 'Sanitariaty',
    icon: 'shower',
    zone: 'any',
    desc: 'Toalety i gorące prysznice. Każdy budynek ma określoną przepustowość gości; zbyt mała liczba łazienek powoduje kolejki i spadek oceny.',
    cost: 2800,
    upkeep: 48,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Kontener Sanitarny', 'Nowoczesne Łazienki', 'Pawilon SPA i Łazienki'],
    upgradeCosts: [0, 3600, 7800],
    levelPerks: [
      'Komfortowo obsługuje do 8 gości na polu, ręczne sprzątanie 90 zł (bazowo).',
      'Obsługuje do 14 gości, brudzi się o 30% wolniej, sprzątanie 70 zł (bazowo).',
      'Obsługuje do 22 gości, brudzi się o 55% wolniej, +0.04 oceny dziennie przy czystości powyżej 75%.'
    ]
  },
  bar: {
    id: 'bar',
    name: 'Bar Kempingowy',
    icon: 'drink',
    zone: 'any',
    desc: 'Chłodne napoje, kawa i przekąski (obsługuje do 8/13/20 gości zależnie od poziomu). Bez Obsługi Gastro pracuje na 55% obrotów.',
    cost: 3800,
    upkeep: 78,
    canBuild: true,
    canDemolish: true,
    isGastro: true,
    levelNames: ['Kiosk z Napojami', 'Bar z Tarasem', 'Beach Bar Premium'],
    upgradeCosts: [0, 4800, 10200],
    levelPerks: [
      'Obsługuje do 8 gości jednocześnie, bazowe przychody z napojów (100%).',
      'Obsługuje do 13 gości, +25% marży oraz drewniany taras z parasolem.',
      'Obsługuje do 20 gości, +50% marży, strefa leżaków oraz +0.03 oceny dziennie.'
    ]
  },
  restaurant: {
    id: 'restaurant',
    name: 'Restauracja',
    icon: 'utensils',
    zone: 'any',
    desc: 'Domowe obiady i kolacje dla rodzin oraz załóg kamperowych. Wymaga dużego obłożenia pola oraz Obsługi Gastro, by w pełni na siebie zarobić.',
    cost: 8200,
    upkeep: 145,
    reqReceptionLvl: 2,
    canBuild: true,
    canDemolish: true,
    isGastro: true,
    levelNames: ['Małe Bistro', 'Karczma Kempingowa', 'Restauracja Regionalna'],
    upgradeCosts: [0, 8600, 17500],
    levelPerks: [
      'Obsługuje do 10 gości jednocześnie, bazowe przychody z obiadów (100%).',
      'Obsługuje do 16 gości, +25% marży oraz letni ogródek ze stolikami.',
      'Obsługuje do 24 gości, +50% marży, kuchnia szefa oraz +0.04 oceny dziennie.'
    ]
  },
  shop: {
    id: 'shop',
    name: 'Sklepik',
    icon: 'basket',
    zone: 'any',
    desc: 'Świeże pieczywo rano, lód i kartusze gazowe. Stabilny dodatkowy przychód zależny od liczby zakwaterowanych gości.',
    cost: 2800,
    upkeep: 46,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Budka z Pieczywem', 'Mini Market', 'Delikatesy Biwakowe'],
    upgradeCosts: [0, 3500, 7200],
    levelPerks: [
      'Obsługuje do 10 gości na polu, bazowe przychody z pieczywa (100%).',
      'Obsługuje do 16 gości, +25% marży i stoisko z owocami.',
      'Obsługuje do 24 gości, +50% marży oraz częstsze zakupy.'
    ]
  },
  playground: {
    id: 'playground',
    name: 'Strefa Relaksu',
    icon: 'children',
    zone: 'any',
    desc: 'Plac zabaw i hamaki wśród drzew. Podnosi ocenę kempingu i przyciąga więcej rezerwacji rodzinnych.',
    cost: 2500,
    upkeep: 36,
    canBuild: true,
    canDemolish: true,
    levelNames: ['Plac Zabaw', 'Strefa Hamaków', 'Park Rodzinny'],
    upgradeCosts: [0, 3300, 6800],
    levelPerks: [
      '+0.03 dziennie do oceny kempingu.',
      '+0.05 dziennie do oceny oraz +7% więcej zapytań o rezerwacje.',
      '+0.08 dziennie do oceny, +14% więcej zapytań i trampolina z brodzikiem.'
    ]
  }
};
