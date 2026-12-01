import {
  FAIR_PRICES,
  GRID_COLS,
  GRID_ROWS,
  LEGACY_SAVE_KEYS,
  SAVE_KEY,
  SAVE_VERSION
} from '../config/constants';
import { LOCATIONS } from '../config/locations';
import { sanitizeOwnerName } from './economy';
import type {
  CareerRecord,
  FinanceDay,
  GameState,
  ThemeMode,
  Tile
} from './types';

export const ENTRANCE_ROW = GRID_ROWS - 2; // Row 7
export const RECEPTION_COL = 2;
export const PARKING_COL = 3; // Tile index 52 on 7x9
export const SANITARY_STARTER_COL = 4;
export const PARKING_TILE_INDEX = ENTRANCE_ROW * GRID_COLS + PARKING_COL;

export function createEmptyFinanceDay(day?: number): FinanceDay {
  return {
    ...(day !== undefined ? { day } : {}),
    parcel: 0,
    glamping: 0,
    free: 0,
    parking: 0,
    rental: 0,
    bar: 0,
    restaurant: 0,
    shop: 0,
    upkeep: 0,
    staff: 0,
    utilities: 0,
    tax: 0,
    loanInterest: 0
  };
}

export interface InitialStateOptions {
  ownerName?: string;
  unlockedTrophies?: string[];
  claimedPhaseChests?: string[];
  worldLevel?: number;
  careerHistory?: CareerRecord[];
  soundEnabled?: boolean;
  motionEnabled?: boolean;
  theme?: ThemeMode;
}

export function createInitialState(opts: InitialStateOptions = {}): GameState {
  const worldLevel = opts.worldLevel ?? 1;
  const loc = LOCATIONS[Math.min(LOCATIONS.length - 1, Math.max(0, worldLevel - 1))];
  const waterSet = new Set(loc.waterTiles.map(([wr, wc]) => `${wr}:${wc}`));
  const freeSet = new Set(loc.freeTiles.map(([fr, fc]) => `${fr}:${fc}`));
  const treeSet = new Set(loc.treeTiles.map(([tr, tc]) => `${tr}:${tc}`));
  const grid: Tile[] = [];
  let parcelCounter = 1;

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      const coordKey = `${r}:${c}`;
      let terrain: Tile['terrain'] = 'grass';
      let zone: Tile['zone'] = freeSet.has(coordKey) ? 'free' : 'parcel';
      let building: Tile['building'] = null;

      const starterParcel = loc.starterParcels.find((p) => p.r === r && p.c === c);
      const starterMeadow = loc.starterMeadows.find((m) => m.r === r && m.c === c);

      if (r === 0 || waterSet.has(coordKey)) {
        terrain = 'water';
        zone = 'water';
      } else if (r === GRID_ROWS - 1) {
        terrain = 'road';
        zone = 'road';
      } else if (r === ENTRANCE_ROW && c === RECEPTION_COL) {
        building = { type: 'reception', level: 1, broken: false };
      } else if (r === ENTRANCE_ROW && c === PARKING_COL) {
        building = { type: 'parking', level: 1, broken: false };
      } else if (r === ENTRANCE_ROW && c === SANITARY_STARTER_COL) {
        building = { type: 'sanitary', level: 1, broken: false, cleanliness: 96 };
      } else if (starterParcel) {
        building = {
          type: starterParcel.type,
          level: 1,
          broken: false,
          parcelCode: `P${parcelCounter++}`
        };
      } else if (starterMeadow) {
        building = {
          type: 'free_meadow',
          level: 1,
          broken: false,
          campers: starterMeadow.campers
        };
      } else if (treeSet.has(coordKey)) {
        terrain = 'tree';
      }

      grid.push({ index: idx, r, c, terrain, zone, building });
    }
  }

  const p1Tile = grid.find((t) => t.building?.parcelCode === 'P1');
  const p1Type = p1Tile?.building?.type === 'parcel_prem' ? 'parcel_prem' : 'parcel_std';
  const p1Rate = p1Type === 'parcel_prem' ? FAIR_PRICES.parcel_prem : FAIR_PRICES.parcel_std;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    version: SAVE_VERSION,
    ownerName: sanitizeOwnerName(opts.ownerName ?? ''),
    worldLevel,
    careerHistory: opts.careerHistory ? [...opts.careerHistory] : [],
    unlockedTrophies: opts.unlockedTrophies ? [...opts.unlockedTrophies] : [],
    claimedPhaseChests: opts.claimedPhaseChests ? [...opts.claimedPhaseChests] : [],
    money: loc.startMoney,
    emergencyDebt: 0,
    day: 1,
    dayProgress: 0,
    rating: 3.4,
    weatherIndex: 0,
    nextParcelNum: parcelCounter,
    grid,
    prices: { ...FAIR_PRICES },
    staff: {
      cleaner: false,
      handyman: false,
      receptionist: false,
      gastro: false
    },
    autoAcceptBookings: false,
    marketing: null,
    pendingBookings: [],
    bookings: p1Tile
      ? [
          {
            id: 'bk_starter_p1',
            guestName:
              p1Type === 'parcel_prem'
                ? 'Załoga #102 (kamper zintegrowany VIP)'
                : 'Załoga #102 (przyczepa kempingowa)',
            vehicleType: p1Type === 'parcel_prem' ? 'camper' : 'caravan',
            tileIndex: p1Tile.index,
            parcelCode: 'P1',
            parcelType: p1Type,
            startDay: 1,
            nights: 2,
            pricePerNight: p1Rate,
            createdDay: 1,
            depositPaid: Math.round(p1Rate * 2 * 0.3),
            depositRate: 0.3
          }
        ]
      : [],
    reviews: [
      {
        day: 1,
        author: 'Załoga #101 (otwarcie sezonu)',
        stars: 4,
        text: `Dobry punkt wypadowy ${loc.biome.placePhrase}. Czekamy na otwarcie małej gastronomii.`
      }
    ],
    unreadReviews: false,
    todayFinance: createEmptyFinanceDay(),
    lastDayFinance: null,
    missionIndex: 0,
    missionBarHidden: false,
    soundEnabled: opts.soundEnabled ?? true,
    motionEnabled: opts.motionEnabled ?? !prefersReducedMotion,
    theme: opts.theme ?? 'day',
    stats: {
      acceptedBookings: 0,
      totalRevenue: 0,
      treesCleared: 0,
      upgradesDone: 0,
      marketingLaunched: 0,
      gienioVisits: 0,
      walkerTipsCollected: 0,
      maxSingleDayRevenue: 0
    }
  };
}

