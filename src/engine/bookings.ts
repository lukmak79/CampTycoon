import { BUILDINGS } from '../config/buildings';
import { FAIR_PRICES } from '../config/constants';
import { SIMULATED_GUEST_GROUPS } from '../config/staffAndMarketing';
import {
  calculateBookingFinancials,
  getCurrentLocation,
  getPriceDemandFactor,
  getReceptionLevel
} from './economy';
import type { ActiveBooking, BookingRequest, GameState, VehicleType } from './types';

export function getActiveBookingForTile(
  state: Pick<GameState, 'bookings'>,
  tileIndex: number,
  day: number
): ActiveBooking | undefined {
  return state.bookings.find(
    (b) => b.tileIndex === tileIndex && day >= b.startDay && day < b.startDay + b.nights
  );
}

export function isParcelFreeForRange(
  state: Pick<GameState, 'bookings'>,
  tileIndex: number,
  startDay: number,
  nights: number
): boolean {
  for (let d = startDay; d < startDay + nights; d++) {
    if (getActiveBookingForTile(state, tileIndex, d)) return false;
  }
  return true;
}

export interface BookingAcceptResult {
  ok: boolean;
  deposit: number;
  booking?: ActiveBooking;
  reason?: string;
}

export function acceptBookingObject(
  state: GameState,
  req: BookingRequest
): BookingAcceptResult {
  if (!isParcelFreeForRange(state, req.tileIndex, req.startDay, req.nights)) {
    return {
      ok: false,
      deposit: 0,
      reason: `Parcela ${req.parcelCode} jest już zarezerwowana w tym terminie.`
    };
  }

  const fin = calculateBookingFinancials(state, req.pricePerNight, req.nights);
  state.money += fin.depositAmount;
  state.todayFinance.parcel += fin.depositAmount;
  state.stats.acceptedBookings += 1;
  state.stats.totalRevenue += fin.depositAmount;

  const active: ActiveBooking = {
    ...req,
    depositPaid: fin.depositAmount,
    depositRate: fin.depositRate
  };
  state.bookings.push(active);

  return {
    ok: true,
    deposit: fin.depositAmount,
    booking: active
  };
}

export function acceptBookingById(state: GameState, reqId: string): BookingAcceptResult {
  const idx = state.pendingBookings.findIndex((r) => r.id === reqId);
  if (idx === -1) {
    return { ok: false, deposit: 0, reason: 'Zapytanie o rezerwację już wygasło.' };
  }
  const [req] = state.pendingBookings.splice(idx, 1);
  return acceptBookingObject(state, req);
}

export function rejectBookingById(state: GameState, reqId: string): boolean {
  const idx = state.pendingBookings.findIndex((r) => r.id === reqId);
  if (idx === -1) return false;
  state.pendingBookings.splice(idx, 1);
  return true;
}

export function generateBookingRequest(
  state: GameState,
  rng: () => number = Math.random
): { created: boolean; autoAccepted: boolean; deposit: number; tileIndex?: number } {
  const recLvl = getReceptionLevel(state);
  const maxPending = 6 + (recLvl - 1) * 3;
  if (state.pendingBookings.length >= maxPending) {
    return { created: false, autoAccepted: false, deposit: 0 };
  }

  const parcelTiles = state.grid.filter(
    (t) => t.building && BUILDINGS[t.building.type].isParcel && !t.building.broken
  );
  if (parcelTiles.length === 0) {
    return { created: false, autoAccepted: false, deposit: 0 };
  }

  const chosenTile = parcelTiles[Math.floor(rng() * parcelTiles.length)];
  const building = chosenTile.building!;
  const isPrem = building.type === 'parcel_prem';
  const biomeId = getCurrentLocation(state).biome.id;
  const startOffset = Math.floor(rng() * 3);
  const startDay = state.day + startOffset;
  const nights =
    biomeId === 'alps' ? Math.floor(rng() * 4) + 2 : Math.floor(rng() * 3) + 1;

  if (!isParcelFreeForRange(state, chosenTile.index, startDay, nights)) {
    return { created: false, autoAccepted: false, deposit: 0 };
  }

  const basePrice = isPrem ? state.prices.parcel_prem : state.prices.parcel_std;
  const fairPrice =
    (isPrem ? FAIR_PRICES.parcel_prem : FAIR_PRICES.parcel_std) *
    (1 + (building.level - 1) * 0.14);
  const demandFactor = getPriceDemandFactor(state, basePrice, fairPrice);

  if (rng() > Math.min(1, demandFactor)) {
    return { created: false, autoAccepted: false, deposit: 0 };
  }

  const vehicles: VehicleType[] = isPrem
    ? ['camper', 'caravan']
    : ['caravan', 'tent', 'camper'];

  const req: BookingRequest = {
    id: `bk_${Date.now()}_${Math.floor(rng() * 10000)}`,
    guestName: SIMULATED_GUEST_GROUPS[Math.floor(rng() * SIMULATED_GUEST_GROUPS.length)],
    vehicleType: vehicles[Math.floor(rng() * vehicles.length)],
    tileIndex: chosenTile.index,
    parcelCode: building.parcelCode || 'P1',
    parcelType: building.type,
    startDay,
    nights,
    pricePerNight: Math.round(
      basePrice * (1 + (building.level - 1) * 0.2) * (biomeId === 'alps' && isPrem ? 1.2 : 1)
    ),
    createdDay: state.day
  };

  if (state.staff.receptionist && state.autoAcceptBookings) {
    const res = acceptBookingObject(state, req);
    return {
      created: res.ok,
      autoAccepted: res.ok,
      deposit: res.deposit,
      tileIndex: chosenTile.index
    };
  }

  state.pendingBookings.push(req);
  return {
    created: true,
    autoAccepted: false,
    deposit: 0,
    tileIndex: chosenTile.index
  };
}
