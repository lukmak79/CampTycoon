import { BUILDINGS } from '../config/buildings';
import { getReceptionLevel, getUpgradeCost } from '../engine/economy';
import type { BuildingType, GameState, IconName, StaffId } from '../engine/types';
import { iconSvg } from '../render/icons';

const SHORT_BUILDING_LABELS: Record<BuildingType, string> = {
  reception: 'Recepcja',
  parking: 'Parking',
  parcel_std: 'Parcela',
  parcel_prem: 'Premium',
  glamping: 'Glamping',
  free_meadow: 'Free Zona',
  rental: 'Przystań',
  sanitary: 'Sanitariaty',
  bar: 'Bar',
  restaurant: 'Restauracja',
  shop: 'Sklepik',
  playground: 'Relaks'
};

export interface BuildingMarkerDescriptor {
  tileIndex: number;
  roofY: number;
  shortLabel: string;
  buildingName: string;
  pinKind: 'broken' | 'dirty' | 'upgrade' | null;
  pinLabel: string;
  staffId: StaffId | null;
  staffIcon: IconName | null;
  staffTitle: string;
}

export function computeBuildingMarkers(
  state: GameState,
  roofHeights: Map<number, number>
): BuildingMarkerDescriptor[] {
  const out: BuildingMarkerDescriptor[] = [];
  const recLvl = getReceptionLevel(state);

  let cleanerShown = false;
  let gastroShown = false;
  let handymanShown = false;

  for (const tile of state.grid) {
    const b = tile.building;
    if (!b) continue;

    let pinKind: BuildingMarkerDescriptor['pinKind'] = null;
    let pinLabel = '';

    if (b.broken) {
      pinKind = 'broken';
      pinLabel = `Napraw usterkę: ${BUILDINGS[b.type].name}`;
    } else if (b.type === 'sanitary' && (b.cleanliness ?? 100) < 55) {
      pinKind = 'dirty';
      pinLabel = `Posprzątaj sanitariaty (${Math.round(b.cleanliness ?? 50)}%)`;
    } else if (b.level < 3) {
      const locked =
        (b.level === 2 && b.type === 'reception' && state.rating < 4.0) ||
        (b.level === 2 && b.type !== 'reception' && recLvl < 2);
      const upCost = getUpgradeCost(state, b.type, b.level);
      if (!locked && upCost !== null && state.money >= upCost) {
        pinKind = 'upgrade';
        pinLabel = `Ulepsz ${BUILDINGS[b.type].name} do Lvl ${b.level + 1}`;
      }
    }

    let staffId: StaffId | null = null;
    let staffIcon: IconName | null = null;
    let staffTitle = '';
    if (b.type === 'reception' && state.staff.receptionist) {
      staffId = 'receptionist';
      staffIcon = 'bell';
      staffTitle = 'Recepcjonista na zmianie (kliknij po szczegóły)';
    } else if (b.type === 'sanitary' && state.staff.cleaner && !cleanerShown) {
      staffId = 'cleaner';
      staffIcon = 'broom';
      staffTitle = 'Pani Sprzątająca na zmianie (kliknij po szczegóły)';
      cleanerShown = true;
    } else if (
      (b.type === 'bar' || b.type === 'restaurant') &&
      state.staff.gastro &&
      !gastroShown
    ) {
      staffId = 'gastro';
      staffIcon = 'kitchen';
      staffTitle = 'Obsługa Gastro na zmianie (kliknij po szczegóły)';
      gastroShown = true;
    } else if (b.type === 'parking' && state.staff.handyman && !handymanShown) {
      staffId = 'handyman';
      staffIcon = 'wrench';
      staffTitle = 'Konserwator na zmianie (kliknij po szczegóły)';
      handymanShown = true;
    }

    out.push({
      tileIndex: tile.index,
      roofY: roofHeights.get(tile.index) ?? 0.62,
      shortLabel: SHORT_BUILDING_LABELS[b.type] ?? BUILDINGS[b.type].name,
      buildingName: BUILDINGS[b.type].name,
      pinKind,
      pinLabel,
      staffId,
      staffIcon,
      staffTitle
    });
  }

  return out;
}

export function renderMarkersHTML(markers: BuildingMarkerDescriptor[]): string {
  return markers
    .map((m) => {
      const staffBadge =
        m.staffIcon && m.staffId
          ? `<button
               type="button"
               class="world-staff-btn"
               data-action="open-staff-badge"
               data-staff-id="${m.staffId}"
               aria-label="${m.staffTitle}"
               title="${m.staffTitle}"
             >
               <span class="world-staff-avatar" aria-hidden="true">
                 ${iconSvg(m.staffIcon, 'ui-icon-sm')}
                 <span class="world-staff-dot"></span>
               </span>
             </button>`
          : '';

      let pinBtn = '';
      if (m.pinKind === 'upgrade') {
        pinBtn = `
          <button
            type="button"
            class="world-pin-btn world-pin-upgrade"
            data-action="world-marker-click"
            data-tile-index="${m.tileIndex}"
            aria-label="${m.pinLabel}"
            title="${m.pinLabel}"
          >
            ${iconSvg('arrowUp', 'ui-icon-sm')}
          </button>
        `;
      } else if (m.pinKind === 'broken') {
        pinBtn = `
          <button
            type="button"
            class="world-pin-btn world-pin-alert"
            data-action="world-marker-click"
            data-tile-index="${m.tileIndex}"
            aria-label="${m.pinLabel}"
            title="${m.pinLabel}"
          >
            ${iconSvg('wrench', 'ui-icon-sm')}
          </button>
        `;
      } else if (m.pinKind === 'dirty') {
        pinBtn = `
          <button
            type="button"
            class="world-pin-btn world-pin-warn"
            data-action="world-marker-click"
            data-tile-index="${m.tileIndex}"
            aria-label="${m.pinLabel}"
            title="${m.pinLabel}"
          >
            ${iconSvg('broom', 'ui-icon-sm')}
          </button>
        `;
      }

      const nameBtn = `
        <button
          type="button"
          class="world-name-btn"
          data-action="world-marker-click"
          data-tile-index="${m.tileIndex}"
          aria-label="${m.buildingName}"
          title="${m.buildingName}"
        >
          ${m.shortLabel}
        </button>
      `;

      return `
        <div class="world-marker-cluster" data-marker-tile="${m.tileIndex}">
          ${staffBadge}
          ${nameBtn}
          ${pinBtn}
        </div>
      `;
    })
    .join('');
}
