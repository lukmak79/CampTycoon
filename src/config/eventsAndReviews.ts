import { LOCATIONS } from './locations';
import { SIMULATED_GUEST_GROUPS } from './staffAndMarketing';
import type { GameState, ReviewItem } from '../engine/types';

export interface EventOutcome {
  toast: string;
  toastType: 'info' | 'success' | 'warn' | 'error';
  sound?: 'cash' | 'click' | 'build' | 'error';
}

export interface RandomEventDef {
  id: string;
  title: string;
  desc: string;
  optALabel: string;
  optBLabel: string;
  applyA: (s: GameState) => EventOutcome;
  applyB: (s: GameState) => EventOutcome;
}

export const RANDOM_EVENTS: RandomEventDef[] = [
  {
    id: 'camper_rally',
    title: 'Zlot Klubu Karawaningowego',
    desc: 'Klub karawaningowy pyta o zgodę na jednodniowy postój integracyjny. Wpłacą 1 200 zł z góry, ale sanitariaty mocniej się zabrudzą.',
    optALabel: 'Przyjmij zlot (+1 200 zł, -25% czystości WC)',
    optBLabel: 'Odmów, zachowaj ciszę na polu',
    applyA: (s) => {
      s.money += 1200;
      s.stats.totalRevenue += 1200;
      s.grid.forEach((t) => {
        if (t.building?.type === 'sanitary') {
          t.building.cleanliness = Math.max(15, (t.building.cleanliness ?? 90) - 25);
        }
      });
      return { toast: 'Zlot rozliczony: +1 200 zł na koncie.', toastType: 'success', sound: 'cash' };
    },
    applyB: () => ({ toast: 'Odmówiono zlotu, na kempingu panuje spokój.', toastType: 'info', sound: 'click' })
  },
  {
    id: 'guide_inspector',
    title: 'Wizyta Inspektora Katalogu Kempingów',
    desc: 'Wizytator przewodnika ocenia infrastrukturę. Możesz przygotować pokaz strefy rekreacji i poczęstunek za 400 zł, co podniesie ocenę o 0.2.',
    optALabel: 'Zorganizuj prezentację (-400 zł, +0.2 oceny)',
    optBLabel: 'Pozwól na standardowy obchód',
    applyA: (s) => {
      if (s.money < 400) {
        return { toast: 'Brak 400 zł na organizację prezentacji.', toastType: 'warn', sound: 'error' };
      }
      s.money -= 400;
      s.rating = Math.min(5.0, Number((s.rating + 0.2).toFixed(2)));
      return { toast: 'Pozytywna nota w katalogu: ocena +0.2!', toastType: 'success', sound: 'cash' };
    },
    applyB: () => ({ toast: 'Inspektor zakończył rutynowy obchód bez uwag.', toastType: 'info', sound: 'click' })
  },
  {
    id: 'local_bakery',
    title: 'Dostawa z Lokalnej Piekarni',
    desc: 'Rzemieślnicza piekarnia z okolicy proponuje poranny kiermasz kołaczy i chleba przy wjeździe. Udział kosztuje 300 zł, ale przyciąga biwakowiczów i podnosi ocenę.',
    optALabel: 'Zamów dostawę (-300 zł, +0.12 oceny, ruch na łące)',
    optBLabel: 'Zostań przy własnym zaopatrzeniu',
    applyA: (s) => {
      if (s.money < 300) {
        return { toast: 'Za mało gotówki na zamówienie z piekarni.', toastType: 'warn', sound: 'error' };
      }
      s.money -= 300;
      s.rating = Math.min(5.0, Number((s.rating + 0.12).toFixed(2)));
      s.grid.forEach((t) => {
        if (t.building?.type === 'free_meadow') {
          const cap = 2 + t.building.level;
          t.building.campers = Math.min(cap, (t.building.campers ?? 0) + 1);
        }
      });
      return { toast: 'Poranne wypieki przyciągnęły nowych biwakowiczów!', toastType: 'success', sound: 'cash' };
    },
    applyB: () => ({ toast: 'Zrezygnowano z dodatkowej dostawy pieczywa.', toastType: 'info', sound: 'click' })
  },
  {
    id: 'power_surge',
    title: 'Przeciążenie Skrzynek Prądowych',
    desc: 'Wieczorne dogrzewanie przyczep obciążyło główny bezpiecznik. Możesz od razu wymienić moduł za 500 zł albo zaryzykować awarię na losowej parceli.',
    optALabel: 'Wymień moduł od ręki (-500 zł)',
    optBLabel: 'Zaryzykuj pracę na starym bezpieczniku',
    applyA: (s) => {
      if (s.money < 500) {
        return { toast: 'Brak 500 zł, bezpiecznik nie został wymieniony!', toastType: 'warn', sound: 'error' };
      }
      s.money -= 500;
      return { toast: 'Skrzynki zabezpieczone, prąd działa stabilnie.', toastType: 'success', sound: 'build' };
    },
    applyB: (s) => {
      const parcels = s.grid.filter((t) => t.building && (t.building.type === 'parcel_std' || t.building.type === 'parcel_prem') && !t.building.broken);
      if (parcels.length > 0 && Math.random() < 0.7) {
        const target = parcels[Math.floor(Math.random() * parcels.length)];
        if (target.building) target.building.broken = true;
        return { toast: 'Wybiło korki na jednej z parceli! Wymagana naprawa.', toastType: 'warn', sound: 'error' };
      }
      return { toast: 'Tym razem instalacja wytrzymała obciążenie.', toastType: 'info', sound: 'click' };
    }
  },
  {
    id: 'kayak_school',
    title: 'Grupa Wodna Szuka Bazy Noclegowej',
    desc: 'Instruktorzy sportów wodnych szukają przystani dla 4 namiotów na dzisiejsze popołudnie. Płacą ryczałtem 750 zł za udostępnienie Free Zony.',
    optALabel: 'Udostępnij łąkę (+750 zł)',
    optBLabel: 'Odmów rezerwacji grupowej',
    applyA: (s) => {
      const freeTiles = s.grid.filter((t) => t.building?.type === 'free_meadow' && !t.building.broken);
      if (freeTiles.length === 0) {
        return { toast: 'Brak otwartego pola Free Zony na przyjęcie grupy.', toastType: 'warn', sound: 'error' };
      }
      s.money += 750;
      s.stats.totalRevenue += 750;
      freeTiles.forEach((t) => {
        if (t.building) {
          const cap = 2 + t.building.level;
          t.building.campers = Math.min(cap, (t.building.campers ?? 0) + 1);
        }
      });
      return { toast: 'Grupa wodna rozbiła obóz: +750 zł!', toastType: 'success', sound: 'cash' };
    },
    applyB: () => ({ toast: 'Grupa popłynęła do sąsiedniej przystani.', toastType: 'info', sound: 'click' })
  },
  {
    id: 'acoustic_evening',
    title: 'Wieczór z Gitarą przy Ognisku',
    desc: 'Muzyk podróżujący kamperem proponuje kameralny występ wieczorny w zamian za drobne honorarium 250 zł. Goście chętniej odwiedzą gastronomię.',
    optALabel: 'Zorganizuj ognisko (-250 zł, +0.1 oceny, +450 zł z gastro)',
    optBLabel: 'Odwołaj występ ze względu na ciszę nocną',
    applyA: (s) => {
      if (s.money < 250) {
        return { toast: 'Za mało środków na organizację wieczoru.', toastType: 'warn', sound: 'error' };
      }
      s.money -= 250;
      s.rating = Math.min(5.0, Number((s.rating + 0.1).toFixed(2)));
      const hasGastro = s.grid.some((t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant') && !t.building.broken);
      if (hasGastro) {
        s.money += 450;
        s.todayFinance.bar += 450;
        s.stats.totalRevenue += 450;
        return { toast: 'Udany wieczór przy ognisku! Bar zarobił dodatkowe 450 zł.', toastType: 'success', sound: 'cash' };
      }
      return { toast: 'Goście chwalą klimat wieczoru (+0.1 oceny). Zbuduj Bar, by zarabiać więcej!', toastType: 'info', sound: 'click' };
    },
    applyB: () => ({ toast: 'Cisza nocna od 22:00 zachowana bez zmian.', toastType: 'info', sound: 'click' })
  }
];

export function createSimulatedReview(
  state: GameState,
  avgClean: number,
  brokenCount: number,
  hasGastro: boolean,
  avgPriceRatio: number,
  maxPriceRatio: number
): ReviewItem {
  const loc = LOCATIONS[Math.min(LOCATIONS.length - 1, Math.max(0, state.worldLevel - 1))];
  const phrase = loc.biome.placePhrase;
  const hasPlayground = state.grid.some((t) => t.building?.type === 'playground' && !t.building.broken);
  const hasShop = state.grid.some((t) => t.building?.type === 'shop' && !t.building.broken);

  let text = `Spokojny wypoczynek ${phrase}, równe parcele i wygodny dojazd z drogi.`;
  let stars = Math.round(state.rating);

  if (avgPriceRatio > 1.25 || maxPriceRatio > 1.45) {
    text = `Dobra lokalizacja ${phrase}, ale cennik wyśrubowany powyżej standardu obiektu.`;
    stars = 2;
  } else if (avgClean < 45) {
    text = 'Sanitariaty wymagają częstszego sprzątania. Przydałaby się stała obsługa porządkowa.';
    stars = 2;
  } else if (brokenCount > 0) {
    text = `Przyjemne miejsce ${phrase}, jednak jedna z instalacji na polu była niesprawna.`;
    stars = 3;
  } else if (hasGastro && state.staff.gastro && hasPlayground) {
    text = `Wzorowa organizacja ${phrase}! Ciepłe posiłki na miejscu i świetna strefa dla dzieci.`;
    stars = 5;
  } else if (hasGastro && state.staff.gastro) {
    text = `Smaczna kuchnia kempingowa i sprawna obsługa. Wieczór ${phrase} bardzo udany.`;
    stars = 5;
  } else if (hasShop && avgClean > 80) {
    text = `Czyste łazienki i świeże pieczywo rano w sklepiku. Chętnie wrócimy ${phrase}.`;
    stars = Math.max(4, stars);
  }

  return {
    day: state.day,
    author: SIMULATED_GUEST_GROUPS[(state.day * 5 + state.reviews.length) % SIMULATED_GUEST_GROUPS.length],
    stars: Math.max(1, Math.min(5, stars)),
    text
  };
}
