import { getCampEventMetrics } from './eventsAndReviews';
import { formatMoney, getFreeZoneCapacity, getReceptionLevel } from '../engine/economy';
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
        peekLine: 'Psst! Wykopałem coś pod sosną!',
        title: 'Gienio i słoik po ogórkach',
        story: `Gienio wyturlał spod krzaków wielki słoik po kiszonych ogórkach wypchany monetami z całego pola i z dumą stawia na ladzie recepcji ${formatMoney(cash)}.`,
        optALabel: `Przybij piątkę i odbierz znalezisko (+${formatMoney(cash)})`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.stats.totalRevenue += cash;
          return {
            toast: `Prezent od Gienia: +${formatMoney(cash)} ze słoika pod sosną!`,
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
        peekLine: 'Zrobiłem ślizgawkę w łazienkach!',
        title: 'Wielkie szorowanie na brzuchu',
        story:
          'Gienio wylał sosnowy płyn do podłóg w sanitariatach i urządził sobie tor saneczkowy na brzuchu. Ku zdziwieniu wszystkich kafelki lśnią na 100%, a rozbawieni goście dorzucili napiwki!',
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
            toast: `Gienio wypolerował łazienki do 100% i zebrał +${formatMoney(bonus)} napiwków!`,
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
        peekLine: 'Patrz jak żongluję szyszkami!',
        title: 'Pokaz akrobacji przy ognisku',
        story: `Gienio wskoczył na pieniek pośrodku kempingu i żongluje szyszkami przed tłumem turystów. Do słomkowego kapelusza wpadło ${formatMoney(hatTips)}, a filmiki ściągają nowych biwakowiczów!`,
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
            toast: `Pokaz Gienia podbił serca gości: +0.15 oceny i +${formatMoney(hatTips)}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'banana_wrench': {
      const cash = roundTo((420 + m.parcelPower * 65 + m.extraBuildingLevels * 24) * m.prestigeMult, 25);
      return {
        id,
        peekLine: 'Naprawiłem to bananem!',
        title: 'Złota rączka Gienio',
        story: `Gienio przeszedł po polu z wielkim kluczem francuskim, dokręcił luźne skrzynki i znalazł za automatem kopertę z kwotą ${formatMoney(cash)}.`,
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
            toast: `Gienio usunął wszystkie usterki i przyniósł +${formatMoney(cash)}!`,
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
        peekLine: 'Mam skrzynkę oranżady!',
        title: 'Tajemnicza dostawa oranżady',
        story: `Gienio przytargał z parkingu skrzynki chłodnej oranżady w szklanych butelkach i rozkręcił stoisko dla gości. W puszce utargu uzbierało się ${formatMoney(cash)}!`,
        optALabel: `Wpisz utarg do kasy (+${formatMoney(cash)})`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.todayFinance.bar += cash;
          s.stats.totalRevenue += cash;
          return {
            toast: `Stoisko Gienia z oranżadą zarobiło +${formatMoney(cash)}!`,
            toastType: 'success'
          };
        }
      };
    }

    case 'lost_fanny_pack': {
      const cash = roundTo((850 + m.parcelPower * 110 + m.extraBuildingLevels * 30) * m.prestigeMult, 50);
      return {
        id,
        peekLine: 'Ktoś zgubił nerkę przy pomoście!',
        title: 'Uczciwy znalazca Gienio',
        story: `Gienio wyłowił przy brzegu saszetkę zapominalskiego właściciela kampera i założył ją na głowę jak czapkę. Wdzięczny turysta od razu wypłacił ${formatMoney(cash)} znaleźnego!`,
        optALabel: `Przyjmij znaleźne (+${formatMoney(cash)}) i podrap Gienia za uchem`,
        costA: 0,
        rewardA: cash,
        rewardB: 0,
        applyA: (s) => {
          s.money += cash;
          s.stats.totalRevenue += cash;
          return {
            toast: `Znaleźne za uczciwość Gienia: +${formatMoney(cash)}!`,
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
        peekLine: 'Ja dzisiaj melduję gości!',
        title: 'Gienio przejął okienko Recepcji',
        story:
          'Gienio założył okulary przeciwsłoneczne do góry nogami, wystrugał pieczątkę z ziemniaka i podbija nią karty meldunkowe zachwyconych rodzin.',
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
            toast: `Kierownik Gienio zachwycił gości: +0.12 oceny i +${formatMoney(reward - paid)} netto!`,
            toastType: 'success'
          };
        },
        applyB: (s) => {
          s.money += tips;
          s.stats.totalRevenue += tips;
          return {
            toast: `Turyści nagrodzili występ Gienia w recepcji: +${formatMoney(tips)}!`,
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
        peekLine: 'Poprawiłem nasz szyld przy drodze!',
        title: 'Nowa reklama przy szlabanie',
        story:
          'Gienio dopisał kolorową kredą na tablicy wjazdowej hasło: TU MIESZKA PRZYSTOJNY ORANGUTAN. Pod bramą zatrzymały się ciekawskie ekipy z namiotami!',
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
            toast: `Reklama Gienia zadziałała: +${formatMoney(cashA)} i nowi goście na łące!`,
            toastType: 'success'
          };
        },
        applyB: (s) => {
          s.money += cashB;
          s.stats.totalRevenue += cashB;
          s.rating = Math.min(5.0, Number((s.rating + 0.14).toFixed(2)));
          return {
            toast: `Sesja zdjęciowa z Gieniem przy szlabanie: +0.14 oceny i +${formatMoney(cashB)}!`,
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
        peekLine: 'Schowałem głośnik w żywopłocie!',
        title: 'Dyskoteka w krzakach',
        story:
          'Z żywopłotu między parcelami nagle popłynęły letnie przeboje, a Gienio wyskoczył w słomkowym kapeluszu i dyryguje patykiem przed kamperami.',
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
            toast: `Potańcówka u DJ Gienia przyniosła +${formatMoney(cashA)}!`,
            toastType: 'success'
          };
        },
        applyB: (s) => {
          s.money += cashB;
          s.stats.totalRevenue += cashB;
          s.rating = Math.min(5.0, Number((s.rating + 0.12).toFixed(2)));
          return {
            toast: `Rodzinne wygłupy z Gieniem: +0.12 oceny i +${formatMoney(cashB)}!`,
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