function upgradeLegacy48GridTo63(
  oldGrid: Tile[],
  baseGrid: Tile[],
  bookings: GameState['bookings'],
  pendingBookings: GameState['pendingBookings']
): Tile[] {
  const nextGrid: Tile[] = baseGrid.map((t) => ({
    ...t,
    building: null
  }));
  const indexRemap = new Map<number, number>();

  for (let oldIdx = 0; oldIdx < 48; oldIdx++) {
    const oldTile = oldGrid[oldIdx];
    if (!oldTile) continue;
    const oldR = Math.floor(oldIdx / 6);
    const oldC = oldIdx % 6;
    if (oldR === 0 || oldR >= 7) continue;

    let newR = oldR;
    let newC = oldC >= 4 ? oldC + 1 : oldC;
    if (oldR === 6) {
      newR = ENTRANCE_ROW;
      if (oldC >= 1 && oldC <= 3) {
        newC = oldC + 1; // Shift Reception/Parking/Sanitary to stay centered at cols 2,3,4
      }
    }

    const newIdx = newR * GRID_COLS + newC;
    indexRemap.set(oldIdx, newIdx);

    if (oldTile.building) {
      nextGrid[newIdx].building = { ...oldTile.building };
      if (nextGrid[newIdx].terrain !== 'water') {
        nextGrid[newIdx].terrain = 'grass';
      }
    } else if (oldTile.terrain === 'grass' && nextGrid[newIdx].terrain === 'tree') {
      nextGrid[newIdx].terrain = 'grass';
    }
  }

  bookings.forEach((b) => {
    const mapped = indexRemap.get(b.tileIndex);
    if (mapped !== undefined) b.tileIndex = mapped;
  });
  pendingBookings.forEach((b) => {
    const mapped = indexRemap.get(b.tileIndex);
    if (mapped !== undefined) b.tileIndex = mapped;
  });

  return nextGrid;
}

