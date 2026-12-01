import { BUILDINGS } from './buildings';
import { LOCATIONS } from './locations';
import { SIMULATED_GUEST_GROUPS } from './staffAndMarketing';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  formatMoney,
  getCurrentLocation,
  getFreeZoneCapacity,
  getOwnerAddress,
  getPrestigeRevenueMult
} from '../engine/economy';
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
  costA: number;
  rewardA: number;
  applyA: (s: GameState) => EventOutcome;
  applyB: (s: GameState) => EventOutcome;
}

export type RandomEventId =
  | 'camper_rally'
  | 'guide_inspector'
  | 'local_bakery'
  | 'power_surge'
  | 'kayak_school'
  | 'acoustic_evening';

export const RANDOM_EVENT_IDS: RandomEventId[] = [
  'camper_rally',
  'guide_inspector',
  'local_bakery',
  'power_surge',
  'kayak_school',
  'acoustic_evening'
];

interface CampEventMetrics {
  costMult: number;
  prestigeMult: number;
  extraBuildingLevels: number;
  parcelCount: number;
  parcelPower: number;
  freeMeadowCount: number;
  freeMeadowCap: number;
  gastroPower: number;
  shopLevels: number;
  amenityLevels: number;
  activeGuests: number;
}

function roundTo(amount: number, step = 25): number {
  return Math.max(step, Math.round(amount / step) * step);
}

export function getCampEventMetrics(state: GameState): CampEventMetrics {
  const loc = getCurrentLocation(state);
  const prestigeMult = getPrestigeRevenueMult(state);

  let totalBuildingLevels = 0;
  let parcelCount = 0;
  let parcelPower = 0;
  let freeMeadowCount = 0;
  let freeMeadowCap = 0;
  let gastroPower = 0;
  let shopLevels = 0;
  let amenityLevels = 0;
  let parcelGuests = 0;
  let freeGuests = 0;

  for (const tile of state.grid) {
    const b = tile.building;
    if (!b) continue;
    totalBuildingLevels += b.level;

    if (BUILDINGS[b.type].isParcel) {
      parcelCount += 1;
      parcelPower += (b.type === 'parcel_prem' ? 1.6 : 1.0) * b.level;
      if (getActiveBookingForTile(state, tile.index, state.day)) {
        parcelGuests += 2;
      }
    }

    if (b.type === 'free_meadow') {
      freeGuests += b.campers || 0;
      if (!b.broken) {
        freeMeadowCount += 1;
        freeMeadowCap += getFreeZoneCapacity(b.level);
      }
    }

    if (!b.broken) {
      if (b.type === 'bar') {
        gastroPower += 1.0 * b.level;
      } else if (b.type === 'restaurant') {
        gastroPower += 1.65 * b.level;
        amenityLevels += b.level;
      } else if (b.type === 'shop') {
        gastroPower += 0.65 * b.level;
        shopLevels += b.level;
      } else if (b.type === 'playground' || b.type === 'rental') {
        amenityLevels += b.level;
      } else if (b.type === 'glamping') {
        amenityLevels += b.level;
        parcelPower += 1.2 * b.level;
        freeGuests += (b.campers || 0) * 2;
      }
    }
  }

  // Starter camp has 7 total building levels (Reception, Parking, 2x Parcel, 2x Free, 1x Sanitary)
  const extraBuildingLevels = Math.max(0, totalBuildingLevels - 7);

  return {
    costMult: loc.costMult,
    prestigeMult,
    extraBuildingLevels,
    parcelCount,
    parcelPower: Math.max(1, parcelPower),
    freeMeadowCount,
    freeMeadowCap: Math.max(3, freeMeadowCap),
    gastroPower,
    shopLevels,
    amenityLevels,
    activeGuests: parcelGuests + freeGuests
  };
}

