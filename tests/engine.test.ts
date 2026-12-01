import { describe, expect, it } from 'vitest';
import { GRID_COLS, GRID_ROWS, LEGACY_SAVE_KEYS, SAVE_KEY } from '../src/config/constants';
import { RANDOM_EVENT_IDS, resolveRandomEvent } from '../src/config/eventsAndReviews';
import { GIENIO_PRANK_IDS, resolveGienioPrank } from '../src/config/gienio';
import { LOCATIONS } from '../src/config/locations';
import { getMissionProgress } from '../src/config/missions';
import { claimReadyPhaseChest, getPhaseStatus } from '../src/config/phases';
import { computeRoadRouteFromGate, isSegmentOnBiomeRoad } from '../src/config/roadNetworks';
import { getSeasonStatusForDay } from '../src/config/seasons';
import { evaluateNewTrophies } from '../src/config/trophies';
import { acceptBookingObject } from '../src/engine/bookings';
import {
  calculateBookingFinancials,
  countParkedCars,
  getDemolishRefund,
  getDynamicBuildCost,
  getParkingTile,
  sanitizeOwnerName
} from '../src/engine/economy';
import { countActiveGuests, runEndOfDay, runSimulationPulse } from '../src/engine/simulation';
import {
  createInitialState,
  loadGameFromStorage,
  migrateSaveData,
  PARKING_TILE_INDEX,
  resetGameInStorage,
  saveGameToStorage
} from '../src/engine/state';
import { checkForAppUpdate } from '../src/engine/versionCheck';
import { mapToWorld, tileRCtoWorld } from '../src/render3d/isoCoords';
import { buildIsoTerrain } from '../src/render3d/isoTerrain';
import type { BookingRequest, Tile } from '../src/engine/types';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('CampTycoon Engine Fixes & Architecture', () => {
  it('clears legacy save keys on explicit reset so reload never resurrects old v4/v5 save', () => {
    const storage = new MemoryStorage();
    const oldSave = createInitialState();
    oldSave.day = 14;
    oldSave.money = 28500;

    // Simulate existing legacy v5 save
    storage.setItem(LEGACY_SAVE_KEYS[0], JSON.stringify(oldSave));

    const firstLoad = loadGameFromStorage(storage);
    expect(firstLoad.migratedFromLegacy).toBe(true);
    expect(firstLoad.state.day).toBe(14);

    // Player explicitly resets game
    const resetState = resetGameInStorage(
      { soundEnabled: false, motionEnabled: true, theme: 'night' },
      storage
    );
    expect(resetState.day).toBe(1);
    expect(resetState.soundEnabled).toBe(false);
    expect(resetState.theme).toBe('night');

    // Subsequent page reload must keep Day 1 and NOT resurrect Day 14
    const reloaded = loadGameFromStorage(storage);
    expect(reloaded.state.day).toBe(1);
    expect(storage.getItem(LEGACY_SAVE_KEYS[0])).toBeNull();
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
  });

  it('calculates identical prestige-adjusted deposits in UI preview and booking acceptance', () => {
    const state = createInitialState({ worldLevel: 3 }); // Prestige +24% (1.24x)
    const parcelTile = state.grid.find((t) => t.building?.parcelCode === 'P2')!;
    const req: BookingRequest = {
      id: 'bk_test_1',
      guestName: 'Załoga #104 (rodzina z przyczepą)',
      vehicleType: 'caravan',
      tileIndex: parcelTile.index,
      parcelCode: 'P2',
      parcelType: 'parcel_std',
      startDay: 2,
      nights: 2,
      pricePerNight: 110,
      createdDay: 1
    };

    const preview = calculateBookingFinancials(state, req.pricePerNight, req.nights);
    const startMoney = state.money;
    const res = acceptBookingObject(state, req);

    expect(res.ok).toBe(true);
    expect(res.deposit).toBe(preview.depositAmount);
    expect(state.money - startMoney).toBe(preview.depositAmount);
  });

  it('includes upgrade investments in demolish refund', () => {
    const state = createInitialState({ worldLevel: 1 });
    const refundLvl1 = getDemolishRefund(state, 'bar', 1);
    const refundLvl3 = getDemolishRefund(state, 'bar', 3);
    expect(refundLvl3).toBeGreaterThan(refundLvl1);
  });

  it('activates bridge credit line automatically instead of soft-locking below zero cash', () => {
    const state = createInitialState({ worldLevel: 1 });
    state.money = 10;
    state.staff.cleaner = true;
    state.staff.gastro = true;
    saveGameToStorage(state, new MemoryStorage());

    runEndOfDay(state, () => 0.5);
    expect(state.money).toBeGreaterThanOrEqual(0);
    expect(state.emergencyDebt).toBeGreaterThan(0);
  });

  it('starts Day 1 with balanced starter budget, zero starter surcharge, and active guests', () => {
    const state = createInitialState({ worldLevel: 1 });
    expect(state.money).toBe(5400);
    expect(getDynamicBuildCost(state, 'free_meadow')).toBe(1500);
    expect(getDynamicBuildCost(state, 'parcel_std')).toBe(1900);
    expect(getDynamicBuildCost(state, 'sanitary')).toBe(2800);
    expect(getDynamicBuildCost(state, 'bar')).toBe(3800);
    expect(countActiveGuests(state)).toBeGreaterThanOrEqual(5);
  });

  it('places Parking behind the barrier on tile 52 (7x9) and migrates older 63-tile and 48-tile saves safely', () => {
    const fresh = createInitialState({ worldLevel: 1 });
    expect(fresh.grid).toHaveLength(GRID_COLS * GRID_ROWS);
    const pTile = getParkingTile(fresh);
    expect(pTile?.index).toBe(PARKING_TILE_INDEX);
    expect(PARKING_TILE_INDEX).toBe(52);
    expect(countParkedCars(fresh)).toEqual({ parked: 3, capacity: 4, needed: 3 });

    // Simulate a save where the player had built a Bar on Parking tile 52
    const oldSave = createInitialState({ worldLevel: 1 });
    oldSave.grid[PARKING_TILE_INDEX].building = { type: 'bar', level: 2, broken: false };
    const migrated = migrateSaveData(oldSave as unknown as Record<string, unknown>);
    expect(migrated.grid[PARKING_TILE_INDEX].building?.type).toBe('parking');
    expect(migrated.grid.some((t) => t.building?.type === 'bar' && t.building.level === 2)).toBe(true);
  });

  it('scales random event costs and profits upward with camp expansion and location tier', () => {
    const starter = createInitialState({ worldLevel: 1 });
    // Starter camp with a single Lvl 1 Bar on (3,1) => index 22 so campfire gastro revenue is active
    starter.grid[22].building = { type: 'bar', level: 1, broken: false };

    const expanded = createInitialState({ worldLevel: 4 });
    expanded.money = 50000;
    expanded.rating = 4.85;
    expanded.staff.gastro = true;
    // Upgrade existing parcels/meadows and add high-level Gastro, Shop, Glamping, and Premium Parcels on 7x9
    expanded.grid[15].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P1' };
    expanded.grid[16].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P2' };
    expanded.grid[22].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P3' };
    expanded.grid[23].building = { type: 'parcel_std', level: 3, broken: false, parcelCode: 'P4' };
    expanded.grid[19].building = { type: 'free_meadow', level: 3, broken: false, campers: 5 };
    expanded.grid[26].building = { type: 'free_meadow', level: 3, broken: false, campers: 5 };
    expanded.grid[34].building = { type: 'free_meadow', level: 3, broken: false, campers: 4 };
    expanded.grid[29].building = { type: 'bar', level: 3, broken: false };
    expanded.grid[30].building = { type: 'restaurant', level: 3, broken: false };
    expanded.grid[36].building = { type: 'shop', level: 3, broken: false };

    // 1. Campfire evening scales both cost and gastro profit, and always yields net profit when gastro exists
    const campfireStarter = resolveRandomEvent('acoustic_evening', starter);
    const campfireExpanded = resolveRandomEvent('acoustic_evening', expanded);
    expect(campfireStarter.costA).toBe(300);
    expect(campfireExpanded.costA).toBeGreaterThan(campfireStarter.costA * 2.5);
    expect(campfireExpanded.rewardA).toBeGreaterThan(campfireStarter.rewardA * 2.5);
    expect(campfireExpanded.rewardA).toBeGreaterThan(campfireExpanded.costA);

    const beforeCash = expanded.money;
    campfireExpanded.applyA(expanded);
    expect(expanded.money - beforeCash).toBe(campfireExpanded.rewardA - campfireExpanded.costA);

    // 2. Every other event also scales upward in cost or payout on an expanded camp
    for (const id of RANDOM_EVENT_IDS) {
      if (id === 'acoustic_evening') continue;
      const evStart = resolveRandomEvent(id, starter);
      const evExp = resolveRandomEvent(id, expanded);
      if (evStart.costA > 0) {
        expect(evExp.costA).toBeGreaterThan(evStart.costA);
      }
      if (evStart.rewardA > 0) {
        expect(evExp.rewardA).toBeGreaterThan(evStart.rewardA);
      }
    }
  });

  it('scales all 9 Gienio tasks and gifts upward with camp expansion', () => {
    const starter = createInitialState({ worldLevel: 1 });
    const expanded = createInitialState({ worldLevel: 4 });
    expanded.money = 40000;
    expanded.grid[15].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P1' };
    expanded.grid[16].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P2' };
    expanded.grid[29].building = { type: 'bar', level: 3, broken: false };
    expanded.grid[30].building = { type: 'restaurant', level: 3, broken: false };
    expanded.grid[36].building = { type: 'playground', level: 3, broken: false };
    expanded.grid[53].building = { type: 'sanitary', level: 3, broken: false, cleanliness: 70 };

    for (const id of GIENIO_PRANK_IDS) {
      const pStart = resolveGienioPrank(id, starter);
      const pExp = resolveGienioPrank(id, expanded);
      expect(pExp.rewardA).toBeGreaterThan(pStart.rewardA);
      if (pStart.rewardB > 0) {
        expect(pExp.rewardB).toBeGreaterThan(pStart.rewardB);
      }
      if (pStart.costA > 0) {
        expect(pExp.costA).toBeGreaterThan(pStart.costA);
      }
    }

    const before = expanded.money;
    const recPrank = resolveGienioPrank('potato_stamp_reception', expanded);
    recPrank.applyA(expanded);
    expect(expanded.money - before).toBe(recPrank.rewardA - recPrank.costA);
  });

  it('builds distinct map topologies, zone proportions, and starter setups across all 10 locations', () => {
    const signatures = new Set<string>();

    for (let lvl = 1; lvl <= LOCATIONS.length; lvl++) {
      const s = createInitialState({ worldLevel: lvl });
      const waterCount = s.grid.filter((t) => t.terrain === 'water').length;
      const treeCount = s.grid.filter((t) => t.terrain === 'tree').length;
      const freeTiles = s.grid.filter((t) => t.zone === 'free').length;
      const parcelTiles = s.grid.filter((t) => t.zone === 'parcel').length;

      // Essential entrance facilities always exist
      expect(s.grid.some((t) => t.building?.type === 'reception')).toBe(true);
      expect(s.grid.some((t) => t.building?.type === 'parking')).toBe(true);
      expect(s.grid.some((t) => t.building?.type === 'sanitary')).toBe(true);
      expect(s.grid.some((t) => t.building?.parcelCode === 'P1')).toBe(true);
      expect(s.grid.some((t) => t.building?.parcelCode === 'P2')).toBe(true);

      signatures.add(`${waterCount}:${treeCount}:${freeTiles}:${parcelTiles}`);
    }

    // Every single level 1..10 has a unique terrain & zone signature
    expect(signatures.size).toBe(10);

    // Level 5 Alpy VIP starts with a VIP Parcela Premium on P1
    const alps = createInitialState({ worldLevel: 5 });
    const p1 = alps.grid.find((t) => t.building?.parcelCode === 'P1');
    expect(p1?.building?.type).toBe('parcel_prem');
  });

  it('migrates an existing 6x8 (48-tile) Level 2 save into the 7x9 Masurian Peninsula layout without misaligned zones or lost buildings', () => {
    const grid48: Tile[] = Array.from({ length: 48 }, (_, idx) => {
      const r = Math.floor(idx / 6);
      const c = idx % 6;
      return {
        index: idx,
        r,
        c,
        terrain: r === 0 ? 'water' : r === 7 ? 'road' : 'grass',
        zone: r === 0 ? 'water' : r === 7 ? 'road' : c >= 4 ? 'free' : 'parcel',
        building: null
      };
    });
    grid48[6 * 6 + 1].building = { type: 'reception', level: 2, broken: false };
    grid48[6 * 6 + 2].building = { type: 'parking', level: 1, broken: false };
    grid48[6 * 6 + 3].building = { type: 'sanitary', level: 1, broken: false, cleanliness: 95 };
    grid48[2 * 6 + 4].building = { type: 'free_meadow', level: 1, broken: false, campers: 2 };
    // Player had built P3 Lvl 2 on old (1,4) => index 10 (which maps into eastern lake bay on 7x9)
    grid48[1 * 6 + 4].building = {
      type: 'parcel_prem',
      level: 2,
      broken: false,
      parcelCode: 'P3'
    };

    const rawLegacyLv2 = {
      version: 8,
      ownerName: 'Łukasz',
      worldLevel: 2,
      day: 9,
      money: 14200,
      grid: grid48,
      bookings: [
        {
          id: 'bk_mig_p3',
          guestName: 'Załoga #205',
          vehicleType: 'camper',
          tileIndex: 1 * 6 + 4,
          parcelCode: 'P3',
          parcelType: 'parcel_prem',
          startDay: 9,
          nights: 3,
          pricePerNight: 240,
          createdDay: 8,
          depositPaid: 250,
          depositRate: 0.35
        }
      ],
      pendingBookings: []
    };

    const migrated = migrateSaveData(rawLegacyLv2 as unknown as Record<string, unknown>);
    expect(migrated.grid).toHaveLength(63);
    expect(migrated.worldLevel).toBe(2);
    expect(migrated.money).toBe(14200);
    // Eastern lake bay tiles (1,5), (1,6), (2,6) on 7x9 are genuine water
    expect(migrated.grid[1 * 7 + 5].terrain).toBe('water');
    expect(migrated.grid[1 * 7 + 6].terrain).toBe('water');
    expect(migrated.grid[2 * 7 + 6].terrain).toBe('water');

    // Reception shifted cleanly to (7,2) => 51 and Parking to (7,3) => 52
    expect(migrated.grid[7 * 7 + 2].building?.type).toBe('reception');
    expect(migrated.grid[PARKING_TILE_INDEX].building?.type).toBe('parking');

    // Relocated P3 Lvl 2 parcel & its booking survived on a valid 'parcel' land tile
    const p3Tile = migrated.grid.find((t) => t.building?.parcelCode === 'P3');
    expect(p3Tile).toBeDefined();
    expect(p3Tile?.building?.level).toBe(2);
    expect(p3Tile?.zone).toBe('parcel');
    const p3Booking = migrated.bookings.find((b) => b.id === 'bk_mig_p3');
    expect(p3Booking?.tileIndex).toBe(p3Tile?.index);

    // Every parcel and free_meadow sits in its matching zone
    for (const t of migrated.grid) {
      if (t.building?.type === 'parcel_std' || t.building?.type === 'parcel_prem') {
        expect(t.zone).toBe('parcel');
      }
      if (t.building?.type === 'free_meadow') {
        expect(t.zone).toBe('free');
      }
    }
  });

  it('routes vehicles strictly along drawn roads (zero grass crossing) for every parcel tile across all 5 levels on 7x9', () => {
    for (const loc of LOCATIONS) {
      const s = createInitialState({ worldLevel: loc.level });
      const parcelZoneTiles = s.grid.filter((t) => t.zone === 'parcel' && t.r >= 1 && t.r <= 7);

      for (const tile of parcelZoneTiles) {
        // Parking (7,3) has its own dedicated apron route
        if (tile.index === PARKING_TILE_INDEX) continue;

        const route = computeRoadRouteFromGate(loc.biome.id, tile.index);
        expect(route.length).toBeGreaterThanOrEqual(2);

        // Every segment up to the roadside curb must lie 100% on a drawn road segment
        for (let i = 0; i < route.length - 2; i++) {
          expect(
            isSegmentOnBiomeRoad(loc.biome.id, route[i], route[i + 1]),
            `Level ${loc.level} (${loc.biome.id}) tile (${tile.r},${tile.c}) segment ${i} off-road`
          ).toBe(true);
        }

        // Final curb-to-pad turn must be <= 50px (directly from adjacent road edge into this tile) and orthogonal
        const curb = route[route.length - 2];
        const pad = route[route.length - 1];
        const pullInDist = Math.hypot(pad.x - curb.x, pad.y - curb.y);
        expect(
          pullInDist,
          `Level ${loc.level} (${loc.biome.id}) tile (${tile.r},${tile.c}) curb (${curb.x},${curb.y}) -> pad (${pad.x},${pad.y}) too far`
        ).toBeLessThanOrEqual(50.5);
        expect(Math.abs(pad.x - curb.x) < 0.5 || Math.abs(pad.y - curb.y) < 0.5).toBe(true);
      }
    }
  });

  it('supports storm-immune Glamping cabins, regional Rental revenue, seasonal festivals, and Trophy unlocks', () => {
    const state = createInitialState({ ownerName: 'Łukasz', worldLevel: 1 });
    // Build a Lvl 2 Glamping cabin on (3,1) => 22 and a Lvl 1 Rental marina on (1,4) => 11
    state.grid[22].building = { type: 'glamping', level: 2, broken: false, campers: 2 };
    state.grid[11].building = { type: 'rental', level: 1, broken: false };

    // Force heavy storm (weatherIndex = 4) and trigger pulse
    state.weatherIndex = 4;
    runSimulationPulse(state, () => 0.05);

    // Glamping never loses campers in a storm (in fact can check in up to Lvl 2 cap = 3)
    expect(state.grid[22].building?.campers).toBeGreaterThanOrEqual(2);
    // Rental still earns or stays ready; in fair weather (weatherIndex = 0) Rental earns ticket cash
    state.weatherIndex = 0;
    runSimulationPulse(state, () => 0.05);
    expect(state.todayFinance.rental).toBeGreaterThan(0);

    // End of day settles Glamping renewal revenue into closed lastDayFinance report
    runEndOfDay(state, () => 0.4);
    expect(state.lastDayFinance).not.toBeNull();
    expect(state.lastDayFinance?.glamping).toBeGreaterThan(0);

    // 28-day seasonal calendar cycles through Majówka (days 8-9), Szczyt lata (17-19), and Złoty Weekend (27-28)
    expect(getSeasonStatusForDay(1).active).toBeNull();
    expect(getSeasonStatusForDay(1).baseDemandMult).toBe(0.86);
    expect(getSeasonStatusForDay(1).upcoming.festival.id).toBe('majowka');
    expect(getSeasonStatusForDay(8).active?.id).toBe('majowka');
    expect(getSeasonStatusForDay(18).active?.id).toBe('wakacje_szczyt');
    expect(getSeasonStatusForDay(27).active?.id).toBe('zloty_weekend');
    expect(getSeasonStatusForDay(36).active?.id).toBe('majowka');

    // Trophies unlock cleanly without duplicates
    expect(state.unlockedTrophies).toEqual(
      expect.arrayContaining(['glamping_empire', 'water_admiral'])
    );
    state.day = 6;
    state.rating = 4.9;
    state.stats.walkerTipsCollected = 3;
    const newlyUnlocked = evaluateNewTrophies(state).map((t) => t.id);
    expect(newlyUnlocked).toEqual(
      expect.arrayContaining(['first_week', 'happy_strollers', 'five_stars'])
    );
    expect(state.unlockedTrophies).toEqual(
      expect.arrayContaining([
        'first_week',
        'glamping_empire',
        'water_admiral',
        'happy_strollers',
        'five_stars'
      ])
    );
    expect(evaluateNewTrophies(state)).toHaveLength(0);
  });

  it('sanitizes ownerName and addresses the owner by name in Gienio, events, reviews, and end-of-day reports', () => {
    expect(sanitizeOwnerName('  <script>Łukasz</script>  ')).toBe('scriptŁukasz/script');
    const state = createInitialState({ ownerName: 'Łukasz', worldLevel: 1 });

    const prank = resolveGienioPrank('pickle_jar_coins', state);
    expect(prank.peekLine).toContain('Łukasz');
    expect(prank.story).toContain('Łukasz');
    expect(prank.applyA(state).toast).toContain('Łukasz');

    const ev = resolveRandomEvent('acoustic_evening', state);
    expect(ev.desc).toContain('Łukasz');

    const dayRes = runEndOfDay(state, () => 0.5);
    expect(dayRes.toasts.some((t) => t.message.includes('Łukasz'))).toBe(true);
    expect(state.reviews[0].text).toContain('Łukasz');
  });

  it('detects new production builds from version.json while ignoring matching, dismissed, or offline responses', async () => {
    const mockFetchNew = async () =>
      ({
        ok: true,
        json: async () => ({ buildId: 'ffd580d-2000', builtAt: '2026-11-30T22:00:00Z' })
      }) as Response;

    // Different remote buildId -> signals update
    const found = await checkForAppUpdate({
      currentBuildId: '61051d7-1000',
      fetcher: mockFetchNew
    });
    expect(found).toEqual({ hasUpdate: true, remoteBuildId: 'ffd580d-2000' });

    // Identical buildId -> no update
    const same = await checkForAppUpdate({
      currentBuildId: 'ffd580d-2000',
      fetcher: mockFetchNew
    });
    expect(same).toEqual({ hasUpdate: false, remoteBuildId: 'ffd580d-2000' });

    // Dismissed buildId -> stays quiet until an even newer build arrives
    const dismissed = await checkForAppUpdate({
      currentBuildId: '61051d7-1000',
      dismissedBuildId: 'ffd580d-2000',
      fetcher: mockFetchNew
    });
    expect(dismissed).toEqual({ hasUpdate: false, remoteBuildId: 'ffd580d-2000' });

    // Offline / network failure -> fails gracefully without throwing
    const offline = await checkForAppUpdate({
      currentBuildId: '61051d7-1000',
      fetcher: async () => {
        throw new Error('Network offline');
      }
    });
    expect(offline).toEqual({ hasUpdate: false, remoteBuildId: null });
  });

  it('prevents gastro building spam from multiplying revenue on the same small crowd and penalizes sanitary overcrowding', () => {
    // 1. Duplicate Bar surcharge (+45% per extra copy) and shared guest wallet (1/N split)
    const oneBar = createInitialState({ worldLevel: 1 });
    oneBar.grid[22].building = { type: 'bar', level: 1, broken: false };
    expect(getDynamicBuildCost(oneBar, 'bar')).toBe(5500);

    const twoBars = createInitialState({ worldLevel: 1 });
    twoBars.grid[22].building = { type: 'bar', level: 1, broken: false };
    twoBars.grid[23].building = { type: 'bar', level: 1, broken: false };

    // With 5 guests (<= 8 single-bar cap), 2 Bars split the exact same 5 guests instead of multiplying revenue
    runSimulationPulse(oneBar, () => 0.1);
    runSimulationPulse(twoBars, () => 0.1);
    expect(twoBars.todayFinance.bar).toBeLessThanOrEqual(oneBar.todayFinance.bar + 2);

    // 2. Cramming 18 guests onto a single Lvl 1 Sanitary (cap 8) causes shower queues & drops rating
    const crowded = createInitialState({ ownerName: 'Łukasz', worldLevel: 1 });
    crowded.rating = 4.2;
    crowded.grid[19].building = { type: 'free_meadow', level: 3, broken: false, campers: 5 };
    crowded.grid[26].building = { type: 'free_meadow', level: 3, broken: false, campers: 5 };
    crowded.grid[33].building = { type: 'glamping', level: 3, broken: false, campers: 4 };
    const beforeRating = crowded.rating;
    runEndOfDay(crowded, () => 0.99);
    expect(crowded.rating).toBeLessThan(beforeRating);
    expect(crowded.reviews[0].text).toContain('kolejki pod prysznicami');
  });

  it('tracks 3-phase milestones, chest rewards, task progress ratios, and 3D world coordinate projection', () => {
    const state = createInitialState({ ownerName: 'Łukasz', worldLevel: 1 });
    expect(getPhaseStatus(state).phaseNumber).toBe(1);
    expect(getPhaseStatus(state).chestReady).toBe(false);
    expect(getMissionProgress(state, 0).label).toBe('0/1');

    // Complete all 3 steps of Phase 1 (3rd parcel, 3rd meadow/glamping, and a Bar)
    state.grid[22].building = { type: 'parcel_std', level: 1, broken: false, parcelCode: 'P3' };
    state.grid[20].building = { type: 'free_meadow', level: 1, broken: false, campers: 1 };
    state.grid[23].building = { type: 'bar', level: 1, broken: false };

    const p1Ready = getPhaseStatus(state);
    expect(p1Ready.phaseNumber).toBe(1);
    expect(p1Ready.completedSteps).toBe(3);
    expect(p1Ready.chestReady).toBe(true);

    const cashBefore = state.money;
    const claimed = claimReadyPhaseChest(state);
    expect(claimed?.ok).toBe(true);
    expect(state.money).toBe(cashBefore + p1Ready.chestReward);
    expect(getPhaseStatus(state).phaseNumber).toBe(2);

    // 3D world coordinate mapping aligns gate (350,805) to x=0 and center tile (4,3) to (0,0)
    expect(mapToWorld(350, 450)).toEqual({ x: 0, z: 0 });
    expect(tileRCtoWorld(4, 3)).toEqual({ x: 0, z: 0 });
    expect(mapToWorld(350, 805).x).toBe(0);

    // Level 1 3D river channel is visibly exposed (unobstructed by southern landmass) with kayaks & ripples
    const lv1Terrain = buildIsoTerrain(state, LOCATIONS[0].biome, () => false);
    expect(lv1Terrain.waterMeshes.length).toBeGreaterThanOrEqual(1);
    expect(lv1Terrain.waveStrips.length).toBeGreaterThanOrEqual(4);
    expect(lv1Terrain.boatGroups.length).toBeGreaterThanOrEqual(2);
    const riverMesh = lv1Terrain.waterMeshes[0];
    const riverTopY = riverMesh.position.y + riverMesh.scale.y / 2;
    expect(riverTopY).toBeGreaterThan(-0.02);
  });
});
