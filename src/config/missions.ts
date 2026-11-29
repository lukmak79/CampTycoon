import { BUILDINGS } from './buildings';
import type { GameState } from '../engine/types';

export interface MissionDef {
  id: string;
  text: string;
  reward: number;
  check: (s: GameState) => boolean;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm1',
    text: 'Zaakceptuj pierwszą rezerwację w zakładce Rezerwacje',
    reward: 350,
    check: (s) => (s.stats.acceptedBookings || 0) >= 1
  },
  {
    id: 'm2',
    text: 'Wytnij pierwsze drzewo na mapie, aby przygotować działkę',
    reward: 250,
    check: (s) => (s.stats.treesCleared || 0) >= 1 || s.grid.filter((t) => t.terrain === 'tree').length <= 7
  },
  {
    id: 'm3',
    text: 'Zbuduj Bar Kempingowy lub Restaurację',
    reward: 600,
    check: (s) => s.grid.some((t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant'))
  },
  {
    id: 'm4',
    text: 'Zatrudnij pierwszego pracownika w zakładce Zarządzaj',
    reward: 500,
    check: (s) => Object.values(s.staff).filter(Boolean).length >= 1
  },
  {
    id: 'm5',
    text: 'Posiadaj łącznie co najmniej 3 Parcele',
    reward: 600,
    check: (s) => s.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel).length >= 3
  },
  {
    id: 'm6',
    text: 'Zbuduj Sklepik Kempingowy',
    reward: 550,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'shop')
  },
  {
    id: 'm7',
    text: 'Rozbuduj Free Zonę do co najmniej 3 pól',
    reward: 600,
    check: (s) => s.grid.filter((t) => t.building && t.building.type === 'free_meadow').length >= 3
  },
  {
    id: 'm8',
    text: 'Ulepsz Recepcję do Poziomu 2 (Recepcja z Biurem)',
    reward: 800,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'reception' && t.building.level >= 2)
  },
  {
    id: 'm9',
    text: 'Zaakceptuj łącznie 5 rezerwacji',
    reward: 650,
    check: (s) => (s.stats.acceptedBookings || 0) >= 5
  },
  {
    id: 'm10',
    text: 'Zbuduj Strefę Relaksu (Plac Zabaw)',
    reward: 650,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'playground')
  },
  {
    id: 'm11',
    text: 'Uruchom pierwszą kampanię promocyjną',
    reward: 600,
    check: (s) => (s.stats.marketingLaunched || 0) >= 1 || s.marketing !== null
  },
  {
    id: 'm12',
    text: 'Zbuduj pierwszą Parcelę Premium VIP',
    reward: 850,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'parcel_prem')
  },
  {
    id: 'm13',
    text: 'Zatrudnij co najmniej 2 pracowników',
    reward: 800,
    check: (s) => Object.values(s.staff).filter(Boolean).length >= 2
  },
  {
    id: 'm14',
    text: 'Posiadaj jednocześnie Bar Kempingowy i Restaurację',
    reward: 1000,
    check: (s) =>
      s.grid.some((t) => t.building && t.building.type === 'bar') &&
      s.grid.some((t) => t.building && t.building.type === 'restaurant')
  },
  {
    id: 'm15',
    text: 'Ulepsz Bar lub Restaurację na Poziom 2',
    reward: 900,
    check: (s) =>
      s.grid.some((t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant') && t.building.level >= 2)
  },
  {
    id: 'm16',
    text: 'Zatrudnij Obsługę Gastro dla 100% wydajności kuchni',
    reward: 850,
    check: (s) => Boolean(s.staff.gastro)
  },
  {
    id: 'm17',
    text: 'Posiadaj co najmniej 2 budynki Sanitariatów',
    reward: 900,
    check: (s) => s.grid.filter((t) => t.building && t.building.type === 'sanitary').length >= 2
  },
  {
    id: 'm18',
    text: 'Osiągnij ocenę kempingu co najmniej 4.0',
    reward: 1100,
    check: (s) => s.rating >= 4.0
  },
  {
    id: 'm19',
    text: 'Wytnij łącznie co najmniej 4 drzewa na kempingu',
    reward: 700,
    check: (s) => (s.stats.treesCleared || 0) >= 4 || s.grid.filter((t) => t.terrain === 'tree').length <= 4
  },
  {
    id: 'm20',
    text: 'Posiadaj łącznie co najmniej 5 Parceli',
    reward: 1100,
    check: (s) => s.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel).length >= 5
  },
  {
    id: 'm21',
    text: 'Ulepsz dowolny obiekt do maksymalnego Poziomu 3',
    reward: 1200,
    check: (s) => s.grid.some((t) => t.building && t.building.level >= 3)
  },
  {
    id: 'm22',
    text: 'Zatrudnij pełny zespół (wszystkich 4 pracowników)',
    reward: 1300,
    check: (s) => Object.values(s.staff).filter(Boolean).length >= 4
  },
  {
    id: 'm23',
    text: 'Włącz Auto-akceptację rezerwacji u Recepcjonisty',
    reward: 900,
    check: (s) => Boolean(s.staff.receptionist && s.autoAcceptBookings)
  },
  {
    id: 'm24',
    text: 'Osiągnij łączny przychód kempingu 35 000 zł',
    reward: 1400,
    check: (s) => (s.stats.totalRevenue || 0) >= 35000
  },
  {
    id: 'm25',
    text: 'Ulepsz Recepcję do Poziomu 3 (Centrum Powitalne)',
    reward: 1600,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'reception' && t.building.level >= 3)
  },
  {
    id: 'm26',
    text: 'Posiadaj co najmniej 3 Parcele Premium VIP',
    reward: 1600,
    check: (s) => s.grid.filter((t) => t.building && t.building.type === 'parcel_prem').length >= 3
  },
  {
    id: 'm27',
    text: 'Zaakceptuj łącznie 15 rezerwacji',
    reward: 1500,
    check: (s) => (s.stats.acceptedBookings || 0) >= 15
  },
  {
    id: 'm28',
    text: 'Zbuduj Pawilon SPA i Łazienki (Sanitariaty Lvl 3)',
    reward: 1800,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'sanitary' && t.building.level >= 3)
  },
  {
    id: 'm29',
    text: 'Dotrwaj do Dnia 18 i zgromadź 18 000 zł na koncie',
    reward: 2000,
    check: (s) => s.day >= 18 && s.money >= 18000
  },
  {
    id: 'm30',
    text: 'Mistrz Kempingu: osiągnij ocenę 4.8 i 90 000 zł łącznego przychodu',
    reward: 4500,
    check: (s) => s.rating >= 4.8 && (s.stats.totalRevenue || 0) >= 90000
  }
];
