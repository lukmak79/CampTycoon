import { BUILDINGS } from '../config/buildings';
import { GRID_COLS, GRID_ROWS } from '../config/constants';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  canBuildOnTile,
  countParkedCars,
  getCurrentLocation,
  getFreeZoneCapacity
} from '../engine/economy';
import type { FloatingBubble } from '../engine/simulation';
import type { BuildingType, GameState, Tile } from '../engine/types';
import {
  getBiomeShoreAndBoatSVG,
  getBuildingSVG,
  getInlandWaterTileSVG,
  getTreeSVG
} from './svgSprites';

function describeTileForAssistiveTech(
  state: GameState,
  tile: Tile,
  buildModeType: BuildingType | null
): string {
  const pos = `Wiersz ${tile.r}, Kolumna ${tile.c + 1}`;
  const zoneName = tile.zone === 'free' ? 'Free Zona' : 'Strefa Parceli';

  if (buildModeType) {
    const canPlace = canBuildOnTile(buildModeType, tile);
    const targetName = BUILDINGS[buildModeType].name;
    return canPlace
      ? `${pos}, ${zoneName}: postaw ${targetName}`
      : `${pos}, ${zoneName}: pole niedostępne pod ${targetName}`;
  }

  if (tile.terrain === 'tree') {
    return `${pos}, ${zoneName}: drzewa do wycinki`;
  }

  if (tile.building) {
    const b = tile.building;
    const def = BUILDINGS[b.type];
    const lvlName = def.levelNames[b.level - 1] || def.name;
    const fault = b.broken ? ', wymaga naprawy' : '';
    if (def.isParcel) {
      const bk = getActiveBookingForTile(state, tile.index, state.day);
      return `${pos}: ${lvlName} ${b.parcelCode || ''} (${bk ? 'zajęta' : 'wolna'}${fault})`;
    }
    if (def.isFreeZone) {
      return `${pos}: ${lvlName} (${b.campers || 0} z ${getFreeZoneCapacity(b.level)} ekip${fault})`;
    }
    if (b.type === 'sanitary') {
      return `${pos}: ${lvlName} (czystość ${Math.round(b.cleanliness ?? 100)}%${fault})`;
    }
    if (b.type === 'parking') {
      const pInfo = countParkedCars(state);
      return `${pos}: ${lvlName} (${pInfo.parked} z ${pInfo.capacity} miejsc zajętych${fault})`;
    }
    return `${pos}: ${lvlName} (poziom ${b.level}${fault})`;
  }

  return `${pos}, ${zoneName}: wolna działka pod zabudowę`;
}

