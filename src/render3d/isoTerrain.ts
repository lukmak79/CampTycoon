import * as THREE from 'three';
import { GRID_COLS, GRID_ROWS } from '../config/constants';
import { BIOME_LANTERN_POSTS, BIOME_ROAD_SEGMENTS } from '../config/roadNetworks';
import type { BiomePalette, GameState, Tile } from '../engine/types';
import { mapToWorld, tileRCtoWorld } from './isoCoords';
import { getMat, windowGlowMaterial } from './isoMaterials';
import {
  addBox,
  addCyl,
  createLanternPostMesh,
  createTreeClusterMesh,
  GEO_CONE,
  GEO_PYRAMID
} from './isoModels';

export interface BuiltTerrainScene {
  root: THREE.Group;
  waterMeshes: THREE.Mesh[];
  waveStrips: THREE.Mesh[];
  boatGroups: THREE.Group[];
  barrierPivot: THREE.Group;
  barrierLampMat: THREE.MeshStandardMaterial;
  tileHitMeshes: THREE.Mesh[];
}

function addFenceRail(
  parent: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): void {
  const postMat = getMat('#5c3a1c');
  const railMat = getMat('#8c5828');
  const midX = (x1 + x2) / 2;
  const midZ = (z1 + z2) / 2;
  const len = Math.hypot(x2 - x1, z2 - z1);
  const horiz = Math.abs(z1 - z2) < 0.01;

  addCyl(parent, 0.045, 0.14, x1, 0.07, z1, postMat);
  addCyl(parent, 0.045, 0.14, x2, 0.07, z2, postMat);
  addBox(
    parent,
    horiz ? len : 0.03,
    0.025,
    horiz ? 0.03 : len,
    midX,
    0.1,
    midZ,
    railMat
  );
  addBox(
    parent,
    horiz ? len : 0.03,
    0.025,
    horiz ? 0.03 : len,
    midX,
    0.055,
    midZ,
    railMat
  );
}

function addBoat3D(
  parent: THREE.Group,
  variant: BiomePalette['boatVariant'],
  x: number,
  z: number,
  accentHex: string
): THREE.Group {
  const b = new THREE.Group();
  b.position.set(x, -0.04, z);

  if (variant === 'sailboat') {
    addBox(b, 0.42, 0.07, 0.16, 0, 0.02, 0, getMat('#f8fafc'));
    addCyl(b, 0.025, 0.42, 0, 0.24, 0, getMat('#cbd5e1'));
    const sail = new THREE.Mesh(GEO_PYRAMID, getMat(accentHex));
    sail.scale.set(0.24, 0.36, 0.04);
    sail.position.set(0.06, 0.24, 0);
    sail.castShadow = true;
    b.add(sail);
  } else if (variant === 'cutter' || variant === 'yacht') {
    addBox(b, 0.48, 0.09, 0.2, 0, 0.03, 0, getMat(variant === 'cutter' ? '#dc2626' : '#f8fafc'));
    addBox(b, 0.2, 0.12, 0.15, -0.04, 0.12, 0, getMat('#ffffff'));
    addBox(b, 0.16, 0.05, 0.16, -0.03, 0.13, 0, windowGlowMaterial, false);
  } else {
    // Kayak / Raft
    addBox(b, 0.34, 0.05, 0.12, 0, 0.02, 0, getMat(accentHex));
    addBox(b, 0.12, 0.03, 0.08, 0, 0.045, 0, getMat('#1e293b'));
  }

  parent.add(b);
  return b;
}

