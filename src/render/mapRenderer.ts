import { BUILDINGS } from '../config/buildings';
import { GRID_COLS, GRID_ROWS } from '../config/constants';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  canBuildOnTile,
  countParkedCars,
  getCurrentLocation,
  getFreeZoneCapacity,
  getGlampingCapacity
} from '../engine/economy';
import type { FloatingBubble } from '../engine/simulation';
import type { BuildingType, GameState, Tile } from '../engine/types';
import {
  getBiomePathsSVG,
  getBiomeWaterSceneSVG,
  getBuildingSVG,
  getLanternsSVG,
  getTreeSVG
} from './svgSprites';
import { setActiveTrafficBiome } from './trafficSystem';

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
    if (def.isGlamping) {
      return `${pos}: ${lvlName} (${b.campers || 0} z ${getGlampingCapacity(b.level)} domków zajętych${fault})`;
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

function buildZoneTurfAndFence(state: GameState): { turfHTML: string; fenceHTML: string } {
  let turfHTML = '';
  let fenceHTML = '';

  const isLandZone = (t: Tile | undefined): t is Tile =>
    Boolean(t && t.terrain !== 'water' && t.terrain !== 'road' && (t.zone === 'parcel' || t.zone === 'free'));

  for (const tile of state.grid) {
    if (!isLandZone(tile)) continue;
    const x = tile.c * 100;
    const y = tile.r * 100;

    if (tile.zone === 'free') {
      turfHTML += `<rect x="${x - 1}" y="${y - 1}" width="102" height="102" fill="url(#freeMeadowGrad)" />`;
      if ((tile.r + tile.c) % 2 === 0) {
        turfHTML += `
          <circle cx="${x + 22}" cy="${y + 24}" r="2.2" fill="#fffbeb" opacity="0.88" />
          <circle cx="${x + 78}" cy="${y + 74}" r="2" fill="#fde047" opacity="0.85" />
        `;
      }
    }

    if (tile.c < GRID_COLS - 1) {
      const right = state.grid[tile.r * GRID_COLS + (tile.c + 1)];
      if (isLandZone(right) && right.zone !== tile.zone) {
        const bx = (tile.c + 1) * 100;
        fenceHTML += `
          <line x1="${bx}" y1="${y + 6}" x2="${bx}" y2="${y + 94}" stroke-dasharray="12 7" />
          <circle cx="${bx}" cy="${y + 6}" r="3.2" fill="#5c3a1c" stroke="none" />
          <circle cx="${bx}" cy="${y + 94}" r="3.2" fill="#5c3a1c" stroke="none" />
        `;
      }
    }

    if (tile.r < GRID_ROWS - 2) {
      const bottom = state.grid[(tile.r + 1) * GRID_COLS + tile.c];
      if (isLandZone(bottom) && bottom.zone !== tile.zone) {
        const by = (tile.r + 1) * 100;
        fenceHTML += `
          <line x1="${x + 6}" y1="${by}" x2="${x + 94}" y2="${by}" stroke-dasharray="12 7" />
          <circle cx="${x + 6}" cy="${by}" r="3.2" fill="#5c3a1c" stroke="none" />
          <circle cx="${x + 94}" cy="${by}" r="3.2" fill="#5c3a1c" stroke="none" />
        `;
      }
    }
  }

  return { turfHTML, fenceHTML };
}

function getZoneHeaderCoords(biomeId: string): {
  parcelX: number;
  parcelY: number;
  freeX: number;
  freeY: number;
  freeLabel: string;
} {
  switch (biomeId) {
    case 'lake':
      return { parcelX: 150, parcelY: 118, freeX: 400, freeY: 118, freeLabel: 'FREE ZONA' };
    case 'baltic':
      return { parcelX: 350, parcelY: 320, freeX: 350, freeY: 118, freeLabel: 'FREE ZONA (WYDMY)' };
    case 'mountains':
      return { parcelX: 150, parcelY: 118, freeX: 550, freeY: 118, freeLabel: 'FREE ZONA' };
    case 'alps':
      return { parcelX: 350, parcelY: 118, freeX: 600, freeY: 418, freeLabel: 'FREE VIP' };
    default:
      return { parcelX: 250, parcelY: 118, freeX: 600, freeY: 118, freeLabel: 'FREE ZONA' };
  }
}

export function applyBiomeToMapSVG(state: GameState): void {
  const loc = getCurrentLocation(state);
  const b = loc.biome;
  setActiveTrafficBiome(b.id);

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

  const rentalBoats = state.grid
    .filter((t) => t.building?.type === 'rental' && !t.building.broken)
    .reduce((sum, t) => sum + (t.building?.level || 0), 0);

  const riverLayer = document.getElementById('layer-river');
  if (riverLayer) {
    riverLayer.innerHTML = getBiomeWaterSceneSVG(b, rentalBoats);
  }

  const pathsGroup = document.getElementById('layer-paths');
  if (pathsGroup) {
    pathsGroup.innerHTML = getBiomePathsSVG(b);
  }

  const lanternsGroup = document.getElementById('layer-lanterns');
  if (lanternsGroup) {
    lanternsGroup.innerHTML = getLanternsSVG(b);
  }

  const { turfHTML, fenceHTML } = buildZoneTurfAndFence(state);
  const freeTurfGroup = document.getElementById('layer-free-turf');
  if (freeTurfGroup) {
    freeTurfGroup.innerHTML = turfHTML;
  }
  const fenceGroup = document.getElementById('zone-fence-group');
  if (fenceGroup) {
    fenceGroup.innerHTML = fenceHTML;
  }

  const waterLbl =
    document.getElementById('svg-water-label') || document.getElementById('map-water-label');
  if (waterLbl) waterLbl.textContent = loc.waterLabel;

  const starsEl =
    document.getElementById('svg-gate-stars-text') || document.getElementById('gate-stars-text');
  if (starsEl) {
    const fullStars = Math.max(1, Math.min(5, Math.round(state.rating)));
    starsEl.textContent = `${'★'.repeat(fullStars)}${'☆'.repeat(5 - fullStars)}`;
  }

  const coords = getZoneHeaderCoords(b.id);
  const parcelLbl = document.getElementById('label-parcel-zone');
  if (parcelLbl) {
    parcelLbl.setAttribute('transform', `translate(${coords.parcelX}, ${coords.parcelY})`);
  }

  const freeLbl = document.getElementById('label-free-zone');
  const freeRect = document.getElementById('label-free-rect');
  const freeText = document.getElementById('label-free-text');
  if (freeLbl) {
    freeLbl.setAttribute('transform', `translate(${coords.freeX}, ${coords.freeY})`);
    const pillWidth = Math.max(108, coords.freeLabel.length * 8 + 24);
    freeRect?.setAttribute('x', String(-Math.round(pillWidth / 2)));
    freeRect?.setAttribute('width', String(pillWidth));
    if (freeText) freeText.textContent = coords.freeLabel;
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

    if (tile.terrain === 'tree') {
      objHTML += `<g transform="translate(${x}, ${y})">${getTreeSVG(tile.index, biome)}</g>`;
    } else if (tile.building) {
      const b = tile.building;
      const activeBooking = getActiveBookingForTile(state, tile.index, state.day);
      let inner = getBuildingSVG(b.type, b.level, {
        parcelCode: b.parcelCode,
        activeBooking,
        campers: b.campers || 0,
        parkedCars: parkingStats.parked,
        parkingCapacity: parkingStats.capacity,
        biomeId: biome.id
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
          fill = 'rgba(250, 204, 21, 0.32)';
          stroke = '#fef08a';
          dashClass = 'tile-highlight-dash';
        } else {
          fill = 'rgba(15, 23, 42, 0.28)';
        }
      }

      const label = describeTileForAssistiveTech(state, tile, buildModeType);
      intHTML += `
        <rect x="${x + 2}" y="${y + 2}" width="96" height="96" rx="10"
              fill="${fill}" stroke="${stroke}" stroke-width="${stroke !== 'none' ? 3.2 : 0}"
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

export function spawnFloatingPointText(
  xPct: number,
  yPct: number,
  text: string,
  tone: FloatingBubble['tone'] = 'amber'
): void {
  const layer = document.getElementById('floating-layer');
  if (!layer || layer.offsetParent === null) return;

  const el = document.createElement('div');
  el.className = `floating-text ${TONE_CLASS[tone]}`;
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  layer.appendChild(el);
  window.setTimeout(() => el.remove(), 1650);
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
  const tile = state.grid[tileIndex];
  if (!tile) return;
  spawnFloatingPointText(
    ((tile.c + 0.5) / GRID_COLS) * 100,
    ((tile.r + 0.35) / GRID_ROWS) * 100,
    text,
    tone
  );
}
