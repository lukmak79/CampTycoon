import { BUILDINGS } from '../config/buildings';
import type { RandomEventDef } from '../config/eventsAndReviews';
import type { GienioPrank } from '../config/gienio';
import { LOCATIONS } from '../config/locations';
import { MISSIONS } from '../config/missions';
import { STAFF_DEFS } from '../config/staffAndMarketing';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  canAdvanceLocation,
  countParkedCars,
  formatMoney,
  getBuildingUpkeep,
  getCurrentLocation,
  getDemolishRefund,
  getFreeZoneCapacity,
  getGlampingCapacity,
  getNextLocation,
  getOwnerAddress,
  getParkingDailyRatePerCar,
  getPrestigeRevenueMult,
  getReceptionLevel,
  getRepairCost,
  getSanitaryCapacityForLevel,
  getSanitaryCapacityStats,
  getSanitaryCleanCost,
  getStaffDailyCost,
  getTreeClearCost,
  getUpgradeCost
} from '../engine/economy';
import { countActiveGuests } from '../engine/simulation';
import { findLegacySave } from '../engine/state';
import type { GameState, IconName, StaffId, Tile } from '../engine/types';
import { iconSvg } from './icons';

export function initModalLightDismissFallback(): void {
  const dialog = document.getElementById('game-modal') as HTMLDialogElement | null;
  if (!dialog) return;

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const isOutside = (e: PointerEvent): boolean => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    dialog.addEventListener('pointerdown', (e) => {
      if (e.target === dialog) {
        pressedOutside = isOutside(e);
      } else {
        pressedOutside = false;
      }
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && e.target === dialog && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  }
}

export function openModalDialog(
  title: string,
  icon: IconName,
  bodyHTML: string,
  closeMode: 'any' | 'closerequest' = 'any'
): void {
  const dialog = document.getElementById('game-modal') as HTMLDialogElement | null;
  if (!dialog) return;

  dialog.setAttribute('closedby', closeMode);
  dialog.innerHTML = `
    <div class="modal-header">
      <h1 id="modal-title" class="modal-title">${iconSvg(icon, 'ui-icon')} <span>${title}</span></h1>
      <button type="button" class="chrome-action-btn" data-action="close-modal" aria-label="Zamknij okno">
        ${iconSvg('close', 'ui-icon')}
      </button>
    </div>
    <div class="modal-body">
      ${bodyHTML}
    </div>
  `;

  if (!dialog.open) {
    dialog.showModal();
  }

  const autofocusTarget = dialog.querySelector<HTMLElement>('[autofocus]');
  if (autofocusTarget) {
    autofocusTarget.focus();
  }
}

export function closeModalDialog(): void {
  const dialog = document.getElementById('game-modal') as HTMLDialogElement | null;
  if (dialog && dialog.open) {
    dialog.close();
    dialog.returnValue = '';
  }
}

export function openTreeModal(state: GameState, tile: Tile): void {
  const cost = getTreeClearCost(state);
  const canAfford = state.money >= cost;
  openModalDialog(
    'Zadrzewiona działka',
    'tree',
    `
      <p style="font-size:0.86rem;color:var(--text-muted);">
        Strefa: <strong>${tile.zone === 'free' ? 'Free Zona' : 'Strefa Parceli'}</strong> (Wiersz ${tile.r}, Kolumna ${tile.c + 1}).
        Oczyść teren z drzew, aby odblokować działkę pod budowę obiektów kempingowych.
      </p>
      <button
        type="button"
        class="${canAfford ? 'btn-primary' : 'btn-secondary'} w-full"
        ${canAfford ? 'autofocus' : 'disabled'}
        data-action="clear-tree"
        data-tile-index="${tile.index}"
      >
        ${iconSvg('tree', 'ui-icon-sm')} Wytnij drzewa (${formatMoney(cost)})
      </button>
    `
  );
}

export function openEmptyTileModal(tile: Tile): void {
  const zoneLabel =
    tile.zone === 'free'
      ? 'Free Zona (pola namiotowe bez rezerwacji)'
      : 'Strefa Parceli (rezerwacje z wyprzedzeniem)';
  openModalDialog(
    'Wolna działka pod zabudowę',
    'seedling',
    `
      <p style="font-size:0.86rem;color:var(--text-muted);">
        Lokalizacja: Wiersz ${tile.r}, Kolumna ${tile.c + 1}. Ta działka należy do: <strong>${zoneLabel}</strong>.
      </p>
      <button type="button" class="btn-primary w-full" autofocus data-action="open-build-catalog">
        ${iconSvg('hammer', 'ui-icon-sm')} Otwórz katalog Budowy
      </button>
    `
  );
}

export function openBuildingModal(state: GameState, tile: Tile): void {
  const b = tile.building;
  if (!b) return;
  const def = BUILDINGS[b.type];
  const levelName = def.levelNames[b.level - 1] || def.name;
  const nextUpgradeCost = getUpgradeCost(state, b.type, b.level);
  const activeBooking = getActiveBookingForTile(state, tile.index, state.day);

  let statusHTML = '';
  if (def.isParcel) {
    statusHTML = activeBooking
      ? `<div class="state-box">
           <strong>Parcela ${b.parcelCode} zajęta:</strong> ${activeBooking.guestName}<br />
           Pobyt: Dzień ${activeBooking.startDay} do ${activeBooking.startDay + activeBooking.nights - 1} (${formatMoney(activeBooking.pricePerNight)}/noc)
         </div>`
      : `<div class="state-box state-box-good">
           <strong>Parcela ${b.parcelCode}</strong> jest wolna i gotowa na przyjęcie rezerwacji.
         </div>`;
  } else if (def.isGlamping) {
    const cap = getGlampingCapacity(b.level);
    statusHTML = `<div class="state-box state-box-good">
      <strong>Zajęte domki / kopuły:</strong> ${b.campers || 0} / ${cap} (pełna odporność na deszcz i burzę).
    </div>`;
  } else if (def.isRental) {
    const loc = getCurrentLocation(state);
    statusHTML = `<div class="state-box state-box-good">
      <strong>Specjalizacja regionalna:</strong> ${loc.biome.rentalRegionalName} (sprzedaje bilety aktywnym gościom i ożywia wodę).
    </div>`;
  } else if (def.isFreeZone) {
    const cap = getFreeZoneCapacity(b.level);
    statusHTML = `<div class="state-box state-box-good">
      <strong>Obłożenie łąki:</strong> ${b.campers || 0} / ${cap} ekip biwakowych.
    </div>`;
  } else if (b.type === 'sanitary') {
    const clean = Math.round(b.cleanliness ?? 100);
    const cleanCost = getSanitaryCleanCost(state, b.level);
    const unitCap = getSanitaryCapacityForLevel(b.level);
    const sanStats = getSanitaryCapacityStats(state);
    const guestsNow = countActiveGuests(state);
    const overloaded = guestsNow > sanStats.capacity;
    statusHTML = `
      <div class="state-box ${overloaded ? 'state-box-warn' : ''} stack-sm">
        <div style="display:flex;justify-content:space-between;">
          <span>Czystość sanitariatów:</span>
          <strong>${clean}%</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;">
          <span>Przepustowość tego budynku:</span>
          <strong>do ${unitCap} gości (kemping: ${guestsNow}/${sanStats.capacity})</strong>
        </div>
        <button
          type="button"
          class="btn-primary w-full"
          ${state.money < cleanCost || clean >= 100 ? 'disabled' : ''}
          data-action="clean-sanitary"
          data-tile-index="${tile.index}"
        >
          ${iconSvg('sparkles', 'ui-icon-sm')} ${clean >= 100 ? 'Sanitariaty lśnią czystością' : `Posprzątaj teraz (${formatMoney(cleanCost)})`}
        </button>
      </div>
    `;
  } else if (def.isGastro) {
    const eff = state.staff.gastro
      ? '100% (Obsługa Gastro pracuje)'
      : '55% (zatrudnij Obsługę Gastro dla pełnych obrotów)';
    statusHTML = `<div class="state-box ${state.staff.gastro ? 'state-box-good' : 'state-box-warn'}">
      <strong>Wydajność lokalu:</strong> ${eff}
    </div>`;
  } else if (b.type === 'parking') {
    const pStats = countParkedCars(state);
    const rate = getParkingDailyRatePerCar(b.level);
    const full = pStats.needed > pStats.capacity;
    statusHTML = `
      <div class="state-box ${full ? 'state-box-warn' : 'state-box-good'} stack-sm">
        <div style="display:flex;justify-content:space-between;">
          <span>Zaparkowane auta gości:</span>
          <strong>${pStats.parked} / ${pStats.capacity}</strong>
        </div>
        ${
          full
            ? `<div style="font-size:0.76rem;font-weight:700;">Parking pełny (chętnych aut: ${pStats.needed})! Ulepsz Parking, aby nie spowalniać meldunków.</div>`
            : ''
        }
        <div style="display:flex;justify-content:space-between;">
          <span>Bazowa opłata postojowa:</span>
          <strong>+${formatMoney(rate)} / auto / dzień</strong>
        </div>
      </div>
    `;
  }

  const perksHTML = `
    <div class="stack-sm">
      <h2 style="font-size:0.88rem;">Poziomy rozwoju obiektu (${b.level}/3)</h2>
      ${def.levelNames
        .map((lvlN, i) => {
          const lvlNum = i + 1;
          const isCurrent = lvlNum === b.level;
          const isPast = lvlNum < b.level;
          const upCost = i > 0 ? getUpgradeCost(state, b.type, i) : 0;
          return `
            <div class="state-box ${isCurrent ? 'state-box-good' : ''}" style="padding:0.55rem 0.7rem;">
              <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.8rem;">
                <span>Lvl ${lvlNum}: ${lvlN}</span>
                <span>${isCurrent ? 'Aktualny' : isPast ? 'Odblokowany' : formatMoney(upCost || 0)}</span>
              </div>
              <p style="font-size:0.76rem;margin-top:0.2rem;">${def.levelPerks[i]}</p>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  const repairCost = getRepairCost(state);
  const repairBtn = b.broken
    ? `<button type="button" class="btn-danger-solid w-full" ${state.money < repairCost ? 'disabled' : ''} data-action="repair-building" data-tile-index="${tile.index}">
         ${iconSvg('wrench', 'ui-icon-sm')} Napraw usterkę (${formatMoney(repairCost)})
       </button>`
    : '';

  let upgradeBtn = '';
  if (b.level < 3 && nextUpgradeCost !== null) {
    let lockReason = '';
    if (b.level === 2 && b.type === 'reception' && state.rating < 4.0) {
      lockReason = 'Wymaga oceny kempingu min. 4.0';
    } else if (b.level === 2 && b.type !== 'reception' && getReceptionLevel(state) < 2) {
      lockReason = 'Wymaga Recepcji Lvl 2';
    }
    const canAfford = !lockReason && state.money >= nextUpgradeCost;
    upgradeBtn = `
      <button
        type="button"
        class="${canAfford ? 'btn-accent' : 'btn-secondary'} w-full"
        ${canAfford ? '' : 'disabled'}
        data-action="upgrade-building"
        data-tile-index="${tile.index}"
      >
        ${lockReason ? iconSvg('lock', 'ui-icon-sm') : iconSvg('arrowUp', 'ui-icon-sm')}
        ${lockReason ? `Lvl ${b.level + 1}: ${lockReason}` : `Ulepsz do Lvl ${b.level + 1} (${formatMoney(nextUpgradeCost)})`}
      </button>
    `;
  }

  const refund = getDemolishRefund(state, b.type, b.level);
  const demolishBtn = def.canDemolish
    ? `<button type="button" class="btn-danger w-full" data-action="prompt-demolish" data-tile-index="${tile.index}">
         ${iconSvg('trash', 'ui-icon-sm')} Rozbierz obiekt (zwrot +${formatMoney(refund)})
       </button>`
    : '';

  openModalDialog(
    levelName,
    def.icon,
    `
      <p style="font-size:0.82rem;color:var(--text-muted);">${def.desc}</p>
      <div class="state-box" style="display:flex;justify-content:space-between;padding:0.5rem 0.75rem;">
        <span>Koszt utrzymania:</span>
        <strong>${formatMoney(getBuildingUpkeep(state, b.type, b.level))} / dzień</strong>
      </div>
      ${statusHTML}
      ${perksHTML}
      ${repairBtn}
      ${upgradeBtn}
      ${demolishBtn}
    `
  );
}

export function openConfirmDemolishModal(state: GameState, tileIndex: number): void {
  const tile = state.grid[tileIndex];
  if (!tile?.building) return;
  const def = BUILDINGS[tile.building.type];
  const refund = getDemolishRefund(state, tile.building.type, tile.building.level);
  const futureBookings = state.bookings.filter((bk) => bk.tileIndex === tileIndex).length;

  openModalDialog(
    `Rozebrać: ${def.name}?`,
    'trash',
    `
      <p style="font-size:0.85rem;color:var(--text-muted);">
        Odzyskasz <strong>${formatMoney(refund)}</strong> (35% wartości obiektu i ulepszeń).
        ${futureBookings > 0 ? `<br /><strong style="color:var(--danger-text);">Uwaga:</strong> na tej parceli anulowane zostaną aktywne rezerwacje (${futureBookings}).` : ''}
      </p>
      <div style="display:flex;gap:0.55rem;">
        <button type="button" class="btn-secondary" style="flex:1;" autofocus data-action="close-modal">Anuluj</button>
        <button type="button" class="btn-danger-solid" style="flex:1;" data-action="confirm-demolish" data-tile-index="${tileIndex}">
          Potwierdź rozbiórkę
        </button>
      </div>
    `
  );
}

export function openMissionsModal(state: GameState): void {
  const doneCount = Math.min(state.missionIndex, MISSIONS.length);
  const pct = Math.round((doneCount / MISSIONS.length) * 100);

  const listHTML = MISSIONS.map((m, idx) => {
    const isDone = idx < state.missionIndex;
    const isCurrent = idx === state.missionIndex;
    const toneClass = isCurrent ? 'state-box-warn' : isDone ? 'state-box-good' : '';
    return `
      <div class="state-box ${toneClass}" style="padding:0.6rem 0.75rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;font-size:0.75rem;font-weight:700;">
          <span>Wyzwanie ${idx + 1}/${MISSIONS.length} ${isCurrent ? '(Aktywne)' : isDone ? '(Ukończone)' : ''}</span>
          <span>+${formatMoney(m.reward)}</span>
        </div>
        <p style="font-size:0.82rem;margin-top:0.2rem;${isDone ? 'text-decoration:line-through;opacity:0.82;' : 'font-weight:600;'}">${m.text}</p>
      </div>
    `;
  }).join('');

  openModalDialog(
    `Wyzwania (${doneCount}/${MISSIONS.length}, ${pct}%)`,
    'trophy',
    `
      ${
        state.missionBarHidden
          ? `<button type="button" class="btn-accent w-full" data-action="show-mission-bar">Przywróć pasek wyzwań pod nagłówkiem</button>`
          : ''
      }
      <div class="stack-sm">${listHTML}</div>
    `
  );
}

export function openUpgradeLegendModal(state: GameState): void {
  const rows = Object.values(BUILDINGS)
    .map(
      (b) => `
        <div class="surface-card stack-sm">
          <h2 style="font-size:0.95rem;display:flex;align-items:center;gap:0.4rem;">
            ${iconSvg(b.icon, 'ui-icon-sm')} ${b.name}
          </h2>
          ${b.levelNames
            .map(
              (lvlName, i) => `
                <div class="state-box" style="padding:0.5rem 0.65rem;">
                  <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.79rem;">
                    <span>Lvl ${i + 1}: ${lvlName}</span>
                    <span>${i === 0 ? 'Poziom bazowy' : formatMoney(getUpgradeCost(state, b.id, i) || 0)}</span>
                  </div>
                  <p style="font-size:0.76rem;color:var(--text-muted);margin-top:0.15rem;">${b.levelPerks[i]}</p>
                </div>
              `
            )
            .join('')}
        </div>
      `
    )
    .join('');

  openModalDialog('Poziomy obiektów (Lvl 1 do 3)', 'book', `<div class="stack-sm">${rows}</div>`);
}

export function openPrestigeModal(state: GameState): void {
  const loc = getCurrentLocation(state);
  const next = getNextLocation(state);
  const recLvl = getReceptionLevel(state);
  const prestigePct = Math.round((getPrestigeRevenueMult(state) - 1) * 100);

  let nextSection = '';
  if (next) {
    const okRec = recLvl >= next.reqReceptionLvl;
    const okRating = state.rating >= next.reqRating;
    const okMoney = state.money >= next.buyoutCost;
    const okDebt = state.emergencyDebt <= 0;
    const allOk = canAdvanceLocation(state);

    nextSection = `
      <div class="surface-card stack-sm" style="border:2px solid var(--accent-border);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <div>
            <div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);">Następny etap (${next.level}/${LOCATIONS.length})</div>
            <h2 style="font-size:1.05rem;">${next.name}</h2>
          </div>
          <span class="status-chip chip-high">${formatMoney(next.buyoutCost)}</span>
        </div>
        <p style="font-size:0.82rem;color:var(--text-muted);">${next.desc}</p>
        <div class="state-box state-box-good stack-sm" style="font-size:0.8rem;">
          <div><strong>Specjalny bonus regionu (${next.perkTitle}):</strong> ${next.perkDesc}</div>
          <div style="color:var(--text-muted);"><strong>Nowa mapa:</strong> ${next.layoutSummary}.</div>
        </div>
        <div class="state-box stack-sm">
          <div style="font-weight:700;font-size:0.8rem;">Wymagania wykupu nowej działki:</div>
          <div style="display:flex;justify-content:space-between;font-size:0.79rem;">
            <span>${okMoney ? 'Spełniono:' : 'Brakuje:'} Gotówka na wykup</span>
            <strong>${formatMoney(state.money)} / ${formatMoney(next.buyoutCost)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.79rem;">
            <span>${okRec ? 'Spełniono:' : 'Brakuje:'} Poziom Recepcji</span>
            <strong>Lvl ${recLvl} / Lvl ${next.reqReceptionLvl}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.79rem;">
            <span>${okRating ? 'Spełniono:' : 'Brakuje:'} Ocena kempingu</span>
            <strong>${state.rating.toFixed(1)} / ${next.reqRating.toFixed(1)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.79rem;">
            <span>${okDebt ? 'Spełniono:' : 'Brakuje:'} Brak zadłużenia</span>
            <strong>${formatMoney(state.emergencyDebt)}</strong>
          </div>
        </div>
        <div class="state-box state-box-good" style="font-size:0.78rem;">
          Otrzymasz nowy kemping (${next.waterLabel.toLowerCase()}), kapitał startowy <strong>${formatMoney(next.startMoney)}</strong>, wpis do kroniki oraz stały mnożnik prestiżu <strong>+${(next.level - 1) * 10}% do przychodów</strong>.
        </div>
        <button
          type="button"
          class="${allOk ? 'btn-primary' : 'btn-secondary'} w-full"
          ${allOk ? '' : 'disabled'}
          data-action="advance-location"
        >
          ${allOk ? `Wykup grunt i otwórz: ${next.name}` : 'Spełnij powyższe warunki awansu'}
        </button>
      </div>
    `;
  } else {
    nextSection = `
      <div class="state-box state-box-good">
        <strong>Gratulacje, ${getOwnerAddress(state)}! Osiągnięto najwyższy poziom ekspansji!</strong> Prowadzisz kurort Alpy VIP z pełnym bonusem prestiżu +${prestigePct}%.
      </div>
    `;
  }

  const levelsOverview = LOCATIONS.map((l) => {
    const isCur = l.level === loc.level;
    const isPast = l.level < loc.level;
    return `
      <div class="state-box ${isCur ? 'state-box-good' : ''}" style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;padding:0.6rem 0.75rem;">
        <div>
          <div style="font-weight:700;font-size:0.85rem;">Lv ${l.level}: ${l.name} ${isCur ? '(Teraz)' : isPast ? '(Ukończony)' : ''}</div>
          <div style="font-size:0.77rem;font-weight:600;margin-top:0.12rem;">${l.perkTitle}: ${l.perkDesc}</div>
          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:0.12rem;">${l.layoutSummary} | Koszty x${l.costMult.toFixed(2)}, Opłata ${Math.round(l.taxRate * 100)}%, Prestiż +${(l.level - 1) * 10}%</div>
        </div>
        <strong style="font-size:0.8rem;white-space:nowrap;">${l.buyoutCost > 0 ? formatMoney(l.buyoutCost) : 'Start'}</strong>
      </div>
    `;
  }).join('');

  const historyHTML =
    state.careerHistory.length > 0
      ? `
        <div class="stack-sm">
          <h2 style="font-size:0.9rem;">Kronika ukończonych kempingów</h2>
          ${state.careerHistory
            .map(
              (h) => `
                <div class="state-box" style="display:flex;justify-content:space-between;font-size:0.79rem;">
                  <span><strong>Lv ${h.level}: ${h.name}</strong> (${h.days} dni)</span>
                  <strong>Ocena ${h.rating.toFixed(1)}, ${formatMoney(h.totalRevenue)}</strong>
                </div>
              `
            )
            .join('')}
        </div>
      `
      : '';

  openModalDialog(
    `Ekspansja (Prestiż +${prestigePct}%)`,
    'mountain',
    `
      ${nextSection}
      <div class="stack-sm">
        <h2 style="font-size:0.9rem;">Wszystkie 5 lokalizacji</h2>
        ${levelsOverview}
      </div>
      ${historyHTML}
    `
  );
}

export function openSettingsModal(state: GameState, updateAvailable = false): void {
  const legacy = findLegacySave();
  const restoreLegacyBtn = legacy
    ? `<button type="button" class="btn-secondary w-full" data-action="restore-legacy">
         Przywróć zapis ze starszej wersji (Dzień ${legacy.state.day}, ${formatMoney(legacy.state.money)})
       </button>`
    : '';
  const updateActionBtn = updateAvailable
    ? `<button type="button" class="btn-accent w-full" data-action="apply-app-update">
         ${iconSvg('sparkles', 'ui-icon-sm')} Zainstaluj nową wersję (Zapisz i odśwież)
       </button>`
    : `<button type="button" class="btn-secondary w-full" data-action="check-app-update">
         ${iconSvg('sparkles', 'ui-icon-sm')} Sprawdź dostępność nowej wersji gry
       </button>`;

  openModalDialog(
    'Ustawienia i zapis gry',
    'settings',
    `
      <div class="stack-sm">
        <button type="button" class="btn-secondary w-full" data-action="toggle-sound">
          ${iconSvg(state.soundEnabled ? 'volumeOn' : 'volumeOff', 'ui-icon-sm')}
          Dźwięki gry: <strong>${state.soundEnabled ? 'Włączone' : 'Wyciszone'}</strong>
        </button>

        <button type="button" class="btn-secondary w-full" data-action="toggle-theme">
          ${iconSvg(state.theme === 'night' ? 'sun' : 'moon', 'ui-icon-sm')}
          Motyw kolorystyczny: <strong>${state.theme === 'night' ? 'Nocny (ognisko)' : 'Dzienny (pergamin)'}</strong>
        </button>

        <button type="button" class="btn-secondary w-full" data-action="toggle-motion">
          ${iconSvg('motion', 'ui-icon-sm')}
          Animacje wody i drzew: <strong>${state.motionEnabled ? 'Aktywne' : 'Wstrzymane'}</strong>
        </button>
      </div>

      <div class="state-box stack-sm">
        <div style="font-weight:700;font-size:0.82rem;">Legenda stref mapy (${getCurrentLocation(state).name}):</div>
        <p style="font-size:0.78rem;color:var(--text-muted);">
          ${getCurrentLocation(state).layoutSummary}. Ciemnozielona przystrzyżona trawa to <strong>Strefa Parceli</strong> na rezerwacje, a jaśniejsza łąka z kwiatami za płotkiem to otwarta <strong>Free Zona</strong> dla namiotów.
        </p>
      </div>

      <div class="stack-sm">
        ${updateActionBtn}

        <button type="button" class="btn-primary w-full" data-action="export-save">
          Pobierz kopię zapisu (.json)
        </button>

        <div class="state-box stack-sm">
          <label for="import-save-input" style="font-weight:700;font-size:0.8rem;">Wczytaj zapis z pliku (.json):</label>
          <input id="import-save-input" type="file" accept="application/json,.json" data-action="import-save-file" style="font-size:0.78rem;width:100%;" />
          <div id="import-save-feedback" style="font-size:0.76rem;color:var(--danger-text);" role="alert"></div>
        </div>

        ${restoreLegacyBtn}

        <button type="button" class="btn-secondary w-full" data-action="change-owner-name">
          Zmień imię właściciela (teraz: <strong>${getOwnerAddress(state, 'Nie podano')}</strong>)
        </button>

        <button type="button" class="btn-danger w-full" data-action="prompt-reset">
          Rozpocznij grę od nowa (Reset zapisu)
        </button>
      </div>
    `
  );
}

export function openConfirmResetModal(): void {
  openModalDialog(
    'Zresetować postęp gry?',
    'alert',
    `
      <p style="font-size:0.85rem;color:var(--text-muted);">
        Obecny kemping, historia ekspansji oraz zapis w przeglądarce zostaną wyczyszczone i rozpoczniesz nową grę od Dnia 1.
      </p>
      <div style="display:flex;gap:0.55rem;">
        <button type="button" class="btn-secondary" style="flex:1;" autofocus data-action="close-modal">Anuluj</button>
        <button type="button" class="btn-danger-solid" style="flex:1;" data-action="confirm-reset">Tak, zresetuj grę</button>
      </div>
    `
  );
}

export function openRandomEventModal(state: GameState, ev: RandomEventDef): void {
  const canAffordA = state.money >= ev.costA;
  const shortageNote = !canAffordA
    ? `<p style="font-size:0.78rem;color:var(--danger-text);font-weight:700;">Brakuje ${formatMoney(ev.costA - state.money)} gotówki na wariant pierwszy.</p>`
    : '';

  openModalDialog(
    ev.title,
    'flag',
    `
      <p style="font-size:0.85rem;color:var(--text-muted);">${ev.desc}</p>
      ${shortageNote}
      <div class="stack-sm">
        <button
          type="button"
          class="${canAffordA ? 'btn-primary' : 'btn-secondary'} w-full"
          ${canAffordA ? 'autofocus' : 'disabled'}
          data-action="event-choice"
          data-choice="A"
        >
          ${ev.optALabel}
        </button>
        <button
          type="button"
          class="btn-secondary w-full"
          ${canAffordA ? '' : 'autofocus'}
          data-action="event-choice"
          data-choice="B"
        >
          ${ev.optBLabel}
        </button>
      </div>
    `,
    'closerequest'
  );
}

export function openGienioModal(prank: GienioPrank): void {
  openModalDialog(
    prank.title,
    'sparkles',
    `
      <div class="gienio-modal-hero">
        <img src="./gienio.webp" width="144" height="128" alt="Orangutan Gienio, wesoła maskotka kempingu" class="gienio-modal-img" />
      </div>
      <p style="font-size:0.88rem;line-height:1.45;color:var(--text-main);font-weight:500;">
        ${prank.story}
      </p>
      <div class="stack-sm">
        <button type="button" class="btn-accent w-full" autofocus data-action="gienio-choice" data-choice="A">
          ${prank.optALabel}
        </button>
        ${
          prank.optBLabel
            ? `<button type="button" class="btn-secondary w-full" data-action="gienio-choice" data-choice="B">
                 ${prank.optBLabel}
               </button>`
            : ''
        }
      </div>
    `,
    'any'
  );
}

export function openStaffQuickModal(state: GameState, staffId: StaffId): void {
  const st = STAFF_DEFS[staffId];
  if (!st) return;
  const wage = getStaffDailyCost(state, staffId);
  const hired = state.staff[staffId];

  let liveSummaryHTML = '';
  if (staffId === 'receptionist') {
    liveSummaryHTML = `
      <div class="state-box state-box-good stack-sm">
        <div><strong>Stanowisko:</strong> Okienko Recepcji (+20% więcej zapytań o rezerwacje, w kolejce: <strong>${state.pendingBookings.length}</strong>).</div>
        <label for="modal-auto-accept" style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;font-weight:700;padding-top:0.2rem;">
          <span>Automatyczna akceptacja rezerwacji</span>
          <input id="modal-auto-accept" type="checkbox" ${state.autoAcceptBookings ? 'checked' : ''} data-action="toggle-auto-accept" style="width:1.25rem;height:1.25rem;accent-color:var(--primary-bg);" />
        </label>
      </div>
    `;
  } else if (staffId === 'cleaner') {
    const sanitaries = state.grid.filter((t) => t.building?.type === 'sanitary');
    const avgClean = sanitaries.length
      ? Math.round(
          sanitaries.reduce((sum, t) => sum + (t.building?.cleanliness ?? 100), 0) /
            sanitaries.length
        )
      : 100;
    const sanCap = getSanitaryCapacityStats(state).capacity;
    liveSummaryHTML = `
      <div class="state-box state-box-good">
        <strong>Stanowisko:</strong> Pawilony Sanitarne (średnia czystość: <strong>${avgClean}%</strong>, obłożenie gości: <strong>${countActiveGuests(state)}/${sanCap}</strong>).
      </div>
    `;
  } else if (staffId === 'handyman') {
    const brokenNow = state.grid.filter((t) => t.building?.broken).length;
    liveSummaryHTML = `
      <div class="state-box state-box-good">
        <strong>Stanowisko:</strong> Techniczny obchód pola (aktywnych usterek: <strong>${brokenNow}</strong>; każda awaria jest usuwana automatycznie).
      </div>
    `;
  } else if (staffId === 'gastro') {
    liveSummaryHTML = `
      <div class="state-box state-box-good">
        <strong>Stanowisko:</strong> Strefa Gastronomiczna (utrzymuje pełne <strong>100% obrotów</strong> w Barze i Restauracji zamiast 55%).
      </div>
    `;
  }

  openModalDialog(
    `Pracownik na zmianie: ${st.name}`,
    st.icon,
    `
      <p style="font-size:0.84rem;color:var(--text-muted);">${st.desc}</p>
      ${liveSummaryHTML}
      <div class="state-box" style="display:flex;justify-content:space-between;align-items:center;">
        <span>Dzienne wynagrodzenie:</span>
        <strong>${formatMoney(wage)} / dzień</strong>
      </div>
      <div class="stack-sm">
        <button type="button" class="btn-primary w-full" data-action="open-manage-from-modal">
          ${iconSvg('cards', 'ui-icon-sm')} Przejdź do pełnej Kadry i Cennika
        </button>
        ${
          hired
            ? `<button type="button" class="btn-danger w-full" data-action="fire-staff-from-modal" data-staff-id="${st.id}">
                 Zwolnij pracownika (${st.name})
               </button>`
            : ''
        }
      </div>
    `
  );
}

export function updateOpenModalAffordabilityInPlace(state: GameState): void {
  const dialog = document.getElementById('game-modal') as HTMLDialogElement | null;
  if (!dialog || !dialog.open) return;

  const treeBtn = dialog.querySelector<HTMLButtonElement>('[data-action="clear-tree"]');
  if (treeBtn) {
    const cost = getTreeClearCost(state);
    const canAfford = state.money >= cost;
    treeBtn.disabled = !canAfford;
    treeBtn.className = `${canAfford ? 'btn-primary' : 'btn-secondary'} w-full`;
  }

  const upgradeBtn = dialog.querySelector<HTMLButtonElement>('[data-action="upgrade-building"]');
  if (upgradeBtn && upgradeBtn.dataset.tileIndex !== undefined) {
    const tile = state.grid[Number(upgradeBtn.dataset.tileIndex)];
    const b = tile?.building;
    if (b && b.level < 3) {
      const nextCost = getUpgradeCost(state, b.type, b.level);
      let lockReason = '';
      if (b.level === 2 && b.type === 'reception' && state.rating < 4.0) {
        lockReason = 'Wymaga oceny kempingu min. 4.0';
      } else if (b.level === 2 && b.type !== 'reception' && getReceptionLevel(state) < 2) {
        lockReason = 'Wymaga Recepcji Lvl 2';
      }
      if (nextCost !== null) {
        const canAfford = !lockReason && state.money >= nextCost;
        upgradeBtn.disabled = !canAfford;
        upgradeBtn.className = `${canAfford ? 'btn-accent' : 'btn-secondary'} w-full`;
      }
    }
  }

  const cleanBtn = dialog.querySelector<HTMLButtonElement>('[data-action="clean-sanitary"]');
  if (cleanBtn && cleanBtn.dataset.tileIndex !== undefined) {
    const tile = state.grid[Number(cleanBtn.dataset.tileIndex)];
    const b = tile?.building;
    if (b?.type === 'sanitary') {
      const clean = Math.round(b.cleanliness ?? 100);
      const cost = getSanitaryCleanCost(state, b.level);
      cleanBtn.disabled = state.money < cost || clean >= 100;
    }
  }

  const repairBtn = dialog.querySelector<HTMLButtonElement>('[data-action="repair-building"]');
  if (repairBtn) {
    repairBtn.disabled = state.money < getRepairCost(state);
  }

  const advanceBtn = dialog.querySelector<HTMLButtonElement>('[data-action="advance-location"]');
  if (advanceBtn) {
    const next = getNextLocation(state);
    const allOk = canAdvanceLocation(state);
    advanceBtn.disabled = !allOk;
    advanceBtn.className = `${allOk ? 'btn-primary' : 'btn-secondary'} w-full`;
    if (next) {
      advanceBtn.textContent = allOk
        ? `Wykup grunt i otwórz: ${next.name}`
        : 'Spełnij powyższe warunki awansu';
    }
  }
}