export function migrateSaveData(raw: Partial<GameState> & Record<string, unknown>): GameState {
  const worldLvl = typeof raw.worldLevel === 'number' ? raw.worldLevel : 1;
  const base = createInitialState({ worldLevel: worldLvl });

  const bookings = Array.isArray(raw.bookings)
    ? raw.bookings.map((b) => ({ ...b }))
    : base.bookings;
  const pendingBookings = Array.isArray(raw.pendingBookings)
    ? raw.pendingBookings.map((b) => ({ ...b }))
    : [];

  let grid: Tile[];
  if (Array.isArray(raw.grid) && raw.grid.length === GRID_COLS * GRID_ROWS) {
    grid = (raw.grid as Tile[]).map((t, i) => ({
      ...t,
      index: i,
      r: Math.floor(i / GRID_COLS),
      c: i % GRID_COLS,
      building: t.building ? { ...t.building } : null
    }));
  } else if (Array.isArray(raw.grid) && raw.grid.length === 48) {
    grid = upgradeLegacy48GridTo63(raw.grid as Tile[], base.grid, bookings, pendingBookings);
  } else {
    grid = base.grid;
  }

  const relocateBuildingToZone = (fromIdx: number, requiredZone: 'parcel' | 'free'): void => {
    const moving = grid[fromIdx]?.building;
    if (!moving) return;
    const candidate =
      grid.find(
        (t) =>
          t.index !== fromIdx &&
          base.grid[t.index]?.terrain !== 'water' &&
          base.grid[t.index]?.terrain !== 'road' &&
          base.grid[t.index]?.zone === requiredZone &&
          t.terrain === 'grass' &&
          !t.building
      ) ||
      grid.find(
        (t) =>
          t.index !== fromIdx &&
          base.grid[t.index]?.terrain !== 'water' &&
          base.grid[t.index]?.terrain !== 'road' &&
          base.grid[t.index]?.zone === requiredZone &&
          t.terrain === 'tree' &&
          !t.building
      );
    if (candidate) {
      candidate.terrain = 'grass';
      candidate.building = moving;
      grid[fromIdx].building = null;
      bookings.forEach((b) => {
        if (b.tileIndex === fromIdx) b.tileIndex = candidate.index;
      });
      pendingBookings.forEach((b) => {
        if (b.tileIndex === fromIdx) b.tileIndex = candidate.index;
      });
    }
  };

  // Ensure entrance Parking sits at (7,3) => index 52
  const hasParking = grid.some((t) => t.building?.type === 'parking');
  if (!hasParking && grid[PARKING_TILE_INDEX]) {
    const prevBuilding = grid[PARKING_TILE_INDEX].building;
    if (prevBuilding && prevBuilding.type !== 'reception') {
      relocateBuildingToZone(
        PARKING_TILE_INDEX,
        prevBuilding.type === 'free_meadow' ? 'free' : 'parcel'
      );
    }
    grid[PARKING_TILE_INDEX].terrain = 'grass';
    grid[PARKING_TILE_INDEX].building = { type: 'parking', level: 1, broken: false };
  }

  // Ensure Reception exists
  const hasReception = grid.some((t) => t.building?.type === 'reception');
  const recIdx = ENTRANCE_ROW * GRID_COLS + RECEPTION_COL;
  if (!hasReception && grid[recIdx]) {
    if (grid[recIdx].building) {
      relocateBuildingToZone(
        recIdx,
        grid[recIdx].building!.type === 'free_meadow' ? 'free' : 'parcel'
      );
    }
    grid[recIdx].terrain = 'grass';
    grid[recIdx].building = { type: 'reception', level: 1, broken: false };
  }

  // Enforce coastline water tiles & zone consistency
  for (let idx = 0; idx < grid.length; idx++) {
    const tpl = base.grid[idx];
    if (!tpl) continue;
    if (tpl.terrain === 'water') {
      if (grid[idx].building) {
        const bType = grid[idx].building!.type;
        relocateBuildingToZone(idx, bType === 'free_meadow' ? 'free' : 'parcel');
      }
      grid[idx].terrain = 'water';
      grid[idx].zone = 'water';
      grid[idx].building = null;
    } else if (tpl.terrain === 'road') {
      grid[idx].terrain = 'road';
      grid[idx].zone = 'road';
      grid[idx].building = null;
    } else {
      grid[idx].zone = tpl.zone;
    }
  }

  for (let idx = 0; idx < grid.length; idx++) {
    const b = grid[idx].building;
    if (!b) continue;
    if ((b.type === 'parcel_std' || b.type === 'parcel_prem') && grid[idx].zone !== 'parcel') {
      relocateBuildingToZone(idx, 'parcel');
    } else if (b.type === 'free_meadow' && grid[idx].zone !== 'free') {
      relocateBuildingToZone(idx, 'free');
    }
  }

  const prevVersion = typeof raw.version === 'number' ? raw.version : 5;
  const savedDay = typeof raw.day === 'number' && raw.day >= 1 ? Math.floor(raw.day) : 1;
  const rawMoney =
    typeof raw.money === 'number' && Number.isFinite(raw.money) ? raw.money : base.money;
  const rebalanceTopUp = prevVersion < 7 && savedDay <= 4 ? 3000 : 0;

  return {
    ...base,
    ...raw,
    version: SAVE_VERSION,
    ownerName: sanitizeOwnerName(raw.ownerName),
    worldLevel: worldLvl,
    careerHistory: Array.isArray(raw.careerHistory) ? raw.careerHistory : [],
    unlockedTrophies: Array.isArray(raw.unlockedTrophies)
      ? raw.unlockedTrophies.filter((x): x is string => typeof x === 'string')
      : [],
    claimedPhaseChests: Array.isArray(raw.claimedPhaseChests)
      ? raw.claimedPhaseChests.filter((x): x is string => typeof x === 'string')
      : [],
    money: rawMoney + rebalanceTopUp,
    emergencyDebt:
      typeof raw.emergencyDebt === 'number' && Number.isFinite(raw.emergencyDebt)
        ? Math.max(0, raw.emergencyDebt)
        : 0,
    day: savedDay,
    dayProgress:
      typeof raw.dayProgress === 'number' ? Math.max(0, Math.min(0.99, raw.dayProgress)) : 0,
    rating:
      typeof raw.rating === 'number' ? Math.max(1.0, Math.min(5.0, raw.rating)) : base.rating,
    weatherIndex:
      typeof raw.weatherIndex === 'number' && raw.weatherIndex >= 0 && raw.weatherIndex <= 4
        ? raw.weatherIndex
        : 0,
    grid,
    bookings,
    pendingBookings,
    prices: {
      ...FAIR_PRICES,
      ...(typeof raw.prices === 'object' && raw.prices ? raw.prices : {})
    },
    staff: {
      ...base.staff,
      ...(typeof raw.staff === 'object' && raw.staff ? raw.staff : {})
    },
    todayFinance: {
      ...createEmptyFinanceDay(),
      ...(typeof raw.todayFinance === 'object' && raw.todayFinance ? raw.todayFinance : {})
    },
    lastDayFinance:
      raw.lastDayFinance && typeof raw.lastDayFinance === 'object'
        ? {
            ...createEmptyFinanceDay(),
            ...(raw.lastDayFinance as FinanceDay)
          }
        : null,
    stats: {
      ...base.stats,
      ...(typeof raw.stats === 'object' && raw.stats ? raw.stats : {})
    },
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
    motionEnabled:
      typeof raw.motionEnabled === 'boolean' ? raw.motionEnabled : base.motionEnabled,
    theme: raw.theme === 'night' ? 'night' : 'day'
  };
}