export function resolveRandomEvent(id: RandomEventId, state: GameState): RandomEventDef {
  const m = getCampEventMetrics(state);
  const owner = getOwnerAddress(state);

  switch (id) {
    case 'camper_rally': {
      const crews = Math.max(3, Math.round(2 + m.parcelPower * 0.75));
      const payout = roundTo((420 + m.parcelPower * 105) * m.prestigeMult, 25);
      const dirtPenalty = Math.min(45, 25 + Math.floor(m.parcelPower * 0.7));
      return {
        id,
        title: 'Zlot Klubu Karawaningowego',
        desc: `${owner}, klub karawaningowy (${crews} załóg) pyta Cię o zgodę na jednodniowy postój integracyjny. Wpłacą ${formatMoney(payout)} z góry zależnie od pojemności strefy parceli, ale sanitariaty mocniej się zabrudzą.`,
        optALabel: `Przyjmij zlot (+${formatMoney(payout)}, -${dirtPenalty}% czystości WC)`,
        optBLabel: 'Odmów, zachowaj ciszę na polu',
        costA: 0,
        rewardA: payout,
        applyA: (s) => {
          s.money += payout;
          s.stats.totalRevenue += payout;
          s.grid.forEach((t) => {
            if (t.building?.type === 'sanitary') {
              t.building.cleanliness = Math.max(12, (t.building.cleanliness ?? 90) - dirtPenalty);
            }
          });
          return {
            toast: `Zlot (${crews} załóg) rozliczony, ${owner}: +${formatMoney(payout)} na koncie.`,
            toastType: 'success',
            sound: 'cash'
          };
        },
        applyB: () => ({
          toast: `Decyzją gospodarza (${owner}) na polu panuje dziś błoga cisza.`,
          toastType: 'info',
          sound: 'click'
        })
      };
    }

    case 'guide_inspector': {
      const cost = roundTo((420 + m.extraBuildingLevels * 26) * m.costMult, 25);
      const ratingGain = Number(Math.min(0.2, 0.12 + m.amenityLevels * 0.01).toFixed(2));
      const highRatingGrant =
        state.rating >= 4.75
          ? roundTo((220 + m.extraBuildingLevels * 25) * m.prestigeMult, 25)
          : 0;
      const bonusLabel =
        highRatingGrant > 0
          ? `, premia katalogu +${formatMoney(highRatingGrant)}`
          : '';
      return {
        id,
        title: 'Wizyta Inspektora Katalogu Kempingów',
        desc:
          highRatingGrant > 0
            ? `${owner}, wizytator ogólnopolskiego katalogu chce osobiście porozmawiać z właścicielem. Pokaz infrastruktury kosztuje ${formatMoney(cost)}, utrzyma topową notę (+${ratingGain} oceny) i zapewni premię promocyjną ${formatMoney(highRatingGrant)}.`
            : `${owner}, wizytator przewodnika ocenia Twoje pole. Możesz przygotować pokaz obiektów i poczęstunek za ${formatMoney(cost)}, co podniesie ocenę o ${ratingGain}.`,
        optALabel: `Zorganizuj prezentację (-${formatMoney(cost)}, +${ratingGain} oceny${bonusLabel})`,
        optBLabel: 'Pozwól na standardowy obchód',
        costA: cost,
        rewardA: highRatingGrant,
        applyA: (s) => {
          if (s.money < cost) {
            return {
              toast: `Brak ${formatMoney(cost)} na organizację prezentacji.`,
              toastType: 'warn',
              sound: 'error'
            };
          }
          s.money -= cost;
          s.rating = Math.min(5.0, Number((s.rating + ratingGain).toFixed(2)));
          if (highRatingGrant > 0) {
            s.money += highRatingGrant;
            s.stats.totalRevenue += highRatingGrant;
            return {
              toast: `Brawo, ${owner}! Wyróżnienie w katalogu: ocena +${ratingGain} i premia +${formatMoney(highRatingGrant)}!`,
              toastType: 'success',
              sound: 'cash'
            };
          }
          return {
            toast: `Inspektor pochwalił Twoje zarządzanie, ${owner}: ocena +${ratingGain}!`,
            toastType: 'success',
            sound: 'cash'
          };
        },
        applyB: () => ({
          toast: 'Inspektor zakończył rutynowy obchód bez uwag.',
          toastType: 'info',
          sound: 'click'
        })
      };
    }

    case 'local_bakery': {
      const cost = roundTo((300 + m.extraBuildingLevels * 20) * m.costMult, 25);
      const shopProfit =
        m.shopLevels > 0
          ? roundTo(
              (160 + m.shopLevels * 135 + m.activeGuests * 12) * m.prestigeMult,
              25
            )
          : 0;
      const addedPerMeadow = m.freeMeadowCap >= 12 ? 2 : 1;
      const shopNote =
        shopProfit > 0 ? `, +${formatMoney(shopProfit)} w sklepie` : ', ruch na łące';
      return {
        id,
        title: 'Dostawa z Lokalnej Piekarni',
        desc:
          shopProfit > 0
            ? `Rzemieślnicza piekarnia proponuje kiermasz wypieków za ${formatMoney(cost)}. Przyciągnie nowych biwakowiczów na łąkę, podniesie ocenę, a Twój Sklep zarobi na odsprzedaży ${formatMoney(shopProfit)}.`
            : `Rzemieślnicza piekarnia z okolicy proponuje poranny kiermasz kołaczy i chleba przy wjeździe. Udział kosztuje ${formatMoney(cost)}, przyciąga biwakowiczów i podnosi ocenę.`,
        optALabel: `Zamów dostawę (-${formatMoney(cost)}, +0.08 oceny${shopNote})`,
        optBLabel: 'Zostań przy własnym zaopatrzeniu',
        costA: cost,
        rewardA: shopProfit,
        applyA: (s) => {
          if (s.money < cost) {
            return {
              toast: `Za mało gotówki (${formatMoney(cost)}) na zamówienie z piekarni.`,
              toastType: 'warn',
              sound: 'error'
            };
          }
          s.money -= cost;
          s.rating = Math.min(5.0, Number((s.rating + 0.08).toFixed(2)));
          s.grid.forEach((t) => {
            if (t.building?.type === 'free_meadow' && !t.building.broken) {
              const cap = getFreeZoneCapacity(t.building.level);
              t.building.campers = Math.min(cap, (t.building.campers ?? 0) + addedPerMeadow);
            }
          });
          if (shopProfit > 0) {
            s.money += shopProfit;
            s.todayFinance.shop += shopProfit;
            s.stats.totalRevenue += shopProfit;
            return {
              toast: `Świeże wypieki przyciągnęły gości, a sklep zarobił +${formatMoney(shopProfit)}!`,
              toastType: 'success',
              sound: 'cash'
            };
          }
          return {
            toast: 'Poranne wypieki przyciągnęły nowych biwakowiczów!',
            toastType: 'success',
            sound: 'cash'
          };
        },
        applyB: () => ({
          toast: 'Zrezygnowano z dodatkowej dostawy pieczywa.',
          toastType: 'info',
          sound: 'click'
        })
      };
    }

    case 'power_surge': {
      const fuseCost = roundTo((420 + m.parcelPower * 85) * m.costMult, 25);
      const maxTrips = m.parcelCount >= 6 ? 2 : 1;
      return {
        id,
        title: 'Przeciążenie Skrzynek Prądowych',
        desc: `Wieczorne dogrzewanie kamperów obciążyło rozdzielnię dla ${m.parcelCount} parceli. Wymiana głównego modułu kosztuje ${formatMoney(fuseCost)}; inaczej ryzykujesz wybicie zasilania (${maxTrips > 1 ? 'nawet na 2 parcelach' : 'na losowej parceli'}).`,
        optALabel: `Wymień moduł od ręki (-${formatMoney(fuseCost)})`,
        optBLabel: 'Zaryzykuj pracę na starym bezpieczniku',
        costA: fuseCost,
        rewardA: 0,
        applyA: (s) => {
          if (s.money < fuseCost) {
            return {
              toast: `Brak ${formatMoney(fuseCost)}, bezpiecznik nie został wymieniony!`,
              toastType: 'warn',
              sound: 'error'
            };
          }
          s.money -= fuseCost;
          return {
            toast: 'Rozdzielnia zabezpieczona, prąd na parcelach działa stabilnie.',
            toastType: 'success',
            sound: 'build'
          };
        },
        applyB: (s) => {
          const parcels = s.grid.filter(
            (t) =>
              t.building &&
              (t.building.type === 'parcel_std' || t.building.type === 'parcel_prem') &&
              !t.building.broken
          );
          if (parcels.length > 0 && Math.random() < 0.75) {
            const shuffled = [...parcels].sort(() => Math.random() - 0.5);
            const brokenNow = shuffled.slice(0, Math.min(maxTrips, shuffled.length));
            brokenNow.forEach((target) => {
              if (target.building) target.building.broken = true;
            });
            return {
              toast:
                brokenNow.length > 1
                  ? `Przeciążenie wybiło korki na ${brokenNow.length} parcelach! Wymagana naprawa.`
                  : 'Wybiło korki na jednej z parceli! Wymagana naprawa.',
              toastType: 'warn',
              sound: 'error'
            };
          }
          return {
            toast: 'Tym razem instalacja wytrzymała obciążenie.',
            toastType: 'info',
            sound: 'click'
          };
        }
      };
    }

    case 'kayak_school': {
      const tents = Math.max(3, Math.round(m.freeMeadowCap * 0.6));
      const payout = roundTo((220 + m.freeMeadowCap * 38) * m.prestigeMult, 25);
      const campersPerTile = m.freeMeadowCap >= 10 ? 2 : 1;
      return {
        id,
        title: 'Grupa Wodna Szuka Bazy Noclegowej',
        desc: `Instruktorzy sportów wodnych szukają przystani dla ${tents} namiotów na dzisiejsze popołudnie. Płacą ryczałtem ${formatMoney(payout)} zależnie od pojemności Twojej Free Zony.`,
        optALabel: `Udostępnij łąkę (+${formatMoney(payout)})`,
        optBLabel: 'Odmów rezerwacji grupowej',
        costA: 0,
        rewardA: payout,
        applyA: (s) => {
          const freeTiles = s.grid.filter(
            (t) => t.building?.type === 'free_meadow' && !t.building.broken
          );
          if (freeTiles.length === 0) {
            return {
              toast: 'Brak otwartego pola Free Zony na przyjęcie grupy.',
              toastType: 'warn',
              sound: 'error'
            };
          }
          s.money += payout;
          s.stats.totalRevenue += payout;
          freeTiles.forEach((t) => {
            if (t.building) {
              const cap = getFreeZoneCapacity(t.building.level);
              t.building.campers = Math.min(cap, (t.building.campers ?? 0) + campersPerTile);
            }
          });
          return {
            toast: `Grupa wodna (${tents} namiotów) rozbiła obóz: +${formatMoney(payout)}!`,
            toastType: 'success',
            sound: 'cash'
          };
        },
        applyB: () => ({
          toast: 'Grupa popłynęła do sąsiedniej przystani.',
          toastType: 'info',
          sound: 'click'
        })
      };
    }

    case 'acoustic_evening': {
      const cost = roundTo(
        (280 + m.extraBuildingLevels * 24 + Math.max(0, m.activeGuests - 5) * 14) * m.costMult,
        25
      );
      const staffBonus = state.staff.gastro ? 1.2 : 1.0;
      const gastroProfit =
        m.gastroPower > 0
          ? Math.max(
              cost + roundTo(125 * m.prestigeMult, 25),
              roundTo(
                (240 + m.gastroPower * 155 + m.activeGuests * 18) *
                  staffBonus *
                  m.prestigeMult,
                25
              )
            )
          : 0;

      const desc =
        gastroProfit > 0
          ? `${owner}, zespół podróżujący kamperem proponuje wieczorny koncert przy ognisku dla ${Math.max(4, m.activeGuests)} gości. Drewno i honorarium to ${formatMoney(cost)}, a Twoja strefa gastro wygeneruje ${formatMoney(gastroProfit)} utargu.`
          : `${owner}, muzyk podróżujący kamperem proponuje występ przy ognisku za ${formatMoney(cost)}. Podniesie ocenę pola o 0.1 (zbuduj Bar, Restaurację lub Sklep, aby zarabiać na wieczornych imprezach!).`;

      const optALabel =
        gastroProfit > 0
          ? `Zorganizuj ognisko (-${formatMoney(cost)}, +0.1 oceny, +${formatMoney(gastroProfit)} z gastro)`
          : `Zorganizuj ognisko (-${formatMoney(cost)}, +0.1 oceny; brak gastro)`;

      return {
        id,
        title: 'Wieczór z Gitarą przy Ognisku',
        desc,
        optALabel,
        optBLabel: 'Odwołaj występ ze względu na ciszę nocną',
        costA: cost,
        rewardA: gastroProfit,
        applyA: (s) => {
          if (s.money < cost) {
            return {
              toast: `Za mało środków (${formatMoney(cost)}) na organizację wieczoru.`,
              toastType: 'warn',
              sound: 'error'
            };
          }
          s.money -= cost;
          s.rating = Math.min(5.0, Number((s.rating + 0.1).toFixed(2)));
          if (gastroProfit > 0) {
            s.money += gastroProfit;
            s.todayFinance.bar += gastroProfit;
            s.stats.totalRevenue += gastroProfit;
            const net = gastroProfit - cost;
            return {
              toast: `Świetna decyzja, ${owner}! Ognisko dało +${formatMoney(gastroProfit)} z gastro (na czysto +${formatMoney(net)}).`,
              toastType: 'success',
              sound: 'cash'
            };
          }
          return {
            toast: `Goście dziękują Ci za klimat ogniska, ${owner} (+0.1 oceny)!`,
            toastType: 'info',
            sound: 'click'
          };
        },
        applyB: () => ({
          toast: 'Cisza nocna od 22:00 zachowana bez zmian.',
          toastType: 'info',
          sound: 'click'
        })
      };
    }
  }
}

