import { BUILDINGS } from '../config/buildings';
import { MISSIONS } from '../config/missions';
import { getSeasonStatusForDay } from '../config/seasons';
import { WEATHERS } from '../config/staffAndMarketing';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  canAdvanceLocation,
  formatMoney,
  getCurrentLocation,
  getDynamicBuildCost,
  getFreeZoneCapacity,
  sanitizeOwnerName
} from '../engine/economy';
import type { ToastNotice } from '../engine/simulation';
import type { BuildingType, GameState, TabId } from '../engine/types';
import { iconSvg } from './icons';

export function syncMapEveningState(state: GameState): void {
  const stage = document.getElementById('map-stage');
  if (stage) {
    stage.dataset.evening =
      state.dayProgress >= 0.72 || state.theme === 'night' ? 'true' : 'false';
  }
}

export function updateHUD(
  state: GameState,
  gameSpeed: number,
  buildModeType: BuildingType | null,
  currentTab: TabId
): void {
  const loc = getCurrentLocation(state);

  const ownerBadge = document.getElementById('hud-owner-badge');
  if (ownerBadge) {
    const cleanOwner = sanitizeOwnerName(state.ownerName);
    if (cleanOwner) {
      ownerBadge.textContent = `Gospodarz: ${cleanOwner}`;
      ownerBadge.hidden = false;
    } else {
      ownerBadge.textContent = '';
      ownerBadge.hidden = true;
    }
  }

  const moneyEl = document.getElementById('hud-money');
  if (moneyEl) {
    moneyEl.textContent = formatMoney(state.money);
  }

  const ratingEl = document.getElementById('hud-rating');
  if (ratingEl) {
    ratingEl.textContent = `${state.rating.toFixed(1)} / 5.0`;
  }

  const gateStars = document.getElementById('gate-stars-text');
  if (gateStars) {
    const fullStars = Math.max(1, Math.min(5, Math.round(state.rating)));
    gateStars.textContent = '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  const parcels = state.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel);
  const occupiedParcels = parcels.filter((t) =>
    Boolean(getActiveBookingForTile(state, t.index, state.day))
  ).length;
  const occParcelEl = document.getElementById('hud-occ-parcel');
  if (occParcelEl) {
    occParcelEl.textContent = `${occupiedParcels}/${parcels.length}`;
  }

  const freeTiles = state.grid.filter((t) => t.building?.type === 'free_meadow');
  const freeCampers = freeTiles.reduce((sum, t) => sum + (t.building?.campers || 0), 0);
  const freeCapacity = freeTiles.reduce(
    (sum, t) => sum + getFreeZoneCapacity(t.building?.level || 1),
    0
  );
  const occFreeEl = document.getElementById('hud-occ-free');
  if (occFreeEl) {
    occFreeEl.textContent = `${freeCampers}/${freeCapacity}`;
  }

  const dayEl = document.getElementById('hud-day');
  if (dayEl) {
    dayEl.textContent = `Dzień ${state.day} (${loc.shortName})`;
  }

  const progressEl = document.getElementById('hud-day-progress');
  if (progressEl) {
    const pct = Math.min(100, Math.round(state.dayProgress * 100));
    progressEl.style.width = `${pct}%`;
  }

  const seasonBadge = document.getElementById('hud-season-badge');
  if (seasonBadge) {
    const season = getSeasonStatusForDay(state.day);
    if (season.active) {
      seasonBadge.dataset.active = 'true';
      seasonBadge.textContent = `TRWA: ${season.active.shortTag}`;
    } else {
      seasonBadge.dataset.active = 'false';
      const d = season.upcoming.daysUntil;
      seasonBadge.textContent = `Za ${d} ${d === 1 ? 'dzień' : 'dni'}: ${season.upcoming.festival.shortTag}`;
    }
  }

  syncMapEveningState(state);

  const weather = WEATHERS[state.weatherIndex] || WEATHERS[0];
  const weatherIconEl = document.getElementById('hud-weather-icon');
  if (weatherIconEl) {
    weatherIconEl.innerHTML = iconSvg(weather.icon, 'ui-icon');
  }
  const weatherNameEl = document.getElementById('hud-weather-name');
  if (weatherNameEl) {
    weatherNameEl.textContent = weather.name;
  }
  const weatherOverlay = document.getElementById('weather-overlay');
  if (weatherOverlay) {
    weatherOverlay.className = `weather-overlay ${weather.overlayClass}`;
  }

  const levelBadge = document.getElementById('hud-level-badge');
  if (levelBadge) {
    levelBadge.textContent = `Lv${loc.level}`;
  }
  const readyBadge = document.getElementById('badge-level-ready');
  if (readyBadge) {
    readyBadge.hidden = !canAdvanceLocation(state);
  }

  // Speed buttons aria-pressed state
  [0, 1, 2].forEach((spd) => {
    const btn = document.getElementById(`btn-speed-${spd}`);
    if (btn) {
      btn.setAttribute('aria-pressed', spd === gameSpeed ? 'true' : 'false');
    }
  });

  document.body.dataset.paused = gameSpeed === 0 ? 'true' : 'false';
  document.body.dataset.motion = state.motionEnabled ? 'on' : 'off';
  document.documentElement.dataset.theme = state.theme;

  const themeBtn = document.getElementById('btn-theme-hud');
  if (themeBtn) {
    themeBtn.setAttribute(
      'aria-label',
      state.theme === 'night' ? 'Przełącz na motyw dzienny' : 'Przełącz na motyw nocny'
    );
    themeBtn.innerHTML = iconSvg(state.theme === 'night' ? 'sun' : 'moon', 'ui-icon');
  }

  // Badges on tabs
  const badgeBookings = document.getElementById('badge-bookings');
  if (badgeBookings) {
    if (state.pendingBookings.length > 0) {
      badgeBookings.textContent = String(state.pendingBookings.length);
      badgeBookings.hidden = false;
    } else {
      badgeBookings.hidden = true;
    }
  }

  const badgeReviews = document.getElementById('badge-reviews');
  if (badgeReviews) {
    badgeReviews.hidden = !state.unreadReviews;
  }

  // Mission banner & build mode banner
  const missionBar = document.getElementById('mission-bar');
  const buildBanner = document.getElementById('build-mode-banner');

  if (buildBanner) {
    if (buildModeType) {
      buildBanner.hidden = false;
      const lbl = document.getElementById('build-mode-label');
      if (lbl) {
        lbl.textContent = `${BUILDINGS[buildModeType].name} (${formatMoney(getDynamicBuildCost(state, buildModeType))})`;
      }
    } else {
      buildBanner.hidden = true;
    }
  }

  if (missionBar) {
    const shouldHide =
      state.missionBarHidden || state.missionIndex >= MISSIONS.length || Boolean(buildModeType);
    missionBar.hidden = shouldHide;
    if (!shouldHide) {
      const counter = document.getElementById('mission-counter');
      const text = document.getElementById('mission-text');
      const m = MISSIONS[state.missionIndex];
      if (counter) {
        counter.textContent = `Wyzwanie ${state.missionIndex + 1}/${MISSIONS.length} (+${formatMoney(m.reward)})`;
      }
      if (text) {
        text.textContent = m.text;
      }
    }
  }

  // Sync SPA page title for current context
  const tabTitles: Record<TabId, string> = {
    map: 'Mapa Kempingu',
    bookings: 'Rezerwacje Parceli',
    build: 'Katalog Budowy',
    manage: 'Cennik i Personel',
    office: 'Biuro i Finanse'
  };
  document.title = `${tabTitles[currentTab]} | Camping Tycoon (${loc.shortName})`;
}

export function showToast(message: string, type: ToastNotice['type'] = 'info'): void {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  const variant =
    type === 'success'
      ? 'toast-success'
      : type === 'warn'
        ? 'toast-warn'
        : type === 'error'
          ? 'toast-error'
          : '';
  el.className = `toast-item ${variant}`;
  el.textContent = message;
  container.appendChild(el);

  const politeRegion = document.getElementById('sr-announcer');
  if (politeRegion && (type === 'error' || type === 'warn')) {
    politeRegion.textContent = message;
  }

  window.setTimeout(() => {
    el.remove();
  }, 3400);
}