export function buildIsoTerrain(
  state: GameState,
  biome: BiomePalette,
  buildModeCheck: (tile: Tile) => boolean
): BuiltTerrainScene {
  const root = new THREE.Group();
  const waterMeshes: THREE.Mesh[] = [];
  const waveStrips: THREE.Mesh[] = [];
  const boatGroups: THREE.Group[] = [];
  const tileHitMeshes: THREE.Mesh[] = [];

  // 1. Massive seamless land & water slabs (90x90 units) so NO screen aspect ratio or pan/zoom ever hits void!
  // Southern & Camp Landmass: spans z = -3.42 .. +46.58 (strictly south of the northern water channel!)
  addBox(
    root,
    92,
    0.4,
    50,
    0,
    -0.215,
    21.58,
    getMat(biome.parcelGrassPrimary, { roughness: 0.92 }),
    false,
    true
  );

  const isRiverOrStream = biome.id === 'river' || biome.id === 'mountains';
  const waterNorthEdge = isRiverOrStream ? -5.85 : -44;
  const waterSouthEdge = -3.42;
  const waterDepth = waterSouthEdge - waterNorthEdge;
  const waterCenterZ = (waterNorthEdge + waterSouthEdge) / 2;

  // Recessed waterbed + vivid water surface (top at y = -0.005, strictly visible above riverbed!)
  addBox(
    root,
    92,
    0.16,
    waterDepth,
    0,
    -0.14,
    waterCenterZ,
    getMat(biome.waterStops[0], { roughness: 0.6 }),
    false,
    true
  );

  const northWater = addBox(
    root,
    92,
    0.09,
    waterDepth,
    0,
    -0.05,
    waterCenterZ,
    getMat(biome.waterStops[1], { roughness: 0.2, metalness: 0.16 }),
    false,
    true
  );
  waterMeshes.push(northWater);

  // Lighter turquoise shallow coastal / river-shoal band along the camp bank
  addBox(
    root,
    92,
    0.02,
    0.65,
    0,
    -0.002,
    -3.76,
    getMat(biome.waterStops[2], { roughness: 0.22, metalness: 0.12 }),
    false,
    true
  );

  // Animated white foam / current ripples on the water surface
  [-3.8, -1.5, 0.9, 3.1].forEach((wx, idx) => {
    const ripple = addBox(
      root,
      1.15,
      0.015,
      0.07,
      wx,
      0.012,
      -4.15 - (idx % 2) * 0.55,
      getMat(biome.foamColor, { roughness: 0.3 }),
      false,
      false
    );
    waveStrips.push(ripple);
  });

  // Sandy / rocky camp shoreline bank along z = -3.44 .. -3.22
  addBox(
    root,
    92,
    0.045,
    0.34,
    0,
    0.002,
    -3.38,
    getMat(biome.shoreStops[0], { roughness: 0.85 }),
    false,
    true
  );

  // For River (Lv 1) and Mountain Stream (Lv 4), render a lush opposite northern riverbank with woods!
  if (isRiverOrStream) {
    addBox(
      root,
      92,
      0.045,
      0.32,
      0,
      0.002,
      waterNorthEdge - 0.1,
      getMat(biome.shoreStops[1], { roughness: 0.85 }),
      false,
      true
    );
    addBox(
      root,
      92,
      0.42,
      40,
      0,
      -0.2,
      waterNorthEdge - 20.1,
      getMat(biome.parcelGrassStripe, { roughness: 0.92 }),
      false,
      true
    );
    // Reeds & cattails along the riverbanks on Lv 1
    if (biome.id === 'river') {
      [-2.8, -1.9, -0.6, 1.2, 2.4, 3.2].forEach((rx) => {
        addCyl(root, 0.04, 0.22, rx, 0.1, -3.52, getMat('#4d7c0f'));
        addCyl(root, 0.055, 0.07, rx, 0.21, -3.52, getMat('#78350f'));
      });
      // Small wooden fishing/kayak jetty jutting into the river at x = -0.5
      addBox(root, 0.32, 0.05, 0.72, -0.5, 0.035, -3.72, getMat('#9c6b3b'));
      addCyl(root, 0.05, 0.16, -0.64, 0.06, -4.02, getMat('#5c3a1c'));
      addCyl(root, 0.05, 0.16, -0.36, 0.06, -4.02, getMat('#5c3a1c'));
    }
    // Opposite-bank scenic forest
    [-4.8, -3.1, -1.4, 0.4, 2.1, 3.9, 5.2].forEach((fx, idx) => {
      const tr = createTreeClusterMesh(idx + 31, biome);
      tr.position.set(fx, 0.01, waterNorthEdge - 0.85 - (idx % 2) * 0.6);
      root.add(tr);
    });
  }

  // Decorative background pine/oak woods outside the 7x9 camp perimeter
  const outerTreeCoords = [
    [-4.6, -2.5], [-5.2, -0.8], [-4.8, 1.4], [-5.4, 2.8], [-6.4, 0.4],
    [4.6, -2.2], [5.2, -0.4], [4.8, 1.8], [5.3, 2.9], [6.4, 0.6],
    [-4.5, 5.2], [-2.4, 5.4], [2.5, 5.3], [4.6, 5.2]
  ];
  outerTreeCoords.forEach(([tx, tz], idx) => {
    const tr = createTreeClusterMesh(idx + 11, biome);
    tr.position.set(tx, 0, tz);
    root.add(tr);
  });

  // Biome-specific heroic 3D landmarks
  if (biome.id === 'baltic') {
    // Red-and-white Baltic Lighthouse at West Headland (-3, -3)
    const lh = new THREE.Group();
    lh.position.set(-3.05, 0, -2.95);
    addCyl(lh, 0.34, 0.28, 0, 0.14, 0, getMat('#dc2626'));
    addCyl(lh, 0.29, 0.26, 0, 0.41, 0, getMat('#ffffff'));
    addCyl(lh, 0.25, 0.24, 0, 0.66, 0, getMat('#dc2626'));
    addCyl(lh, 0.22, 0.16, 0, 0.86, 0, windowGlowMaterial);
    const cap = new THREE.Mesh(GEO_CONE, getMat('#7f1d1d'));
    cap.scale.set(0.3, 0.2, 0.3);
    cap.position.y = 1.04;
    lh.add(cap);
    root.add(lh);
  } else if (biome.id === 'lake') {
    // T-shaped wooden Marina Pier jutting into eastern bay
    addBox(root, 1.1, 0.06, 0.22, 1.9, 0.02, -2.95, getMat('#9c6b3b'));
    addBox(root, 0.22, 0.06, 0.85, 2.35, 0.02, -2.95, getMat('#9c6b3b'));
  } else if (biome.id === 'alps') {
    // Snow-capped Alpine mountain peaks along northern horizon
    [
      { x: -3.4, z: -5.4, h: 1.9, w: 2.2 },
      { x: 0.2, z: -5.8, h: 2.35, w: 2.6 },
      { x: 3.6, z: -5.3, h: 1.85, w: 2.1 }
    ].forEach((pk) => {
      const rock = new THREE.Mesh(GEO_CONE, getMat('#64748b', { roughness: 0.85 }));
      rock.scale.set(pk.w, pk.h, pk.w);
      rock.position.set(pk.x, pk.h * 0.45 - 0.1, pk.z);
      rock.castShadow = true;
      root.add(rock);

      const snow = new THREE.Mesh(GEO_CONE, getMat('#f8fafc', { roughness: 0.5 }));
      snow.scale.set(pk.w * 0.46, pk.h * 0.44, pk.w * 0.46);
      snow.position.set(pk.x, pk.h * 0.72 - 0.08, pk.z);
      root.add(snow);
    });
  }

  // 2. Playable 7x9 Tile Grid & Raycast Hit Targets
  const isLandZone = (t: Tile | undefined): boolean =>
    Boolean(t && t.terrain !== 'water' && t.terrain !== 'road' && (t.zone === 'parcel' || t.zone === 'free'));

  for (const tile of state.grid) {
    const { x, z } = tileRCtoWorld(tile.r, tile.c);

    if (tile.terrain === 'water' && tile.r >= 1) {
      // Inland bay / stream / fjord water tile
      addBox(root, 1.04, 0.08, 1.04, x, -0.03, z, getMat(biome.shoreStops[1]), false, true);
      const wt = addBox(
        root,
        0.96,
        0.08,
        0.96,
        x,
        -0.02,
        z,
        getMat(biome.waterStops[1], { roughness: 0.22, metalness: 0.18 }),
        false,
        true
      );
      waterMeshes.push(wt);
      continue;
    }

    if (tile.r === 0 || tile.terrain === 'road') continue;

    // Distinct turf tile for Parcel vs Free Zone + checkered subtle variation
    const even = (tile.r + tile.c) % 2 === 0;
    const turfHex =
      tile.zone === 'free'
        ? even
          ? biome.freeMeadowStops[0]
          : biome.freeMeadowStops[1]
        : even
          ? biome.parcelGrassPrimary
          : biome.parcelGrassStripe;

    addBox(root, 0.98, 0.03, 0.98, x, 0, z, getMat(turfHex, { roughness: 0.9 }), false, true);

    // Build-mode glowing frame if this tile is a valid build target
    if (buildModeCheck(tile)) {
      addBox(
        root,
        0.92,
        0.045,
        0.92,
        x,
        0.02,
        z,
        getMat('#4ade80', {
          emissive: '#22c55e',
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.52
        }),
        false,
        false
      );
    }

    // Invisible raycast hit pad storing tileIndex in userData
    const hitMesh = addBox(
      root,
      0.98,
      0.08,
      0.98,
      x,
      0.04,
      z,
      getMat('#ffffff', { transparent: true, opacity: 0 }),
      false,
      false
    );
    hitMesh.userData.tileIndex = tile.index;
    tileHitMeshes.push(hitMesh);

    // Automatic 3D Wooden Fence along Parcel <-> Free Zone borders
    if (isLandZone(tile)) {
      if (tile.c < GRID_COLS - 1) {
        const right = state.grid[tile.r * GRID_COLS + (tile.c + 1)];
        if (isLandZone(right) && right.zone !== tile.zone) {
          addFenceRail(root, x + 0.5, z - 0.44, x + 0.5, z + 0.44);
        }
      }
      if (tile.r < GRID_ROWS - 2) {
        const bottom = state.grid[(tile.r + 1) * GRID_COLS + tile.c];
        if (isLandZone(bottom) && bottom.zone !== tile.zone) {
          addFenceRail(root, x - 0.44, z + 0.5, x + 0.44, z + 0.5);
        }
      }
    }
  }

  // 3. Internal Campground Roads from BIOME_ROAD_SEGMENTS + Mountain Log Bridge
  const roadOuterHex = biome.id === 'alps' ? '#94a3b8' : '#b8a37e';
  const roadInnerHex = biome.id === 'alps' ? '#e2e8f0' : '#dfd1b4';
  const roadSegs = BIOME_ROAD_SEGMENTS[biome.id] || BIOME_ROAD_SEGMENTS.river;

  for (const s of roadSegs) {
    const p1 = mapToWorld(s.x1, s.y1);
    const p2 = mapToWorld(s.x2, s.y2);
    const horiz = Math.abs(p1.z - p2.z) < 0.01;
    const len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const mx = (p1.x + p2.x) / 2;
    const mz = (p1.z + p2.z) / 2;

    addBox(
      root,
      horiz ? len + 0.24 : 0.24,
      0.025,
      horiz ? 0.24 : len + 0.24,
      mx,
      0.015,
      mz,
      getMat(roadOuterHex),
      false,
      true
    );
    addBox(
      root,
      horiz ? len + 0.18 : 0.18,
      0.03,
      horiz ? 0.18 : len + 0.18,
      mx,
      0.018,
      mz,
      getMat(roadInnerHex),
      false,
      true
    );
  }

  if (biome.id === 'mountains') {
    // 3D Rustic Timber Bridge spanning stream at tile (2,3) -> (x=0, z=-2)
    addBox(root, 1.08, 0.05, 0.34, 0, 0.045, -2.0, getMat('#8c5828'));
    addFenceRail(root, -0.5, -2.16, 0.5, -2.16);
    addFenceRail(root, -0.5, -1.84, 0.5, -1.84);
  }

  // 4. Entrance Asphalt Highway (r = 8 => z = 4.0) + Barrier Gate + Star Signboard
  addBox(root, 92, 0.03, 0.76, 0, 0.015, 4.0, getMat('#94a3b8'), false, true);
  addBox(root, 92, 0.038, 0.64, 0, 0.02, 4.0, getMat('#475569'), false, true);
  for (let dx = -18; dx <= 18; dx += 0.7) {
    addBox(root, 0.32, 0.042, 0.03, dx, 0.022, 4.0, getMat('#f8fafc'), false, false);
  }

  // Gate throat & animated Barrier Arm at x = 0, z = 3.48
  addBox(root, 0.58, 0.032, 0.42, 0, 0.018, 3.56, getMat('#64748b'), false, true);
  addBox(root, 0.12, 0.24, 0.12, -0.24, 0.12, 3.48, getMat('#dc2626'));

  const barrierLampMat = new THREE.MeshStandardMaterial({
    color: '#fca5a5',
    emissive: '#ef4444',
    emissiveIntensity: 0.6
  });
  addBox(root, 0.06, 0.06, 0.06, -0.24, 0.27, 3.48, barrierLampMat, false);

  const barrierPivot = new THREE.Group();
  barrierPivot.position.set(-0.2, 0.2, 3.48);
  addBox(barrierPivot, 0.48, 0.04, 0.04, 0.24, 0, 0, getMat('#ffffff'));
  addBox(barrierPivot, 0.14, 0.045, 0.045, 0.14, 0, 0, getMat('#dc2626'));
  addBox(barrierPivot, 0.14, 0.045, 0.045, 0.38, 0, 0, getMat('#dc2626'));
  root.add(barrierPivot);

  // Wooden Entrance Gate Board on the southern roadside verge (clear of all camping buildings)
  addCyl(root, 0.05, 0.38, 0.39, 0.19, 4.58, getMat('#5c3a1c'));
  addCyl(root, 0.05, 0.38, 0.91, 0.19, 4.58, getMat('#5c3a1c'));
  addBox(root, 0.64, 0.22, 0.06, 0.65, 0.3, 4.58, getMat('#7c4a21'));

  // 5. Street Lanterns beside road junctions
  const lanternCoords = BIOME_LANTERN_POSTS[biome.id] || BIOME_LANTERN_POSTS.river;
  lanternCoords.forEach((pt) => {
    const wp = mapToWorld(pt.x, pt.y);
    const post = createLanternPostMesh();
    post.position.set(wp.x, 0, wp.z);
    root.add(post);
  });

  // 6. Ambient + Rental Watercraft on Water
  const rentalLevels = state.grid
    .filter((t) => t.building?.type === 'rental' && !t.building.broken)
    .reduce((sum, t) => sum + (t.building?.level || 0), 0);

  const boatSpots = [
    { x: -1.8, z: -4.35, col: '#f97316' },
    { x: 1.4, z: -4.65, col: '#38bdf8' },
    { x: 0.2, z: -4.25, col: '#22c55e' },
    { x: 2.5, z: -4.55, col: '#eab308' }
  ];
  const totalBoats = Math.min(boatSpots.length, 2 + rentalLevels);
  for (let i = 0; i < totalBoats; i++) {
    const sp = boatSpots[i];
    const boat = addBoat3D(root, biome.boatVariant, sp.x, sp.z, sp.col);
    boat.position.y = 0.01;
    boatGroups.push(boat);
  }

  return {
    root,
    waterMeshes,
    waveStrips,
    boatGroups,
    barrierPivot,
    barrierLampMat,
    tileHitMeshes
  };
}
