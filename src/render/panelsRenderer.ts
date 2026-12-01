import { BUILDINGS } from '../config/buildings';
import {
  EMERGENCY_LOAN_MAX,
  PRICE_SLIDER_CONFIG
} from '../config/constants';
import { LOCATIONS } from '../config/locations';
import { MISSIONS } from '../config/missions';
import { getSeasonStatusForDay } from '../config/seasons';
import { MARKETING_DEFS, STAFF_DEFS } from '../config/staffAndMarketing';
import { TROPHIES } from '../config/trophies';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  calculateBookingFinancials,
  canAdvanceLocation,
  countParkedCars,
  formatMoney,
  getBuildingUpkeep,
  getCurrentLocation,
  getDynamicBuildCost,
  getGlampingCapacity,
  getNextLocation,
  getOwnerAddress,
  getPrestigeRevenueMult,
  getPriceLabel,
  getReceptionLevel,
  getRepairCost,
  getSanitaryCapacityForLevel,
  getSanitaryCapacityStats,
  getSanitaryCleanCost,
  getStaffDailyCost
} from '../engine/economy';
import { countActiveGuests } from '../engine/simulation';
import type { GameState, PriceKey, TabId } from '../engine/types';
import { iconSvg } from './icons';

function chipClassForTone(tone: 'good' | 'fair' | 'high' | 'extreme'): string {
  if (tone === 'good') return 'chip-good';
  if (tone === 'fair') return 'chip-fair';
  if (tone === 'high') return 'chip-high';
  return 'chip-extreme';
}

export interface MapPanelExtra {
  gienioPeeking: boolean;
  canSummonGienio: boolean;
  nextBananaDay?: number;
}

