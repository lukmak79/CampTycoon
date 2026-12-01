import './styles/main.css';

import { playSound } from './audio/sound';
import { BUILDINGS } from './config/buildings';
import {
  BANANA_SUMMON_COOLDOWN_DAYS,
  DAY_DURATION_SEC,
  PULSE_INTERVAL_SEC
} from './config/constants';
import type { RandomEventDef } from './config/eventsAndReviews';
import {
  pickScaledGienioPrank,
  resolveGienioPrank,
  type GienioPrank
} from './config/gienio';
import { claimReadyPhaseChest, getPhaseStatus } from './config/phases';
import { MARKETING_DEFS, STAFF_DEFS } from './config/staffAndMarketing';
import {
  acceptBookingById,
  generateBookingRequest,
  rejectBookingById
} from './engine/bookings';
import {
  canAdvanceLocation,
  canBuildOnTile,
  formatMoney,
  getCurrentLocation,
  getDemolishRefund,
  getDynamicBuildCost,
  getNextLocation,
  getOwnerAddress,
  getReceptionLevel,
  getRepairCost,
  getSanitaryCleanCost,
  getTreeClearCost,
  getUpgradeCost,
  sanitizeOwnerName
} from './engine/economy';
import {
  checkMissions,
  countActiveGuests,
  repayEmergencyLoan,
  runEndOfDay,
  runSimulationPulse,
  takeEmergencyLoan,
  vehicleTypeToTrafficKind,
  type FloatingBubble
} from './engine/simulation';
import {
  createInitialState,
  exportSaveJson,
  findLegacySave,
  importSaveJson,
  loadGameFromStorage,
  PARKING_TILE_INDEX,
  resetGameInStorage,
  saveGameToStorage
} from './engine/state';
import type {
  BuildingType,
  GameState,
  MarketingId,
  PriceKey,
  StaffId,
  TabId
} from './engine/types';
import {
  reloadToFreshBuild,
  startAutoUpdateMonitor,
  stripCacheBustParamFromUrl,
  type UpdateMonitorHandle
} from './engine/versionCheck';
import { showToast, syncMapEveningState, updateHUD } from './render/hudRenderer';
import { iconSvg } from './render/icons';
import {
  closeModalDialog,
  initModalLightDismissFallback,
  openBuildingModal,
  openConfirmDemolishModal,
  openConfirmResetModal,
  openEmptyTileModal,
  openGienioModal,
  openMissionsModal,
  openPrestigeModal,
  openRandomEventModal,
  openSettingsModal,
  openStaffQuickModal,
  openTreeModal,
  openUpgradeLegendModal,
  updateOpenModalAffordabilityInPlace
} from './render/modals';
import {
  applyBiomeToMapSVG,
  renderMap,
  spawnFloatingText
} from './render/mapRenderer';
import {
  renderActiveTabPanel,
  updateAffordableButtonsInPlace,
  updateOfficePanelLiveInPlace,
  updatePriceSliderLiveDOM
} from './render/panelsRenderer';
import {
  clearTraffic,
  enqueueTrafficEvents,
  setActiveTrafficBiome,
  updateAndRenderTraffic
} from './render/trafficSystem';
import {
  claimActiveWalkerTip,
  clearWalkers,
  updateAndRenderWalkers
} from './render/walkerSystem';
import {
  initIsoWorld,
  rebuildIsoScene,
  renderIsoFrame,
  resetIsoCamera,
  spawnFloating3DText,
  spawnFloatingViewportText,
  stepIsoZoom,
  syncWorldMarkersDOM
} from './render3d/isoWorld';

type ViewMode = '3d' | '2d';
const VIEW_MODE_STORAGE_KEY = 'camptycoon_view_mode';

function loadViewMode(): ViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === '2d' ? '2d' : '3d';
  } catch {
    return '3d';
  }
}

let state: GameState;
let currentTab: TabId | null = null;
let buildModeType: BuildingType | null = null;
let mapZoomed = false;
let viewMode: ViewMode = loadViewMode();
let gameSpeed = 1;
let lastFrameTime = performance.now();
let tickAccumulator = 0;

let isUnlocked = false;
let activeEvent: RandomEventDef | null = null;
let speedBeforeEvent = 1;

let activeGienioPrank: GienioPrank | null = null;
let gienioModalOpen = false;
let gienioCooldownSec = 115;
let gienioHideSec = 0;
let lastGienioId = '';
let lastBananaSummonDay = -10;
let ambientTrafficSec = 24;
let updateMonitor: UpdateMonitorHandle;

export function getUpdateMonitorForTests(): UpdateMonitorHandle {
  return updateMonitor;
}

function showUpdateBanner(remoteBuildId: string): void {
  const banner = document.getElementById('update-banner');
  if (!banner) return;
  const titleEl = document.getElementById('update-banner-title');
  if (titleEl && state) {
    const cleanOwner = sanitizeOwnerName(state.ownerName);
    titleEl.textContent = cleanOwner
      ? `Dostępna jest nowa wersja gry, ${cleanOwner}!`
      : 'Dostępna jest nowa wersja gry!';
  }
  banner.dataset.buildId = remoteBuildId;
  const wasHidden = banner.hidden;
  banner.hidden = false;
  if (wasHidden && isUnlocked && state) {
    playSound('click', state.soundEnabled);
  }
}

async function handleManualUpdateCheck(): Promise<void> {
  if (!updateMonitor) return;
  const res = await updateMonitor.triggerCheck(true);
  if (res.status === 'update_found') {
    closeModalDialog();
    showToast(
      'Znaleziono nową wersję gry! Kliknij „Zapisz i odśwież” na pasku u góry.',
      'success'
    );
  } else if (res.status === 'up_to_date') {
    showToast(`Masz najnowszą wersję gry, ${getOwnerAddress(state)}!`, 'success');
  } else {
    showToast(
      'Brak nowszej wersji lub gra działa w lokalnym trybie deweloperskim.',
      'info'
    );
  }
}

function isMotionAllowed(): boolean {
  if (!state || !state.motionEnabled) return false;
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }
  return true;
}

