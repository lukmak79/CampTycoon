import type { GameState } from '../engine/types';

export interface TrophyDef {
  id: string;
  title: string;
  desc: string;
  check: (state: GameState) => boolean;
}

export const TROPHIES: TrophyDef[] = [
  {
    id: 'first_week',
    title: 'Gospodarz z Powołania',
    desc: 'Poprowadź kemping przez co najmniej 5 dni.',
    check: (s) => s.day >= 5
  },
  {
    id: 'king_of_weekend',
    title: 'Król Wielkiego Weekendu',
    desc: 'Wygeneruj ponad 3 200 zł przychodu brutto w ciągu jednej doby.',
    check: (s) => (s.stats.maxSingleDayRevenue || 0) >= 3200
  },
  {
    id: 'gienio_partner',
    title: 'Wspólnik Gienia',
    desc: 'Odbierz 5 wizyt lub prezentów od orangutana Gienia.',
    check: (s) => (s.stats.gienioVisits || 0) >= 5
  },
  {
    id: 'glamping_empire',
    title: 'Imperium Glampingu',
    desc: 'Zbuduj i ulepsz Domek / Glamping przynajmniej do poziomu Lvl 2.',
    check: (s) => s.grid.some((t) => t.building?.type === 'glamping' && t.building.level >= 2)
  },
  {
    id: 'water_admiral',
    title: 'Admirał Przystani',
    desc: 'Otwórz Przystań / Wypożyczalnię sprzętu rekreacyjnego.',
    check: (s) => s.grid.some((t) => t.building?.type === 'rental' && !t.building.broken)
  },
  {
    id: 'happy_strollers',
    title: 'Ulubieniec Spacerowiczów',
    desc: 'Zbierz 3 dymki z napiwkami od spacerujących po alejkach turystów.',
    check: (s) => (s.stats.walkerTipsCollected || 0) >= 3
  },
  {
    id: 'five_stars',
    title: 'Pięć Gwiazdek Federacji',
    desc: 'Osiągnij ocenę kempingu na poziomie minimum 4.8 / 5.0.',
    check: (s) => s.rating >= 4.8
  },
  {
    id: 'resort_magnate',
    title: 'Magnat Kurortów',
    desc: 'Otwórz co najmniej 3 poziom lokalizacji (Wybrzeże Bałtyku lub wyżej).',
    check: (s) => s.worldLevel >= 3 || s.careerHistory.length >= 2
  }
];

export function evaluateNewTrophies(state: GameState): TrophyDef[] {
  const newlyUnlocked: TrophyDef[] = [];
  if (!Array.isArray(state.unlockedTrophies)) {
    state.unlockedTrophies = [];
  }
  for (const t of TROPHIES) {
    if (!state.unlockedTrophies.includes(t.id) && t.check(state)) {
      state.unlockedTrophies.push(t.id);
      newlyUnlocked.push(t);
    }
  }
  return newlyUnlocked;
}