export function renderMapOverviewPanel(
  state: GameState,
  extra: MapPanelExtra = { gienioPeeking: false, canSummonGienio: true }
): string {
  const loc = getCurrentLocation(state);
  const sanitaries = state.grid.filter((t) => t.building?.type === 'sanitary');
  const sanStats = getSanitaryCapacityStats(state);
  const parkingStats = countParkedCars(state);
  const activeGuests = countActiveGuests(state);
  const brokenTiles = state.grid.filter((t) => t.building?.broken);
  const treesLeft = state.grid.filter((t) => t.terrain === 'tree').length;
  const gienioVisits = state.stats.gienioVisits || 0;
  const season = getSeasonStatusForDay(state.day);
  const glampingTiles = state.grid.filter((t) => t.building?.type === 'glamping');
  const glampingGuests = glampingTiles.reduce((s, t) => s + (t.building?.campers || 0), 0);
  const glampingCap = glampingTiles.reduce(
    (s, t) => s + getGlampingCapacity(t.building?.level || 1),
    0
  );
  const rentalCount = state.grid.filter(
    (t) => t.building?.type === 'rental' && !t.building.broken
  ).length;
  const activeMission =
    state.missionIndex < MISSIONS.length ? MISSIONS[state.missionIndex] : null;

  const sanitaryRows =
    sanitaries.length === 0
      ? `<div class="state-box state-box-warn">Brak sanitariatów na terenie kempingu. Zbuduj przynajmniej jeden budynek łazienek w zakładce Budowa, aby uniknąć spadku oceny.</div>`
      : sanitaries
          .map((t) => {
            const clean = Math.round(t.building?.cleanliness ?? 100);
            const lvl = t.building?.level || 1;
            const cost = getSanitaryCleanCost(state, lvl);
            const unitCap = getSanitaryCapacityForLevel(lvl);
            const statusTone = clean > 65 ? 'chip-good' : clean > 35 ? 'chip-high' : 'chip-extreme';
            return `
              <div class="surface-card stack-sm">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                  <strong>${BUILDINGS.sanitary.levelNames[lvl - 1]} (W${t.r} K${t.c + 1})</strong>
                  <span class="status-chip ${statusTone}">Czystość: ${clean}% | Limit: ${unitCap} os.</span>
                </div>
                ${
                  clean < 95
                    ? `<button type="button" class="btn-primary w-full" data-action="clean-sanitary" data-tile-index="${t.index}">
                         ${iconSvg('sparkles', 'ui-icon-sm')} Posprzątaj teraz (${formatMoney(cost)})
                       </button>`
                    : `<p style="font-size:0.78rem;color:var(--text-muted);">Łazienki są czyste i gotowe na przyjęcie gości.</p>`
                }
              </div>
            `;
          })
          .join('');

  const faultRows =
    brokenTiles.length === 0
      ? `<div class="state-box state-box-good">${iconSvg('check', 'ui-icon-sm')} Wszystkie obiekty działają sprawnie.</div>`
      : brokenTiles
          .map((t) => {
            const b = t.building!;
            const cost = getRepairCost(state);
            return `
              <div class="state-box state-box-danger stack-sm">
                <div><strong>Usterka: ${BUILDINGS[b.type].name}</strong> (Wiersz ${t.r}, Kolumna ${t.c + 1})</div>
                <button type="button" class="btn-danger-solid w-full" data-action="repair-building" data-tile-index="${t.index}">
                  ${iconSvg('wrench', 'ui-icon-sm')} Napraw usterkę (${formatMoney(cost)})
                </button>
              </div>
            `;
          })
          .join('');

  return `
    <div class="panel-header-strip">
      <h2 class="panel-heading">${iconSvg('map')} Stan Pola: ${loc.name}</h2>
    </div>
    <div class="tabpanel-scroll stack-md">
      <div class="surface-card stack-sm">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <strong style="font-size:0.9rem;">Cecha regionu: ${loc.perkTitle}</strong>
          <span class="status-chip chip-good">Lv ${loc.level}/5</span>
        </div>
        <p style="font-size:0.83rem;color:var(--text-main);">${loc.perkDesc}</p>
        <p style="font-size:0.78rem;color:var(--text-muted);">Układ terenu: ${loc.layoutSummary} (drzew na polu: ${treesLeft}).</p>
      </div>

      <div class="${season.active ? 'state-box state-box-good' : 'surface-card'} stack-sm">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <strong style="font-size:0.88rem;display:inline-flex;align-items:center;gap:0.35rem;">
            ${iconSvg('calendar', 'ui-icon-sm')}
            ${season.active ? `TRWA: ${season.active.name}` : 'Kalendarz Sezonu'}
          </strong>
          <span class="status-chip ${season.active ? 'chip-good' : 'chip-fair'}">
            ${
              season.active
                ? season.active.shortTag
                : `Za ${season.upcoming.daysUntil} ${season.upcoming.daysUntil === 1 ? 'dzień' : 'dni'}: ${season.upcoming.festival.shortTag}`
            }
          </span>
        </div>
        <p style="font-size:0.79rem;color:${season.active ? 'var(--good-text)' : 'var(--text-muted)'};">
          ${season.active ? season.active.desc : `${season.phaseLabel}. Zbliża się ${season.upcoming.festival.name}.`}
        </p>
        ${
          glampingTiles.length > 0 || rentalCount > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:0.4rem;padding-top:0.15rem;">
                 ${
                   glampingTiles.length > 0
                     ? `<span class="status-chip chip-fair">${iconSvg('cabin', 'ui-icon-sm')} Domki: ${glampingGuests}/${glampingCap} załóg</span>`
                     : ''
                 }
                 ${
                   rentalCount > 0
                     ? `<span class="status-chip chip-good">${iconSvg('kayak', 'ui-icon-sm')} ${loc.biome.rentalRegionalName} (${rentalCount}x)</span>`
                     : ''
                 }
               </div>`
            : ''
        }
      </div>

      ${
        activeMission
          ? `<div class="surface-card stack-sm">
               <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                 <span class="status-chip chip-fair">Wyzwanie ${state.missionIndex + 1}/${MISSIONS.length}</span>
                 <strong style="font-size:0.82rem;">Nagroda: +${formatMoney(activeMission.reward)}</strong>
               </div>
               <p style="font-weight:600;font-size:0.88rem;">${activeMission.text}</p>
               <button type="button" class="btn-secondary w-full" data-action="open-missions">
                 ${iconSvg('trophy', 'ui-icon-sm')} Pokaż pełną listę 30 wyzwań
               </button>
             </div>`
          : `<div class="state-box state-box-good">Wszystkie 30 wyzwań ukończone! Rozwijaj kolejne lokalizacje w zakładce Biuro.</div>`
      }

      <div class="surface-card stack-sm">
        <div style="display:flex;align-items:center;gap:0.7rem;">
          <img src="./gienio.webp" width="56" height="50" alt="Maskotka Gienio" style="width:3.3rem;height:auto;flex-shrink:0;" />
          <div style="min-inline-size:0;flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
              <h3 style="font-size:0.95rem;">Maskotka kempingu: Gienio</h3>
              <span class="status-chip chip-high">Wizyty: ${gienioVisits}</span>
            </div>
            <p style="font-size:0.79rem;color:var(--text-muted);margin-top:0.15rem;">
              Gienio co jakiś czas wygląda zza rogu mapy, robi psoty i rozdaje prezenty.
            </p>
          </div>
        </div>
        ${
          extra.gienioPeeking
            ? `<button type="button" class="btn-accent w-full" data-action="open-gienio">
                 ${iconSvg('sparkles', 'ui-icon-sm')} Gienio właśnie macha na mapie! Zobacz co ma!
               </button>`
            : `<button
                 type="button"
                 class="${extra.canSummonGienio ? 'btn-accent' : 'btn-secondary'} w-full"
                 ${extra.canSummonGienio ? '' : 'disabled'}
                 data-action="summon-gienio"
               >
                 ${
                   extra.canSummonGienio
                     ? 'Zostaw banana przy płocie (Zawołaj Gienia!)'
                     : `Gienio najadł się do syta (kolejny banan od Dnia ${extra.nextBananaDay || state.day + 1})`
                 }
               </button>`
        }
      </div>

      <div class="stack-sm">
        <h3 style="font-size:0.95rem;">Status techniczny i parking</h3>
        ${faultRows}
        ${
          parkingStats.needed > parkingStats.capacity
            ? `<div class="state-box state-box-warn">
                 Parking za szlabanem jest pełny (${parkingStats.parked}/${parkingStats.capacity} aut, chętnych: ${parkingStats.needed}). Ulepsz Parking, aby nie spowalniać meldunków namiotów i domków.
               </div>`
            : ''
        }
      </div>

      <div class="stack-sm">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <h3 style="font-size:0.95rem;">Higiena i przepustowość sanitariatów</h3>
          <span class="status-chip ${activeGuests > sanStats.capacity ? 'chip-extreme' : 'chip-good'}">
            Goście: ${activeGuests} / ${sanStats.capacity} miejsc
          </span>
        </div>
        ${
          activeGuests > sanStats.capacity
            ? `<div class="state-box state-box-warn">
                 <strong>Kolejki pod prysznicami!</strong> Na kempingu przebywa ${activeGuests} gości przy łącznej przepustowości łazienek ${sanStats.capacity}. Ulepsz sanitariaty lub postaw drugi budynek, aby uniknąć spadku oceny.
               </div>`
            : ''
        }
        ${sanitaryRows}
      </div>

      <div class="surface-card stack-sm">
        <h3 style="font-size:0.95rem;">Zagospodarowanie terenu</h3>
        <p style="font-size:0.82rem;color:var(--text-muted);">
          Kliknij lub wybierz klawiszem Tab dowolne pole na mapie, aby ulepszyć obiekt, posprzątać łazienki albo wyciąć drzewa (pozostało zadrzewionych działek: <strong>${treesLeft}</strong>).
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <button type="button" class="btn-primary" style="flex:1;" data-action="switch-tab" data-tab="build">
            ${iconSvg('hammer', 'ui-icon-sm')} Katalog Budowy
          </button>
          <button type="button" class="btn-secondary" style="flex:1;" data-action="open-prestige">
            ${iconSvg('mountain', 'ui-icon-sm')} Ekspansja (Lv${loc.level})
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderBookingsPanel(state: GameState): string {
  const parcelTiles = state.grid.filter((t) => t.building && BUILDINGS[t.building.type].isParcel);
  const recLvl = getReceptionLevel(state);
  const maxPending = 6 + (recLvl - 1) * 3;

  const autoToggle = state.staff.receptionist
    ? `<label for="auto-accept-toggle" class="surface-card" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;font-size:0.84rem;font-weight:600;">
         <span>${iconSvg('bell', 'ui-icon-sm')} Automatyczna akceptacja rezerwacji (Recepcjonista)</span>
         <input id="auto-accept-toggle" type="checkbox" ${state.autoAcceptBookings ? 'checked' : ''} data-action="toggle-auto-accept" style="width:1.25rem;height:1.25rem;accent-color:var(--primary-bg);" />
       </label>`
    : `<div class="state-box" style="display:flex;align-items:center;justify-content:space-between;gap:0.65rem;flex-wrap:wrap;">
         <span>${iconSvg('lock', 'ui-icon-sm')} Zatrudnij Recepcjonistę w zakładce Zarządzaj, aby odblokować automatyczne przyjmowanie rezerwacji.</span>
         <button type="button" class="btn-secondary" data-action="switch-tab" data-tab="manage">Przejdź do kadry</button>
       </div>`;

  let pendingHTML = '';
  if (parcelTiles.length === 0) {
    pendingHTML = `
      <div class="state-box state-box-warn stack-sm">
        <p>Nie posiadasz żadnej czynnej parceli na kempingu, więc zapytania rezerwacyjne nie napływają.</p>
        <button type="button" class="btn-primary" data-action="switch-tab" data-tab="build">Zbuduj pierwszą Parcelę</button>
      </div>
    `;
  } else if (state.pendingBookings.length === 0) {
    pendingHTML = `
      <div class="state-box">
        Brak oczekujących zapytań w skrzynce recepcji. Upewnij się, że gra nie jest zatrzymana (tempo 1x lub 2x), albo uruchom promocję w zakładce Zarządzaj.
      </div>
    `;
  } else {
    pendingHTML = `
      <div class="responsive-card-grid">
        ${state.pendingBookings
          .map((req) => {
            const fin = calculateBookingFinancials(state, req.pricePerNight, req.nights);
            const endDay = req.startDay + req.nights - 1;
            return `
              <div class="surface-card stack-sm">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
                  <div>
                    <div style="font-weight:700;font-size:0.88rem;">${req.guestName}</div>
                    <div style="font-size:0.78rem;color:var(--text-muted);">
                      Parcela <strong>${req.parcelCode}</strong>, Dzień ${req.startDay} do ${endDay} (${req.nights} ${req.nights === 1 ? 'noc' : 'noce'})
                    </div>
                  </div>
                  <span class="status-chip chip-fair">Suma: ${formatMoney(fin.fullStayRevenue)}</span>
                </div>
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                  <button type="button" class="btn-primary" style="flex:1;" data-action="accept-booking" data-booking-id="${req.id}">
                    Akceptuj (+${formatMoney(fin.depositAmount)} zaliczki)
                  </button>
                  <button type="button" class="btn-danger" data-action="reject-booking" data-booking-id="${req.id}">
                    Odrzuć
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  const scheduleHTML =
    parcelTiles.length === 0
      ? ''
      : `
        <div class="surface-card table-scroll">
          <table class="schedule-table">
            <caption>Harmonogram obłożenia parceli na najbliższe 5 dni</caption>
            <thead>
              <tr>
                <th scope="col" style="text-align:left;">Parcela</th>
                ${[0, 1, 2, 3, 4].map((o) => `<th scope="col">D${state.day + o}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${parcelTiles
                .map((t) => {
                  const code = t.building?.parcelCode || 'P?';
                  let cells = '';
                  for (let d = state.day; d < state.day + 5; d++) {
                    const bk = getActiveBookingForTile(state, t.index, d);
                    cells += `<td><div class="slot-cell ${bk ? 'slot-busy' : 'slot-free'}">${bk ? 'Zajęta' : 'Wolna'}</div></td>`;
                  }
                  return `<tr><th scope="row">${code}</th>${cells}</tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;

  return `
    <div class="panel-header-strip">
      <h2 class="panel-heading">${iconSvg('calendar')} Rezerwacje Parceli</h2>
      <span class="status-chip chip-fair">${state.pendingBookings.length}/${maxPending} w kolejce</span>
    </div>
    <div class="tabpanel-scroll stack-md">
      ${autoToggle}
      <div class="stack-sm">
        <h3 style="font-size:0.95rem;">Oczekujące zapytania gości</h3>
        ${pendingHTML}
      </div>
      ${scheduleHTML}
    </div>
  `;
}

export function renderBuildPanel(state: GameState): string {
  const items = Object.values(BUILDINGS).filter((b) => b.canBuild);
  const recLvl = getReceptionLevel(state);

  const cards = items
    .map((b) => {
      const zoneChip =
        b.zone === 'parcel'
          ? '<span class="status-chip chip-fair">Strefa Parceli</span>'
          : b.zone === 'free'
            ? '<span class="status-chip chip-good">Free Zona</span>'
            : '<span class="status-chip chip-high">Obie strefy</span>';

      const dynCost = getDynamicBuildCost(state, b.id);
      const lockedByRec = Boolean(b.reqReceptionLvl && recLvl < b.reqReceptionLvl);
      const canAfford = !lockedByRec && state.money >= dynCost;

      let buttonLabel = `Wybierz pole (${formatMoney(dynCost)})`;
      if (lockedByRec) {
        buttonLabel = `Wymaga Recepcji Lvl ${b.reqReceptionLvl}`;
      } else if (!canAfford) {
        buttonLabel = `Brak środków (${formatMoney(dynCost)})`;
      }

      return `
        <div class="surface-card stack-sm" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div class="stack-sm">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;">
              <strong style="font-family:'Fredoka',sans-serif;font-size:0.98rem;display:inline-flex;align-items:center;gap:0.35rem;">
                ${iconSvg(b.icon, 'ui-icon')} ${b.name}
              </strong>
              ${zoneChip}
            </div>
            <p style="font-size:0.8rem;color:var(--text-muted);">${b.desc}</p>
            <div style="font-size:0.75rem;color:var(--text-muted);">
              Utrzymanie: <strong>${formatMoney(getBuildingUpkeep(state, b.id, 1))}/dzień</strong>
            </div>
          </div>
          <button
            type="button"
            class="${canAfford ? 'btn-primary' : 'btn-secondary'} w-full"
            ${lockedByRec || !canAfford ? 'disabled' : ''}
            data-action="start-build"
            data-build-type="${b.id}"
          >
            ${lockedByRec ? iconSvg('lock', 'ui-icon-sm') : iconSvg('hammer', 'ui-icon-sm')}
            ${buttonLabel}
          </button>
        </div>
      `;
    })
    .join('');

  return `
    <div class="panel-header-strip">
      <h2 class="panel-heading">${iconSvg('hammer')} Katalog Budowy</h2>
      <button type="button" class="btn-secondary" data-action="open-upgrade-legend">
        ${iconSvg('book', 'ui-icon-sm')} Poziomy Lvl 1 do 3
      </button>
    </div>
    <div class="tabpanel-scroll stack-md">
      <div class="responsive-card-grid">
        ${cards}
      </div>
    </div>
  `;
}

export function renderManagePanel(state: GameState): string {
  const slidersHTML = PRICE_SLIDER_CONFIG.map((p) => {
    const currentVal = state.prices[p.key];
    const lbl = getPriceLabel(state, p.key, currentVal);
    const sliderId = `price-slider-${p.key}`;
    return `
      <div class="stack-sm" style="padding-block:0.25rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <label for="${sliderId}" style="font-size:0.83rem;font-weight:600;">${p.label}</label>
          <div style="display:inline-flex;align-items:center;gap:0.45rem;">
            <span id="price-tag-${p.key}" class="status-chip ${chipClassForTone(lbl.tone)}">${lbl.text}</span>
            <strong id="price-val-${p.key}" style="font-size:0.88rem;">${formatMoney(currentVal)}</strong>
          </div>
        </div>
        <input
          id="${sliderId}"
          type="range"
          min="${p.min}"
          max="${p.max}"
          step="${p.step}"
          value="${currentVal}"
          data-price-key="${p.key}"
        />
      </div>
    `;
  }).join('');

  const staffHTML = Object.values(STAFF_DEFS)
    .map((st) => {
      const hired = state.staff[st.id];
      const cost = getStaffDailyCost(state, st.id);
      return `
        <div class="surface-card stack-sm" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="font-weight:700;font-size:0.88rem;display:flex;align-items:center;gap:0.35rem;">
              ${iconSvg(st.icon, 'ui-icon-sm')} ${st.name}
            </div>
            <p style="font-size:0.79rem;color:var(--text-muted);margin-top:0.2rem;">${st.desc}</p>
            <div style="font-size:0.76rem;font-weight:700;margin-top:0.3rem;">Wynagrodzenie: ${formatMoney(cost)} / dzień</div>
          </div>
          <button
            type="button"
            class="${hired ? 'btn-danger' : 'btn-primary'} w-full"
            data-action="toggle-staff"
            data-staff-id="${st.id}"
          >
            ${hired ? `Zwolnij (${st.name})` : `Zatrudnij (${st.name})`}
          </button>
        </div>
      `;
    })
    .join('');

  const marketingHTML = state.marketing
    ? `
      <div class="state-box state-box-good">
        Aktywna kampania: <strong>${state.marketing.name}</strong> (pozostało dni: <strong>${state.marketing.daysLeft}</strong>). Kolejną akcję uruchomisz po zakończeniu obecnej.
      </div>
    `
    : `
      <div class="stack-sm">
        ${MARKETING_DEFS.map((m) => {
          const canAfford = state.money >= m.cost;
          return `
            <div class="surface-card" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">
              <div style="flex:1 1 13rem;">
                <div style="font-weight:700;font-size:0.88rem;">${m.name}</div>
                <p style="font-size:0.78rem;color:var(--text-muted);">${m.bonusDesc}</p>
              </div>
              <button
                type="button"
                class="${canAfford ? 'btn-accent' : 'btn-secondary'}"
                ${canAfford ? '' : 'disabled'}
                data-action="start-marketing"
                data-marketing-id="${m.id}"
              >
                Uruchom (${formatMoney(m.cost)})
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

  return `
    <div class="panel-header-strip">
      <h2 class="panel-heading">${iconSvg('sliders')} Cennik, Kadra i Promocja</h2>
    </div>
    <div class="tabpanel-scroll stack-md">
      <section class="surface-card stack-sm" aria-labelledby="pricing-heading">
        <h3 id="pricing-heading" style="font-size:0.96rem;">Cennik usług kempingowych</h3>
        ${slidersHTML}
      </section>

      <section class="stack-sm" aria-labelledby="staff-heading">
        <h3 id="staff-heading" style="font-size:0.96rem;">Personel kempingu</h3>
        <div class="responsive-card-grid">
          ${staffHTML}
        </div>
      </section>

      <section class="stack-sm" aria-labelledby="marketing-heading">
        <h3 id="marketing-heading" style="font-size:0.96rem;">Promocja i wydarzenia</h3>
        ${marketingHTML}
      </section>
    </div>
  `;
}

export function renderOfficePanel(state: GameState): string {
  const loc = getCurrentLocation(state);
  const nextLoc = getNextLocation(state);
  const prestigeBonusPct = Math.round((getPrestigeRevenueMult(state) - 1) * 100);

  const fin = state.lastDayFinance || state.todayFinance;
  const finLabel = state.lastDayFinance
    ? `Zamknięty raport z Dnia ${state.lastDayFinance.day}`
    : `Bieżący Dzień ${state.day} (w trakcie rozliczenia)`;

  const totalRev =
    fin.parcel +
    (fin.glamping || 0) +
    fin.free +
    (fin.parking || 0) +
    (fin.rental || 0) +
    fin.bar +
    fin.restaurant +
    fin.shop;
  const utilities = fin.utilities || 0;
  const tax = fin.tax || 0;
  const loanInterest = fin.loanInterest || 0;
  const totalExp = fin.upkeep + fin.staff + utilities + tax + loanInterest;
  const net = totalRev - totalExp;

  const readyToAdvance = canAdvanceLocation(state);
  const unlockedSet = new Set(state.unlockedTrophies || []);
  const trophiesHTML = TROPHIES.map((tr) => {
    const unlocked = unlockedSet.has(tr.id);
    return `
      <div class="${unlocked ? 'state-box state-box-good' : 'surface-card'} stack-sm" style="padding:0.68rem 0.8rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.45rem;">
          <strong style="font-size:0.84rem;display:inline-flex;align-items:center;gap:0.35rem;">
            ${iconSvg(unlocked ? 'trophy' : 'lock', 'ui-icon-sm')} ${tr.title}
          </strong>
          <span class="status-chip ${unlocked ? 'chip-good' : 'chip-fair'}">${unlocked ? 'Zdobyto' : 'Cel'}</span>
        </div>
        <p style="font-size:0.77rem;color:${unlocked ? 'var(--good-text)' : 'var(--text-muted)'};">${tr.desc}</p>
      </div>
    `;
  }).join('');

  const creditSection = `
    <div class="surface-card stack-sm">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
        <h3 style="font-size:0.95rem;display:flex;align-items:center;gap:0.35rem;">
          ${iconSvg('credit', 'ui-icon-sm')} Linia kredytowa pomostowa
        </h3>
        <span class="status-chip ${state.emergencyDebt > 0 ? 'chip-high' : 'chip-good'}">
          Zadłużenie: ${formatMoney(state.emergencyDebt)} / ${formatMoney(EMERGENCY_LOAN_MAX)}
        </span>
      </div>
      <p style="font-size:0.79rem;color:var(--text-muted);">
        W razie przejściowego braku gotówki możesz dobrać wsparcie obrotowe (odsetki 5% dziennie). Przed zakupem nowej lokalizacji zadłużenie musi wynosić 0 zł.
      </p>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <button
          type="button"
          class="btn-secondary"
          style="flex:1;"
          ${state.emergencyDebt >= EMERGENCY_LOAN_MAX ? 'disabled' : ''}
          data-action="take-loan"
        >
          Wypłać transzę (+${formatMoney(Math.min(3000, EMERGENCY_LOAN_MAX - state.emergencyDebt))})
        </button>
        ${
          state.emergencyDebt > 0
            ? `<button
                 type="button"
                 id="office-repay-btn"
                 class="btn-primary"
                 style="flex:1;"
                 ${state.money < 1 ? 'disabled' : ''}
                 data-action="repay-loan"
               >
                 Spłać z konta (${formatMoney(Math.min(state.emergencyDebt, Math.max(0, Math.floor(state.money))))})
               </button>`
            : ''
        }
      </div>
    </div>
  `;

  const reviewsHTML =
    state.reviews.length === 0
      ? `<div class="state-box">Księga wpisów z symulacji jest jeszcze pusta. Pierwsze wpisy pojawią się po zamknięciu doby.</div>`
      : state.reviews
          .map(
            (r) => `
              <div class="surface-card stack-sm" style="padding:0.7rem 0.85rem;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;font-size:0.8rem;">
                  <strong>${r.author} <span style="font-weight:400;color:var(--text-muted);">(Dzień ${r.day})</span></strong>
                  <span class="status-chip ${r.stars >= 4 ? 'chip-good' : r.stars === 3 ? 'chip-high' : 'chip-extreme'}">Ocena: ${r.stars}/5</span>
                </div>
                <p style="font-size:0.81rem;color:var(--text-muted);">${r.text}</p>
              </div>
            `
          )
          .join('');

  return `
    <div class="panel-header-strip">
      <h2 class="panel-heading">${iconSvg('briefcase')} Biuro właściciela: ${getOwnerAddress(state, 'Kemping')}</h2>
    </div>
    <div class="tabpanel-scroll stack-md">
      <div class="hero-expansion-card stack-sm">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;flex-wrap:wrap;">
          <div>
            <div style="font-size:0.74rem;color:#fcd34d;font-weight:700;">Lokalizacja ${loc.level}/${LOCATIONS.length}</div>
            <h3 style="font-size:1.08rem;color:#faf5e8;">${loc.name}</h3>
          </div>
          <span class="status-chip chip-good">Bonus prestiżu: +${prestigeBonusPct}%</span>
        </div>
        <p style="font-size:0.81rem;color:var(--chrome-sub);">
          ${
            nextLoc
              ? `Kolejny etap: <strong>${nextLoc.name}</strong> (wykup działki: ${formatMoney(nextLoc.buyoutCost)}, wymagana ocena ${nextLoc.reqRating.toFixed(1)} oraz Recepcja Lvl ${nextLoc.reqReceptionLvl}).`
              : 'Zarządzasz najwyższym poziomem kurortu kempingowego Alpy VIP!'
          }
        </p>
        <button type="button" class="btn-accent w-full" data-action="open-prestige">
          ${iconSvg('mountain', 'ui-icon-sm')}
          ${readyToAdvance ? 'Przejdź do zakupu nowej lokalizacji!' : 'Sprawdź warunki ekspansji i historię'}
        </button>
      </div>

      <section class="surface-card stack-sm" aria-labelledby="finance-report-heading">
        <h3 id="finance-report-heading" style="font-size:0.95rem;">${finLabel}</h3>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Parcele (zaliczki i dopłaty):</span><strong id="office-fin-parcel" style="color:var(--good-text);">+${formatMoney(fin.parcel)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Domki i Glamping:</span><strong id="office-fin-glamping" style="color:var(--good-text);">+${formatMoney(fin.glamping || 0)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Free Zona (wjazdy namiotowe):</span><strong id="office-fin-free" style="color:var(--good-text);">+${formatMoney(fin.free)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Parking za szlabanem:</span><strong id="office-fin-parking" style="color:var(--good-text);">+${formatMoney(fin.parking || 0)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Przystań i Wypożyczalnia:</span><strong id="office-fin-rental" style="color:var(--good-text);">+${formatMoney(fin.rental || 0)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Bar Kempingowy:</span><strong id="office-fin-bar" style="color:var(--good-text);">+${formatMoney(fin.bar)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Restauracja:</span><strong id="office-fin-rest" style="color:var(--good-text);">+${formatMoney(fin.restaurant)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Sklepik:</span><strong id="office-fin-shop" style="color:var(--good-text);">+${formatMoney(fin.shop)}</strong></div>
        <hr style="border:0;border-top:1px solid var(--border-card);margin-block:0.2rem;" />
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Utrzymanie budynków:</span><strong style="color:var(--danger-text);">-${formatMoney(fin.upkeep)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Wynagrodzenia kadry:</span><strong style="color:var(--danger-text);">-${formatMoney(fin.staff)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Media (prąd i woda):</span><strong style="color:var(--danger-text);">-${formatMoney(utilities)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Opłata miejscowa (${Math.round(loc.taxRate * 100)}%):</span><strong style="color:var(--danger-text);">-${formatMoney(tax)}</strong></div>
        ${
          loanInterest > 0
            ? `<div style="display:flex;justify-content:space-between;font-size:0.82rem;"><span>Odsetki linii kredytowej:</span><strong style="color:var(--danger-text);">-${formatMoney(loanInterest)}</strong></div>`
            : ''
        }
        <hr style="border:0;border-top:1px solid var(--border-card);margin-block:0.2rem;" />
        <div style="display:flex;justify-content:space-between;font-size:0.92rem;font-weight:800;">
          <span>Wynik netto doby:</span>
          <span id="office-fin-net" style="color:${net >= 0 ? 'var(--good-text)' : 'var(--danger-text)'};">${net >= 0 ? '+' : ''}${formatMoney(net)}</span>
        </div>
      </section>

      ${creditSection}

      <section class="stack-sm" aria-labelledby="trophies-heading">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <h3 id="trophies-heading" style="font-size:0.95rem;display:inline-flex;align-items:center;gap:0.35rem;">
            ${iconSvg('trophy', 'ui-icon-sm')} Gablota Pucharów i Odznak
          </h3>
          <span class="status-chip chip-good">${unlockedSet.size}/${TROPHIES.length} zdobytych</span>
        </div>
        <div class="responsive-card-grid">
          ${trophiesHTML}
        </div>
      </section>

      <section class="stack-sm" aria-labelledby="reviews-heading">
        <h3 id="reviews-heading" style="font-size:0.95rem;">Dziennik symulowanych wpisów gości (średnia ${state.rating.toFixed(1)}/5.0)</h3>
        ${reviewsHTML}
      </section>
    </div>
  `;
}

function patchPanelPreservingScroll(panelEl: HTMLElement, fullHTML: string): void {
  const existingHeader = panelEl.querySelector<HTMLElement>(':scope > .panel-header-strip');
  const existingScroller = panelEl.querySelector<HTMLElement>(':scope > .tabpanel-scroll');

  if (!existingHeader || !existingScroller) {
    panelEl.innerHTML = fullHTML;
    return;
  }

  const activeEl = document.activeElement;
  if (
    activeEl instanceof HTMLInputElement &&
    activeEl.type === 'range' &&
    existingScroller.contains(activeEl)
  ) {
    return;
  }

  const savedScrollTop = existingScroller.scrollTop;
  const tpl = document.createElement('template');
  tpl.innerHTML = fullHTML.trim();
  const nextHeader = tpl.content.querySelector<HTMLElement>('.panel-header-strip');
  const nextScroller = tpl.content.querySelector<HTMLElement>('.tabpanel-scroll');

  if (nextHeader && nextScroller) {
    if (existingHeader.innerHTML !== nextHeader.innerHTML) {
      existingHeader.innerHTML = nextHeader.innerHTML;
    }
    existingScroller.innerHTML = nextScroller.innerHTML;
    existingScroller.scrollTop = savedScrollTop;
  } else {
    panelEl.innerHTML = fullHTML;
  }
}

export function updateOfficePanelLiveInPlace(state: GameState): void {
  const officePanel = document.getElementById('panel-office');
  if (!officePanel || officePanel.hidden) return;

  if (!state.lastDayFinance) {
    const fin = state.todayFinance;
    const totalRev =
      fin.parcel +
      (fin.glamping || 0) +
      fin.free +
      (fin.parking || 0) +
      (fin.rental || 0) +
      fin.bar +
      fin.restaurant +
      fin.shop;
    const totalExp =
      fin.upkeep + fin.staff + (fin.utilities || 0) + (fin.tax || 0) + (fin.loanInterest || 0);
    const net = totalRev - totalExp;

    const setTxt = (id: string, val: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('office-fin-parcel', `+${formatMoney(fin.parcel)}`);
    setTxt('office-fin-glamping', `+${formatMoney(fin.glamping || 0)}`);
    setTxt('office-fin-free', `+${formatMoney(fin.free)}`);
    setTxt('office-fin-parking', `+${formatMoney(fin.parking || 0)}`);
    setTxt('office-fin-rental', `+${formatMoney(fin.rental || 0)}`);
    setTxt('office-fin-bar', `+${formatMoney(fin.bar)}`);
    setTxt('office-fin-rest', `+${formatMoney(fin.restaurant)}`);
    setTxt('office-fin-shop', `+${formatMoney(fin.shop)}`);

    const netEl = document.getElementById('office-fin-net');
    if (netEl) {
      netEl.textContent = `${net >= 0 ? '+' : ''}${formatMoney(net)}`;
      netEl.style.color = net >= 0 ? 'var(--good-text)' : 'var(--danger-text)';
    }
  }

  if (state.emergencyDebt > 0) {
    const repayBtn = document.getElementById('office-repay-btn') as HTMLButtonElement | null;
    if (repayBtn) {
      repayBtn.disabled = state.money < 1;
      const payable = Math.min(state.emergencyDebt, Math.max(0, Math.floor(state.money)));
      repayBtn.textContent = `Spłać z konta (${formatMoney(payable)})`;
    }
  }
}

export function updateAffordableButtonsInPlace(state: GameState): void {
  const recLvl = getReceptionLevel(state);

  const buildPanel = document.getElementById('panel-build');
  if (buildPanel && !buildPanel.hidden) {
    const buildBtns = buildPanel.querySelectorAll<HTMLButtonElement>('[data-action="start-build"]');
    buildBtns.forEach((btn) => {
      const bType = btn.dataset.buildType as keyof typeof BUILDINGS | undefined;
      if (!bType || !BUILDINGS[bType]) return;
      const def = BUILDINGS[bType];
      const dynCost = getDynamicBuildCost(state, bType);
      const lockedByRec = Boolean(def.reqReceptionLvl && recLvl < def.reqReceptionLvl);
      const canAfford = !lockedByRec && state.money >= dynCost;

      btn.disabled = lockedByRec || !canAfford;
      btn.className = `${canAfford ? 'btn-primary' : 'btn-secondary'} w-full`;

      let buttonLabel = `Wybierz pole (${formatMoney(dynCost)})`;
      if (lockedByRec) {
        buttonLabel = `Wymaga Recepcji Lvl ${def.reqReceptionLvl}`;
      } else if (!canAfford) {
        buttonLabel = `Brak środków (${formatMoney(dynCost)})`;
      }
      btn.innerHTML = `${iconSvg(lockedByRec ? 'lock' : 'hammer', 'ui-icon-sm')} ${buttonLabel}`;
    });
  }

  const managePanel = document.getElementById('panel-manage');
  if (managePanel && !managePanel.hidden) {
    const mktBtns = managePanel.querySelectorAll<HTMLButtonElement>('[data-action="start-marketing"]');
    mktBtns.forEach((btn) => {
      const mId = btn.dataset.marketingId;
      const m = MARKETING_DEFS.find((x) => x.id === mId);
      if (!m) return;
      const canAfford = state.money >= m.cost;
      btn.disabled = !canAfford;
      btn.className = canAfford ? 'btn-accent' : 'btn-secondary';
    });
  }

  const mapPanel = document.getElementById('panel-map');
  if (mapPanel && !mapPanel.hidden) {
    const cleanBtns = mapPanel.querySelectorAll<HTMLButtonElement>('[data-action="clean-sanitary"]');
    cleanBtns.forEach((btn) => {
      const tile = state.grid[Number(btn.dataset.tileIndex)];
      if (!tile || tile.building?.type !== 'sanitary') return;
      const cost = getSanitaryCleanCost(state, tile.building.level);
      btn.disabled = state.money < cost;
    });

    const repairBtns = mapPanel.querySelectorAll<HTMLButtonElement>('[data-action="repair-building"]');
    const repairCost = getRepairCost(state);
    repairBtns.forEach((btn) => {
      btn.disabled = state.money < repairCost;
    });
  }
}

export function renderActiveTabPanel(
  state: GameState,
  activeTab: TabId | null,
  mapExtra?: MapPanelExtra
): void {
  const drawer = document.getElementById('sheet-drawer');
  if (drawer) {
    drawer.hidden = activeTab === null;
  }

  const mapPanel = document.getElementById('panel-map');
  const bookingsPanel = document.getElementById('panel-bookings');
  const buildPanel = document.getElementById('panel-build');
  const managePanel = document.getElementById('panel-manage');
  const officePanel = document.getElementById('panel-office');

  const panels: Record<TabId, HTMLElement | null> = {
    map: mapPanel,
    bookings: bookingsPanel,
    build: buildPanel,
    manage: managePanel,
    office: officePanel
  };

  (Object.keys(panels) as TabId[]).forEach((id) => {
    const el = panels[id];
    if (!el) return;
    el.hidden = id !== activeTab;
  });

  if (activeTab === 'map' && mapPanel) {
    patchPanelPreservingScroll(mapPanel, renderMapOverviewPanel(state, mapExtra));
  } else if (activeTab === 'bookings' && bookingsPanel) {
    patchPanelPreservingScroll(bookingsPanel, renderBookingsPanel(state));
  } else if (activeTab === 'build' && buildPanel) {
    patchPanelPreservingScroll(buildPanel, renderBuildPanel(state));
  } else if (activeTab === 'manage' && managePanel) {
    patchPanelPreservingScroll(managePanel, renderManagePanel(state));
  } else if (activeTab === 'office' && officePanel) {
    patchPanelPreservingScroll(officePanel, renderOfficePanel(state));
  }
}

export function updatePriceSliderLiveDOM(
  state: GameState,
  key: PriceKey
): void {
  const valEl = document.getElementById(`price-val-${key}`);
  if (valEl) {
    valEl.textContent = formatMoney(state.prices[key]);
  }
  const tagEl = document.getElementById(`price-tag-${key}`);
  if (tagEl) {
    const info = getPriceLabel(state, key, state.prices[key]);
    tagEl.textContent = info.text;
    tagEl.className = `status-chip ${chipClassForTone(info.tone)}`;
  }
}