function getMapExtraState(): {
  gienioPeeking: boolean;
  canSummonGienio: boolean;
  nextBananaDay: number;
} {
  const nextBananaDay = lastBananaSummonDay + BANANA_SUMMON_COOLDOWN_DAYS;
  return {
    gienioPeeking: Boolean(activeGienioPrank && !gienioModalOpen),
    canSummonGienio: Boolean(state && state.day >= nextBananaDay && !activeGienioPrank),
    nextBananaDay
  };
}

function syncGienioPeekWidget(): void {
  const btn = document.getElementById('gienio-peek-btn');
  const bubble = document.getElementById('gienio-peek-bubble');
  if (!btn) return;
  if (activeGienioPrank && !gienioModalOpen) {
    if (bubble) bubble.textContent = activeGienioPrank.peekLine;
    btn.hidden = false;
  } else {
    btn.hidden = true;
  }
}

function spawnGienioVisit(openImmediately = false): void {
  const chosen = pickScaledGienioPrank(state, lastGienioId);
  lastGienioId = chosen.id;
  activeGienioPrank = chosen;
  gienioHideSec = 18;
  playSound('gienio', state.soundEnabled);
  syncGienioPeekWidget();

  if (openImmediately) {
    openGienioEncounter();
    return;
  }

  if (currentTab === 'map') {
    renderActiveTabPanel(state, currentTab, getMapExtraState());
  }
  if (typeof window !== 'undefined' && window.innerWidth < 960 && currentTab !== 'map') {
    showToast(
      `${getOwnerAddress(state)}, Gienio zagląda na kemping! Zajrzyj na Mapę!`,
      'info'
    );
  }
}

function openGienioEncounter(): void {
  if (!activeGienioPrank) return;
  activeGienioPrank = resolveGienioPrank(activeGienioPrank.id, state);
  gienioModalOpen = true;
  speedBeforeEvent = gameSpeed || 1;
  setGameSpeed(0);
  syncGienioPeekWidget();
  openGienioModal(activeGienioPrank);
  if (currentTab === 'map') {
    renderActiveTabPanel(state, currentTab, getMapExtraState());
  }
}

function applyViewModeDOM(): void {
  const workspace = document.getElementById('main-workspace');
  const isoViewport = document.getElementById('iso-viewport');
  const mapViewport = document.getElementById('map-viewport');
  const btn = document.getElementById('btn-view-mode');

  if (workspace) workspace.dataset.viewMode = viewMode;
  if (isoViewport) isoViewport.hidden = viewMode !== '3d';
  if (mapViewport) mapViewport.hidden = viewMode !== '2d';
  if (btn) {
    const is2d = viewMode === '2d';
    btn.textContent = is2d ? '3D' : '2D';
    btn.setAttribute('aria-pressed', is2d ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      is2d ? 'Przełącz na widok 3D izometryczny' : 'Przełącz na widok 2D z góry'
    );
    btn.title = is2d ? 'Przełącz na widok 3D' : 'Przełącz na widok 2D z góry';
  }
}

function syncActiveMapScene(): void {
  if (viewMode === '2d') {
    applyBiomeToMapSVG(state);
    renderMap(state, buildModeType);
  } else {
    rebuildIsoScene(state, buildModeType);
  }
}

function spawnActiveFloatingText(
  tileIndex: number,
  text: string,
  tone: FloatingBubble['tone'] = 'amber'
): void {
  if (viewMode === '2d') {
    spawnFloatingText(state, tileIndex, text, tone);
  } else {
    spawnFloating3DText(state, tileIndex, text, tone);
  }
}

function syncZoomButton(): void {
  const zoomBtn = document.getElementById('btn-zoom');
  const viewport = document.getElementById('iso-viewport');
  const mapStage = document.getElementById('map-stage');
  if (viewport) {
    viewport.dataset.zoomed = mapZoomed ? 'true' : 'false';
  }
  if (mapStage) {
    mapStage.dataset.zoomed = mapZoomed ? 'true' : 'false';
  }
  if (zoomBtn) {
    zoomBtn.setAttribute('aria-pressed', mapZoomed ? 'true' : 'false');
    zoomBtn.setAttribute(
      'aria-label',
      mapZoomed ? 'Wyśrodkuj i oddal makietę' : 'Przybliż makietę'
    );
    zoomBtn.innerHTML = iconSvg(mapZoomed ? 'centerCam' : 'zoomIn', 'ui-icon');
  }
}

function refreshAllUI(): void {
  setActiveTrafficBiome(getCurrentLocation(state).biome.id);
  syncActiveMapScene();
  updateHUD(state, gameSpeed, buildModeType, currentTab);
  renderActiveTabPanel(state, currentTab, getMapExtraState());
  syncZoomButton();
  syncGienioPeekWidget();
}

function setGameSpeed(speed: number): void {
  gameSpeed = speed;
  updateHUD(state, gameSpeed, buildModeType, currentTab);
}