export function pickScaledRandomEvent(
  state: GameState,
  rng: () => number = Math.random
): RandomEventDef {
  const id = RANDOM_EVENT_IDS[Math.floor(rng() * RANDOM_EVENT_IDS.length)];
  return resolveRandomEvent(id, state);
}

export function createSimulatedReview(
  state: GameState,
  avgClean: number,
  brokenCount: number,
  hasGastro: boolean,
  avgPriceRatio: number,
  maxPriceRatio: number,
  sanitaryOvercrowded = false
): ReviewItem {
  const loc = LOCATIONS[Math.min(LOCATIONS.length - 1, Math.max(0, state.worldLevel - 1))];
  const owner = getOwnerAddress(state, 'Gospodarz');
  let text = '';
  let stars = 5;

  if (maxPriceRatio > 1.42 || avgPriceRatio > 1.22) {
    text = `${owner} prowadzi ładne pole w „${loc.name}”, ale obecne stawki są mocno zawyżone względem standardu.`;
    stars = 2;
  } else if (brokenCount > 0) {
    text = `Na naszej parceli wybiło zasilanie. Szkoda, bo okolica piękna, liczymy że ${owner} szybko wyśle serwis.`;
    stars = 2;
  } else if (avgClean < 45) {
    text = `Sanitariaty wymagają pilnego sprzątania! ${owner}, przydałby się dodatkowy personel sprzątający.`;
    stars = 2;
  } else if (sanitaryOvercrowded) {
    text = `Rano tworzą się kolejki pod prysznicami! ${owner}, przy tylu gościach przyda się rozbudowa łazienek albo drugi pawilon sanitarny.`;
    stars = 3;
  } else if (!hasGastro && state.day > 4) {
    text = `Sympatyczne przyjęcie u gospodarza (${owner}), ale wieczorem brakuje choćby małego baru lub bistro.`;
    stars = 3;
  } else if (avgPriceRatio < 0.85 && avgClean > 75) {
    text = `Świetny stosunek jakości do ceny! Widać, że ${owner} dba o gości, czyste łazienki i bardzo sprawny meldunek.`;
    stars = 5;
  } else if (avgClean > 82 && hasGastro) {
    text = `Wzorowy kemping w regionie ${loc.name}! Wielkie brawa dla właściciela (${owner}) za lśniące sanitariaty i pyszne jedzenie.`;
    stars = 5;
  } else {
    text = `Udany postój, ${owner} dobrze zorganizował parcele i dba o spokojną atmosferę w nocy.`;
    stars = 4;
  }

  const group = SIMULATED_GUEST_GROUPS[(state.day * 7 + state.reviews.length) % SIMULATED_GUEST_GROUPS.length];
  return {
    author: `Opinia symulacji (${group})`,
    text,
    stars,
    day: state.day
  };
}
