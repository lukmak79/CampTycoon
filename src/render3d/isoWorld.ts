import * as THREE from 'three';
import { BUILDINGS } from '../config/buildings';
import { GRID_COLS, GRID_ROWS } from '../config/constants';
import { getActiveBookingForTile } from '../engine/bookings';
import {
  canBuildOnTile,
  countParkedCars,
  formatMoney,
  getCurrentLocation,
  getFreeZoneCapacity,
  getGlampingCapacity,
  getTreeClearCost
} from '../engine/economy';
import type { BuildingType, GameState, Tile } from '../engine/types';
import { getVisibleVehiclesSnapshot, isBarrierGateOpen } from '../render/trafficSystem';
import { getActiveWalkerTipWorldAnchor, getWalkersSnapshot } from '../render/walkerSystem';
import { createIsoCameraController, type IsoCameraController } from './isoCamera';
import { mapToWorld, tileIndexToWorld, tileRCtoWorld } from './isoCoords';
import { setEveningGlowFactor } from './isoMaterials';
import {
  createBuilding3DMesh,
  createTreeClusterMesh,
  createVehicle3DMesh,
  createWalker3DMesh
} from './isoModels';
import { buildIsoTerrain, type BuiltTerrainScene } from './isoTerrain';
import {
  computeBuildingMarkers,
  renderMarkersHTML,
  type BuildingMarkerDescriptor
} from './worldMarkers';

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camCtrl: IsoCameraController | null = null;
let ambientLight: THREE.HemisphereLight | null = null;
let sunLight: THREE.DirectionalLight | null = null;

let terrainBundle: BuiltTerrainScene | null = null;
let objectsGroup: THREE.Group | null = null;
let dynamicEntitiesGroup: THREE.Group | null = null;

const vehicleMeshes = new Map<number, THREE.Group>();
const walkerMeshes = new Map<number, THREE.Group>();
const roofHeights = new Map<number, number>();
let currentMarkers: BuildingMarkerDescriptor[] = [];
let lastMarkersSignature = '';

let onTileSelectCallback: ((tileIndex: number) => void) | null = null;
let webglActive = false;
let elapsedAnimSec = 0;
const projVec = new THREE.Vector3();

