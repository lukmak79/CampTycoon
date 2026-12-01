export interface HolidayFestival {
  id: 'majowka' | 'wakacje_szczyt' | 'zloty_weekend';
  name: string;
  shortTag: string;
  demandMult: number;
  gastroMult: number;
  rentalMult: number;
  desc: string;
}

const CYCLE_DAYS = 28;

const FESTIVALS: Array<{
  daysInCycle: [number, number];
  def: HolidayFestival;
}> = [
  {
    daysInCycle: [8, 9],
    def: {
      id: 'majowka',
      name: 'Majówka (Wielki Weekend)',
      shortTag: 'Majówka x1.5',
      demandMult: 1.5,
      gastroMult: 1.25,
      rentalMult: 1.3,
      desc: 'Długi weekend majówkowy! Popyt na parcele, łąkę i domki rośnie o +50%.'
    }
  },
  {
    daysInCycle: [17, 19],
    def: {
      id: 'wakacje_szczyt',
      name: 'Wakacyjny Szczyt Sezonu',
      shortTag: 'Szczyt lata x1.6',
      demandMult: 1.6,
      gastroMult: 1.3,
      rentalMult: 1.35,
      desc: 'Główny weekend wakacyjny! Więcej załóg przy szlabanie, w Barze oraz Wypożyczalni.'
    }
  },
  {
    daysInCycle: [27, 28],
    def: {
      id: 'zloty_weekend',
      name: 'Złoty Weekend Kamperowy',
      shortTag: 'Złoty Weekend x1.45',
      demandMult: 1.45,
      gastroMult: 1.22,
      rentalMult: 1.25,
      desc: 'Finał miesiąca i zlot załóg kamperowych (+45% popytu).'
    }
  }
];

export interface SeasonStatus {
  active: HolidayFestival | null;
  upcoming: { festival: HolidayFestival; daysUntil: number };
  baseDemandMult: number;
  phaseLabel: string;
}

export function getSeasonStatusForDay(day: number): SeasonStatus {
  const cycleDay = ((Math.max(1, day) - 1) % CYCLE_DAYS) + 1;

  for (const item of FESTIVALS) {
    if (cycleDay >= item.daysInCycle[0] && cycleDay <= item.daysInCycle[1]) {
      const nextIdx = (FESTIVALS.indexOf(item) + 1) % FESTIVALS.length;
      const nextStart = FESTIVALS[nextIdx].daysInCycle[0];
      const dist =
        nextStart > cycleDay ? nextStart - cycleDay : CYCLE_DAYS - cycleDay + nextStart;
      return {
        active: item.def,
        upcoming: { festival: FESTIVALS[nextIdx].def, daysUntil: dist },
        baseDemandMult: item.def.demandMult,
        phaseLabel: item.def.name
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

  // Realistic seasonal weekday curve: quieter early spring (1..4) and late autumn lull (22..25)
  const isQuietWeek = (cycleDay >= 1 && cycleDay <= 4) || (cycleDay >= 22 && cycleDay <= 25);
  return {
    active: null,
    upcoming: { festival: bestNext.def, daysUntil: bestDist },
    baseDemandMult: isQuietWeek ? 0.86 : 1.0,
    phaseLabel: isQuietWeek ? 'Spokojniejsze dni powszednie (-14% ruchu)' : 'Standardowy ruch sezonowy'
  };
}
