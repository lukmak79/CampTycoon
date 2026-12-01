import { BUILDINGS } from '../config/buildings';
import { getMissionProgress, MISSIONS } from '../config/missions';
import { getPhaseStatus } from '../config/phases';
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
  const isEvening = state.dayProgress >= 0.72 || state.theme === 'night' ? 'true' : 'false';
  const viewport = document.getElementById('iso-viewport');
  if (viewport) {
    viewport.dataset.evening = isEvening;
  }
  const legacyStage = document.getElementById('map-stage');
  if (legacyStage) {
    legacyStage.dataset.evening = isEvening;
  }
}

export function updateHUD(
  state: GameState,
  gameSpeed: number,
  buildModeType: BuildingType | null,
  currentTab: TabId | null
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

  const season = getSeasonStatusForDay(state.day);
  const seasonBadge = document.getElementById('hud-season-badge');
  if (seasonBadge) {
    if (season.active) {
      seasonBadge.dataset.active = 'true';
      seasonBadge.textContent = `TRWA: ${season.active.shortTag}`;
    } else {
      seasonBadge.dataset.active = 'false';
      const d = season.upcoming.daysUntil;
      seasonBadge.textContent = `Za ${d} ${d === 1 ? 'dzień' : 'dni'}: ${season.upcoming.festival.shortTag}`;
    }
  }

  // Bottom dock promo timer pill (like the purple boost timer in the screenshot)
  const promoPill = document.getElementById('dock-promo-pill');
  if (promoPill) {
    if (state.marketing) {
      promoPill.hidden = false;
      promoPill.textContent = `PROMO: ${state.marketing.daysLeft}d`;
    } else if (season.active) {
      promoPill.hidden = false;
      promoPill.textContent = season.active.shortTag;
    } else {
      promoPill.hidden = true;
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

  // Phase Milestone Bar & Reward Chest
  const phase = getPhaseStatus(state);
  const phaseNumEl = document.getElementById('phase-num-label');
  const phaseFillEl = document.getElementById('phase-fill');
  const phaseStepTxt = document.getElementById('phase-step-text');
  const check1 = document.getElementById('phase-check-1');
  const check2 = document.getElementById('phase-check-2');
  const chestBtn = document.getElementById('btn-phase-chest');

  if (phaseNumEl) {
    phaseNumEl.textContent = `${phase.phaseNumber}/3`;
  }
  if (phaseFillEl) {
    const pct = Math.round((phase.completedSteps / phase.totalSteps) * 100);
    phaseFillEl.style.width = `${pct}%`;
  }
  if (phaseStepTxt) {
    phaseStepTxt.textContent = phase.allPhasesClaimedOnLevel
      ? 'UKOŃCZONO'
      : `${phase.completedSteps}/${phase.totalSteps}`;
  }
  if (check1) check1.dataset.done = phase.completedSteps >= 1 ? 'true' : 'false';
  if (check2) check2.dataset.done = phase.completedSteps >= 2 ? 'true' : 'false';
  if (chestBtn) {
    chestBtn.dataset.ready = phase.chestReady ? 'true' : 'false';
    chestBtn.setAttribute(
      'aria-label',
      phase.chestReady
        ? `Odbierz Skrzynię Etapu ${phase.phaseNumber}/3 (+${formatMoney(phase.chestReward)})`
        : `Etap ${phase.phaseNumber}/3 (${phase.phaseTitle}): wykonano ${phase.completedSteps} z 3 celów`
    );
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

  // Badges on dock tabs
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

  // Floating Goal Card & Build Mode Banner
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
      const fill = document.getElementById('mission-progress-fill');
      const progLbl = document.getElementById('mission-progress-label');
      const m = MISSIONS[state.missionIndex];
      const prog = getMissionProgress(state, state.missionIndex);
      if (counter) {
        counter.textContent = `Wyzwanie ${state.missionIndex + 1}/${MISSIONS.length} (+${formatMoney(m.reward)})`;
      }
      if (text) {
        text.textContent = m.text;
      }
      if (fill) {
        fill.style.width = `${prog.pct}%`;
      }
      if (progLbl) {
        progLbl.textContent = prog.label;
      }
    }
  }

  const tabTitles: Record<TabId, string> = {
    map: 'Stan Pola',
    bookings: 'Rezerwacje Parceli',
    build: 'Katalog Budowy',
    manage: 'Cennik i Personel',
    office: 'Biuro i Puchary'
  };
  const titlePrefix = currentTab ? tabTitles[currentTab] : 'Makieta 3D';
  document.title = `${titlePrefix} | Camping Tycoon 3D (${loc.shortName})`;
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
