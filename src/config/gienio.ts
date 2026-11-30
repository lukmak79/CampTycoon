import { getCampEventMetrics } from './eventsAndReviews';
import {
  formatMoney,
  getFreeZoneCapacity,
  getOwnerAddress,
  getReceptionLevel
} from '../engine/economy';
import type { GameState } from '../engine/types';

export interface GienioOutcome {
  toast: string;
  toastType: 'info' | 'success' | 'warn';
}

export type GienioPrankId =
  | 'pickle_jar_coins'
  | 'belly_slide_clean'
  | 'pinecone_juggling'
  | 'banana_wrench'
  | 'soda_crate_heist'
  | 'lost_fanny_pack'
  | 'potato_stamp_reception'
  | 'road_sign_chalk'
  | 'bush_disco';

export const GIENIO_PRANK_IDS: GienioPrankId[] = [
  'pickle_jar_coins',
  'belly_slide_clean',
  'pinecone_juggling',
  'banana_wrench',
  'soda_crate_heist',
  'lost_fanny_pack',
  'potato_stamp_reception',
  'road_sign_chalk',
  'bush_disco'
];

export interface GienioPrank {
  id: GienioPrankId;
  peekLine: string;
  title: string;
  story: string;
  optALabel: string;
  optBLabel?: string;
  costA: number;
  rewardA: number;
  rewardB: number;
  applyA: (state: GameState) => GienioOutcome;
  applyB?: (state: GameState) => GienioOutcome;
}

function roundTo(amount: number, step = 25): number {
  return Math.max(step, Math.round(amount / step) * step);
}

