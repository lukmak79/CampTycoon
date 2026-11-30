import { BUILDINGS } from '../config/buildings';
import {
  EMERGENCY_DAILY_INTEREST_RATE,
  EMERGENCY_LOAN_AMOUNT,
  EMERGENCY_LOAN_MAX,
  FAIR_PRICES
} from '../config/constants';
import {
  createSimulatedReview,
  pickScaledRandomEvent,
  type RandomEventDef
} from '../config/eventsAndReviews';
import { MISSIONS } from '../config/missions';
import { getSeasonStatusForDay } from '../config/seasons';
import { WEATHERS } from '../config/staffAndMarketing';
import { evaluateNewTrophies } from '../config/trophies';
import { generateBookingRequest, getActiveBookingForTile } from './bookings';
import {
  calculateBookingFinancials,
  countParkedCars,
  formatMoney,
  getBuildingUpkeep,
  getCurrentLocation,
  getFreeZoneCapacity,
  getGlampingCapacity,
  getOwnerAddress,
  getParkingDailyRatePerCar,
  getParkingTile,
  getPrestigeRevenueMult,
  getPriceDemandFactor,
  getReceptionLevel,
  getStaffDailyCost
} from './economy';
import { createEmptyFinanceDay, PARKING_TILE_INDEX } from './state';
import type { GameState, PriceKey, StaffId, VehicleType } from './types';

export interface FloatingBubble {
  tileIndex: number;
  text: string;
  tone: 'emerald' | 'lime' | 'amber' | 'orange' | 'yellow' | 'rose';
}

