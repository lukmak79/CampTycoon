import type { PriceKey } from '../engine/types';

export const GRID_COLS = 7;
export const GRID_ROWS = 9;
export const FREE_ZONE_START_COL = 5;

export const SAVE_VERSION = 10;
export const SAVE_KEY = 'camping_tycoon_v6';
export const LEGACY_SAVE_KEYS = [
  'camping_tycoon_v5',
  'camping_tycoon_v4',
  'camping_tycoon_v3',
  'camping_tycoon_v2'
] as const;

export const DAY_DURATION_SEC = 28;
export const PULSE_INTERVAL_SEC = 2.2;

export const TREE_CLEAR_COST = 200;
export const REPAIR_COST = 250;
export const EMERGENCY_LOAN_AMOUNT = 3000;
export const EMERGENCY_LOAN_MAX = 6000;
export const EMERGENCY_DAILY_INTEREST_RATE = 0.04;

export const FAIR_PRICES: Record<PriceKey, number> = {
  parcel_std: 110,
  parcel_prem: 200,
  free_meadow: 50,
  glamping: 165,
  rental: 45,
  bar: 34,
  restaurant: 68,
  shop: 28
};

export const PRICE_SLIDER_CONFIG: Array<{
  key: PriceKey;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'parcel_std', label: 'Parcela Standard za noc', min: 60, max: 240, step: 10 },
  { key: 'parcel_prem', label: 'Parcela Premium za noc', min: 120, max: 380, step: 10 },
  { key: 'glamping', label: 'Domek / Glamping (doba)', min: 100, max: 320, step: 10 },
  { key: 'free_meadow', label: 'Free Zona (wjazd ekipy)', min: 25, max: 110, step: 5 },
  { key: 'rental', label: 'Wypożyczalnia (bilet sprzętowy)', min: 25, max: 95, step: 5 },
  { key: 'bar', label: 'Bar Kempingowy (średni rachunek)', min: 20, max: 80, step: 2 },
  { key: 'restaurant', label: 'Restauracja (średni obiad)', min: 40, max: 140, step: 5 },
  { key: 'shop', label: 'Sklepik (koszyk zakupów)', min: 15, max: 70, step: 2 }
];
