// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

describe('CampTycoon Full Interactive UI Click-Through (jsdom)', () => {
  beforeAll(async () => {
    const htmlPath = path.resolve(process.cwd(), 'index.html');
    const rawHtml = fs.readFileSync(htmlPath, 'utf-8');
    const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    document.documentElement.lang = 'pl';
    document.documentElement.dataset.theme = 'day';
    document.body.innerHTML = bodyMatch ? bodyMatch[1].replace(/<script[\s\S]*?<\/script>/gi, '') : '';

    // Polyfill HTMLDialogElement showModal/close & scrollIntoView for jsdom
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

  it('validates owner name welcome form and personalizes HUD, Office, and Gienio messages', () => {
    const welcomeScreen = document.getElementById('welcome-screen')!;
    const form = document.getElementById('owner-welcome-form') as HTMLFormElement;
    const input = document.getElementById('owner-name-input') as HTMLInputElement;
    expect(welcomeScreen.hidden).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('false');

    // Too-short submission sets aria-invalid="true" and links owner-name-error in aria-describedby
    input.value = ' ';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(welcomeScreen.hidden).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain('owner-name-error');

    // Typing valid name clears error state and submitting opens the campground
    input.value = 'Łukasz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(input.getAttribute('aria-invalid')).toBe('false');

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(welcomeScreen.hidden).toBe(true);
    expect(window.getComputedStyle(welcomeScreen).display).toBe('none');
    expect(document.getElementById('hud-owner-badge')!.textContent).toContain('Gospodarz: Łukasz');
    expect(document.getElementById('gate-stars-text')!.textContent).toBe('★★★☆☆');
    expect(window.getComputedStyle(document.getElementById('panel-map')!).display).toBe('flex');
    expect(window.getComputedStyle(document.getElementById('panel-bookings')!).display).toBe('none');
    expect(window.getComputedStyle(document.getElementById('build-mode-banner')!).display).toBe('none');
  });

  it('exercises HUD controls: speed, theme toggle, zoom, mission banner & dialog', () => {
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

    // Zoom toggle
    const zoomBtn = document.getElementById('btn-zoom')!;
    const stage = document.getElementById('map-stage')!;
    zoomBtn.click();
    expect(stage.dataset.zoomed).toBe('true');
    zoomBtn.click();
    expect(stage.dataset.zoomed).toBe('false');

    // Mission banner open -> modal -> close
    document.querySelector<HTMLButtonElement>('[data-action="open-missions"]')!.click();
    const modal = document.getElementById('game-modal') as HTMLDialogElement;
    expect(modal.hasAttribute('open')).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();
    expect(modal.hasAttribute('open')).toBe(false);

    // Hide mission banner & restore via missions modal
    document.querySelector<HTMLButtonElement>('[data-action="hide-mission-bar"]')!.click();
    expect(document.getElementById('mission-bar')!.hidden).toBe(true);
    document.getElementById('btn-settings-hud')!.click();
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();
  });

  it('exercises SVG map tiles (tree clearing, building inspection) and all 5 tabs', async () => {
    const modal = document.getElementById('game-modal') as HTMLDialogElement;

    // Click a tree tile on 7x9 (row 1, col 0 => index 7)
    const treeHit = document.querySelector<SVGRectElement>('.map-tile-hit[data-tile-index="7"]')!;
    treeHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Wytnij drzewa');

    document.querySelector<HTMLButtonElement>('[data-action="clear-tree"]')!.click();
    expect(modal.hasAttribute('open')).toBe(false);

    // Click Reception tile on 7x9 (row 7, col 2 => index 51)
    const recHit = document.querySelector<SVGRectElement>('.map-tile-hit[data-tile-index="51"]')!;
    recHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Mała Recepcja');
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Switch to Bookings tab (with keyboard ArrowRight as well)
    const tabMap = document.getElementById('tab-map')!;
    tabMap.focus();
    tabMap.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.getElementById('tab-bookings')!.getAttribute('aria-selected')).toBe('true');
    expect(document.getElementById('panel-bookings')!.hidden).toBe(false);

    const acceptBtn = document.querySelector<HTMLButtonElement>('[data-action="accept-booking"]');
    if (acceptBtn) {
      acceptBtn.click();
    }

    // Switch to Build tab, test legend modal, start build mode, cancel, then place building
    document.getElementById('tab-build')!.click();
    expect(document.getElementById('panel-build')!.hidden).toBe(false);

    document.querySelector<HTMLButtonElement>('[data-action="open-upgrade-legend"]')!.click();
    expect(modal.hasAttribute('open')).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    const buildFreeBtn = document.querySelector<HTMLButtonElement>(
      '[data-action="start-build"][data-build-type="free_meadow"]'
    )!;
    buildFreeBtn.click();
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(false);
    expect(window.getComputedStyle(document.getElementById('build-mode-banner')!).display).toBe('flex');

    document.querySelector<HTMLButtonElement>('[data-action="cancel-build"]')!.click();
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(true);
    expect(window.getComputedStyle(document.getElementById('build-mode-banner')!).display).toBe('none');

    const visiblePanels = Array.from(document.querySelectorAll<HTMLElement>('.tab-panel')).filter(
      (el) => window.getComputedStyle(el).display !== 'none'
    );
    expect(visiblePanels).toHaveLength(1);

    // Start build again and place on free zone grass tile on 7x9 (row 2, col 6 => index 20)
    document.getElementById('tab-build')!.click();
    document
      .querySelector<HTMLButtonElement>('[data-action="start-build"][data-build-type="free_meadow"]')!
      .click();
    const freeGrassTile = document.querySelector<SVGRectElement>(
      '.map-tile-hit[data-tile-index="20"]'
    )!;
    freeGrassTile.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(true);

    // Also build a regional Rental Marina on (1,4 => index 11) and verify water boats & trophy unlock
    document.getElementById('tab-build')!.click();
    document
      .querySelector<HTMLButtonElement>('[data-action="start-build"][data-build-type="rental"]')!
      .click();
    document
      .querySelector<SVGRectElement>('.map-tile-hit[data-tile-index="11"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(document.getElementById('build-mode-banner')!.hidden).toBe(true);

    // Switch to Manage tab: slider, staff hire/fire, marketing
    document.getElementById('tab-manage')!.click();
    const slider = document.getElementById('price-slider-bar') as HTMLInputElement;
    slider.value = '48';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.getElementById('price-val-bar')!.textContent).toContain('48');

    const staffBtn = document.querySelector<HTMLButtonElement>(
      '[data-action="toggle-staff"][data-staff-id="cleaner"]'
    )!;
    staffBtn.click();
    expect(
      document.querySelector<HTMLButtonElement>(
        '[data-action="toggle-staff"][data-staff-id="cleaner"]'
      )!.textContent
    ).toContain('Zwolnij');

    // Switch to Office tab: verify Gablota Pucharów, loan take/repay, scroll preservation, prestige modal
    document.getElementById('tab-office')!.click();
    expect(document.getElementById('panel-office')!.textContent).toContain('Gablota Pucharów i Odznak');
    expect(document.getElementById('panel-office')!.textContent).toContain('Admirał Przystani');
    const officeScroller = document.querySelector<HTMLElement>('#panel-office .tabpanel-scroll')!;
    officeScroller.scrollTop = 340;
    document.querySelector<HTMLButtonElement>('[data-action="take-loan"]')!.click();
    expect(document.querySelector('#panel-office .tabpanel-scroll')).toBe(officeScroller);
    expect(officeScroller.scrollTop).toBe(340);

    const repayBtn = document.querySelector<HTMLButtonElement>('[data-action="repay-loan"]');
    expect(repayBtn).not.toBeNull();
    repayBtn!.click();
    expect(officeScroller.scrollTop).toBe(340);

    document.querySelector<HTMLButtonElement>('[data-action="open-prestige"]')!.click();
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Wszystkie 5 lokalizacji');
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Settings modal: sound toggle, motion toggle, reset confirmation
    document.getElementById('btn-settings-hud')!.click();
    document.querySelector<HTMLButtonElement>('[data-action="toggle-sound"]')!.click();
    document.querySelector<HTMLButtonElement>('[data-action="toggle-motion"]')!.click();
    expect(document.body.dataset.motion).toBe('off');
    document.querySelector<HTMLButtonElement>('[data-action="prompt-reset"]')!.click();
    expect(modal.textContent).toContain('Zresetować postęp gry?');
    document.querySelector<HTMLButtonElement>('[data-action="confirm-reset"]')!.click();
    expect(document.getElementById('hud-day')!.textContent).toContain('Dzień 1');

    // Summon Gienio via banana button on Map panel, verify personalized Gienio modal & reward redemption
    const summonBtn = document.querySelector<HTMLButtonElement>('[data-action="summon-gienio"]')!;
    expect(summonBtn.disabled).toBe(false);
    summonBtn.click();
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.querySelector('img.gienio-modal-img')).not.toBeNull();
    expect(modal.textContent).toContain('Łukasz');

    document.querySelector<HTMLButtonElement>('[data-action="gienio-choice"][data-choice="A"]')!.click();
    expect(modal.hasAttribute('open')).toBe(false);
    expect(document.getElementById('panel-map')!.textContent).toContain('Wizyty: 1');

    // Click Parking tile on 7x9 (index 52) -> opens Parking modal with parked cars info
    const parkingHit = document.querySelector<SVGRectElement>('.map-tile-hit[data-tile-index="52"]')!;
    parkingHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.hasAttribute('open')).toBe(true);
    expect(modal.textContent).toContain('Zatoczka Parkingowa');
    expect(modal.textContent).toContain('Zaparkowane auta gości');
    document.querySelector<HTMLButtonElement>('[data-action="close-modal"]')!.click();

    // Verify HUD season badge, entrance gate star sign (3 or 4 stars depending on Gienio prank bonus), lanterns, evening glow, and strolling walkers
    expect(document.getElementById('hud-season-badge')!.textContent).toContain('Majówka');
    expect(['★★★☆☆', '★★★★☆']).toContain(document.getElementById('gate-stars-text')!.textContent);
    expect(document.getElementById('layer-lanterns')!.children.length).toBeGreaterThanOrEqual(4);

    // Verify live affordability update in Build menu + Traffic barrier arm lift
    const { updateAffordableButtonsInPlace } = await import('../src/render/panelsRenderer');
    const { syncMapEveningState } = await import('../src/render/hudRenderer');
    const { createInitialState } = await import('../src/engine/state');
    const { clearTraffic, enqueueTrafficEvents, updateAndRenderTraffic } = await import(
      '../src/render/trafficSystem'
    );
    const { clearWalkers, updateAndRenderWalkers } = await import('../src/render/walkerSystem');

    document.getElementById('tab-build')!.click();
    const lowState = createInitialState({ worldLevel: 1 });
    lowState.money = 500;
    updateAffordableButtonsInPlace(lowState);
    const barBuildBtn = document.querySelector<HTMLButtonElement>(
      '[data-action="start-build"][data-build-type="bar"]'
    )!;
    expect(barBuildBtn.disabled).toBe(true);
    expect(barBuildBtn.textContent).toContain('Brak środków');

    lowState.money = 5000;
    updateAffordableButtonsInPlace(lowState);
    expect(barBuildBtn.disabled).toBe(false);
    expect(barBuildBtn.textContent).toContain('Wybierz pole');

    // Evening state activates at dayProgress >= 0.72
    lowState.dayProgress = 0.78;
    syncMapEveningState(lowState);
    expect(document.getElementById('map-stage')!.dataset.evening).toBe('true');

    // Strolling walkers populate along camp paths and spawn clickable tip bubble after ~55s cooldown
    clearWalkers();
    for (let step = 0; step < 110; step++) {
      updateAndRenderWalkers(lowState, 'river', 0.6, 1, true);
    }
    expect(document.getElementById('layer-walkers')!.children.length).toBeGreaterThanOrEqual(2);
    expect(document.getElementById('walker-tip-btn')!.hidden).toBe(false);
    document.getElementById('walker-tip-btn')!.click();
    expect(document.getElementById('walker-tip-btn')!.hidden).toBe(true);

    // Test vehicle driving up to barrier gate (x=350 on 7x9) and lifting the barrier arm
    clearTraffic();
    enqueueTrafficEvents([{ direction: 'in', vehicle: 'caravan_rig', targetTileIndex: 16 }], true);
    let lifted = false;
    for (let step = 0; step < 50; step++) {
      updateAndRenderTraffic(0.1, 1, true);
      if (document.getElementById('barrier-arm-group')!.style.transform.includes('-74deg')) {
        lifted = true;
        break;
      }
    }
    expect(lifted).toBe(true);

    // Verify SVG map morphs coastlines, automatic zone fences, and headers across levels
    const { renderMap } = await import('../src/render/mapRenderer');
    const mazuryState = createInitialState({ worldLevel: 2 });
    renderMap(mazuryState, null);
    expect(document.getElementById('map-water-label')!.textContent).toBe('JEZIORO MAZURSKIE');
    expect(document.getElementById('layer-free-turf')!.children.length).toBeGreaterThan(8);
    expect(document.getElementById('zone-fence-group')!.querySelectorAll('line').length).toBeGreaterThan(4);

    // Baltic Level 3 has a horizontal beachfront dune border at y=300
    const balticState = createInitialState({ worldLevel: 3 });
    renderMap(balticState, null);
    expect(document.getElementById('zone-fence-group')!.innerHTML).toContain('y1="300"');
    expect(document.getElementById('label-free-text')!.textContent).toBe('FREE ZONA (WYDMY)');

    const alpsState = createInitialState({ worldLevel: 5 });
    renderMap(alpsState, null);
    expect(document.getElementById('label-free-text')!.textContent).toBe('FREE VIP');

    // Verify new-version notification banner: personalized title, dismiss ("Później"), and save+refresh ("Zapisz i odśwież")
    const { getUpdateMonitorForTests } = await import('../src/main');
    const { setReloadNavigatorForTests } = await import('../src/engine/versionCheck');
    const updateBanner = document.getElementById('update-banner')!;
    expect(updateBanner.hidden).toBe(true);

    getUpdateMonitorForTests().simulateUpdateForUI('release-9999');
    expect(updateBanner.hidden).toBe(false);
    expect(document.getElementById('update-banner-title')!.textContent).toContain('Łukasz');

    document.getElementById('btn-dismiss-update')!.click();
    expect(updateBanner.hidden).toBe(true);

    // Even after dismissing the top banner, Settings offers one-click install of the detected update
    let navigatedToUrl = '';
    setReloadNavigatorForTests((url) => {
      navigatedToUrl = url;
    });
    document.getElementById('btn-settings-hud')!.click();
    const installBtnInSettings = modal.querySelector<HTMLButtonElement>(
      '[data-action="apply-app-update"]'
    )!;
    expect(installBtnInSettings).not.toBeNull();
    installBtnInSettings.click();
    expect(navigatedToUrl).toContain('_v=release-9999');
    setReloadNavigatorForTests(null);
  });
});