export function applyBiomeToMapSVG(state: GameState): void {
  const loc = getCurrentLocation(state);
  const b = loc.biome;

  const stop0 = document.getElementById('river-stop-0');
  const stop1 = document.getElementById('river-stop-1');
  const stop2 = document.getElementById('river-stop-2');
  if (stop0) stop0.setAttribute('stop-color', b.waterStops[0]);
  if (stop1) stop1.setAttribute('stop-color', b.waterStops[1]);
  if (stop2) stop2.setAttribute('stop-color', b.waterStops[2]);

  const sand0 = document.getElementById('sand-stop-0');
  const sand1 = document.getElementById('sand-stop-1');
  if (sand0) sand0.setAttribute('stop-color', b.shoreStops[0]);
  if (sand1) sand1.setAttribute('stop-color', b.shoreStops[1]);

  const lawnBase = document.getElementById('lawn-rect-base');
  const lawnStripe = document.getElementById('lawn-rect-stripe');
  if (lawnBase) lawnBase.setAttribute('fill', b.parcelGrassPrimary);
  if (lawnStripe) lawnStripe.setAttribute('fill', b.parcelGrassStripe);

  const free0 = document.getElementById('free-stop-0');
  const free1 = document.getElementById('free-stop-1');
  const free2 = document.getElementById('free-stop-2');
  if (free0) free0.setAttribute('stop-color', b.freeMeadowStops[0]);
  if (free1) free1.setAttribute('stop-color', b.freeMeadowStops[1]);
  if (free2) free2.setAttribute('stop-color', b.freeMeadowStops[2]);

  const foam = document.getElementById('river-foam-line');
  if (foam) foam.setAttribute('stroke', b.foamColor);

  const contours = document.getElementById('meadow-contours');
  if (contours) contours.setAttribute('stroke', b.contourStroke);

  const shoreExtras = document.getElementById('layer-biome-water-extras');
  if (shoreExtras) {
    shoreExtras.innerHTML = getBiomeShoreAndBoatSVG(b);
  }

  const waterLbl = document.getElementById('map-water-label');
  if (waterLbl) waterLbl.textContent = loc.waterLabel;

  // Morph Parcel / Free Zone boundary, wooden fence, gravel roads, and zone headers per location
  const freeCol = loc.freeZoneStartCol ?? 4;
  const freeX = freeCol * 100;

  const lawnZoneRect = document.getElementById('lawn-zone-rect');
  if (lawnZoneRect) {
    lawnZoneRect.setAttribute('width', String(freeX + 5));
  }

  const freeZonePath = document.getElementById('free-zone-path');
  if (freeZonePath) {
    freeZonePath.setAttribute(
      'd',
      `M ${freeX - 2},95 L 600,95 L 600,705 L ${freeX - 2},705 C ${freeX - 8},580 ${freeX + 4},450 ${freeX - 2},320 C ${freeX - 6},220 ${freeX + 3},150 ${freeX - 2},95 Z`
    );
  }

  const fenceGroup = document.getElementById('zone-fence-group');
  if (fenceGroup) {
    const topStartY = loc.biome.id === 'lake' ? 205 : 125;
    fenceGroup.innerHTML = `
      <line x1="${freeX}" y1="${topStartY}" x2="${freeX}" y2="425" stroke-dasharray="12 6" />
      <line x1="${freeX}" y1="465" x2="${freeX}" y2="692" stroke-dasharray="12 6" />
      <circle cx="${freeX}" cy="425" r="3.5" fill="#5c3a1c" stroke="none" />
      <circle cx="${freeX}" cy="465" r="3.5" fill="#5c3a1c" stroke="none" />
    `;
  }

  const pathsGroup = document.getElementById('layer-paths');
  if (pathsGroup) {
    const spineTopY = loc.biome.id === 'lake' ? 215 : 136;
    const eastEndX = Math.min(552, freeX + 70);
    pathsGroup.innerHTML = `
      <path d="M 250,705 L 250,628 Q 250,602 276,602 L 298,602 L 298,${spineTopY}" fill="none" stroke="#c3b18a" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 250,664 L 185,664 Q 162,664 162,642" fill="none" stroke="#c3b18a" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 298,302 L 120,302 Q 98,302 98,324 L 98,576 Q 98,602 124,602 L 276,602" fill="none" stroke="#c3b18a" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 298,445 L ${eastEndX - 30},445 Q ${eastEndX},445 ${eastEndX + 12},412" fill="none" stroke="#c3b18a" stroke-width="20" stroke-linecap="round" />

      <path d="M 250,705 L 250,628 Q 250,602 276,602 L 298,602 L 298,${spineTopY}" fill="none" stroke="#e5d7b8" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 250,664 L 185,664 Q 162,664 162,642" fill="none" stroke="#e5d7b8" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 298,302 L 120,302 Q 98,302 98,324 L 98,576 Q 98,602 124,602 L 276,602" fill="none" stroke="#e5d7b8" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 298,445 L ${eastEndX - 30},445 Q ${eastEndX},445 ${eastEndX + 12},412" fill="none" stroke="#e5d7b8" stroke-width="14" stroke-linecap="round" />
    `;
  }

  const parcelLbl = document.getElementById('label-parcel-zone');
  if (parcelLbl) {
    const parcelCenterX =
      loc.biome.id === 'mountains' || loc.biome.id === 'alps'
        ? Math.round((100 + freeX) / 2)
        : Math.round(freeX / 2);
    parcelLbl.setAttribute('transform', `translate(${parcelCenterX}, 118)`);
  }

  const freeLbl = document.getElementById('label-free-zone');
  const freeRect = document.getElementById('label-free-rect');
  const freeText = document.getElementById('label-free-text');
  if (freeLbl) {
    const freeCenterX = Math.round(freeX + (600 - freeX) / 2);
    const freeLabelY = loc.biome.id === 'baltic' || loc.biome.id === 'alps' ? 214 : 118;
    freeLbl.setAttribute('transform', `translate(${freeCenterX}, ${freeLabelY})`);
    if (freeCol >= 5) {
      freeRect?.setAttribute('x', '-44');
      freeRect?.setAttribute('width', '88');
      if (freeText) freeText.textContent = 'FREE VIP';
    } else {
      freeRect?.setAttribute('x', '-58');
      freeRect?.setAttribute('width', '116');
      if (freeText) freeText.textContent = 'FREE ZONA';
    }
  }
}

