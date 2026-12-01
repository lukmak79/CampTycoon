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
    reward: 200,
    check: (s) => (s.stats.acceptedBookings || 0) >= 1
  },
  {
    id: 'm2',
    text: 'Wytnij pierwsze drzewo na mapie, aby przygotować działkę',
    reward: 150,
    check: (s) => (s.stats.treesCleared || 0) >= 1 || s.grid.filter((t) => t.terrain === 'tree').length <= 7
  },
  {
    id: 'm3',
    text: 'Zbuduj Bar Kempingowy lub Restaurację',
    reward: 350,
    check: (s) => s.grid.some((t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant'))
  },
  {
    id: 'm4',
    text: 'Zatrudnij pierwszego pracownika w zakładce Zarządzaj',
    reward: 250,
    check: (s) => Object.values(s.staff).filter(Boolean).length >= 1
  },
  {
    id: 'm5',
    text: 'Posiadaj łącznie co najmniej 3 Parcele',
    reward: 350,
    check: (s) => s.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel).length >= 3
  },
  {
    id: 'm6',
    text: 'Zbuduj Sklepik Kempingowy',
    reward: 300,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'shop')
  },
  {
    id: 'm7',
    text: 'Rozbuduj Free Zonę do co najmniej 3 pól',
    reward: 350,
    check: (s) => s.grid.filter((t) => t.building && t.building.type === 'free_meadow').length >= 3
  },
  {
    id: 'm8',
    text: 'Ulepsz Recepcję do Poziomu 2 (Recepcja z Biurem)',
    reward: 500,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'reception' && t.building.level >= 2)
  },
  {
    id: 'm9',
    text: 'Zaakceptuj łącznie 6 rezerwacji',
    reward: 400,
    check: (s) => (s.stats.acceptedBookings || 0) >= 6
  },
  {
    id: 'm10',
    text: 'Zbuduj Strefę Relaksu (Plac Zabaw)',
    reward: 400,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'playground')
  },
  {
    id: 'm11',
    text: 'Uruchom pierwszą kampanię promocyjną',
    reward: 350,
    check: (s) => (s.stats.marketingLaunched || 0) >= 1 || s.marketing !== null
  },
  {
    id: 'm12',
    text: 'Zbuduj pierwszą Parcelę Premium VIP',
    reward: 550,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'parcel_prem')
  },
  {
    id: 'm13',
    text: 'Zatrudnij co najmniej 2 pracowników',
    reward: 450,
    check: (s) => Object.values(s.staff).filter(Boolean).length >= 2
  },
  {
    id: 'm14',
    text: 'Posiadaj jednocześnie Bar Kempingowy i Restaurację',
    reward: 650,
    check: (s) =>
      s.grid.some((t) => t.building && t.building.type === 'bar') &&
      s.grid.some((t) => t.building && t.building.type === 'restaurant')
  },
  {
    id: 'm15',
    text: 'Ulepsz Bar lub Restaurację na Poziom 2',
    reward: 600,
    check: (s) =>
      s.grid.some((t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant') && t.building.level >= 2)
  },
  {
    id: 'm16',
    text: 'Zatrudnij Obsługę Gastro dla 100% wydajności kuchni',
    reward: 500,
    check: (s) => Boolean(s.staff.gastro)
  },
  {
    id: 'm17',
    text: 'Posiadaj co najmniej 2 budynki Sanitariatów',
    reward: 600,
    check: (s) => s.grid.filter((t) => t.building && t.building.type === 'sanitary').length >= 2
  },
  {
    id: 'm18',
    text: 'Osiągnij ocenę kempingu co najmniej 4.0',
    reward: 750,
    check: (s) => s.rating >= 4.0
  },
  {
    id: 'm19',
    text: 'Wytnij łącznie co najmniej 4 drzewa na kempingu',
    reward: 450,
    check: (s) => (s.stats.treesCleared || 0) >= 4 || s.grid.filter((t) => t.terrain === 'tree').length <= 4
  },
  {
    id: 'm20',
    text: 'Posiadaj łącznie co najmniej 5 Parceli',
    reward: 750,
    check: (s) => s.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel).length >= 5
  },
  {
    id: 'm21',
    text: 'Ulepsz dowolny obiekt do maksymalnego Poziomu 3',
    reward: 850,
    check: (s) => s.grid.some((t) => t.building && t.building.level >= 3)
  },
  {
    id: 'm22',
    text: 'Zatrudnij pełny zespół (wszystkich 4 pracowników)',
    reward: 900,
    check: (s) => Object.values(s.staff).filter(Boolean).length >= 4
  },
  {
    id: 'm23',
    text: 'Włącz Auto-akceptację rezerwacji u Recepcjonisty',
    reward: 600,
    check: (s) => Boolean(s.staff.receptionist && s.autoAcceptBookings)
  },
  {
    id: 'm24',
    text: 'Osiągnij łączny przychód kempingu 55 000 zł',
    reward: 1100,
    check: (s) => (s.stats.totalRevenue || 0) >= 55000
  },
  {
    id: 'm25',
    text: 'Ulepsz Recepcję do Poziomu 3 (Centrum Powitalne)',
    reward: 1300,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'reception' && t.building.level >= 3)
  },
  {
    id: 'm26',
    text: 'Posiadaj co najmniej 3 Parcele Premium VIP',
    reward: 1200,
    check: (s) => s.grid.filter((t) => t.building && t.building.type === 'parcel_prem').length >= 3
  },
  {
    id: 'm27',
    text: 'Zaakceptuj łącznie 20 rezerwacji',
    reward: 1100,
    check: (s) => (s.stats.acceptedBookings || 0) >= 20
  },
  {
    id: 'm28',
    text: 'Zbuduj Pawilon SPA i Łazienki (Sanitariaty Lvl 3)',
    reward: 1400,
    check: (s) => s.grid.some((t) => t.building && t.building.type === 'sanitary' && t.building.level >= 3)
  },
  {
    id: 'm29',
    text: 'Dotrwaj do Dnia 25 i zgromadź 30 000 zł na koncie',
    reward: 1800,
    check: (s) => s.day >= 25 && s.money >= 30000
  },
  {
    id: 'm30',
    text: 'Mistrz Kempingu: osiągnij ocenę 4.8 i 160 000 zł łącznego przychodu',
    reward: 3500,
    check: (s) => s.rating >= 4.8 && (s.stats.totalRevenue || 0) >= 160000
  }
];