function canCreateWebGLContext(canvas: HTMLCanvasElement): boolean {
  try {
    const gl =
      canvas.getContext('webgl2', { antialias: true }) ||
      canvas.getContext('webgl', { antialias: true });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function initIsoWorld(onTileActivated: (tileIndex: number) => void): void {
  onTileSelectCallback = onTileActivated;
  const viewport = document.getElementById('iso-viewport');
  const canvas = document.getElementById('iso-canvas') as HTMLCanvasElement | null;
  if (!viewport || !canvas) return;

  const w = Math.max(320, viewport.clientWidth || window.innerWidth || 1024);
  const h = Math.max(320, viewport.clientHeight || window.innerHeight || 768);

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#7aa874');

  camCtrl = createIsoCameraController(w, h);

  ambientLight = new THREE.HemisphereLight('#fffbeb', '#365314', 1.15);
  scene.add(ambientLight);

  sunLight = new THREE.DirectionalLight('#fff7ed', 1.55);
  sunLight.position.set(7.5, 13, 6.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 34;
  const d = 8.5;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);

  objectsGroup = new THREE.Group();
  dynamicEntitiesGroup = new THREE.Group();
  scene.add(objectsGroup);
  scene.add(dynamicEntitiesGroup);

  if (canCreateWebGLContext(canvas)) {
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      webglActive = true;
    } catch {
      webglActive = false;
    }
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  camCtrl.bindControls(canvas, (clientX, clientY) => {
    if (!camCtrl || !terrainBundle || !onTileSelectCallback) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camCtrl.camera);

    const hits = raycaster.intersectObjects(terrainBundle.tileHitMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.tileIndex;
      if (typeof idx === 'number') {
        onTileSelectCallback(idx);
      }
    }
  });

  const handleResize = (): void => {
    if (!viewport || !camCtrl) return;
    const nw = Math.max(320, viewport.clientWidth || window.innerWidth || 1024);
    const nh = Math.max(320, viewport.clientHeight || window.innerHeight || 768);
    camCtrl.resize(nw, nh);
    if (renderer && webglActive) {
      renderer.setSize(nw, nh, false);
    }
  };

  window.addEventListener('resize', handleResize);
}

export function stepIsoZoom(delta: number): number {
  if (!camCtrl) return 1;
  camCtrl.stepZoom(delta);
  return camCtrl.getZoom();
}

export function resetIsoCamera(): void {
  camCtrl?.resetView();
}

export function projectWorldToViewportPct(
  wx: number,
  wy: number,
  wz: number
): { xPct: number; yPct: number; visible: boolean } {
  if (!camCtrl) {
    return {
      xPct: ((wx + 3.5) / 7) * 100,
      yPct: ((wz + 4.5) / 9) * 100,
      visible: true
    };
  }
  projVec.set(wx, wy, wz);
  projVec.project(camCtrl.camera);
  const xPct = (projVec.x * 0.5 + 0.5) * 100;
  const yPct = (-projVec.y * 0.5 + 0.5) * 100;
  const visible = xPct > -8 && xPct < 108 && yPct > -8 && yPct < 108;
  return { xPct, yPct, visible };
}

function describeTileForAssistiveGrid(state: GameState, tile: Tile): string {
  const coords = `Wiersz ${tile.r}, Kolumna ${tile.c + 1}`;
  const zoneLabel = tile.zone === 'free' ? 'Free Zona' : 'Strefa Parceli';
  if (tile.terrain === 'tree') {
    return `${coords} (${zoneLabel}): Zadrzewiona działka. Wycięcie ${formatMoney(getTreeClearCost(state))}.`;
  }
  if (!tile.building) {
    return `${coords} (${zoneLabel}): Wolna działka budowlana.`;
  }
  const b = tile.building;
  const def = BUILDINGS[b.type];
  const name = def.levelNames[b.level - 1] || def.name;
  const extra: string[] = [`Lvl ${b.level}`];
  if (b.parcelCode) {
    const bk = getActiveBookingForTile(state, tile.index, state.day);
    extra.push(b.parcelCode, bk ? 'Zajęta' : 'Wolna');
  }
  if (def.isFreeZone) {
    extra.push(`${b.campers || 0}/${getFreeZoneCapacity(b.level)} ekip`);
  }
  if (def.isGlamping) {
    extra.push(`${b.campers || 0}/${getGlampingCapacity(b.level)} załóg`);
  }
  if (b.type === 'sanitary') {
    extra.push(`Czystość ${Math.round(b.cleanliness ?? 100)}%`);
  }
  if (b.broken) extra.push('Awaria');
  return `${coords}: ${name} (${extra.join(', ')})`;
}

function syncAssistiveAndFallbackGrid(
  state: GameState,
  buildModeType: BuildingType | null
): void {
  const a11yLayer = document.getElementById('iso-a11y-grid');
  if (!a11yLayer) return;

  let html = '';
  for (const tile of state.grid) {
    if (tile.terrain === 'water' || tile.terrain === 'road') continue;
    const label = describeTileForAssistiveGrid(state, tile);
    const validBuild = buildModeType ? canBuildOnTile(buildModeType, tile) : false;
    const { x, z } = tileRCtoWorld(tile.r, tile.c);
    const pos = projectWorldToViewportPct(x, 0.08, z);

    html += `
      <button
        type="button"
        class="map-tile-hit ${validBuild ? 'map-tile-valid-build' : ''}"
        data-tile-index="${tile.index}"
        aria-label="${label}"
        style="left:${pos.xPct.toFixed(1)}%;top:${pos.yPct.toFixed(1)}%;"
      ></button>
    `;
  }
  a11yLayer.innerHTML = html;
}

export function rebuildIsoScene(
  state: GameState,
  buildModeType: BuildingType | null
): void {
  const loc = getCurrentLocation(state);
  const biome = loc.biome;

  // Also keep legacy water/zone text hooks updated if queried
  const waterBadge = document.getElementById('map-water-label');
  if (waterBadge) waterBadge.textContent = loc.waterLabel;

  const gateStars = document.getElementById('gate-stars-text');
  if (gateStars) {
    const fullStars = Math.max(1, Math.min(5, Math.round(state.rating)));
    gateStars.textContent = '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  if (scene && objectsGroup) {
    if (terrainBundle) {
      scene.remove(terrainBundle.root);
    }
    terrainBundle = buildIsoTerrain(state, biome, (t) =>
      buildModeType ? canBuildOnTile(buildModeType, t) : false
    );
    scene.add(terrainBundle.root);

    objectsGroup.clear();
    roofHeights.clear();

    const parkedCars = countParkedCars(state).parked;

    for (const tile of state.grid) {
      if (tile.terrain === 'water' || tile.terrain === 'road') continue;
      const { x, z } = tileRCtoWorld(tile.r, tile.c);

      if (tile.terrain === 'tree') {
        const trees = createTreeClusterMesh(tile.index + loc.level * 5, biome);
        trees.position.set(x, 0, z);
        objectsGroup.add(trees);
      } else if (tile.building) {
        const bk = BUILDINGS[tile.building.type].isParcel
          ? getActiveBookingForTile(state, tile.index, state.day)
          : undefined;
        const built = createBuilding3DMesh(
          tile.building,
          bk,
          tile.building.type === 'parking' ? parkedCars : 0
        );
        built.group.position.set(x, 0, z);
        objectsGroup.add(built.group);
        roofHeights.set(tile.index, built.roofAnchorY);
      }
    }
  }

  syncWorldMarkersDOM(state, true);
  syncAssistiveAndFallbackGrid(state, buildModeType);
}

export function syncWorldMarkersDOM(state: GameState, force = false): void {
  const container = document.getElementById('world-markers-layer');
  if (!container) return;

  currentMarkers = computeBuildingMarkers(state, roofHeights);
  const sig = currentMarkers
    .map((m) => `${m.tileIndex}:${m.pinKind || '-'}:${m.staffIcon || '-'}`)
    .join('|');

  if (force || sig !== lastMarkersSignature) {
    lastMarkersSignature = sig;
    container.innerHTML = renderMarkersHTML(currentMarkers);
  }

  updateProjectedMarkerPositions();
}

function updateProjectedMarkerPositions(): void {
  const container = document.getElementById('world-markers-layer');
  if (!container) return;

  const els = container.querySelectorAll<HTMLElement>('.world-marker-cluster');
  els.forEach((el) => {
    const idx = Number(el.dataset.markerTile);
    const m = currentMarkers.find((item) => item.tileIndex === idx);
    if (!m) return;
    const { x, z } = tileIndexToWorld(idx);
    const pos = projectWorldToViewportPct(x, Math.min(0.36, m.roofY * 0.65), z + 0.14);
    if (!pos.visible) {
      el.style.opacity = '0';
      return;
    }
    el.style.opacity = '1';
    el.style.left = `${pos.xPct.toFixed(2)}%`;
    el.style.top = `${pos.yPct.toFixed(2)}%`;
  });

  // Project 3D-anchored Water Label (over river/sea) and Wooden Gate Star Plaque (over gate board)
  const waterSign = document.getElementById('world-water-sign');
  if (waterSign) {
    const wPos = projectWorldToViewportPct(0.3, 0.12, -4.55);
    waterSign.style.opacity = wPos.visible ? '1' : '0';
    waterSign.style.left = `${wPos.xPct.toFixed(2)}%`;
    waterSign.style.top = `${wPos.yPct.toFixed(2)}%`;
  }

  const gateSign = document.getElementById('world-gate-sign');
  if (gateSign) {
    const gPos = projectWorldToViewportPct(0.72, 0.3, 3.48);
    gateSign.style.opacity = gPos.visible ? '1' : '0';
    gateSign.style.left = `${gPos.xPct.toFixed(2)}%`;
    gateSign.style.top = `${gPos.yPct.toFixed(2)}%`;
  }

  // Also keep keyboard-focusable tile hit targets aligned with current camera pan/zoom
  const a11yLayer = document.getElementById('iso-a11y-grid');
  if (a11yLayer) {
    const tileBtns = a11yLayer.querySelectorAll<HTMLButtonElement>('.map-tile-hit');
    tileBtns.forEach((btn) => {
      const idx = Number(btn.dataset.tileIndex);
      const r = Math.floor(idx / GRID_COLS);
      const c = idx % GRID_COLS;
      if (r < 0 || r >= GRID_ROWS) return;
      const { x, z } = tileRCtoWorld(r, c);
      const pos = projectWorldToViewportPct(x, 0.08, z);
      btn.style.left = `${pos.xPct.toFixed(1)}%`;
      btn.style.top = `${pos.yPct.toFixed(1)}%`;
    });
  }
}

export function renderIsoFrame(
  state: GameState,
  dtSec: number,
  motionAllowed: boolean
): void {
  if (motionAllowed) {
    elapsedAnimSec += dtSec;
  }

  // Evening / Night lighting transition
  const isNightTheme = state.theme === 'night';
  const duskFactor = isNightTheme
    ? 1.0
    : state.dayProgress >= 0.68
      ? Math.min(1, (state.dayProgress - 0.68) / 0.2)
      : 0;
  setEveningGlowFactor(duskFactor);

  if (scene && sunLight && ambientLight) {
    const isStorm = state.weatherIndex === 4;
    const isRain = state.weatherIndex === 3;
    const weatherDim = isStorm ? 0.55 : isRain ? 0.75 : 1.0;

    sunLight.intensity = (1.6 - duskFactor * 1.15) * weatherDim;
    sunLight.color.set(duskFactor > 0.3 ? '#fdba74' : '#fff7ed');
    ambientLight.intensity = (1.15 - duskFactor * 0.55) * weatherDim;
    ambientLight.color.set(duskFactor > 0.45 ? '#93c5fd' : '#fffbeb');
    scene.background = new THREE.Color(
      duskFactor > 0.6 ? '#152836' : isStorm ? '#475569' : '#6fa06b'
    );
  }

  if (terrainBundle) {
    // Animate 3D barrier gate arm & lamp
    const gateOpen = isBarrierGateOpen();
    const targetRotZ = gateOpen ? 1.22 : 0;
    terrainBundle.barrierPivot.rotation.z +=
      (targetRotZ - terrainBundle.barrierPivot.rotation.z) * Math.min(1, dtSec * 10);
    terrainBundle.barrierLampMat.color.set(gateOpen ? '#4ade80' : '#fca5a5');
    terrainBundle.barrierLampMat.emissive.set(gateOpen ? '#22c55e' : '#ef4444');

    // Gentle boat bobbing & flowing current ripples on water
    if (motionAllowed) {
      terrainBundle.boatGroups.forEach((b, i) => {
        b.position.y = 0.01 + Math.sin(elapsedAnimSec * 1.8 + i * 1.4) * 0.016;
        b.rotation.z = Math.sin(elapsedAnimSec * 1.5 + i) * 0.04;
      });
      terrainBundle.waveStrips.forEach((w, i) => {
        const baseX = -3.8 + i * 2.25;
        w.position.x = baseX + Math.sin(elapsedAnimSec * 0.9 + i) * 0.45;
      });
    }
  }

  // Sync 3D moving vehicles & strolling walkers
  if (dynamicEntitiesGroup) {
    const activeVehs = getVisibleVehiclesSnapshot();
    const seenVehIds = new Set<number>();

    for (const v of activeVehs) {
      seenVehIds.add(v.id);
      let mesh = vehicleMeshes.get(v.id);
      if (!mesh) {
        mesh = createVehicle3DMesh(v.kind, v.color);
        dynamicEntitiesGroup.add(mesh);
        vehicleMeshes.set(v.id, mesh);
      }
      const wp = mapToWorld(v.x, v.y);
      mesh.position.set(wp.x, 0.025, wp.z);
      mesh.rotation.y = (-v.angleDeg * Math.PI) / 180;
    }

    for (const [id, mesh] of vehicleMeshes.entries()) {
      if (!seenVehIds.has(id)) {
        dynamicEntitiesGroup.remove(mesh);
        vehicleMeshes.delete(id);
      }
    }

    const activeWalkers = getWalkersSnapshot();
    const seenWalkerIds = new Set<number>();
    for (const w of activeWalkers) {
      seenWalkerIds.add(w.id);
      let wMesh = walkerMeshes.get(w.id);
      if (!wMesh) {
        wMesh = createWalker3DMesh(w.shirtColor, w.hatColor);
        dynamicEntitiesGroup.add(wMesh);
        walkerMeshes.set(w.id, wMesh);
      }
      const sideOffset = w.dir === 1 ? 4.5 : -4.5;
      const wp = mapToWorld(w.x + sideOffset, w.y);
      const bounce = motionAllowed ? Math.abs(Math.sin(w.bobPhase)) * 0.03 : 0;
      wMesh.position.set(wp.x, 0.02 + bounce, wp.z);
    }

    for (const [id, mesh] of walkerMeshes.entries()) {
      if (!seenWalkerIds.has(id)) {
        dynamicEntitiesGroup.remove(mesh);
        walkerMeshes.delete(id);
      }
    }
  }

  // Project active walker tip bubble to 3D screen space when camera is active
  const tipAnchor = getActiveWalkerTipWorldAnchor();
  const tipBtn = document.getElementById('walker-tip-btn') as HTMLButtonElement | null;
  if (tipBtn && tipAnchor && camCtrl) {
    const wp = mapToWorld(tipAnchor.mapX, tipAnchor.mapY);
    const pos = projectWorldToViewportPct(wp.x, 0.42, wp.z);
    tipBtn.hidden = !pos.visible;
    tipBtn.textContent = tipAnchor.label;
    tipBtn.style.left = `${Math.max(14, Math.min(86, pos.xPct)).toFixed(1)}%`;
    tipBtn.style.top = `${Math.max(14, Math.min(84, pos.yPct)).toFixed(1)}%`;
  }

  updateProjectedMarkerPositions();

  if (renderer && scene && camCtrl && webglActive) {
    renderer.render(scene, camCtrl.camera);
  }
}

export function spawnFloating3DText(
  state: GameState,
  tileIndex: number,
  text: string,
  tone: 'emerald' | 'lime' | 'amber' | 'orange' | 'yellow' | 'rose' = 'amber'
): void {
  const tile = state.grid[tileIndex];
  if (!tile) return;
  const { x, z } = tileRCtoWorld(tile.r, tile.c);
  const roofY = roofHeights.get(tileIndex) ?? 0.45;
  const pos = projectWorldToViewportPct(x, roofY + 0.2, z);
  spawnFloatingViewportText(pos.xPct, pos.yPct, text, tone);
}

const TONE_CLASS: Record<string, string> = {
  emerald: 'bubble-emerald',
  lime: 'bubble-lime',
  amber: 'bubble-amber',
  orange: 'bubble-orange',
  yellow: 'bubble-yellow',
  rose: 'bubble-rose'
};

export function spawnFloatingViewportText(
  xPct: number,
  yPct: number,
  text: string,
  tone: 'emerald' | 'lime' | 'amber' | 'orange' | 'yellow' | 'rose' = 'amber'
): void {
  const layer = document.getElementById('floating-layer');
  if (!layer) return;

  const el = document.createElement('div');
  el.className = `floating-text ${TONE_CLASS[tone] || 'bubble-amber'}`;
  el.textContent = text;
  el.style.left = `${Math.max(8, Math.min(92, xPct)).toFixed(1)}%`;
  el.style.top = `${Math.max(12, Math.min(88, yPct)).toFixed(1)}%`;
  layer.appendChild(el);
  window.setTimeout(() => el.remove(), 1650);
}