export function renderMap(
  state: GameState,
  buildModeType: BuildingType | null
): void {
  const objLayer = document.getElementById('layer-objects');
  const intLayer = document.getElementById('layer-interaction');
  if (!objLayer || !intLayer) return;

  applyBiomeToMapSVG(state);
  const biome = getCurrentLocation(state).biome;
  const parkingStats = countParkedCars(state);

  let objHTML = '';
  let intHTML = '';

  state.grid.forEach((tile) => {
    const x = tile.c * 100;
    const y = tile.r * 100;

    if (tile.r >= 1 && tile.terrain === 'water') {
      objHTML += `<g transform="translate(${x}, ${y})">${getInlandWaterTileSVG(tile.r, tile.c, biome)}</g>`;
    } else if (tile.terrain === 'tree') {
      objHTML += `<g transform="translate(${x}, ${y})">${getTreeSVG(tile.index, biome)}</g>`;
    } else if (tile.building) {
      const b = tile.building;
      const activeBooking = getActiveBookingForTile(state, tile.index, state.day);
      let inner = getBuildingSVG(b.type, b.level, {
        parcelCode: b.parcelCode,
        activeBooking,
        campers: b.campers || 0,
        parkedCars: parkingStats.parked,
        parkingCapacity: parkingStats.capacity
      });

      if (b.type === 'sanitary') {
        const clean = Math.max(0, Math.min(100, Math.round(b.cleanliness ?? 100)));
        const barColor = clean > 60 ? '#22c55e' : clean > 30 ? '#f59e0b' : '#ef4444';
        inner += `
          <rect x="18" y="80" width="64" height="9" rx="4" fill="#0f172a" opacity="0.88"/>
          <rect x="20" y="82" width="${Math.round((60 * clean) / 100)}" height="5" rx="2.5" fill="${barColor}"/>
        `;
      }

      if (b.level > 1) {
        inner += `
          <rect x="7" y="76" width="28" height="16" rx="5.5" fill="#162b1f" stroke="#facc15" stroke-width="1.3"/>
          <text x="21" y="87.5" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10.5" font-weight="700" fill="#fde047">L${b.level}</text>
        `;
      }

      if (b.broken) {
        inner += `
          <g class="svg-alert-badge">
            <circle cx="82" cy="18" r="14" fill="#b91c1c" stroke="#ffffff" stroke-width="2"/>
            <text x="82" y="23" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="800" fill="#ffffff">!</text>
          </g>
        `;
      }

      objHTML += `<g transform="translate(${x}, ${y})">${inner}</g>`;
    }

    if (tile.terrain !== 'water' && tile.terrain !== 'road') {
      let stroke = 'none';
      let fill = 'transparent';
      let dashClass = '';

      if (buildModeType) {
        const canPlace = canBuildOnTile(buildModeType, tile);
        if (canPlace) {
          fill = 'rgba(250, 204, 21, 0.28)';
          stroke = '#fef08a';
          dashClass = 'tile-highlight-dash';
        } else {
          fill = 'rgba(15, 23, 42, 0.25)';
        }
      }

      const label = describeTileForAssistiveTech(state, tile, buildModeType);
      intHTML += `
        <rect x="${x + 2}" y="${y + 2}" width="96" height="96" rx="10"
              fill="${fill}" stroke="${stroke}" stroke-width="${stroke !== 'none' ? 3 : 0}"
              stroke-dasharray="${stroke !== 'none' ? '8 4' : 'none'}"
              class="map-tile-hit ${dashClass}"
              role="button"
              tabindex="0"
              aria-label="${label.replace(/"/g, '&quot;')}"
              data-tile-index="${tile.index}" />
      `;
    }
  });

  objLayer.innerHTML = objHTML;
  intLayer.innerHTML = intHTML;
}

const TONE_CLASS: Record<FloatingBubble['tone'], string> = {
  emerald: 'bubble-emerald',
  lime: 'bubble-lime',
  amber: 'bubble-amber',
  orange: 'bubble-orange',
  yellow: 'bubble-yellow',
  rose: 'bubble-rose'
};

export function spawnFloatingText(
  state: GameState,
  tileIndex: number,
  text: string,
  tone: FloatingBubble['tone'] = 'amber'
): void {
  const layer = document.getElementById('floating-layer');
  if (!layer || layer.offsetParent === null) return;
  const tile = state.grid[tileIndex];
  if (!tile) return;

  const el = document.createElement('div');
  el.className = `floating-text ${TONE_CLASS[tone]}`;
  el.textContent = text;
  el.style.left = `${((tile.c + 0.5) / GRID_COLS) * 100}%`;
  el.style.top = `${((tile.r + 0.35) / GRID_ROWS) * 100}%`;
  layer.appendChild(el);
  window.setTimeout(() => el.remove(), 1650);
}