export interface MissionProgressInfo {
  current: number;
  target: number;
  label: string;
  pct: number;
}

export function getMissionProgress(state: GameState, missionIdx = state.missionIndex): MissionProgressInfo {
  const m = MISSIONS[missionIdx];
  if (!m) {
    return { current: 1, target: 1, label: '30/30', pct: 100 };
  }
  if (m.check(state)) {
    return { current: 1, target: 1, label: '1/1', pct: 100 };
  }

  const ratio = (cur: number, max: number, fmt?: string): MissionProgressInfo => {
    const clamped = Math.max(0, Math.min(max, cur));
    return {
      current: clamped,
      target: max,
      label: fmt ?? `${Math.floor(clamped)}/${max}`,
      pct: Math.min(100, Math.round((clamped / Math.max(1, max)) * 100))
    };
  };

  switch (m.id) {
    case 'm1':
      return ratio(state.stats.acceptedBookings || 0, 1);
    case 'm2':
      return ratio(state.stats.treesCleared || 0, 1);
    case 'm4':
      return ratio(Object.values(state.staff).filter(Boolean).length, 1);
    case 'm5':
      return ratio(
        state.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel).length,
        3
      );
    case 'm7':
      return ratio(state.grid.filter((t) => t.building?.type === 'free_meadow').length, 3);
    case 'm9':
      return ratio(state.stats.acceptedBookings || 0, 6);
    case 'm13':
      return ratio(Object.values(state.staff).filter(Boolean).length, 2);
    case 'm14': {
      const hasBar = state.grid.some((t) => t.building?.type === 'bar') ? 1 : 0;
      const hasRest = state.grid.some((t) => t.building?.type === 'restaurant') ? 1 : 0;
      return ratio(hasBar + hasRest, 2);
    }
    case 'm17':
      return ratio(state.grid.filter((t) => t.building?.type === 'sanitary').length, 2);
    case 'm18':
      return ratio(state.rating, 4.0, `${state.rating.toFixed(1)}/4.0`);
    case 'm19':
      return ratio(state.stats.treesCleared || 0, 4);
    case 'm20':
      return ratio(
        state.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel).length,
        5
      );
    case 'm22':
      return ratio(Object.values(state.staff).filter(Boolean).length, 4);
    case 'm24': {
      const rev = Math.round(state.stats.totalRevenue || 0);
      return ratio(rev, 55000, `${Math.floor(rev / 1000)}k/55k`);
    }
    case 'm26':
      return ratio(state.grid.filter((t) => t.building?.type === 'parcel_prem').length, 3);
    case 'm27':
      return ratio(state.stats.acceptedBookings || 0, 20);
    case 'm29':
      return ratio(Math.min(state.day / 25, state.money / 30000), 1, `D${state.day}/25`);
    case 'm30': {
      const rev = Math.round(state.stats.totalRevenue || 0);
      return ratio(rev, 160000, `${Math.floor(rev / 1000)}k/160k`);
    }
    default:
      return ratio(0, 1);
  }
}