export function resolveGienioPrank(id: GienioPrankId, state: GameState): GienioPrank {
  const m = getCampEventMetrics(state);
  const owner = getOwnerAddress(state);
  const recLvl = getReceptionLevel(state);
  const sanitaryLevels = state.grid
    .filter((t) => t.building?.type === 'sanitary')
    .reduce((sum, t) => sum + (t.building?.level || 0), 0);

  switch (id) {
    case 'pickle_jar_coins': {
      const cash = roundTo(
        (550 + m.extraBuildingLevels * 38 + m.parcelPower * 45) * m.prestigeMult,
        50
      );
      return {
        id,
        peekLine: `Psst, ${owner}! Wykopałem coś pod sosną!`,
        title: 'Gienio i słoik po ogórkach',
        story: `${owner}, zobacz co mam! Gienio wyturlał spod krzaków wielki słoik po kiszonych ogórkach wypchany monetami i z dumą stawia przed Tobą ${formatMoney(cash)}.`,
        optALabel: `Przybij piątkę i odbierz znalezisko (+${formatMoney(cash)})`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.stats.totalRevenue += cash;
          return {
            toast: `Prezent od Gienia dla Ciebie, ${owner}: +${formatMoney(cash)} ze słoika!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'belly_slide_clean': {
      const bonus = roundTo(
        (240 + Math.max(1, sanitaryLevels) * 95 + m.activeGuests * 18) * m.prestigeMult,
        25
      );
      return {
        id,
        peekLine: `${owner}, zrobiłem ślizgawkę w łazienkach!`,
        title: 'Wielkie szorowanie na brzuchu',
        story:
          `${owner}, nie gniewaj się! Gienio wylał sosnowy płyn do podłóg w sanitariatach i urządził sobie tor saneczkowy na brzuchu. Kafelki lśnią na 100%, a rozbawieni goście dorzucili napiwki!`,
        optALabel: `Pochwal Gienia (100% czystości WC i +${formatMoney(bonus)})`,
        costA: 0,
        rewardA: bonus,
        rewardB: 0,
        applyA: (s) => {
          s.money += bonus;
          s.stats.totalRevenue += bonus;
          s.grid.forEach((t) => {
            if (t.building?.type === 'sanitary') {
              t.building.cleanliness = 100;
            }
          });
          return {
            toast: `${owner}, Gienio wypolerował łazienki do 100% i zebrał +${formatMoney(bonus)} napiwków!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'pinecone_juggling': {
      const hatTips = roundTo(
        (220 + m.activeGuests * 26 + m.amenityLevels * 75) * m.prestigeMult,
        25
      );
      const campersPerTile = m.freeMeadowCap >= 10 ? 2 : 1;
      return {
        id,
        peekLine: `${owner}, patrz jak żongluję szyszkami!`,
        title: 'Pokaz akrobacji przy ognisku',
        story: `Gienio wskoczył na pieniek, pomachał do Ciebie i żongluje szyszkami przed tłumem turystów. Do kapelusza wpadło ${formatMoney(hatTips)}, a filmiki z dopiskiem „Kemping u gospodarza (${owner})” biją rekordy!`,
        optALabel: `Ukłoń się z Gieniem (+0.15 oceny, nowi goście i +${formatMoney(hatTips)})`,
        costA: 0,
        rewardA: hatTips,
        rewardB: 0,
        applyA: (s) => {
          s.money += hatTips;
          s.stats.totalRevenue += hatTips;
          s.rating = Math.min(5.0, Number((s.rating + 0.15).toFixed(2)));
          s.grid.forEach((t) => {
            if (t.building?.type === 'free_meadow' && !t.building.broken) {
              const cap = getFreeZoneCapacity(t.building.level);
              t.building.campers = Math.min(cap, (t.building.campers || 0) + campersPerTile);
            }
          });
          return {
            toast: `Pokaz Gienia podbił serca gości, ${owner}: +0.15 oceny i +${formatMoney(hatTips)}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'banana_wrench': {
      const cash = roundTo((420 + m.parcelPower * 65 + m.extraBuildingLevels * 24) * m.prestigeMult, 25);
      return {
        id,
        peekLine: `${owner}, naprawiłem to bananem!`,
        title: 'Złota rączka Gienio',
        story: `Gienio zasalutował Ci kluczem francuskim, ${owner}, dokręcił luźne skrzynki na całym polu i przyniósł znalezioną za automatem kopertę z kwotą ${formatMoney(cash)}.`,
        optALabel: `Odbierz przegląd usterek i +${formatMoney(cash)}`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.stats.totalRevenue += cash;
          s.grid.forEach((t) => {
            if (t.building?.broken) {
              t.building.broken = false;
            }
          });
          return {
            toast: `${owner}, Gienio usunął usterki i przekazał Ci +${formatMoney(cash)}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'soda_crate_heist': {
      const cash = roundTo(
        (650 + m.gastroPower * 175 + m.activeGuests * 24) * m.prestigeMult,
        50
      );
      return {
        id,
        peekLine: `${owner}, mam skrzynkę oranżady!`,
        title: 'Tajemnicza dostawa oranżady',
        story: `Gienio rozstawił pod szyldem z Twoim imieniem (${owner}) skrzynki chłodnej oranżady w szklanych butelkach. W puszce utargu uzbierało się już ${formatMoney(cash)}!`,
        optALabel: `Wpisz utarg do kasy (+${formatMoney(cash)})`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.todayFinance.bar += cash;
          s.stats.totalRevenue += cash;
          return {
            toast: `Stoisko Gienia zarobiło dla Ciebie +${formatMoney(cash)}, ${owner}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'lost_fanny_pack': {
      const cash = roundTo((850 + m.parcelPower * 110 + m.extraBuildingLevels * 30) * m.prestigeMult, 50);
      return {
        id,
        peekLine: `${owner}, ktoś zgubił nerkę przy wodzie!`,
        title: 'Uczciwy znalazca Gienio',
        story: `Gienio wyłowił przy brzegu saszetkę właściciela kampera i przybiegł z nią prosto do Ciebie. Wdzięczny turysta uścisnął Ci dłoń, ${owner}, i wypłacił ${formatMoney(cash)} znaleźnego!`,
        optALabel: `Przyjmij znaleźne (+${formatMoney(cash)}) i podrap Gienia za uchem`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.stats.totalRevenue += cash;
          return {
            toast: `Znaleźne trafiło na Twoje konto, ${owner}: +${formatMoney(cash)}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'potato_stamp_reception': {
      const bananaCost = roundTo((50 + m.extraBuildingLevels * 8) * m.costMult, 25);
      const reward = Math.max(
        bananaCost + 250,
        roundTo((480 + recLvl * 140 + m.parcelPower * 55) * m.prestigeMult, 25)
      );
      const tips = roundTo((280 + recLvl * 90 + m.parcelPower * 32) * m.prestigeMult, 25);
      return {
        id,
        peekLine: `Hej ${owner}, ja dziś melduję gości!`,
        title: 'Gienio przejął okienko Recepcji',
        story:
          `Gienio założył Twoje zapasowe okulary przeciwsłoneczne do góry nogami, ${owner}, wystrugał pieczątkę z ziemniaka i podbija nią karty meldunkowe zachwyconych rodzin.`,
        optALabel: `Kup kiść bananów premii (-${formatMoney(bananaCost)}, +0.12 oceny i +${formatMoney(reward)})`,
        optBLabel: `Zabierz pieczątkę ze śmiechem (+${formatMoney(tips)} z napiwków)`,
        costA: bananaCost,
        rewardA: reward,
        rewardB: tips,
        applyA: (s) => {
          const paid = Math.min(s.money, bananaCost);
          s.money = s.money - paid + reward;
          s.stats.totalRevenue += reward;
          s.rating = Math.min(5.0, Number((s.rating + 0.12).toFixed(2)));
          return {
            toast: `Zastępca kierownika spisał się na medal, ${owner}: +0.12 oceny i +${formatMoney(reward - paid)}!`,
            toastType: 'success'
          };
        },
        applyB: (s) => {
          s.money += tips;
          s.stats.totalRevenue += tips;
          return {
            toast: `Turyści nagrodzili występ Gienia w recepcji, ${owner}: +${formatMoney(tips)}!`,
            toastType: 'info'
          };
        }
      };
    }

    case 'road_sign_chalk': {
      const teams = m.freeMeadowCap >= 14 ? 4 : m.freeMeadowCap >= 9 ? 3 : 2;
      const cashA = roundTo((450 + m.freeMeadowCap * 55) * m.prestigeMult, 25);
      const cashB = roundTo((300 + m.extraBuildingLevels * 28) * m.prestigeMult, 25);
      return {
        id,
        peekLine: `${owner}, poprawiłem szyld przy drodze!`,
        title: 'Nowa reklama przy szlabanie',
        story:
          `Gienio dopisał kredą na tablicy wjazdowej: TU RZĄDZI ${owner} I PRZYSTOJNY ORANGUTAN! Pod bramą od razu ustawiły się ekipy z namiotami.`,
        optALabel: `Wpuść ciekawskich na łąkę (+${teams} ekipy i +${formatMoney(cashA)})`,
        optBLabel: `Sesja zdjęciowa przy bramie (+0.14 oceny i +${formatMoney(cashB)})`,
        costA: 0,
        rewardA: cashA,
        rewardB: cashB,
        applyA: (s) => {
          s.money += cashA;
          s.todayFinance.free += cashA;
          s.stats.totalRevenue += cashA;
          let leftToPlace = teams;
          s.grid.forEach((t) => {
            if (leftToPlace > 0 && t.building?.type === 'free_meadow' && !t.building.broken) {
              const cap = getFreeZoneCapacity(t.building.level);
              const room = Math.max(0, cap - (t.building.campers || 0));
              const add = Math.min(leftToPlace, room);
              t.building.campers = (t.building.campers || 0) + add;
              leftToPlace -= add;
            }
          });
          return {
            toast: `Reklama z Twoim imieniem zadziałała, ${owner}: +${formatMoney(cashA)}!`,
            toastType: 'success'
          };
        },
        applyB: (s) => {
          s.money += cashB;
          s.stats.totalRevenue += cashB;
          s.rating = Math.min(5.0, Number((s.rating + 0.14).toFixed(2)));
          return {
            toast: `Wspólna sesja zdjęciowa z Gieniem, ${owner}: +0.14 oceny i +${formatMoney(cashB)}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'bush_disco': {
      const cashA = roundTo(
        (550 + m.gastroPower * 165 + m.parcelPower * 45 + m.activeGuests * 22) * m.prestigeMult,
        25
      );
      const cashB = roundTo(
        (300 + m.amenityLevels * 85 + m.activeGuests * 18) * m.prestigeMult,
        25
      );
      return {
        id,
        peekLine: `${owner}, chodź potańczyć!`,
        title: 'Dyskoteka w krzakach',
        story:
          `Z żywopłotu popłynęły letnie przeboje, a Gienio w słomkowym kapeluszu woła Cię na środek alejki, ${owner}, dyrygując patykiem przed kamperami!`,
        optALabel: `Rozkręć wieczorną potańcówkę (+${formatMoney(cashA)} utargu)`,
        optBLabel: `Konkurs tańca dla rodzin (+0.12 oceny i +${formatMoney(cashB)})`,
        costA: 0,
        rewardA: cashA,
        rewardB: cashB,
        applyA: (s) => {
          s.money += cashA;
          s.todayFinance.bar += cashA;
          s.stats.totalRevenue += cashA;
          return {
            toast: `Potańcówka u DJ Gienia przyniosła Ci +${formatMoney(cashA)}, ${owner}!`,
            toastType: 'success'
          };
        },
        applyB: (s) => {
          s.money += cashB;
          s.stats.totalRevenue += cashB;
          s.rating = Math.min(5.0, Number((s.rating + 0.12).toFixed(2)));
          return {
            toast: `Rodzinna zabawa udała się wyśmienicie, ${owner}: +0.12 oceny i +${formatMoney(cashB)}!`,
            toastType: 'success'
          };
        }
      };
    }
  }
}

export function pickScaledGienioPrank(
  state: GameState,
  excludeId: string | null = null,
  rng: () => number = Math.random
): GienioPrank {
  const pool = GIENIO_PRANK_IDS.filter((id) => id !== excludeId);
  const chosenId = pool[Math.floor(rng() * pool.length)] || GIENIO_PRANK_IDS[0];
  return resolveGienioPrank(chosenId, state);
}
