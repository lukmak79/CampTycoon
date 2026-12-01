// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

describe('CampTycoon 3D Isometric & Floating HUD Click-Through (jsdom)', () => {
  beforeAll(async () => {
    const htmlPath = path.resolve(process.cwd(), 'index.html');
    const rawHtml = fs.readFileSync(htmlPath, 'utf-8');
    const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    document.documentElement.lang = 'pl';
    document.documentElement.dataset.theme = 'day';
    document.body.innerHTML = bodyMatch ? bodyMatch[1].replace(/<script[\s\S]*?<\/script>/gi, '') : '';

    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function () {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      };
    }
    if (!HTMLElement.prototype.scrollIntoView) {
      HTMLElement.prototype.scrollIntoView = vi.fn();
    }
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }));

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);

    await import('../src/main');
  });

  it('validates owner name welcome form and boots into full-bleed 3D HUD with world upgrade pins', () => {
    const welcomeScreen = document.getElementById('welcome-screen')!;
    const form = document.getElementById('owner-welcome-form') as HTMLFormElement;
    const input = document.getElementById('owner-name-input') as HTMLInputElement;
    expect(welcomeScreen.hidden).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('false');

    input.value = ' ';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(welcomeScreen.hidden).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain('owner-name-error');

    input.value = 'Łukasz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(input.getAttribute('aria-invalid')).toBe('false');

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(welcomeScreen.hidden).toBe(true);
    expect(window.getComputedStyle(welcomeScreen).display).toBe('none');
    expect(document.getElementById('hud-owner-badge')!.textContent).toContain('Gospodarz: Łukasz');
    expect(document.getElementById('gate-stars-text')!.textContent).toBe('★★★☆☆');

    // Full-screen 3D view starts unobstructed (sheet-drawer closed)
    expect(document.getElementById('sheet-drawer')!.hidden).toBe(true);
    expect(document.getElementById('phase-num-label')!.textContent).toBe('1/3');
    expect(document.getElementById('mission-progress-label')!.textContent).toBe('0/1');

    // World-space upgrade arrow pins appear over affordable starter buildings
    const upgradePins = document.querySelectorAll<HTMLButtonElement>('.world-pin-upgrade');
    expect(upgradePins.length).toBeGreaterThanOrEqual(2);
  });

  it('exercises floating HUD controls: speed, theme toggle, 3D camera zoom, phase chest, and goal card', () => {
    const pauseBtn = document.getElementById('btn-speed-0')!;
    const spd2Btn = document.getElementById('btn-speed-2')!;
    const spd1Btn = document.getElementById('btn-speed-1')!;

    pauseBtn.click();
    expect(pauseBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.body.dataset.paused).toBe('true');

    spd2Btn.click();
    expect(spd2Btn.getAttribute('aria-pressed')).toBe('true');
    expect(document.body.dataset.paused).toBe('false');

    spd1Btn.click();
    expect(spd1Btn.getAttribute('aria-pressed')).toBe('true');

    // Theme toggle Day -> Night -> Day
    const themeBtn = document.getElementById('btn-theme-hud')!;
    themeBtn.click();
    expect(document.documentElement.dataset.theme).toBe('night');
    themeBtn.click();
    expect(document.documentElement.dataset.theme).toBe('day');

    // 3D Camera Zoom buttons & toggle
    const zoomBtn = document.getElementById('btn-zoom')!;
    const viewport = document.getElementById('iso-viewport')!;
    document.getElementById('btn-zoom-in')!.click();
    expect(viewport.dataset.zoomed).toBe('true');
    zoomBtn.click();
    expect(viewport.dataset.zoomed).toBe('false');

    // Clicking phase chest early shows remaining goals toast without crashing
    document.getElementById('btn-phase-chest')!.click();

    // Floating Goal Card -> Missions modal -> close
    document.querySelector<HTMLButtonElement>('[data-action="open-missions"]')!.click();
    const modal = document.getElementById('game-modal') as HTMLDialogElement;
    expect(modal.hasAttribute('open')).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();
    expect(modal.hasAttribute('open')).toBe(false);

    // Hide goal card & open/close Settings
    document.querySelector<HTMLButtonElement>('[data-action="hide-mission-bar"]')!.click();
    expect(document.getElementById('mission-bar')!.hidden).toBe(true);
    document.getElementById('btn-settings-hud')!.click();
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();
  });

  it('exercises 3D tile grid, world marker clicks, pop-up sheet drawers, biomes, and update banner', async () => {
    const modal = document.getElementById('game-modal') as HTMLDialogElement;
    const drawer = document.getElementById('sheet-drawer')!;

    // Click a world-space upgrade pin above a 3D building -> opens building modal directly
    const firstPin = document.querySelector<HTMLButtonElement>('.world-pin-upgrade')!;
    firstPin.click();
    expect(modal.hasAttribute('open')).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Click a tree tile on 7x9 (row 1, col 0 => index 7)
    const treeHit = document.querySelector<HTMLElement>('.map-tile-hit[data-tile-index="7"]')!;
    treeHit.click();
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Wytnij drzewa');
    document.querySelector<HTMLButtonElement>('[data-action="clear-tree"]')!.click();
    expect(modal.hasAttribute('open')).toBe(false);

    // Click Reception tile on 7x9 (row 7, col 2 => index 51)
    document.querySelector<HTMLElement>('.map-tile-hit[data-tile-index="51"]')!.click();
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Mała Recepcja');
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Open Pole drawer via bottom dock, then navigate right with ArrowRight to Bookings
    const tabMap = document.getElementById('tab-map')!;
    tabMap.click();
    expect(drawer.hidden).toBe(false);
    expect(document.getElementById('panel-map')!.hidden).toBe(false);

    tabMap.focus();
    tabMap.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.getElementById('tab-bookings')!.getAttribute('aria-selected')).toBe('true');
    expect(document.getElementById('panel-bookings')!.hidden).toBe(false);

    const acceptBtn = document.querySelector<HTMLButtonElement>('[data-action="accept-booking"]');
    if (acceptBtn) acceptBtn.click();

    // Open Build drawer, start build mode -> drawer automatically closes so 3D map is unobstructed!
    document.getElementById('tab-build')!.click();
    expect(drawer.hidden).toBe(false);
    expect(document.getElementById('panel-build')!.hidden).toBe(false);

    document.querySelector<HTMLButtonElement>('[data-action="open-upgrade-legend"]')!.click();
    expect(modal.hasAttribute('open')).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    document
      .querySelector<HTMLButtonElement>('[data-action="start-build"][data-build-type="free_meadow"]')!
      .click();
    expect(drawer.hidden).toBe(true);
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(false);

    document.querySelector<HTMLButtonElement>('[data-action="cancel-build"]')!.click();
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(true);

    // Build free_meadow on (2,6 => index 20) and Rental Marina on (1,4 => index 11)
    document.getElementById('tab-build')!.click();
    document
      .querySelector<HTMLButtonElement>('[data-action="start-build"][data-build-type="free_meadow"]')!
      .click();
    document.querySelector<HTMLElement>('.map-tile-hit[data-tile-index="20"]')!.click();
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(true);

    document.getElementById('tab-build')!.click();
    document
      .querySelector<HTMLButtonElement>('[data-action="start-build"][data-build-type="rental"]')!
      .click();
    document.querySelector<HTMLElement>('.map-tile-hit[data-tile-index="11"]')!.click();
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(true);

    // Manage drawer: slider & staff hire (spawns circular staff avatar medallion above Sanitary!)
    document.getElementById('tab-manage')!.click();
    const slider = document.getElementById('price-slider-bar') as HTMLInputElement;
    slider.value = '48';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.getElementById('price-val-bar')!.textContent).toContain('48');

    document
      .querySelector<HTMLButtonElement>('[data-action="toggle-staff"][data-staff-id="cleaner"]')!
      .click();
    const staffWorldBtn = document.querySelector<HTMLButtonElement>('.world-staff-btn')!;
    expect(staffWorldBtn).not.toBeNull();
    staffWorldBtn.click();
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Pani Sprzątająca');
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Office drawer: Gablota Pucharów, loan take/repay with scroll preservation, prestige modal
    document.getElementById('tab-office')!.click();
    expect(document.getElementById('panel-office')!.textContent).toContain('Gablota Pucharów i Odznak');
    expect(document.getElementById('panel-office')!.textContent).toContain('Admirał Przystani');
    const officeScroller = document.querySelector<HTMLElement>('#panel-office .tabpanel-scroll')!;
    officeScroller.scrollTop = 340;
    document.querySelector<HTMLButtonElement>('[data-action="take-loan"]')!.click();
    expect(officeScroller.scrollTop).toBe(340);
    document.querySelector<HTMLButtonElement>('[data-action="repay-loan"]')!.click();
    expect(officeScroller.scrollTop).toBe(340);

    // Close drawer with X button
    document.querySelector<HTMLButtonElement>('.sheet-close-btn')!.click();
    expect(drawer.hidden).toBe(true);

    // Settings reset -> Day 1, then open Pole drawer and summon Gienio
    document.getElementById('btn-settings-hud')!.click();
    document.querySelector<HTMLButtonElement>('[data-action="prompt-reset"]')!.click();
    document.querySelector<HTMLButtonElement>('[data-action="confirm-reset"]')!.click();
    expect(document.getElementById('hud-day')!.textContent).toContain('Dzień 1');

    document.getElementById('tab-map')!.click();
    const summonBtn = document.querySelector<HTMLButtonElement>('[data-action="summon-gienio"]')!;
    expect(summonBtn.disabled).toBe(false);
    summonBtn.click();
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Łukasz');
    document.querySelector<HTMLButtonElement>('[data-action="gienio-choice"][data-choice="A"]')!.click();
    expect(document.getElementById('panel-map')!.textContent).toContain('Wizyty: 1');

    // Click Parking tile (index 52)
    document.querySelector<HTMLElement>('.map-tile-hit[data-tile-index="52"]')!.click();
    expect(modal.textContent).toContain('Zatoczka Parkingowa');
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Toggle 2D top-down view and back to 3D isometric view
    const viewToggleBtn = document.getElementById('btn-view-mode') as HTMLButtonElement;
    expect(viewToggleBtn.textContent?.trim()).toBe('2D');
    viewToggleBtn.click();
    expect(document.getElementById('map-viewport')!.hidden).toBe(false);
    expect(document.getElementById('iso-viewport')!.hidden).toBe(true);
    expect(document.querySelectorAll('#layer-interaction .map-tile-hit').length).toBeGreaterThan(20);
    expect(viewToggleBtn.textContent?.trim()).toBe('3D');
    viewToggleBtn.click();
    expect(document.getElementById('iso-viewport')!.hidden).toBe(false);
    expect(document.getElementById('map-viewport')!.hidden).toBe(true);

    // Verify 3D scene rebuild across all 5 biomes, traffic gate barrier, evening state, and walkers
    const { rebuildIsoScene, renderIsoFrame } = await import('../src/render3d/isoWorld');
    const { syncMapEveningState } = await import('../src/render/hudRenderer');
    const { createInitialState } = await import('../src/engine/state');
    const { clearTraffic, enqueueTrafficEvents, isBarrierGateOpen, updateAndRenderTraffic } =
      await import('../src/render/trafficSystem');
    const { clearWalkers, getWalkersSnapshot, updateAndRenderWalkers } = await import(
      '../src/render/walkerSystem'
    );

    const lowState = createInitialState({ worldLevel: 1 });
    lowState.dayProgress = 0.78;
    syncMapEveningState(lowState);
    expect(document.getElementById('iso-viewport')!.dataset.evening).toBe('true');

    clearWalkers();
    for (let step = 0; step < 110; step++) {
      updateAndRenderWalkers(lowState, 'river', 0.6, 1, true);
    }
    expect(getWalkersSnapshot().length).toBeGreaterThanOrEqual(2);
    renderIsoFrame(lowState, 0.05, true);
    expect(document.getElementById('walker-tip-btn')!.hidden).toBe(false);
    document.getElementById('walker-tip-btn')!.click();
    expect(document.getElementById('walker-tip-btn')!.hidden).toBe(true);

    clearTraffic();
    enqueueTrafficEvents([{ direction: 'in', vehicle: 'caravan_rig', targetTileIndex: 16 }], true);
    let gateOpened = false;
    for (let step = 0; step < 50; step++) {
      updateAndRenderTraffic(0.1, 1, true);
      renderIsoFrame(lowState, 0.1, true);
      if (isBarrierGateOpen()) {
        gateOpened = true;
        break;
      }
    }
    expect(gateOpened).toBe(true);

    // Rebuild 3D diorama across Mazury (Lv2), Baltic Lighthouse (Lv3), Bieszczady Bridge (Lv4), and Alps Peaks (Lv5)
    for (const [lvl, expectedWater] of [
      [2, 'JEZIORO MAZURSKIE'],
      [3, 'MORZE BAŁTYCKIE'],
      [4, 'GÓRSKI POTOK'],
      [5, 'ALPEJSKI FIORD'],
      [6, 'ADRIATYK'],
      [7, 'FIORD PÓŁNOCY'],
      [8, 'JEZIORO TRASYMENO'],
      [9, 'LOCH NESS'],
      [10, 'MORZE ŚRÓDZIEMNE']
    ] as const) {
      const s = createInitialState({ worldLevel: lvl });
      rebuildIsoScene(s, null);
      renderIsoFrame(s, 0.05, true);
      expect(document.getElementById('map-water-label')!.textContent).toBe(expectedWater);
    }

    // Verify new-version notification banner & Settings install flow
    const { getUpdateMonitorForTests } = await import('../src/main');
    const { setReloadNavigatorForTests } = await import('../src/engine/versionCheck');
    const updateBanner = document.getElementById('update-banner')!;
    getUpdateMonitorForTests().simulateUpdateForUI('release-3d-999');
    expect(updateBanner.hidden).toBe(false);
    expect(document.getElementById('update-banner-title')!.textContent).toContain('Łukasz');
    document.getElementById('btn-dismiss-update')!.click();
    expect(updateBanner.hidden).toBe(true);

    let navigatedToUrl = '';
    setReloadNavigatorForTests((url) => {
      navigatedToUrl = url;
    });
    document.getElementById('btn-settings-hud')!.click();
    modal.querySelector<HTMLButtonElement>('[data-action="apply-app-update"]')!.click();
    expect(navigatedToUrl).toContain('_v=release-3d-999');
    setReloadNavigatorForTests(null);
  });
});