export interface ToastNotice {
  message: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

export interface TrafficEvent {
  direction: 'in' | 'out';
  vehicle: 'car' | 'camper' | 'caravan_rig';
  targetTileIndex: number;
}

export interface SimulationStepResult {
  floating: FloatingBubble[];
  toasts: ToastNotice[];
  traffic: TrafficEvent[];
  mapChanged: boolean;
  bookingsChanged: boolean;
  missionCompletedCount: number;
  triggeredEvent: RandomEventDef | null;
}

export function vehicleTypeToTrafficKind(v: VehicleType): TrafficEvent['vehicle'] {
  if (v === 'camper') return 'camper';
  if (v === 'caravan') return 'caravan_rig';
  return 'car';
}

export function countActiveGuests(state: GameState): number {
  const parcelGuests =
    state.grid.filter(
      (t) =>
        t.building &&
        BUILDINGS[t.building.type].isParcel &&
        Boolean(getActiveBookingForTile(state, t.index, state.day))
    ).length * 2;

  const freeGuests = state.grid
    .filter((t) => t.building?.type === 'free_meadow')
    .reduce((sum, t) => sum + (t.building?.campers || 0), 0);

  const glampingGuests =
    state.grid
      .filter((t) => t.building?.type === 'glamping')
      .reduce((sum, t) => sum + (t.building?.campers || 0), 0) * 2;

  return parcelGuests + freeGuests + glampingGuests;
}

export function checkMissions(state: GameState): ToastNotice[] {
  const toasts: ToastNotice[] = [];
  const owner = getOwnerAddress(state);
  let completedAny = false;

  while (state.missionIndex < MISSIONS.length) {
    const m = MISSIONS[state.missionIndex];
    if (m.check(state)) {
      state.money += m.reward;
      state.missionIndex += 1;
      completedAny = true;
      toasts.push({
        message: `Brawo, ${owner}! Wyzwanie ${state.missionIndex}/${MISSIONS.length} ukończone (+${formatMoney(m.reward)})`,
        type: 'success'
      });
    } else {
      break;
    }
  }

  if (completedAny && state.missionIndex >= MISSIONS.length) {
    toasts.push({
      message: `Wielkie gratulacje, ${owner}! Ukończyłeś wszystkie 30 wyzwań Camping Tycoon!`,
      type: 'success'
    });
  }

  const trophyUnlocks = evaluateNewTrophies(state);
  trophyUnlocks.forEach((tr) => {
    toasts.push({
      message: `Zdobyto puchar kempingu, ${owner}: „${tr.title}”!`,
      type: 'success'
    });
  });

  return toasts;
}

export function runSimulationPulse(
  state: GameState,
  rng: () => number = Math.random
): SimulationStepResult {
  const floating: FloatingBubble[] = [];
  const toasts: ToastNotice[] = [];
  const traffic: TrafficEvent[] = [];
  let mapChanged = false;
  let bookingsChanged = false;

  const weather = WEATHERS[state.weatherIndex] || WEATHERS[0];
  const season = getSeasonStatusForDay(state.day);
  const festivalDemandMult = season.active ? season.active.demandMult : 1.0;
  const festivalGastroMult = season.active ? season.active.gastroMult : 1.0;
  const festivalRentalMult = season.active ? season.active.rentalMult : 1.0;

  const biomeId = getCurrentLocation(state).biome.id;
  const isSunnyBeach =
    biomeId === 'baltic' && (weather.id === 'sun' || weather.id === 'heat');
  const marketingId = state.marketing ? state.marketing.id : null;
  const recLvl = getReceptionLevel(state);
  const parkingTile = getParkingTile(state);
  const parkingIndex = parkingTile ? parkingTile.index : PARKING_TILE_INDEX;
  const parkingLvl = parkingTile?.building && !parkingTile.building.broken ? parkingTile.building.level : 0;

  // 1. Booking inquiries
  let bookingChance =
    0.24 * (1 + (recLvl - 1) * 0.15) * (isSunnyBeach ? 1.25 : 1) * festivalDemandMult;
  if (state.staff.receptionist) bookingChance *= 1.25;
  if (marketingId === 'social') bookingChance *= 1.35;
  if (marketingId === 'camper_portal') bookingChance *= 1.55;

  state.grid.forEach((t) => {
    if (t.building && !t.building.broken) {
      if (t.building.type === 'playground') {
        if (t.building.level === 2) bookingChance *= 1.08;
        else if (t.building.level >= 3) bookingChance *= 1.16;
      } else if (t.building.type === 'rental' && t.building.level >= 3) {
        bookingChance *= 1.1;
      }
    }
  });

  if (rng() < bookingChance) {
    const bkRes = generateBookingRequest(state, rng);
    if (bkRes.created) {
      bookingsChanged = true;
      if (bkRes.autoAccepted && bkRes.tileIndex !== undefined) {
        mapChanged = true;
        floating.push({
          tileIndex: bkRes.tileIndex,
          text: `+${formatMoney(bkRes.deposit)}`,
          tone: 'emerald'
        });
        const activeToday = getActiveBookingForTile(state, bkRes.tileIndex, state.day);
        if (activeToday && activeToday.startDay === state.day) {
          traffic.push({
            direction: 'in',
            vehicle: vehicleTypeToTrafficKind(activeToday.vehicleType),
            targetTileIndex: bkRes.tileIndex
          });
        }
      }
    }
  }

  // 2. Free zone rotation
  const recFreeBonus = recLvl >= 3 ? 1.1 : 1.0;
  const parkingFreeBonus = parkingLvl >= 3 ? 1.2 : parkingLvl === 2 ? 1.1 : 1.0;
  const prestigeMult = getPrestigeRevenueMult(state);
  const freePriceDemand = getPriceDemandFactor(
    state,
    state.prices.free_meadow,
    FAIR_PRICES.free_meadow
  );

  state.grid.forEach((tile) => {
    if (tile.building?.type !== 'free_meadow' || tile.building.broken) return;
    const lvl = tile.building.level;
    const maxCap = getFreeZoneCapacity(lvl);
    const lvlAttract = 1 + (lvl - 1) * 0.15;
    const lvlPriceMult = 1 + (lvl - 1) * 0.15;
    const attract =
      0.22 *
      weather.freeMult *
      freePriceDemand *
      lvlAttract *
      recFreeBonus *
      parkingFreeBonus *
      festivalDemandMult *
      (biomeId === 'lake' ? 1.25 : 1) *
      (marketingId === 'social' ? 1.35 : 1);

    const currentCampers = tile.building.campers || 0;
    if (currentCampers < maxCap && rng() < attract) {
      tile.building.campers = currentCampers + 1;
      const entryFee = Math.round(state.prices.free_meadow * lvlPriceMult * prestigeMult);
      state.money += entryFee;
      state.todayFinance.free += entryFee;
      state.stats.totalRevenue += entryFee;
      floating.push({
        tileIndex: tile.index,
        text: `+${formatMoney(entryFee)}`,
        tone: 'lime'
      });
      traffic.push({
        direction: 'in',
        vehicle: 'car',
        targetTileIndex: parkingIndex
      });
      mapChanged = true;
    } else if (
      currentCampers > 0 &&
      (weather.id === 'storm' || (weather.id === 'rain' && biomeId !== 'mountains')) &&
      rng() < (biomeId === 'river' && weather.id === 'rain' ? 0.15 : 0.25)
    ) {
      tile.building.campers = currentCampers - 1;
      traffic.push({
        direction: 'out',
        vehicle: 'car',
        targetTileIndex: parkingIndex
      });
      mapChanged = true;
    }
  });

  // 2A-bis. All-weather Glamping & Cabins rotation (never flees in rain or storm!)
  const glampingDemand = getPriceDemandFactor(
    state,
    state.prices.glamping,
    FAIR_PRICES.glamping
  );
  const badWeatherShelterBoost =
    weather.id === 'rain' || weather.id === 'storm' ? 1.4 : 1.0;

  state.grid.forEach((tile) => {
    if (tile.building?.type !== 'glamping' || tile.building.broken) return;
    const lvl = tile.building.level;
    const maxCap = getGlampingCapacity(lvl);
    const lvlRateMult = 1 + (lvl - 1) * 0.25;
    const alpsBonus = biomeId === 'alps' ? 1.2 : 1.0;
    const curOccupied = tile.building.campers || 0;
    const checkInChance =
      0.24 *
      glampingDemand *
      badWeatherShelterBoost *
      festivalDemandMult *
      (1 + (lvl - 1) * 0.12);

    if (curOccupied < maxCap && rng() < checkInChance) {
      tile.building.campers = curOccupied + 1;
      const stayFee = Math.round(
        state.prices.glamping * lvlRateMult * alpsBonus * prestigeMult
      );
      state.money += stayFee;
      state.todayFinance.glamping += stayFee;
      state.stats.totalRevenue += stayFee;
      floating.push({
        tileIndex: tile.index,
        text: `+${formatMoney(stayFee)}`,
        tone: 'emerald'
      });
      traffic.push({
        direction: 'in',
        vehicle: 'car',
        targetTileIndex: parkingIndex
      });
      mapChanged = true;
    }
  });

  // 2B. Parking meter pulse revenue
  if (parkingTile?.building && !parkingTile.building.broken) {
    const { parked } = countParkedCars(state);
    if (parked > 0 && rng() < 0.34) {
      const rate = getParkingDailyRatePerCar(parkingTile.building.level);
      const balticMult = biomeId === 'baltic' ? 1.35 : 1;
      const fee = Math.max(8, Math.round(parked * rate * 0.25 * balticMult * prestigeMult));
      state.money += fee;
      state.todayFinance.parking += fee;
      state.stats.totalRevenue += fee;
      floating.push({
        tileIndex: parkingTile.index,
        text: `+${formatMoney(fee)}`,
        tone: 'yellow'
      });
    }
  }

  // 3. Gastronomy & shop revenue
  const totalGuests = countActiveGuests(state);
  if (totalGuests > 0) {
    const gastroEff = state.staff.gastro ? 1.0 : 0.65;
    const gastroFestMult = (marketingId === 'gastro_fest' ? 1.45 : 1.0) * festivalGastroMult;

    const rentalCount = Math.max(
      1,
      state.grid.filter((t) => t.building?.type === 'rental' && !t.building.broken).length
    );
    const rentalDemand = getPriceDemandFactor(state, state.prices.rental, FAIR_PRICES.rental);

    const barCount = Math.max(
      1,
      state.grid.filter((t) => t.building?.type === 'bar' && !t.building.broken).length
    );
    const restCount = Math.max(
      1,
      state.grid.filter((t) => t.building?.type === 'restaurant' && !t.building.broken).length
    );
    const shopCount = Math.max(
      1,
      state.grid.filter((t) => t.building?.type === 'shop' && !t.building.broken).length
    );

    const barDemand = getPriceDemandFactor(state, state.prices.bar, FAIR_PRICES.bar);
    const restDemand = getPriceDemandFactor(state, state.prices.restaurant, FAIR_PRICES.restaurant);
    const shopDemand = getPriceDemandFactor(state, state.prices.shop, FAIR_PRICES.shop);

    state.grid.forEach((tile) => {
      if (!tile.building || tile.building.broken) return;
      const type = tile.building.type;
      const lvlMult = 1 + (tile.building.level - 1) * 0.3;

      if (type === 'bar' && rng() < 0.38 * Math.min(1.2, barDemand)) {
        const split = 1 / Math.sqrt(barCount);
        const regionalBarMult =
          (biomeId === 'lake' ? 1.2 : 1) * (isSunnyBeach ? 1.25 : 1);
        const earn = Math.round(
          state.prices.bar *
            Math.min(totalGuests, 14) *
            0.28 *
            weather.gastroMult *
            gastroEff *
            gastroFestMult *
            lvlMult *
            split *
            regionalBarMult *
            prestigeMult
        );
        if (earn > 0) {
          state.money += earn;
          state.todayFinance.bar += earn;
          state.stats.totalRevenue += earn;
          floating.push({ tileIndex: tile.index, text: `+${formatMoney(earn)}`, tone: 'amber' });
        }
      } else if (type === 'restaurant' && rng() < 0.34 * Math.min(1.2, restDemand)) {
        const split = 1 / Math.sqrt(restCount);
        const regionalRestMult =
          (biomeId === 'alps' ? 1.2 : 1) * (isSunnyBeach ? 1.25 : 1);
        const earn = Math.round(
          state.prices.restaurant *
            Math.min(totalGuests, 12) *
            0.3 *
            gastroEff *
            gastroFestMult *
            lvlMult *
            split *
            regionalRestMult *
            prestigeMult
        );
        if (earn > 0) {
          state.money += earn;
          state.todayFinance.restaurant += earn;
          state.stats.totalRevenue += earn;
          floating.push({ tileIndex: tile.index, text: `+${formatMoney(earn)}`, tone: 'orange' });
        }
      } else if (
        type === 'rental' &&
        rng() < 0.36 * Math.min(1.25, rentalDemand)
      ) {
        const split = 1 / Math.sqrt(rentalCount);
        const rentalLvlMult = tile.building.level >= 3 ? 1.7 : tile.building.level === 2 ? 1.35 : 1.0;
        const weatherRentalMult =
          weather.id === 'storm' ? 0.45 : weather.id === 'rain' ? 0.75 : 1.15;
        const regionalRentalMult = biomeId === 'lake' ? 1.2 : 1.0;
        const earn = Math.round(
          state.prices.rental *
            Math.min(totalGuests, 14) *
            0.26 *
            weatherRentalMult *
            rentalLvlMult *
            festivalRentalMult *
            regionalRentalMult *
            split *
            prestigeMult
        );
        if (earn > 0) {
          state.money += earn;
          state.todayFinance.rental += earn;
          state.stats.totalRevenue += earn;
          floating.push({ tileIndex: tile.index, text: `+${formatMoney(earn)}`, tone: 'lime' });
        }
      } else if (
        type === 'shop' &&
        rng() < (tile.building.level >= 3 ? 0.38 : 0.3) * Math.min(1.2, shopDemand)
      ) {
        const split = 1 / Math.sqrt(shopCount);
        const earn = Math.round(
          state.prices.shop * Math.min(totalGuests, 14) * 0.24 * lvlMult * split * prestigeMult
        );
        if (earn > 0) {
          state.money += earn;
          state.todayFinance.shop += earn;
          state.stats.totalRevenue += earn;
          floating.push({ tileIndex: tile.index, text: `+${formatMoney(earn)}`, tone: 'yellow' });
        }
      }
    });
  }

  // 4. Sanitary wear & cleaner staff
  state.grid.forEach((t) => {
    if (t.building?.type !== 'sanitary') return;
    const prev = Math.round(t.building.cleanliness ?? 100);
    if (state.staff.cleaner) {
      t.building.cleanliness = Math.min(100, (t.building.cleanliness ?? 100) + 6);
    } else if (totalGuests > 0) {
      const wearMult = t.building.level >= 3 ? 0.45 : t.building.level === 2 ? 0.7 : 1.0;
      t.building.cleanliness = Math.max(
        5,
        (t.building.cleanliness ?? 100) - (1.2 + totalGuests * 0.35) * wearMult
      );
    }
    if (Math.round(t.building.cleanliness ?? 100) !== prev) {
      mapChanged = true;
    }
  });

  // 5. Breakdowns & handyman staff
  if (state.staff.handyman) {
    state.grid.forEach((t) => {
      if (t.building?.broken) {
        t.building.broken = false;
        mapChanged = true;
        toasts.push({ message: 'Konserwator usunął usterkę na polu.', type: 'info' });
      }
    });
  } else if (rng() < 0.03) {
    const candidates = state.grid.filter(
      (t) => t.building && t.building.type !== 'reception' && !t.building.broken
    );
    if (candidates.length > 0) {
      const target = candidates[Math.floor(rng() * candidates.length)];
      if (target.building) {
        target.building.broken = true;
        mapChanged = true;
        toasts.push({
          message: `Usterka w obiekcie: ${BUILDINGS[target.building.type].name}!`,
          type: 'warn'
        });
      }
    }
  }

  const missionToasts = checkMissions(state);
  toasts.push(...missionToasts);

  return {
    floating,
    toasts,
    traffic,
    mapChanged,
    bookingsChanged,
    missionCompletedCount: missionToasts.length,
    triggeredEvent: null
  };
}

export function runEndOfDay(
  state: GameState,
  rng: () => number = Math.random
): SimulationStepResult {
  const toasts: ToastNotice[] = [];
  const traffic: TrafficEvent[] = [];
  const loc = getCurrentLocation(state);
  const prestigeMult = getPrestigeRevenueMult(state);
  const parkingTile = getParkingTile(state);
  const parkingIndex = parkingTile ? parkingTile.index : PARKING_TILE_INDEX;

  // 1. Nightly booking remainders + glamping renewals + daily parking fee settlement
  state.bookings.forEach((bk) => {
    if (state.day >= bk.startDay && state.day < bk.startDay + bk.nights) {
      const fin = calculateBookingFinancials(state, bk.pricePerNight, bk.nights, bk.depositRate);
      state.money += fin.nightlyRemainder;
      state.todayFinance.parcel += fin.nightlyRemainder;
      state.stats.totalRevenue += fin.nightlyRemainder;
    }
  });

  // Glamping morning turnover & renewal fee for staying cabin crews
  state.grid.forEach((t) => {
    if (t.building?.type === 'glamping' && !t.building.broken && (t.building.campers || 0) > 0) {
      const count = t.building.campers || 0;
      let leaving = 0;
      for (let i = 0; i < count; i++) {
        if (rng() < 0.35) leaving++;
      }
      const staying = Math.max(0, count - leaving);
      t.building.campers = staying;
      if (staying > 0) {
        const lvlMult = 1 + (t.building.level - 1) * 0.25;
        const alpsMult = loc.biome.id === 'alps' ? 1.2 : 1.0;
        const renewFee = Math.round(
          staying * state.prices.glamping * 0.65 * lvlMult * alpsMult * prestigeMult
        );
        state.money += renewFee;
        state.todayFinance.glamping += renewFee;
        state.stats.totalRevenue += renewFee;
      }
    }
  });

  if (parkingTile?.building && !parkingTile.building.broken) {
    const { parked } = countParkedCars(state);
    if (parked > 0) {
      const rate = getParkingDailyRatePerCar(parkingTile.building.level);
      const balticMult = loc.biome.id === 'baltic' ? 1.35 : 1;
      const dailyParkingEarn = Math.round(parked * rate * 0.65 * balticMult * prestigeMult);
      state.money += dailyParkingEarn;
      state.todayFinance.parking += dailyParkingEarn;
      state.stats.totalRevenue += dailyParkingEarn;
    }
  }

  // 2. Morning turnover on Free Zone
  let freeLeavingTotal = 0;
  state.grid.forEach((t) => {
    if (t.building?.type === 'free_meadow' && (t.building.campers || 0) > 0) {
      let leaving = 0;
      const count = t.building.campers || 0;
      for (let i = 0; i < count; i++) {
        if (rng() < 0.45) leaving++;
      }
      freeLeavingTotal += leaving;
      t.building.campers = Math.max(0, count - leaving);
    }
  });

  // 3. Daily expenses
  let upkeepTotal = 0;
  let buildingCount = 0;
  state.grid.forEach((t) => {
    if (t.building) {
      buildingCount++;
      upkeepTotal += getBuildingUpkeep(state, t.building.type, t.building.level);
    }
  });

  let staffTotal = 0;
  (Object.keys(state.staff) as StaffId[]).forEach((id) => {
    if (state.staff[id]) {
      staffTotal += getStaffDailyCost(state, id);
    }
  });

  const activeGuests = countActiveGuests(state);
  const utilitiesTotal = Math.round((buildingCount * 8 + activeGuests * 6) * loc.upkeepMult);
  const grossToday =
    state.todayFinance.parcel +
    state.todayFinance.glamping +
    state.todayFinance.free +
    state.todayFinance.parking +
    state.todayFinance.rental +
    state.todayFinance.bar +
    state.todayFinance.restaurant +
    state.todayFinance.shop;
  state.stats.maxSingleDayRevenue = Math.max(state.stats.maxSingleDayRevenue || 0, grossToday);
  const taxTotal = Math.round(grossToday * loc.taxRate);
  const loanInterest =
    state.emergencyDebt > 0 ? Math.round(state.emergencyDebt * EMERGENCY_DAILY_INTEREST_RATE) : 0;

  state.todayFinance.upkeep = upkeepTotal;
  state.todayFinance.staff = staffTotal;
  state.todayFinance.utilities = utilitiesTotal;
  state.todayFinance.tax = taxTotal;
  state.todayFinance.loanInterest = loanInterest;

  const totalOut = upkeepTotal + staffTotal + utilitiesTotal + taxTotal + loanInterest;
  state.money -= totalOut;

  // Automatic emergency credit line if cash drops below 0 so player is never soft-locked
  if (state.money < 0 && state.emergencyDebt < EMERGENCY_LOAN_MAX) {
    const needed = Math.min(
      EMERGENCY_LOAN_MAX - state.emergencyDebt,
      Math.max(1000, Math.ceil(Math.abs(state.money) / 500) * 500 + 500)
    );
    state.money += needed;
    state.emergencyDebt += needed;
    toasts.push({
      message: `Uruchomiono linię kredytową (+${formatMoney(needed)}), aby pokryć koszty dnia. Spłać ją w zakładce Biuro.`,
      type: 'warn'
    });
  }

  // 4. Rating & simulated guest opinion
  updateRatingAndReviews(state);

  // 5. Roll day forward & schedule morning check-out / check-in traffic
  const finishedDay = state.day;
  state.lastDayFinance = { ...state.todayFinance, day: finishedDay };
  state.todayFinance = createEmptyFinanceDay();
  state.day += 1;

  state.bookings.forEach((bk) => {
    if (bk.startDay + bk.nights === state.day) {
      traffic.push({
        direction: 'out',
        vehicle: vehicleTypeToTrafficKind(bk.vehicleType),
        targetTileIndex: bk.tileIndex
      });
    } else if (bk.startDay === state.day) {
      traffic.push({
        direction: 'in',
        vehicle: vehicleTypeToTrafficKind(bk.vehicleType),
        targetTileIndex: bk.tileIndex
      });
    }
  });

  for (let i = 0; i < Math.min(2, freeLeavingTotal); i++) {
    traffic.push({
      direction: 'out',
      vehicle: 'car',
      targetTileIndex: parkingIndex
    });
  }

  state.bookings = state.bookings.filter((bk) => bk.startDay + bk.nights > state.day);
  state.pendingBookings = state.pendingBookings.filter((req) => req.startDay >= state.day);

  // 6. Weather roll
  const r = rng();
  const badShift = Math.min(0.22, (loc.weatherHarshness - 1) * 0.25);
  if (r < 0.38 - badShift * 0.6) state.weatherIndex = 0;
  else if (r < 0.58 - badShift * 0.8) state.weatherIndex = 1;
  else if (r < 0.78 - badShift) state.weatherIndex = 2;
  else if (r < 0.92 - badShift * 0.4) state.weatherIndex = 3;
  else state.weatherIndex = 4;

  if (state.marketing) {
    state.marketing.daysLeft -= 1;
    if (state.marketing.daysLeft <= 0) {
      toasts.push({ message: `Zakończono kampanię: ${state.marketing.name}`, type: 'info' });
      state.marketing = null;
    }
  }

  const owner = getOwnerAddress(state);
  const net = grossToday - totalOut;
  toasts.push({
    message: `${net >= 0 ? `Dobra robota, ${owner}!` : `Uwaga, ${owner}:`} Podsumowanie dnia ${finishedDay}: ${net >= 0 ? '+' : ''}${formatMoney(net)}`,
    type: net >= 0 ? 'success' : 'warn'
  });

  const newDaySeason = getSeasonStatusForDay(state.day);
  const prevDaySeason = getSeasonStatusForDay(finishedDay);
  if (newDaySeason.active && prevDaySeason.active?.id !== newDaySeason.active.id) {
    toasts.push({
      message: `${owner}, zaczyna się ${newDaySeason.active.name}! ${newDaySeason.active.desc}`,
      type: 'info'
    });
  }

  const missionToasts = checkMissions(state);
  toasts.push(...missionToasts);

  let triggeredEvent: RandomEventDef | null = null;
  if (state.day % 3 === 0) {
    triggeredEvent = pickScaledRandomEvent(state, rng);
  }

  return {
    floating: [],
    toasts,
    traffic,
    mapChanged: true,
    bookingsChanged: true,
    missionCompletedCount: missionToasts.length,
    triggeredEvent
  };
}

function updateRatingAndReviews(state: GameState): void {
  let delta = 0;
  const sanitaries = state.grid.filter((t) => t.building?.type === 'sanitary');
  const avgClean = sanitaries.length
    ? sanitaries.reduce((s, t) => s + (t.building?.cleanliness ?? 80), 0) / sanitaries.length
    : 20;
  const brokenCount = state.grid.filter((t) => t.building?.broken).length;
  const hasGastro = state.grid.some(
    (t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant')
  );

  if (avgClean > 75) delta += 0.08;
  else if (avgClean < 40) delta -= 0.16;

  if (brokenCount > 0) delta -= 0.1 * brokenCount;
  if (hasGastro) delta += 0.06;

  const recLvl = getReceptionLevel(state);
  if (recLvl === 2) delta += 0.03;
  else if (recLvl >= 3) delta += 0.06;

  if (getCurrentLocation(state).biome.id === 'mountains') {
    const standingTrees = state.grid.filter((t) => t.terrain === 'tree').length;
    delta += Math.min(0.08, standingTrees * 0.01);
  }

  state.grid.forEach((t) => {
    if (!t.building || t.building.broken) return;
    const b = t.building;
    if (b.type === 'playground') {
      delta += b.level === 1 ? 0.04 : b.level === 2 ? 0.07 : 0.11;
    } else if (b.type === 'parcel_prem' && b.level >= 3) {
      delta += 0.03;
    } else if (b.type === 'sanitary' && b.level >= 3 && (b.cleanliness ?? 100) > 70) {
      delta += 0.04;
    } else if (b.type === 'bar' && b.level >= 3) {
      delta += 0.03;
    } else if (b.type === 'restaurant' && b.level >= 3) {
      delta += 0.05;
    } else if (b.type === 'parking' && b.level >= 3) {
      delta += 0.04;
    } else if (b.type === 'glamping' && b.level >= 2) {
      delta += b.level >= 3 ? 0.08 : 0.04;
    } else if (b.type === 'rental' && b.level >= 2) {
      delta += b.level >= 3 ? 0.08 : 0.04;
    }
  });

  const priceKeys = Object.keys(FAIR_PRICES) as PriceKey[];
  const priceRatios = priceKeys.map((k) => state.prices[k] / FAIR_PRICES[k]);
  const avgPriceRatio = priceRatios.reduce((a, b) => a + b, 0) / priceRatios.length;
  const maxPriceRatio = Math.max(...priceRatios);

  if (avgPriceRatio > 1.25 || maxPriceRatio > 1.45) {
    delta -= 0.14;
  } else if (avgPriceRatio > 1.15) {
    delta -= 0.05;
  }

  state.rating = Math.max(1.0, Math.min(5.0, Number((state.rating + delta).toFixed(2))));

  const review = createSimulatedReview(
    state,
    avgClean,
    brokenCount,
    hasGastro,
    avgPriceRatio,
    maxPriceRatio
  );
  state.reviews.unshift(review);
  if (state.reviews.length > 15) state.reviews.pop();
  state.unreadReviews = true;
}

export function takeEmergencyLoan(state: GameState): { ok: boolean; message: string } {
  if (state.emergencyDebt >= EMERGENCY_LOAN_MAX) {
    return {
      ok: false,
      message: `Osiągnięto limit linii kredytowej (${formatMoney(EMERGENCY_LOAN_MAX)}).`
    };
  }
  const available = Math.min(EMERGENCY_LOAN_AMOUNT, EMERGENCY_LOAN_MAX - state.emergencyDebt);
  state.money += available;
  state.emergencyDebt += available;
  return {
    ok: true,
    message: `Wypłacono wsparcie pomostowe +${formatMoney(available)} (odsetki 4%/dzień).`
  };
}

export function repayEmergencyLoan(state: GameState): { ok: boolean; message: string } {
  if (state.emergencyDebt <= 0) {
    return { ok: false, message: 'Brak zadłużenia do spłaty.' };
  }
  if (state.money <= 0) {
    return { ok: false, message: 'Brak wolnych środków na spłatę zadłużenia.' };
  }
  const payment = Math.min(state.emergencyDebt, Math.floor(state.money));
  if (payment <= 0) {
    return { ok: false, message: 'Brak wolnych środków na spłatę zadłużenia.' };
  }
  state.money -= payment;
  state.emergencyDebt -= payment;
  return {
    ok: true,
    message:
      state.emergencyDebt === 0
        ? `Spłacono całość linii kredytowej (${formatMoney(payment)})!`
        : `Nadpłacono linię kredytową kwotą ${formatMoney(payment)}.`
  };
}
