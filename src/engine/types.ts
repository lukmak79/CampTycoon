export type ZoneType = 'parcel' | 'free' | 'water' | 'road';
export type TerrainType = 'grass' | 'tree' | 'water' | 'road';
export type BuildingType =
  | 'reception'
  | 'parking'
  | 'parcel_std'
  | 'parcel_prem'
  | 'glamping'
  | 'free_meadow'
  | 'rental'
  | 'sanitary'
  | 'bar'
  | 'restaurant'
  | 'shop'
  | 'playground';

export type PriceKey =
  | 'parcel_std'
  | 'parcel_prem'
  | 'glamping'
  | 'free_meadow'
  | 'rental'
  | 'bar'
  | 'restaurant'
  | 'shop';
export type StaffId = 'cleaner' | 'handyman' | 'receptionist' | 'gastro';
export type MarketingId = 'social' | 'camper_portal' | 'gastro_fest';
export type WeatherId = 'sun' | 'heat' | 'cloudy' | 'rain' | 'storm';
export type VehicleType = 'camper' | 'caravan' | 'tent';
export type TabId = 'map' | 'bookings' | 'build' | 'manage' | 'office';
export type ThemeMode = 'day' | 'night';

export type IconName =
  | 'tent'
  | 'coins'
  | 'star'
  | 'caravan'
  | 'cabin'
  | 'kayak'
  | 'sun'
  | 'heat'
  | 'cloud'
  | 'rain'
  | 'storm'
  | 'pause'
  | 'mountain'
  | 'settings'
  | 'flag'
  | 'close'
  | 'map'
  | 'calendar'
  | 'hammer'
  | 'sliders'
  | 'briefcase'
  | 'zoomIn'
  | 'zoomOut'
  | 'tree'
  | 'seedling'
  | 'wrench'
  | 'arrowUp'
  | 'trash'
  | 'lock'
  | 'sparkles'
  | 'broom'
  | 'bell'
  | 'kitchen'
  | 'shower'
  | 'drink'
  | 'utensils'
  | 'basket'
  | 'children'
  | 'reception'
  | 'parking'
  | 'book'
  | 'trophy'
  | 'volumeOn'
  | 'volumeOff'
  | 'moon'
  | 'motion'
  | 'backspace'
  | 'check'
  | 'alert'
  | 'credit'
  | 'chest'
  | 'cards'
  | 'centerCam';

export interface BiomePalette {
  id: 'river' | 'lake' | 'baltic' | 'mountains' | 'alps';
  waterStops: [string, string, string];
  shoreStops: [string, string];
  foamColor: string;
  parcelGrassPrimary: string;
  parcelGrassStripe: string;
  freeMeadowStops: [string, string, string];
  contourStroke: string;
  boatVariant: 'kayak' | 'sailboat' | 'cutter' | 'raft' | 'yacht';
  shoreFeature: 'reeds' | 'marina' | 'windbreaks' | 'boulders' | 'peaks';
  treePalette: [string, string, string, string];
  placePhrase: string;
  rentalRegionalName: string;
}

export interface LocationDef {
  level: number;
  name: string;
  shortName: string;
  waterLabel: string;
  buyoutCost: number;
  reqReceptionLvl: number;
  reqRating: number;
  costMult: number;
  upkeepMult: number;
  taxRate: number;
  weatherHarshness: number;
  priceStrictness: number;
  startMoney: number;
  layoutSummary: string;
  perkTitle: string;
  perkDesc: string;
  waterTiles: Array<[number, number]>;
  freeTiles: Array<[number, number]>;
  treeTiles: Array<[number, number]>;
  starterParcels: Array<{ r: number; c: number; type: 'parcel_std' | 'parcel_prem' }>;
  starterMeadows: Array<{ r: number; c: number; campers: number }>;
  desc: string;
  biome: BiomePalette;
}

export interface BuildingDef {
  id: BuildingType;
  name: string;
  icon: IconName;
  zone: 'parcel' | 'free' | 'any';
  desc: string;
  cost: number;
  upkeep: number;
  reqReceptionLvl?: number;
  canBuild: boolean;
  canDemolish: boolean;
  isParcel?: boolean;
  isFreeZone?: boolean;
  isGlamping?: boolean;
  isRental?: boolean;
  isGastro?: boolean;
  levelNames: [string, string, string];
  upgradeCosts: [number, number, number];
  levelPerks: [string, string, string];
}

export interface BuildingInstance {
  type: BuildingType;
  level: number;
  broken: boolean;
  parcelCode?: string;
  campers?: number;
  cleanliness?: number;
}

export interface Tile {
  index: number;
  r: number;
  c: number;
  terrain: TerrainType;
  zone: ZoneType;
  building: BuildingInstance | null;
}

export interface BookingRequest {
  id: string;
  guestName: string;
  vehicleType: VehicleType;
  tileIndex: number;
  parcelCode: string;
  parcelType: BuildingType;
  startDay: number;
  nights: number;
  pricePerNight: number;
  createdDay: number;
}

export interface ActiveBooking extends BookingRequest {
  depositPaid: number;
  depositRate: number;
}

export interface ReviewItem {
  day: number;
  author: string;
  stars: number;
  text: string;
}

export interface FinanceDay {
  day?: number;
  parcel: number;
  glamping: number;
  free: number;
  parking: number;
  rental: number;
  bar: number;
  restaurant: number;
  shop: number;
  upkeep: number;
  staff: number;
  utilities: number;
  tax: number;
  loanInterest: number;
}

export interface CareerRecord {
  level: number;
  name: string;
  days: number;
  rating: number;
  totalRevenue: number;
}

export interface GameStats {
  acceptedBookings: number;
  totalRevenue: number;
  treesCleared: number;
  upgradesDone: number;
  marketingLaunched: number;
  gienioVisits?: number;
  walkerTipsCollected?: number;
  maxSingleDayRevenue?: number;
}

export interface ActiveMarketing {
  id: MarketingId;
  name: string;
  daysLeft: number;
}

export interface GameState {
  version: number;
  ownerName: string;
  worldLevel: number;
  careerHistory: CareerRecord[];
  unlockedTrophies: string[];
  claimedPhaseChests: string[];
  money: number;
  emergencyDebt: number;
  day: number;
  dayProgress: number;
  rating: number;
  weatherIndex: number;
  nextParcelNum: number;
  grid: Tile[];
  prices: Record<PriceKey, number>;
  staff: Record<StaffId, boolean>;
  autoAcceptBookings: boolean;
  marketing: ActiveMarketing | null;
  pendingBookings: BookingRequest[];
  bookings: ActiveBooking[];
  reviews: ReviewItem[];
  unreadReviews: boolean;
  todayFinance: FinanceDay;
  lastDayFinance: FinanceDay | null;
  missionIndex: number;
  missionBarHidden: boolean;
  soundEnabled: boolean;
  motionEnabled: boolean;
  theme: ThemeMode;
  stats: GameStats;
}