function switchTab(tab: TabId | null, focusTabBtn = false): void {
  currentTab = tab;
  if (tab !== null && buildModeType) {
    buildModeType = null;
  }
  if (tab === 'office') {
    state.unreadReviews = false;
  }

  const tabButtons = document.querySelectorAll<HTMLButtonElement>('#main-tablist [role="tab"]');
  tabButtons.forEach((btn, idx) => {
    const isSel = tab !== null && btn.dataset.tab === tab;
    btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
    btn.tabIndex = isSel || (tab === null && idx === 0) ? 0 : -1;
    if (isSel && focusTabBtn) {
      btn.focus();
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });

  rebuildIsoScene(state, buildModeType);
  renderActiveTabPanel(state, currentTab, getMapExtraState());
  updateHUD(state, gameSpeed, buildModeType, currentTab);
}

function runMissionCheckWithFeedback(): void {
  const notices = checkMissions(state);
  if (notices.length > 0) {
    playSound('cash', state.soundEnabled);
    notices.forEach((n) => showToast(n.message, n.type));
  }
}

function handleTileActivation(index: number): void {
  const tile = state.grid[index];
  if (!tile || tile.terrain === 'water' || tile.terrain === 'road') return;

  if (buildModeType) {
    if (canBuildOnTile(buildModeType, tile)) {
      const def = BUILDINGS[buildModeType];
      const cost = getDynamicBuildCost(state, buildModeType);
      if (state.money < cost) {
        playSound('error', state.soundEnabled);
        showToast('Brak wystarczających środków na budowę!', 'error');
        return;
      }
      state.money -= cost;
      tile.building = {
        type: buildModeType,
        level: 1,
        broken: false,
        ...(def.isParcel ? { parcelCode: `P${state.nextParcelNum++}` } : {}),
        ...(def.isFreeZone || def.isGlamping ? { campers: 0 } : {}),
        ...(buildModeType === 'sanitary' ? { cleanliness: 100 } : {})
      };

      playSound('build', state.soundEnabled);
      spawnActiveFloatingText(index, `-${formatMoney(cost)}`, 'rose');
      showToast(`Zbudowano obiekt: ${def.name}`, 'success');
      buildModeType = null;
      runMissionCheckWithFeedback();
      refreshAllUI();
      saveGameToStorage(state);
    } else {
      playSound('error', state.soundEnabled);
      showToast('Wybrana działka nie pasuje do strefy lub wymaga wycięcia drzew.', 'warn');
    }
    return;
  }

  playSound('click', state.soundEnabled);
  if (tile.terrain === 'tree') {
    openTreeModal(state, tile);
  } else if (tile.building) {
    openBuildingModal(state, tile);
  } else {
    openEmptyTileModal(tile);
  }
}

/* ================= OWNER WELCOME SCREEN CONTROLLER ================= */

function setAppShellInert(inert: boolean): void {
  const shell = document.getElementById('app-shell') as HTMLElement | null;
  if (!shell) return;
  shell.inert = inert;
}

function linkInputError(input: HTMLInputElement, shown: boolean): void {
  const errorId = input.dataset.error;
  if (!errorId) return;
  const ids = (input.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length > 0) {
    input.setAttribute('aria-describedby', ids.join(' '));
  } else {
    input.removeAttribute('aria-describedby');
  }
}

function validateOwnerInput(input: HTMLInputElement, showErrorState: boolean): string | null {
  const cleaned = sanitizeOwnerName(input.value);
  const valid = cleaned.length >= 2;
  input.setCustomValidity(
    valid ? '' : 'Podaj swoje imię (co najmniej 2 znaki).'
  );

  if (showErrorState) {
    input.classList.toggle('user-invalid-fallback', !valid);
    input.classList.toggle('user-valid-fallback', valid);
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    linkInputError(input, !valid);
  } else if (valid) {
    input.classList.remove('user-invalid-fallback');
    input.classList.add('user-valid-fallback');
    input.setAttribute('aria-invalid', 'false');
    linkInputError(input, false);
  }

  return valid ? cleaned : null;
}

function unlockWelcomeScreen(silent = false): void {
  isUnlocked = true;
  if (!silent) {
    playSound('cash', state.soundEnabled);
  }
  const welcomeScreen = document.getElementById('welcome-screen');
  if (welcomeScreen) welcomeScreen.hidden = true;
  setAppShellInert(false);
  refreshAllUI();
  lastFrameTime = performance.now();
  enqueueTrafficEvents(
    [{ direction: 'in', vehicle: 'car', targetTileIndex: PARKING_TILE_INDEX }],
    isMotionAllowed()
  );
  if (!silent) {
    showToast(
      `Witaj na swoim kempingu, ${getOwnerAddress(state)}! Pierwsi goście już wjeżdżają za szlaban!`,
      'success'
    );
  }
}

function openWelcomeScreen(prefill = ''): void {
  isUnlocked = false;
  closeModalDialog();
  const welcomeScreen = document.getElementById('welcome-screen');
  const input = document.getElementById('owner-name-input') as HTMLInputElement | null;
  if (input) {
    input.value = prefill;
    input.setCustomValidity('');
    input.classList.remove('user-invalid-fallback', 'user-valid-fallback');
    input.setAttribute('aria-invalid', 'false');
    linkInputError(input, false);
  }
  if (welcomeScreen) welcomeScreen.hidden = false;
  setAppShellInert(true);
  input?.focus();
}

function initWelcomeScreen(): void {
  const existingName = sanitizeOwnerName(state.ownerName);
  if (existingName.length >= 2) {
    state.ownerName = existingName;
    unlockWelcomeScreen(true);
    return;
  }
  openWelcomeScreen('');
}

/* ================= EVENT DELEGATION ================= */

function bindEvents(): void {
  // Welcome screen form validation (validate on blur/submit, clear error on input)
  const welcomeForm = document.getElementById('owner-welcome-form') as HTMLFormElement | null;
  const ownerInput = document.getElementById('owner-name-input') as HTMLInputElement | null;
  let ownerFieldTouched = false;

  ownerInput?.addEventListener('input', () => {
    ownerFieldTouched = true;
    ownerInput.setCustomValidity('');
    if (ownerInput.getAttribute('aria-invalid') === 'true') {
      validateOwnerInput(ownerInput, true);
    }
  });

  ownerInput?.addEventListener('blur', () => {
    if (ownerFieldTouched) {
      validateOwnerInput(ownerInput, true);
    }
  });

  welcomeForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!ownerInput) return;
    ownerFieldTouched = true;
    const validName = validateOwnerInput(ownerInput, true);
    if (!validName) {
      playSound('error', state.soundEnabled);
      ownerInput.focus();
      return;
    }

    state.ownerName = validName;
    if (state.day === 1 && state.reviews.length === 1 && state.reviews[0].author.includes('#101')) {
      const loc = getCurrentLocation(state);
      state.reviews[0].text = `Dobry punkt wypadowy ${loc.biome.placePhrase}! Gospodarz (${validName}) przywitał nas bardzo serdecznie.`;
    }
    saveGameToStorage(state);
    unlockWelcomeScreen(false);
  });

  // Click delegation across entire document
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // 1. Map Tile Hit Click (keyboard / assistive / test grid)
    const tileHit = target.closest<HTMLElement>('.map-tile-hit');
    if (tileHit && tileHit.dataset.tileIndex !== undefined) {
      handleTileActivation(Number(tileHit.dataset.tileIndex));
      return;
    }

    // 3. Bottom Floating Dock Click (toggles drawer if clicking already open tab)
    const tabBtn = target.closest<HTMLButtonElement>('#main-tablist [role="tab"]');
    if (tabBtn && tabBtn.dataset.tab) {
      playSound('click', state.soundEnabled);
      const clicked = tabBtn.dataset.tab as TabId;
      switchTab(currentTab === clicked ? null : clicked, false);
      return;
    }

    // 4. Generic data-action buttons
    const actionBtn = target.closest<HTMLElement>('[data-action]');
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;
    switch (action) {
      case 'close-modal':
        playSound('click', state.soundEnabled);
        closeModalDialog();
        break;

      case 'close-drawer':
        playSound('click', state.soundEnabled);
        switchTab(null, false);
        break;

      case 'world-marker-click': {
        const idx = Number(actionBtn.dataset.tileIndex);
        if (!Number.isNaN(idx)) {
          handleTileActivation(idx);
        }
        break;
      }

      case 'open-staff-badge': {
        const stId = actionBtn.dataset.staffId as StaffId | undefined;
        if (stId && STAFF_DEFS[stId]) {
          playSound('click', state.soundEnabled);
          openStaffQuickModal(state, stId);
        }
        break;
      }

      case 'open-manage-from-modal':
        playSound('click', state.soundEnabled);
        closeModalDialog();
        switchTab('manage', false);
        break;

      case 'fire-staff-from-modal': {
        const stId = actionBtn.dataset.staffId as StaffId | undefined;
        if (!stId || !STAFF_DEFS[stId]) break;
        state.staff[stId] = false;
        if (!state.staff.receptionist) {
          state.autoAcceptBookings = false;
        }
        playSound('click', state.soundEnabled);
        closeModalDialog();
        showToast(`Zwolniono: ${STAFF_DEFS[stId].name}`, 'info');
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'claim-phase-chest': {
        const claimed = claimReadyPhaseChest(state);
        if (claimed) {
          playSound('cash', state.soundEnabled);
          spawnFloatingViewportText(50, 22, `+${formatMoney(claimed.reward)}`, 'amber');
          runMissionCheckWithFeedback();
          refreshAllUI();
          saveGameToStorage(state);
          showToast(claimed.message, 'success');
        } else {
          playSound('click', state.soundEnabled);
          const ph = getPhaseStatus(state);
          if (ph.allPhasesClaimedOnLevel) {
            showToast('Wszystkie 3 skrzynie etapowe na tej mapie zostały już odebrane!', 'info');
          } else {
            const pending = ph.steps
              .filter((s) => !s.done)
              .map((s) => s.label)
              .join(' • ');
            showToast(
              `Etap ${ph.phaseNumber}/3 (${ph.phaseTitle}) - pozostało: ${pending}`,
              'info'
            );
          }
        }
        break;
      }

      case 'set-speed':
        playSound('click', state.soundEnabled);
        setGameSpeed(Number(actionBtn.dataset.speed || 1));
        break;

      case 'toggle-view-mode':
        playSound('click', state.soundEnabled);
        viewMode = viewMode === '3d' ? '2d' : '3d';
        try {
          localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
        } catch {
          // ignore storage errors
        }
        applyViewModeDOM();
        syncActiveMapScene();
        syncZoomButton();
        break;

      case 'cam-zoom-in':
        playSound('click', state.soundEnabled);
        if (viewMode === '2d') {
          mapZoomed = true;
        } else {
          mapZoomed = stepIsoZoom(0.24) > 1.05;
        }
        syncZoomButton();
        break;

      case 'cam-zoom-out':
        playSound('click', state.soundEnabled);
        if (viewMode === '2d') {
          mapZoomed = false;
        } else {
          mapZoomed = stepIsoZoom(-0.24) > 1.05;
        }
        syncZoomButton();
        break;

      case 'toggle-zoom':
        playSound('click', state.soundEnabled);
        mapZoomed = !mapZoomed;
        if (viewMode === '3d') {
          if (mapZoomed) {
            stepIsoZoom(0.45);
          } else {
            resetIsoCamera();
          }
        }
        syncZoomButton();
        break;

      case 'switch-tab':
        if (actionBtn.dataset.tab) {
          playSound('click', state.soundEnabled);
          switchTab(actionBtn.dataset.tab as TabId, true);
        }
        break;

      case 'open-build-catalog':
        playSound('click', state.soundEnabled);
        closeModalDialog();
        switchTab('build', true);
        break;

      case 'open-settings':
        playSound('click', state.soundEnabled);
        openSettingsModal(state, Boolean(updateMonitor?.getDetectedBuildId()));
        break;

      case 'apply-app-update':
        playSound('cash', state.soundEnabled);
        saveGameToStorage(state);
        reloadToFreshBuild(updateMonitor?.getDetectedBuildId());
        break;

      case 'dismiss-app-update': {
        playSound('click', state.soundEnabled);
        updateMonitor?.dismissCurrentUpdate();
        const banner = document.getElementById('update-banner');
        if (banner) banner.hidden = true;
        break;
      }

      case 'check-app-update':
        playSound('click', state.soundEnabled);
        void handleManualUpdateCheck();
        break;

      case 'open-missions':
        playSound('click', state.soundEnabled);
        openMissionsModal(state);
        break;

      case 'open-upgrade-legend':
        playSound('click', state.soundEnabled);
        openUpgradeLegendModal(state);
        break;

      case 'open-prestige':
        playSound('click', state.soundEnabled);
        openPrestigeModal(state);
        break;

      case 'hide-mission-bar':
        playSound('click', state.soundEnabled);
        state.missionBarHidden = true;
        updateHUD(state, gameSpeed, buildModeType, currentTab);
        saveGameToStorage(state);
        break;

      case 'show-mission-bar':
        playSound('click', state.soundEnabled);
        state.missionBarHidden = false;
        closeModalDialog();
        updateHUD(state, gameSpeed, buildModeType, currentTab);
        saveGameToStorage(state);
        break;

      case 'start-build': {
        const bType = actionBtn.dataset.buildType as BuildingType | undefined;
        if (!bType) break;
        const def = BUILDINGS[bType];
        if (def.reqReceptionLvl && getReceptionLevel(state) < def.reqReceptionLvl) {
          playSound('error', state.soundEnabled);
          showToast(`Wymaga Recepcji na Poziomie ${def.reqReceptionLvl}.`, 'warn');
          break;
        }
        const cost = getDynamicBuildCost(state, bType);
        if (state.money < cost) {
          playSound('error', state.soundEnabled);
          showToast(`Za mało środków! Potrzebujesz ${formatMoney(cost)}.`, 'error');
          break;
        }
        playSound('click', state.soundEnabled);
        buildModeType = bType;
        switchTab(null, false);
        break;
      }

      case 'cancel-build':
        playSound('click', state.soundEnabled);
        buildModeType = null;
        refreshAllUI();
        break;

      case 'clear-tree': {
        const idx = Number(actionBtn.dataset.tileIndex);
        const tile = state.grid[idx];
        if (!tile || tile.terrain !== 'tree') break;
        const cost = getTreeClearCost(state);
        if (state.money < cost) {
          playSound('error', state.soundEnabled);
          showToast(`Potrzebujesz ${formatMoney(cost)} na wycinkę drzew.`, 'error');
          break;
        }
        state.money -= cost;
        tile.terrain = 'grass';
        state.stats.treesCleared += 1;
        playSound('build', state.soundEnabled);
        closeModalDialog();
        runMissionCheckWithFeedback();
        refreshAllUI();
        spawnActiveFloatingText(idx, `-${formatMoney(cost)}`, 'amber');
        saveGameToStorage(state);
        break;
      }

      case 'clean-sanitary': {
        const idx = Number(actionBtn.dataset.tileIndex);
        const tile = state.grid[idx];
        if (!tile || tile.building?.type !== 'sanitary') break;
        const cost = getSanitaryCleanCost(state, tile.building.level);
        if (state.money < cost) {
          playSound('error', state.soundEnabled);
          showToast(`Brak środków na sprzątanie (${formatMoney(cost)}).`, 'error');
          break;
        }
        state.money -= cost;
        tile.building.cleanliness = 100;
        playSound('click', state.soundEnabled);
        closeModalDialog();
        showToast('Sanitariaty posprzątane do 100%!', 'success');
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'repair-building': {
        const idx = Number(actionBtn.dataset.tileIndex);
        const tile = state.grid[idx];
        if (!tile?.building?.broken) break;
        const cost = getRepairCost(state);
        if (state.money < cost) {
          playSound('error', state.soundEnabled);
          showToast(`Potrzebujesz ${formatMoney(cost)} na naprawę usterki.`, 'error');
          break;
        }
        state.money -= cost;
        tile.building.broken = false;
        playSound('build', state.soundEnabled);
        closeModalDialog();
        showToast('Usterka techniczna usunięta!', 'success');
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'upgrade-building': {
        const idx = Number(actionBtn.dataset.tileIndex);
        const tile = state.grid[idx];
        if (!tile?.building) break;
        const b = tile.building;
        const def = BUILDINGS[b.type];
        if (b.level >= 3) break;
        if (b.level === 2 && b.type === 'reception' && state.rating < 4.0) {
          playSound('error', state.soundEnabled);
          showToast('Centrum Powitalne (Lvl 3) wymaga oceny minimum 4.0.', 'warn');
          break;
        }
        if (b.level === 2 && b.type !== 'reception' && getReceptionLevel(state) < 2) {
          playSound('error', state.soundEnabled);
          showToast('Ulepszenie do Lvl 3 wymaga Recepcji na Poziomie 2.', 'warn');
          break;
        }
        const cost = getUpgradeCost(state, b.type, b.level);
        if (cost === null || state.money < cost) {
          playSound('error', state.soundEnabled);
          showToast('Za mało gotówki na ulepszenie obiektu.', 'error');
          break;
        }
        state.money -= cost;
        b.level += 1;
        state.stats.upgradesDone += 1;
        playSound('cash', state.soundEnabled);
        closeModalDialog();
        runMissionCheckWithFeedback();
        refreshAllUI();
        spawnActiveFloatingText(idx, `LVL ${b.level}!`, 'amber');
        showToast(`Ulepszono obiekt: ${def.levelNames[b.level - 1]}`, 'success');
        saveGameToStorage(state);
        break;
      }

      case 'prompt-demolish': {
        const idx = Number(actionBtn.dataset.tileIndex);
        playSound('click', state.soundEnabled);
        openConfirmDemolishModal(state, idx);
        break;
      }

      case 'confirm-demolish': {
        const idx = Number(actionBtn.dataset.tileIndex);
        const tile = state.grid[idx];
        if (!tile?.building) break;
        const def = BUILDINGS[tile.building.type];
        if (!def.canDemolish) break;
        const refund = getDemolishRefund(state, tile.building.type, tile.building.level);
        state.money += refund;
        state.bookings = state.bookings.filter((bk) => bk.tileIndex !== idx);
        state.pendingBookings = state.pendingBookings.filter((req) => req.tileIndex !== idx);
        tile.building = null;
        playSound('build', state.soundEnabled);
        closeModalDialog();
        showToast(`Rozebrano ${def.name} (zwrot +${formatMoney(refund)})`, 'info');
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'accept-booking': {
        const reqId = actionBtn.dataset.bookingId;
        if (!reqId) break;
        const res = acceptBookingById(state, reqId);
        if (!res.ok) {
          playSound('error', state.soundEnabled);
          showToast(res.reason || 'Nie udało się zaakceptować rezerwacji.', 'warn');
        } else {
          playSound('cash', state.soundEnabled);
          if (res.booking) {
            showToast(
              `Przyjęto rezerwację ${res.booking.parcelCode}! Zaliczka +${formatMoney(res.deposit)}`,
              'success'
            );
            spawnActiveFloatingText(res.booking.tileIndex, `+${formatMoney(res.deposit)}`, 'emerald');
            if (res.booking.startDay === state.day) {
              enqueueTrafficEvents(
                [
                  {
                    direction: 'in',
                    vehicle: vehicleTypeToTrafficKind(res.booking.vehicleType),
                    targetTileIndex: res.booking.tileIndex
                  }
                ],
                isMotionAllowed()
              );
            }
          }
          runMissionCheckWithFeedback();
        }
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'reject-booking': {
        const reqId = actionBtn.dataset.bookingId;
        if (!reqId) break;
        if (rejectBookingById(state, reqId)) {
          playSound('click', state.soundEnabled);
          refreshAllUI();
          saveGameToStorage(state);
        }
        break;
      }

      case 'toggle-staff': {
        const staffId = actionBtn.dataset.staffId as StaffId | undefined;
        if (!staffId) break;
        state.staff[staffId] = !state.staff[staffId];
        if (!state.staff.receptionist) {
          state.autoAcceptBookings = false;
        }
        playSound('click', state.soundEnabled);
        showToast(
          state.staff[staffId]
            ? `Zatrudniono: ${STAFF_DEFS[staffId].name}`
            : `Zwolniono: ${STAFF_DEFS[staffId].name}`,
          'info'
        );
        runMissionCheckWithFeedback();
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'start-marketing': {
        const mId = actionBtn.dataset.marketingId as MarketingId | undefined;
        const m = MARKETING_DEFS.find((x) => x.id === mId);
        if (!m) break;
        if (state.money < m.cost) {
          playSound('error', state.soundEnabled);
          showToast('Za mało środków na kampanię promocyjną.', 'error');
          break;
        }
        state.money -= m.cost;
        state.marketing = { id: m.id, name: m.name, daysLeft: m.duration };
        state.stats.marketingLaunched += 1;
        playSound('cash', state.soundEnabled);
        showToast(`Uruchomiono kampanię: ${m.name}`, 'success');
        runMissionCheckWithFeedback();
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'take-loan': {
        const res = takeEmergencyLoan(state);
        playSound(res.ok ? 'cash' : 'error', state.soundEnabled);
        showToast(res.message, res.ok ? 'warn' : 'error');
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'repay-loan': {
        const res = repayEmergencyLoan(state);
        playSound(res.ok ? 'cash' : 'error', state.soundEnabled);
        showToast(res.message, res.ok ? 'success' : 'warn');
        refreshAllUI();
        saveGameToStorage(state);
        break;
      }

      case 'advance-location': {
        const next = getNextLocation(state);
        if (!next || !canAdvanceLocation(state)) {
          playSound('error', state.soundEnabled);
          showToast('Nie spełniasz wszystkich warunków wykupu nowej działki.', 'warn');
          break;
        }
        const cur = getCurrentLocation(state);
        const history = [...state.careerHistory];
        history.push({
          level: cur.level,
          name: cur.name,
          days: state.day,
          rating: state.rating,
          totalRevenue: state.stats.totalRevenue || 0
        });
        state = createInitialState({
          ownerName: state.ownerName,
          unlockedTrophies: [...(state.unlockedTrophies || [])],
          claimedPhaseChests: [...(state.claimedPhaseChests || [])],
          worldLevel: next.level,
          careerHistory: history,
          soundEnabled: state.soundEnabled,
          motionEnabled: state.motionEnabled,
          theme: state.theme
        });
        clearTraffic();
        clearWalkers();
        resetIsoCamera();
        mapZoomed = false;
        generateBookingRequest(state);
        playSound('cash', state.soundEnabled);
        closeModalDialog();
        runMissionCheckWithFeedback();
        switchTab(null, false);
        refreshAllUI();
        saveGameToStorage(state);
        const p1Idx =
          state.grid.find((t) => t.building?.parcelCode === 'P1')?.index ?? PARKING_TILE_INDEX;
        enqueueTrafficEvents(
          [{ direction: 'in', vehicle: 'camper', targetTileIndex: p1Idx }],
          isMotionAllowed()
        );
        showToast(
          `Gratulacje, ${getOwnerAddress(state)}! Otwarto nową lokalizację: ${next.name} (prestiż +${(next.level - 1) * 10}%)`,
          'success'
        );
        break;
      }

      case 'claim-walker-tip': {
        const res = claimActiveWalkerTip(state);
        if (!res) break;
        playSound('cash', state.soundEnabled);
        spawnFloatingViewportText(
          res.xPct,
          res.yPct,
          res.message.match(/\+[\d\s]+zł/)?.[0] || '+Bonus',
          'amber'
        );
        runMissionCheckWithFeedback();
        syncWorldMarkersDOM(state);
        updateHUD(state, gameSpeed, buildModeType, currentTab);
        updateAffordableButtonsInPlace(state);
        updateOpenModalAffordabilityInPlace(state);
        if (currentTab === 'office') {
          renderActiveTabPanel(state, currentTab, getMapExtraState());
        }
        saveGameToStorage(state);
        showToast(res.message, 'success');
        break;
      }

      case 'toggle-sound': {
        state.soundEnabled = !state.soundEnabled;
        playSound('click', state.soundEnabled);
        saveGameToStorage(state);
        openSettingsModal(state, Boolean(updateMonitor?.getDetectedBuildId()));
        break;
      }

      case 'toggle-theme': {
        state.theme = state.theme === 'day' ? 'night' : 'day';
        playSound('click', state.soundEnabled);
        updateHUD(state, gameSpeed, buildModeType, currentTab);
        saveGameToStorage(state);
        const modal = document.getElementById('game-modal') as HTMLDialogElement | null;
        if (modal?.open && actionBtn.id !== 'btn-theme-hud') {
          openSettingsModal(state, Boolean(updateMonitor?.getDetectedBuildId()));
        }
        break;
      }

      case 'toggle-motion': {
        state.motionEnabled = !state.motionEnabled;
        playSound('click', state.soundEnabled);
        updateHUD(state, gameSpeed, buildModeType, currentTab);
        saveGameToStorage(state);
        openSettingsModal(state, Boolean(updateMonitor?.getDetectedBuildId()));
        break;
      }

      case 'export-save': {
        playSound('click', state.soundEnabled);
        const blob = new Blob([exportSaveJson(state)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `camping-tycoon-dzien-${state.day}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Pobrano kopię zapisu gry (.json).', 'success');
        break;
      }

      case 'restore-legacy': {
        const legacy = findLegacySave();
        if (!legacy) {
          showToast('Nie znaleziono starszego zapisu w pamięci przeglądarki.', 'warn');
          break;
        }
        state = legacy.state;
        clearTraffic();
        clearWalkers();
        saveGameToStorage(state);
        closeModalDialog();
        playSound('cash', state.soundEnabled);
        switchTab(null, false);
        refreshAllUI();
        showToast(`Wczytano zapis ze starszej wersji (Dzień ${state.day}).`, 'success');
        break;
      }

      case 'change-owner-name':
        playSound('click', state.soundEnabled);
        openWelcomeScreen(state.ownerName);
        break;

      case 'prompt-reset':
        playSound('click', state.soundEnabled);
        openConfirmResetModal();
        break;

      case 'confirm-reset': {
        state = resetGameInStorage({
          ownerName: state.ownerName,
          soundEnabled: state.soundEnabled,
          motionEnabled: state.motionEnabled,
          theme: state.theme
        });
        activeGienioPrank = null;
        gienioModalOpen = false;
        gienioCooldownSec = 115;
        lastBananaSummonDay = -10;
        clearTraffic();
        clearWalkers();
        generateBookingRequest(state);
        generateBookingRequest(state);
        saveGameToStorage(state);
        playSound('click', state.soundEnabled);
        closeModalDialog();
        resetIsoCamera();
        mapZoomed = false;
        switchTab(null, false);
        refreshAllUI();
        enqueueTrafficEvents(
          [{ direction: 'in', vehicle: 'car', targetTileIndex: PARKING_TILE_INDEX }],
          isMotionAllowed()
        );
        showToast(`Powodzenia od Dnia 1, ${getOwnerAddress(state)}!`, 'info');
        break;
      }

      case 'summon-gienio': {
        if (state.day < lastBananaSummonDay + BANANA_SUMMON_COOLDOWN_DAYS || activeGienioPrank) break;
        lastBananaSummonDay = state.day;
        spawnGienioVisit(true);
        break;
      }

      case 'open-gienio': {
        playSound('gienio', state.soundEnabled);
        openGienioEncounter();
        break;
      }

      case 'gienio-choice': {
        if (!activeGienioPrank) {
          closeModalDialog();
          break;
        }
        const isChoiceB =
          actionBtn.dataset.choice === 'B' && typeof activeGienioPrank.applyB === 'function';
        const outcome = isChoiceB
          ? activeGienioPrank.applyB!(state)
          : activeGienioPrank.applyA(state);
        state.stats.gienioVisits = (state.stats.gienioVisits || 0) + 1;
        activeGienioPrank = null;
        gienioModalOpen = false;
        gienioCooldownSec = 165 + Math.random() * 75;
        playSound('cash', state.soundEnabled);
        closeModalDialog();
        setGameSpeed(speedBeforeEvent || 1);
        runMissionCheckWithFeedback();
        refreshAllUI();
        saveGameToStorage(state);
        showToast(outcome.toast, outcome.toastType);
        break;
      }

      case 'event-choice': {
        if (!activeEvent) {
          closeModalDialog();
          break;
        }
        const choice = actionBtn.dataset.choice === 'A' ? 'A' : 'B';
        const outcome =
          choice === 'A' ? activeEvent.applyA(state) : activeEvent.applyB(state);
        activeEvent = null;
        if (outcome.sound) playSound(outcome.sound, state.soundEnabled);
        closeModalDialog();
        setGameSpeed(speedBeforeEvent || 1);
        runMissionCheckWithFeedback();
        refreshAllUI();
        saveGameToStorage(state);
        showToast(outcome.toast, outcome.toastType);
        break;
      }
    }
  });

  // Range sliders & file input & checkbox delegation
  document.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement | null;
    if (!target) return;
    const priceKey = target.dataset.priceKey as PriceKey | undefined;
    if (priceKey) {
      state.prices[priceKey] = Number(target.value);
      updatePriceSliderLiveDOM(state, priceKey);
    }
  });

  document.addEventListener('change', (e) => {
    const target = e.target as HTMLInputElement | null;
    if (!target) return;

    if (target.dataset.priceKey) {
      saveGameToStorage(state);
      return;
    }

    if (target.dataset.action === 'toggle-auto-accept') {
      state.autoAcceptBookings = target.checked;
      playSound('click', state.soundEnabled);
      runMissionCheckWithFeedback();
      updateHUD(state, gameSpeed, buildModeType, currentTab);
      saveGameToStorage(state);
      return;
    }

    if (target.dataset.action === 'import-save-file' && target.files?.[0]) {
      const file = target.files[0];
      const feedback = document.getElementById('import-save-feedback');
      if (feedback) {
        feedback.textContent = 'Trwa wczytywanie pliku zapisu...';
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = importSaveJson(String(reader.result || ''));
          state = imported;
          clearTraffic();
          clearWalkers();
          saveGameToStorage(state);
          closeModalDialog();
          playSound('cash', state.soundEnabled);
          refreshAllUI();
          showToast(`Wczytano zapis z pliku (Dzień ${state.day})!`, 'success');
        } catch (err) {
          playSound('error', state.soundEnabled);
          if (feedback) {
            feedback.textContent =
              err instanceof Error
                ? err.message
                : 'Nie udało się odczytać pliku zapisu (.json).';
          }
        }
      };
      reader.readAsText(file);
    }
  });

  // Keyboard support: Tablist Arrow navigation, SVG map tile Enter/Space, Escape build cancel
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || !isUnlocked) return;

    // Escape cancels build mode or closes open sheet drawer when no modal is open
    const dialog = document.getElementById('game-modal') as HTMLDialogElement | null;
    if (e.key === 'Escape' && !dialog?.open) {
      if (buildModeType) {
        buildModeType = null;
        refreshAllUI();
        return;
      }
      if (currentTab !== null) {
        switchTab(null, false);
        return;
      }
    }

    const activeEl = document.activeElement as HTMLElement | null;
    if (!activeEl) return;

    // ARIA Tablist keyboard navigation (Selection follows focus)
    if (activeEl.getAttribute('role') === 'tab' && activeEl.closest('#main-tablist')) {
      const tabs = Array.from(
        document.querySelectorAll<HTMLButtonElement>('#main-tablist [role="tab"]')
      );
      const curIdx = tabs.indexOf(activeEl as HTMLButtonElement);
      if (curIdx !== -1) {
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;

        if (nextIdx !== -1) {
          e.preventDefault();
          const nextTab = tabs[nextIdx].dataset.tab as TabId | undefined;
          if (nextTab) {
            switchTab(nextTab, true);
          }
        }
      }
      return;
    }

    // SVG Map Tile Enter (keydown) / Space (prevent scroll on keydown, trigger on keyup per accessibility guide)
    if (activeEl.classList.contains('map-tile-hit')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleTileActivation(Number(activeEl.dataset.tileIndex));
      } else if (e.key === ' ') {
        e.preventDefault();
      }
    }
  });

  document.addEventListener('keyup', (e) => {
    if (!isUnlocked) return;
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl?.classList.contains('map-tile-hit') && e.key === ' ') {
      e.preventDefault();
      handleTileActivation(Number(activeEl.dataset.tileIndex));
    }
  });

  // Restore simulation speed if random event or Gienio dialog is dismissed with Escape
  const dialog = document.getElementById('game-modal') as HTMLDialogElement | null;
  dialog?.addEventListener('close', () => {
    dialog.returnValue = '';
    if (activeEvent) {
      const ev = activeEvent;
      activeEvent = null;
      const outcome = ev.applyB(state);
      setGameSpeed(speedBeforeEvent || 1);
      refreshAllUI();
      saveGameToStorage(state);
      showToast(outcome.toast, outcome.toastType);
    }
    if (gienioModalOpen) {
      gienioModalOpen = false;
      activeGienioPrank = null;
      gienioCooldownSec = 160;
      syncGienioPeekWidget();
      setGameSpeed(speedBeforeEvent || 1);
      if (currentTab === 'map') {
        renderActiveTabPanel(state, currentTab, getMapExtraState());
      }
    }
  });
}

/* ================= MAIN GAME LOOP ================= */

function gameLoop(now: number): void {
  const dt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (isUnlocked && gameSpeed > 0 && state) {
    state.dayProgress += (dt * gameSpeed) / DAY_DURATION_SEC;
    tickAccumulator += dt * gameSpeed;

    // Gienio spontaneous visit timer (runs on wall-clock dt while game is active & no modal open)
    const modalEl = document.getElementById('game-modal') as HTMLDialogElement | null;
    if (!modalEl?.open) {
      if (activeGienioPrank) {
        gienioHideSec -= dt;
        if (gienioHideSec <= 0) {
          activeGienioPrank = null;
          gienioCooldownSec = 165 + Math.random() * 75;
          syncGienioPeekWidget();
          if (currentTab === 'map') {
            renderActiveTabPanel(state, currentTab, getMapExtraState());
          }
        }
      } else {
        gienioCooldownSec -= dt;
        if (gienioCooldownSec <= 0) {
          spawnGienioVisit(false);
        }
      }
    }

    // Ambient guest excursion car if gate was quiet for a while and guests are on site
    ambientTrafficSec -= dt * gameSpeed;
    if (ambientTrafficSec <= 0) {
      ambientTrafficSec = 18 + Math.random() * 14;
      if (countActiveGuests(state) > 0) {
        enqueueTrafficEvents(
          [
            {
              direction: Math.random() < 0.55 ? 'in' : 'out',
              vehicle: 'car',
              targetTileIndex: PARKING_TILE_INDEX
            }
          ],
          isMotionAllowed()
        );
      }
    }

    const motionOk = isMotionAllowed();
    updateAndRenderTraffic(dt, gameSpeed, motionOk);
    updateAndRenderWalkers(state, getCurrentLocation(state).biome.id, dt, gameSpeed, motionOk);

    if (tickAccumulator >= PULSE_INTERVAL_SEC) {
      tickAccumulator -= PULSE_INTERVAL_SEC;
      const pulseRes = runSimulationPulse(state);
      if (pulseRes.traffic.length > 0) {
        ambientTrafficSec = 20;
        enqueueTrafficEvents(pulseRes.traffic, isMotionAllowed());
      }
      pulseRes.floating.forEach((f) =>
        spawnActiveFloatingText(f.tileIndex, f.text, f.tone)
      );
      pulseRes.toasts.forEach((t) => showToast(t.message, t.type));
      if (pulseRes.missionCompletedCount > 0) {
        playSound('cash', state.soundEnabled);
      }
      if (pulseRes.mapChanged) {
        syncActiveMapScene();
      } else if (viewMode === '3d') {
        syncWorldMarkersDOM(state);
      }
      if (
        (pulseRes.bookingsChanged && currentTab === 'bookings') ||
        (pulseRes.mapChanged && currentTab === 'map')
      ) {
        renderActiveTabPanel(state, currentTab, getMapExtraState());
      } else if (currentTab === 'office') {
        updateOfficePanelLiveInPlace(state);
      }
      updateAffordableButtonsInPlace(state);
      updateOpenModalAffordabilityInPlace(state);
      updateHUD(state, gameSpeed, buildModeType, currentTab);
    }

    if (state.dayProgress >= 1) {
      state.dayProgress = 0;
      const dayRes = runEndOfDay(state);
      if (dayRes.traffic.length > 0) {
        ambientTrafficSec = 22;
        enqueueTrafficEvents(dayRes.traffic, isMotionAllowed());
      }
      dayRes.toasts.forEach((t) => showToast(t.message, t.type));
      if (dayRes.missionCompletedCount > 0) {
        playSound('cash', state.soundEnabled);
      }
      refreshAllUI();
      saveGameToStorage(state);

      if (dayRes.triggeredEvent) {
        activeEvent = dayRes.triggeredEvent;
        speedBeforeEvent = gameSpeed || 1;
        setGameSpeed(0);
        openRandomEventModal(state, activeEvent);
      }
    } else {
      const progressEl = document.getElementById('hud-day-progress');
      if (progressEl) {
        progressEl.style.width = `${Math.min(100, Math.round(state.dayProgress * 100))}%`;
      }
      syncMapEveningState(state);
    }
  }

  if (isUnlocked && state && viewMode === '3d') {
    renderIsoFrame(state, dt, isMotionAllowed());
  }

  requestAnimationFrame(gameLoop);
}

/* ================= BOOTSTRAP ================= */

function bootstrap(): void {
  stripCacheBustParamFromUrl();
  const loaded = loadGameFromStorage();
  state = loaded.state;
  if (state.day === 1 && state.pendingBookings.length === 0) {
    generateBookingRequest(state);
    generateBookingRequest(state);
    saveGameToStorage(state);
  }

  applyViewModeDOM();
  initIsoWorld(handleTileActivation);
  initModalLightDismissFallback();
  bindEvents();
  refreshAllUI();
  initWelcomeScreen();
  updateMonitor = startAutoUpdateMonitor((remoteId) => {
    showUpdateBanner(remoteId);
  });

  if (loaded.migratedFromLegacy) {
    window.setTimeout(() => {
      showToast(`Zaktualizowano Twój zapis z poprzedniej wersji (Dzień ${state.day})!`, 'success');
    }, 400);
  }

  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
}

bootstrap();
