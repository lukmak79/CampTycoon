import { BUILDINGS } from '../config/buildings';
import {
  FAIR_PRICES,
  REPAIR_COST,
  TREE_CLEAR_COST
} from '../config/constants';
import { LOCATIONS } from '../config/locations';
import { STAFF_DEFS } from '../config/staffAndMarketing';
import type {
  BuildingType,
  GameState,
  LocationDef,
  PriceKey,
  StaffId,
  Tile
} from './types';

export function formatMoney(amount: number): string {
  return `${Math.round(amount).toLocaleString('pl-PL')} zł`;
}

export function sanitizeOwnerName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[<>"'&`]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getOwnerAddress(
  state: Pick<GameState, 'ownerName'>,
  fallback = 'Szefie'
): string {
  const clean = sanitizeOwnerName(state.ownerName);
  return escapeHtml(clean || fallback);
}

export function getCurrentLocation(state: Pick<GameState, 'worldLevel'>): LocationDef {
  const idx = Math.min(LOCATIONS.length - 1, Math.max(0, (state.worldLevel || 1) - 1));
  return LOCATIONS[idx];
}

export function getNextLocation(state: Pick<GameState, 'worldLevel'>): LocationDef | null {
  const lvl = state.worldLevel || 1;
  return lvl < LOCATIONS.length ? LOCATIONS[lvl] : null;
}

export function getPrestigeRevenueMult(state: Pick<GameState, 'worldLevel'>): number {
  const lvl = state.worldLevel || 1;
  return 1 + (lvl - 1) * 0.1;
}

export function getReceptionLevel(state: Pick<GameState, 'grid'>): number {
  const rec = state.grid.find((t) => t.building?.type === 'reception');
  return rec?.building ? rec.building.level : 1;
}

export function getParkingTile(state: Pick<GameState, 'grid'>): Tile | undefined {
  return state.grid.find((t) => t.building?.type === 'parking');
}

export function getParkingCapacity(level = 1): number {
  if (level >= 3) return 11;
  if (level === 2) return 7;
  return 4;
}

export function getParkingDailyRatePerCar(level = 1): number {
  if (level >= 3) return 28;
  if (level === 2) return 21;
  return 14;
}

export function countParkedCars(state: Pick<GameState, 'grid'>): {
  parked: number;
  capacity: number;
  needed: number;
} {
  const parkingTile = getParkingTile(state);
  if (!parkingTile?.building) return { parked: 0, capacity: 0, needed: 0 };
  const cap = getParkingCapacity(parkingTile.building.level);
  if (parkingTile.building.broken) return { parked: 0, capacity: cap, needed: 0 };

  const freeCampers = state.grid
    .filter((t) => (t.building?.type === 'free_meadow' || t.building?.type === 'glamping') && !t.building.broken)
    .reduce((sum, t) => sum + (t.building?.campers || 0), 0);

  const gastroCount = state.grid.filter(
    (t) => t.building && (t.building.type === 'bar' || t.building.type === 'restaurant') && !t.building.broken
  ).length;
  const visitorCars = freeCampers > 0 ? Math.min(3, gastroCount) : 0;
  const needed = freeCampers + visitorCars;

  return {
    parked: Math.min(cap, needed),
    capacity: cap,
    needed
  };
}

export function getSanitaryCapacityForLevel(level = 1): number {
  if (level >= 3) return 22;
  if (level === 2) return 14;
  return 8;
}

export function getSanitaryCapacityStats(state: Pick<GameState, 'grid'>): {
  capacity: number;
  workingCount: number;
} {
  let capacity = 0;
  let workingCount = 0;
  for (const t of state.grid) {
    if (t.building?.type === 'sanitary' && !t.building.broken) {
      workingCount += 1;
      capacity += getSanitaryCapacityForLevel(t.building.level);
    }
  }
  return { capacity, workingCount };
}

export function getDepositRateForReception(recLevel: number): number {
  return 0.30 + (Math.max(1, recLevel) - 1) * 0.05;
}

export function canAdvanceLocation(state: GameState): boolean {
  const next = getNextLocation(state);
  if (!next) return false;
  return (
    getReceptionLevel(state) >= next.reqReceptionLvl &&
    state.rating >= next.reqRating &&
    state.money >= next.buyoutCost &&
    state.emergencyDebt <= 0
  );
}

export function getTreeClearCost(state: Pick<GameState, 'worldLevel'>): number {
  return Math.round((TREE_CLEAR_COST * getCurrentLocation(state).costMult) / 50) * 50;
}

export function getRepairCost(state: Pick<GameState, 'worldLevel'>): number {
  return Math.round((REPAIR_COST * getCurrentLocation(state).costMult) / 50) * 50;
}

export function getUpgradeCost(
  state: Pick<GameState, 'worldLevel'>,
  type: BuildingType,
  currentLevel: number
): number | null {
  const def = BUILDINGS[type];
  if (!def || currentLevel >= 3 || currentLevel < 1) return null;
  return Math.round((def.upgradeCosts[currentLevel] * getCurrentLocation(state).costMult) / 50) * 50;
}

export function getBuildingUpkeep(
  state: Pick<GameState, 'worldLevel'>,
  type: BuildingType,
  level = 1
): number {
  const def = BUILDINGS[type];
  if (!def) return 0;
  return Math.round(def.upkeep * level * getCurrentLocation(state).upkeepMult);
}

