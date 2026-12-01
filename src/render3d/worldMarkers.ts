import { BUILDINGS } from '../config/buildings';
import { getReceptionLevel, getUpgradeCost } from '../engine/economy';
import type { GameState, IconName } from '../engine/types';
import { iconSvg } from '../render/icons';

export interface BuildingMarkerDescriptor {
  tileIndex: number;
  roofY: number;
  pinKind: 'broken' | 'dirty' | 'upgrade' | null;
  pinLabel: string;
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

    let staffIcon: IconName | null = null;
    let staffTitle = '';
    if (b.type === 'reception' && state.staff.receptionist) {
      staffIcon = 'bell';
      staffTitle = 'Recepcjonista na zmianie';
    } else if (b.type === 'sanitary' && state.staff.cleaner && !cleanerShown) {
      staffIcon = 'broom';
      staffTitle = 'Pani Sprzątająca dba o czystość';
      cleanerShown = true;
    } else if (
      (b.type === 'bar' || b.type === 'restaurant') &&
      state.staff.gastro &&
      !gastroShown
    ) {
      staffIcon = 'kitchen';
      staffTitle = 'Obsługa Gastro (100% obrotów)';
      gastroShown = true;
    } else if (b.type === 'parking' && state.staff.handyman && !handymanShown) {
      staffIcon = 'wrench';
      staffTitle = 'Konserwator czuwa nad polem';
      handymanShown = true;
    }

    if (pinKind || staffIcon) {
      out.push({
        tileIndex: tile.index,
        roofY: roofHeights.get(tile.index) ?? 0.62,
        pinKind,
        pinLabel,
        staffIcon,
        staffTitle
      });
    }
  }

  return out;
}

export function renderMarkersHTML(markers: BuildingMarkerDescriptor[]): string {
  return markers
    .map((m) => {
      const staffBadge = m.staffIcon
        ? `<span class="world-staff-avatar" title="${m.staffTitle}" aria-hidden="true">
             ${iconSvg(m.staffIcon, 'ui-icon-sm')}
             <span class="world-staff-dot"></span>
           </span>`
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

      return `
        <div class="world-marker-cluster" data-marker-tile="${m.tileIndex}">
          ${staffBadge}
          ${pinBtn}
        </div>
      `;
    })
    .join('');
}
