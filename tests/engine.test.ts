import { describe, expect, it } from 'vitest';
import { LEGACY_SAVE_KEYS, SAVE_KEY } from '../src/config/constants';
import { RANDOM_EVENT_IDS, resolveRandomEvent } from '../src/config/eventsAndReviews';
import { GIENIO_PRANK_IDS, resolveGienioPrank } from '../src/config/gienio';
import { LOCATIONS } from '../src/config/locations';
import { computeRoadRouteFromGate, isSegmentOnBiomeRoad } from '../src/config/roadNetworks';
import { acceptBookingObject } from '../src/engine/bookings';
import {
  calculateBookingFinancials,
  countParkedCars,
  getDemolishRefund,
  getDynamicBuildCost,
  getParkingTile,
  sanitizeOwnerName
} from '../src/engine/economy';
import { countActiveGuests, runEndOfDay } from '../src/engine/simulation';
import {
  createInitialState,
  loadGameFromStorage,
  migrateSaveData,
  resetGameInStorage,
  saveGameToStorage
} from '../src/engine/state';
import type { BookingRequest } from '../src/engine/types';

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

  it('starts Day 1 with comfortable budget, zero starter surcharge, and active guests', () => {
    const state = createInitialState({ worldLevel: 1 });
    expect(state.money).toBe(8500);
    expect(getDynamicBuildCost(state, 'free_meadow')).toBe(1200);
    expect(getDynamicBuildCost(state, 'parcel_std')).toBe(1600);
    expect(getDynamicBuildCost(state, 'sanitary')).toBe(2200);
    expect(getDynamicBuildCost(state, 'bar')).toBe(2800);
    expect(countActiveGuests(state)).toBeGreaterThanOrEqual(5);
  });

  it('places Parking behind the barrier on tile 38 and migrates older saves safely', () => {
    const fresh = createInitialState({ worldLevel: 1 });
    const pTile = getParkingTile(fresh);
    expect(pTile?.index).toBe(38);
    expect(countParkedCars(fresh)).toEqual({ parked: 3, capacity: 4 });

    // Simulate an older save where the player had built a Bar on tile 38
    const oldSave = createInitialState({ worldLevel: 1 });
    oldSave.grid[38].building = { type: 'bar', level: 2, broken: false };
    const migrated = migrateSaveData(oldSave as unknown as Record<string, unknown>);
    expect(migrated.grid[38].building?.type).toBe('parking');
    expect(migrated.grid.some((t) => t.building?.type === 'bar' && t.building.level === 2)).toBe(true);
  });

  it('scales random event costs and profits upward with camp expansion and location tier', () => {
    const starter = createInitialState({ worldLevel: 1 });
    // Starter camp with a single Lvl 1 Bar so campfire gastro revenue is active
    starter.grid[21].building = { type: 'bar', level: 1, broken: false };

    const expanded = createInitialState({ worldLevel: 4 });
    expanded.money = 50000;
    expanded.rating = 4.85;
    expanded.staff.gastro = true;
    // Upgrade existing parcels/meadows and add high-level Gastro, Shop, and Premium Parcels
    expanded.grid[13].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P1' };
    expanded.grid[14].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P2' };
    expanded.grid[19].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P3' };
    expanded.grid[20].building = { type: 'parcel_std', level: 3, broken: false, parcelCode: 'P4' };
    expanded.grid[17].building = { type: 'free_meadow', level: 3, broken: false, campers: 5 };
    expanded.grid[29].building = { type: 'free_meadow', level: 3, broken: false, campers: 5 };
    expanded.grid[35].building = { type: 'free_meadow', level: 3, broken: false, campers: 4 };
    expanded.grid[21].building = { type: 'bar', level: 3, broken: false };
    expanded.grid[26].building = { type: 'restaurant', level: 3, broken: false };
    expanded.grid[27].building = { type: 'shop', level: 3, broken: false };

    // 1. Campfire evening scales both cost and gastro profit, and always yields net profit when gastro exists
    const campfireStarter = resolveRandomEvent('acoustic_evening', starter);
    const campfireExpanded = resolveRandomEvent('acoustic_evening', expanded);
    expect(campfireStarter.costA).toBe(275);
    expect(campfireExpanded.costA).toBeGreaterThan(campfireStarter.costA * 3);
    expect(campfireExpanded.rewardA).toBeGreaterThan(campfireStarter.rewardA * 3);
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
    expanded.grid[13].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P1' };
    expanded.grid[14].building = { type: 'parcel_prem', level: 3, broken: false, parcelCode: 'P2' };
    expanded.grid[21].building = { type: 'bar', level: 3, broken: false };
    expanded.grid[26].building = { type: 'restaurant', level: 3, broken: false };
    expanded.grid[27].building = { type: 'playground', level: 3, broken: false };
    expanded.grid[39].building = { type: 'sanitary', level: 3, broken: false, cleanliness: 70 };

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

  it('builds distinct map topologies, zone proportions, and starter setups across all 5 locations', () => {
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

    // Every single level 1..5 has a unique terrain & zone signature
    expect(signatures.size).toBe(5);

    // Level 5 Alpy VIP starts with a VIP Parcela Premium on P1
    const alps = createInitialState({ worldLevel: 5 });
    const p1 = alps.grid.find((t) => t.building?.parcelCode === 'P1');
    expect(p1?.building?.type).toBe('parcel_prem');
  });

  it('migrates an existing v8 Level 2 save into the Masurian Peninsula layout without misaligned zones or lost buildings', () => {
    // Simulate a v8 save on worldLevel 2 that still had the Lv 1 4+2 flat layout
    const legacyLv2 = createInitialState({ worldLevel: 1 });
    legacyLv2.version = 8;
    legacyLv2.worldLevel = 2;
    legacyLv2.day = 9;
    legacyLv2.money = 14200;
    // Player built an extra parcel on (1,4) (which becomes eastern lake bay in v9) and a meadow on (4,4)
    legacyLv2.grid[1 * 6 + 4].building = {
      type: 'parcel_prem',
      level: 2,
      broken: false,
      parcelCode: 'P3'
    };
    legacyLv2.bookings.push({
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
    });

    const migrated = migrateSaveData(legacyLv2 as unknown as Record<string, unknown>);
    expect(migrated.worldLevel).toBe(2);
    expect(migrated.money).toBe(14200);
    // Eastern lake bay tiles (1,4), (1,5), (2,5) are now genuine water
    expect(migrated.grid[1 * 6 + 4].terrain).toBe('water');
    expect(migrated.grid[1 * 6 + 5].terrain).toBe('water');
    expect(migrated.grid[2 * 6 + 5].terrain).toBe('water');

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

  it('routes vehicles strictly along drawn roads (zero grass crossing) for every parcel tile across all 5 levels', () => {
    for (const loc of LOCATIONS) {
      const s = createInitialState({ worldLevel: loc.level });
      const parcelZoneTiles = s.grid.filter((t) => t.zone === 'parcel' && t.r >= 1 && t.r <= 6);

      for (const tile of parcelZoneTiles) {
        // Parking (6,2) has its own dedicated apron route
        if (tile.r === 6 && tile.c === 2) continue;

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
});
