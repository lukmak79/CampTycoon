import type { IconName, MarketingId, StaffId, WeatherId } from '../engine/types';

export interface StaffDef {
  id: StaffId;
  name: string;
  icon: IconName;
  dailyCost: number;
  desc: string;
}

export const STAFF_DEFS: Record<StaffId, StaffDef> = {
  cleaner: {
    id: 'cleaner',
    name: 'Pani Sprzątająca',
    icon: 'broom',
    dailyCost: 165,
    desc: 'Regularnie doczyszcza sanitariaty w trakcie dnia i chroni ocenę higieny.'
  },
  handyman: {
    id: 'handyman',
    name: 'Konserwator',
    icon: 'wrench',
    dailyCost: 175,
    desc: 'Natychmiast usuwa usterki techniczne na parcelach i w budynkach usługowych.'
  },
  receptionist: {
    id: 'receptionist',
    name: 'Recepcjonista',
    icon: 'bell',
    dailyCost: 195,
    desc: 'Odblokowuje automatyczną akceptację rezerwacji i zwiększa napływ zapytań o 20%.'
  },
  gastro: {
    id: 'gastro',
    name: 'Obsługa Gastro',
    icon: 'kitchen',
    dailyCost: 225,
    desc: 'Podnosi wydajność Baru Kempingowego i Restauracji z 55% do pełnych 100%.'
  }
};

export interface MarketingDef {
  id: MarketingId;
  name: string;
  cost: number;
  duration: number;
  bonusDesc: string;
}

export const MARKETING_DEFS: MarketingDef[] = [
  {
    id: 'social',
    name: 'Kampania w mediach społecznościowych',
    cost: 1100,
    duration: 3,
    bonusDesc: '+30% zapytań o rezerwacje i gości na Free Zonie przez 3 dni'
  },
  {
    id: 'camper_portal',
    name: 'Wyróżnienie w katalogu kamperowym',
    cost: 2100,
    duration: 4,
    bonusDesc: '+45% zapytań na Parcele Standard i Premium przez 4 dni'
  },
  {
    id: 'gastro_fest',
    name: 'Weekend kulinarny i ognisko',
    cost: 1600,
    duration: 3,
    bonusDesc: '+35% obrotów w Barze i Restauracji przez 3 dni'
  }
];

export interface WeatherDef {
  id: WeatherId;
  name: string;
  icon: IconName;
  freeMult: number;
  gastroMult: number;
  overlayClass: string;
}

export const WEATHERS: WeatherDef[] = [
  { id: 'sun', name: 'Słonecznie', icon: 'sun', freeMult: 1.25, gastroMult: 1.15, overlayClass: 'weather-sun' },
  { id: 'heat', name: 'Upał 32°C', icon: 'heat', freeMult: 1.35, gastroMult: 1.4, overlayClass: 'weather-heat' },
  { id: 'cloudy', name: 'Pochmurno', icon: 'cloud', freeMult: 0.9, gastroMult: 1.0, overlayClass: 'weather-cloudy' },
  { id: 'rain', name: 'Deszcz', icon: 'rain', freeMult: 0.45, gastroMult: 0.85, overlayClass: 'weather-rain' },
  { id: 'storm', name: 'Burza', icon: 'storm', freeMult: 0.25, gastroMult: 0.7, overlayClass: 'weather-storm' }
];

export const SIMULATED_GUEST_GROUPS = [
  'Załoga #104 (rodzina z przyczepą)',
  'Załoga #208 (kamper 2+2)',
  'Załoga #312 (namiot turystyczny)',
  'Załoga #119 (van podróżniczy)',
  'Załoga #405 (para biwakowa)',
  'Załoga #227 (ekipa kajakowa)',
  'Załoga #510 (kamper z rowerami)',
  'Załoga #334 (rodzina z dziećmi)',
  'Załoga #142 (klub karawaningowy)',
  'Załoga #418 (wyprawa weekendowa)',
  'Załoga #265 (turystyka górska)',
  'Załoga #389 (załoga długodystansowa)'
];