function isValidGridLength(len: number): boolean {
  return len === GRID_COLS * GRID_ROWS || len === 48;
}

export function findLegacySave(storage: Storage = localStorage): { key: string; state: GameState } | null {
  for (const key of LEGACY_SAVE_KEYS) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.grid) && isValidGridLength(parsed.grid.length)) {
        return { key, state: migrateSaveData(parsed) };
      }
    } catch {
      // Ignore malformed legacy entry
    }
  }
  return null;
}

export function saveGameToStorage(state: GameState, storage: Storage = localStorage): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromStorage(
  storage: Storage = localStorage
): { state: GameState; migratedFromLegacy: boolean } {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.grid) && isValidGridLength(parsed.grid.length)) {
        return { state: migrateSaveData(parsed), migratedFromLegacy: false };
      }
    }
  } catch {
    // Fall through to legacy check or fresh state
  }

  const legacy = findLegacySave(storage);
  if (legacy) {
    saveGameToStorage(legacy.state, storage);
    return { state: legacy.state, migratedFromLegacy: true };
  }

  const fresh = createInitialState();
  saveGameToStorage(fresh, storage);
  return { state: fresh, migratedFromLegacy: false };
}

export function resetGameInStorage(
  preservePrefs?: Pick<GameState, 'soundEnabled' | 'motionEnabled' | 'theme'> & {
    ownerName?: string;
    unlockedTrophies?: string[];
  },
  storage: Storage = localStorage
): GameState {
  try {
    storage.removeItem(SAVE_KEY);
    for (const key of LEGACY_SAVE_KEYS) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage quota/security errors
  }

  const fresh = createInitialState({
    ownerName: preservePrefs?.ownerName,
    unlockedTrophies: preservePrefs?.unlockedTrophies,
    soundEnabled: preservePrefs?.soundEnabled,
    motionEnabled: preservePrefs?.motionEnabled,
    theme: preservePrefs?.theme
  });
  saveGameToStorage(fresh, storage);
  return fresh;
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSaveJson(jsonText: string): GameState {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.grid) || !isValidGridLength(parsed.grid.length)) {
    throw new Error('Plik nie zawiera prawidłowej siatki mapy Camping Tycoon.');
  }
  return migrateSaveData(parsed);
}