export function getStaffDailyCost(state: Pick<GameState, 'worldLevel'>, id: StaffId): number {
  const st = STAFF_DEFS[id];
  if (!st) return 0;
  return Math.round((st.dailyCost * getCurrentLocation(state).upkeepMult) / 10) * 10;
}

export function getFreeZoneCapacity(level = 1): number {
  return 2 + Math.max(1, Math.min(3, level));
}

export function getGlampingCapacity(level = 1): number {
  return 1 + Math.max(1, Math.min(3, level)); // Lvl 1: 2, Lvl 2: 3, Lvl 3: 4
}

const STARTER_BUILDING_COUNTS: Partial<Record<BuildingType, number>> = {
  parcel_std: 2,
  free_meadow: 2,
  sanitary: 1
};

const SERVICE_DUPLICATE_SURCHARGE: Partial<Record<BuildingType, number>> = {
  bar: 0.45,
  restaurant: 0.5,
  shop: 0.42,
  rental: 0.45,
  playground: 0.4,
  sanitary: 0.3
};

export function getSanitaryCleanCost(state: Pick<GameState, 'worldLevel'>, level = 1): number {
  const base = level >= 3 ? 55 : level === 2 ? 70 : 90;
  return Math.round((base * getCurrentLocation(state).upkeepMult) / 5) * 5;
}

export function getDynamicBuildCost(
  state: Pick<GameState, 'worldLevel' | 'grid'>,
  type: BuildingType
): number {
  const def = BUILDINGS[type];
  if (!def) return 0;
  const existing = state.grid.filter((t) => t.building?.type === type).length;
  const starterBaseline = STARTER_BUILDING_COUNTS[type] ?? 0;
  const playerBuiltCopies = Math.max(0, existing - starterBaseline);
  const stepSurcharge = SERVICE_DUPLICATE_SURCHARGE[type] ?? 0.22;
  return (
    Math.round(
      (def.cost * (1 + playerBuiltCopies * stepSurcharge) * getCurrentLocation(state).costMult) / 50
    ) * 50
  );
}

export function getDemolishRefund(
  state: Pick<GameState, 'worldLevel'>,
  type: BuildingType,
  level = 1
): number {
  const def = BUILDINGS[type];
  if (!def || !def.canDemolish) return 0;
  const mult = getCurrentLocation(state).costMult;
  let invested = def.cost * mult;
  for (let i = 1; i < level; i++) {
    invested += (def.upgradeCosts[i] || 0) * mult;
  }
  return Math.round((invested * 0.35) / 10) * 10;
}

export function canBuildOnTile(type: BuildingType, tile: Tile): boolean {
  if (tile.terrain !== 'grass' || tile.building) return false;
  const def = BUILDINGS[type];
  if (!def || !def.canBuild) return false;
  if (def.zone === 'parcel' && tile.zone !== 'parcel') return false;
  if (def.zone === 'free' && tile.zone !== 'free') return false;
  return true;
}

export function getPriceDemandFactor(
  state: Pick<GameState, 'worldLevel'>,
  price: number,
  fairPrice: number
): number {
  const ratio = (price / Math.max(1, fairPrice)) * getCurrentLocation(state).priceStrictness;
  if (ratio <= 0.85) return 1.18;
  if (ratio <= 1.0) return 1.0 + (1.0 - ratio) * 1.1;
  if (ratio <= 1.2) return Math.max(0.73, 1.0 - (ratio - 1.0) * 1.35);
  if (ratio <= 1.5) return Math.max(0.25, 0.73 - (ratio - 1.2) * 1.6);
  return Math.max(0.06, 0.25 - (ratio - 1.5) * 0.38);
}

export interface PriceLabelInfo {
  text: string;
  tone: 'good' | 'fair' | 'high' | 'extreme';
}

export function getPriceLabel(
  state: Pick<GameState, 'worldLevel'>,
  key: PriceKey,
  price: number
): PriceLabelInfo {
  const fair = FAIR_PRICES[key] || 50;
  const ratio = (price / fair) * getCurrentLocation(state).priceStrictness;
  if (ratio <= 0.88) return { text: 'Okazja (+popyt)', tone: 'good' };
  if (ratio <= 1.08) return { text: 'Uczciwa', tone: 'fair' };
  if (ratio <= 1.28) return { text: 'Wysoka (-popyt)', tone: 'high' };
  return { text: 'Zaporowa (-ocena)', tone: 'extreme' };
}

export interface BookingFinancials {
  baseTotal: number;
  prestigeMult: number;
  depositRate: number;
  depositAmount: number;
  nightlyRemainder: number;
  fullStayRevenue: number;
}

export function calculateBookingFinancials(
  state: Pick<GameState, 'worldLevel' | 'grid'>,
  pricePerNight: number,
  nights: number,
  depositRateOverride?: number
): BookingFinancials {
  const prestigeMult = getPrestigeRevenueMult(state);
  const depositRate = depositRateOverride ?? getDepositRateForReception(getReceptionLevel(state));
  const baseTotal = pricePerNight * nights;
  const depositAmount = Math.round(baseTotal * depositRate * prestigeMult);
  const nightlyRemainder = Math.round(pricePerNight * (1 - depositRate) * prestigeMult);
  const fullStayRevenue = depositAmount + nightlyRemainder * nights;

  return {
    baseTotal,
    prestigeMult,
    depositRate,
    depositAmount,
    nightlyRemainder,
    fullStayRevenue
  };
}
