export interface HolidayFestival {
  id: 'majowka' | 'wakacje_szczyt' | 'zloty_weekend';
  name: string;
  shortTag: string;
  demandMult: number;
  gastroMult: number;
  rentalMult: number;
  desc: string;
}

const CYCLE_DAYS = 14;

const FESTIVALS: Array<{
  daysInCycle: [number, number];
  def: HolidayFestival;
}> = [
  {
    daysInCycle: [4, 5],
    def: {
      id: 'majowka',
      name: 'Majówka (Wielki Weekend)',
      shortTag: 'Majówka x1.8',
      demandMult: 1.8,
      gastroMult: 1.35,
      rentalMult: 1.4,
      desc: 'Fala wyjazdów majówkowych! Popyt na parcele, łąkę i domki rośnie o +80%.'
    }
  },
  {
    daysInCycle: [9, 10],
    def: {
      id: 'wakacje_szczyt',
      name: 'Wakacyjny Szczyt Sezonu',
      shortTag: 'Szczyt lata x1.9',
      demandMult: 1.9,
      gastroMult: 1.45,
      rentalMult: 1.55,
      desc: 'Gorący weekend wakacyjny! Oblężenie szlabanu, Baru oraz Wypożyczalni.'
    }
  },
  {
    daysInCycle: [13, 14],
    def: {
      id: 'zloty_weekend',
      name: 'Złoty Weekend Kamperowy',
      shortTag: 'Złoty Weekend x1.7',
      demandMult: 1.7,
      gastroMult: 1.3,
      rentalMult: 1.3,
      desc: 'Długi weekend rodzinny i zloty załóg VIP (+70% popytu).'
    }
  }
];

export interface SeasonStatus {
  active: HolidayFestival | null;
  upcoming: { festival: HolidayFestival; daysUntil: number };
}

export function getSeasonStatusForDay(day: number): SeasonStatus {
  const cycleDay = ((Math.max(1, day) - 1) % CYCLE_DAYS) + 1;

  for (const item of FESTIVALS) {
    if (cycleDay >= item.daysInCycle[0] && cycleDay <= item.daysInCycle[1]) {
      // Find next festival after this one
      const nextIdx = (FESTIVALS.indexOf(item) + 1) % FESTIVALS.length;
      const nextStart = FESTIVALS[nextIdx].daysInCycle[0];
      const dist =
        nextStart > cycleDay ? nextStart - cycleDay : CYCLE_DAYS - cycleDay + nextStart;
      return {
        active: item.def,
        upcoming: { festival: FESTIVALS[nextIdx].def, daysUntil: dist }
      };
    }
  }

  let bestNext = FESTIVALS[0];
  let bestDist = Infinity;
  for (const item of FESTIVALS) {
    const start = item.daysInCycle[0];
    const dist = start > cycleDay ? start - cycleDay : CYCLE_DAYS - cycleDay + start;
    if (dist < bestDist) {
      bestDist = dist;
      bestNext = item;
    }
  }

  return {
    active: null,
    upcoming: { festival: bestNext.def, daysUntil: bestDist }
  };
}
