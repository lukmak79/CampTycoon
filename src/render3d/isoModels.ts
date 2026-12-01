import * as THREE from 'three';
import type {
  ActiveBooking,
  BiomePalette,
  BuildingInstance,
  BuildingType,
  VehicleType
} from '../engine/types';
import {
  getMat,
  headlightGlowMaterial,
  lanternBulbMaterial,
  windowGlowMaterial
} from './isoMaterials';

// Reusable unit primitives (scaled per mesh -> zero runtime GPU geometry leaks!)
export const GEO_BOX = new THREE.BoxGeometry(1, 1, 1);
export const GEO_PLANE = new THREE.PlaneGeometry(1, 1);
export const GEO_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
export const GEO_CONE = new THREE.ConeGeometry(0.5, 1, 12);
export const GEO_PYRAMID = new THREE.ConeGeometry(0.72, 1, 4);
export const GEO_SPHERE = new THREE.SphereGeometry(0.5, 12, 10);
export const GEO_DOME = new THREE.IcosahedronGeometry(0.5, 1);

const BUILDING_SIGN_SPECS: Record<
  BuildingType,
  { label: string; bg: string; border: string; fg: string }
> = {
  reception: { label: 'RECEPCJA', bg: '#7c2d12', border: '#fed7aa', fg: '#fffbeb' },
  parking: { label: 'PARKING', bg: '#1e293b', border: '#94a3b8', fg: '#f8fafc' },
  parcel_std: { label: 'PARCELA', bg: '#14532d', border: '#86efac', fg: '#f0fdf4' },
  parcel_prem: { label: 'PREMIUM', bg: '#1e3a8a', border: '#fde047', fg: '#fef9c3' },
  glamping: { label: 'GLAMPING', bg: '#581c87', border: '#e9d5ff', fg: '#faf5ff' },
  free_meadow: { label: 'FREE ZONA', bg: '#365314', border: '#bef264', fg: '#f7fee7' },
  rental: { label: 'PRZYSTAŃ', bg: '#0c4a6e', border: '#7dd3fc', fg: '#f0f9ff' },
  sanitary: { label: 'SANITARIATY', bg: '#0f766e', border: '#99f6e4', fg: '#f0fdfa' },
  bar: { label: 'BAR', bg: '#991b1b', border: '#fecaca', fg: '#fef2f2' },
  restaurant: { label: 'RESTAURACJA', bg: '#78350f', border: '#fde68a', fg: '#fffbeb' },
  shop: { label: 'SKLEPIK', bg: '#166534', border: '#bbf7d0', fg: '#f0fdf4' },
  playground: { label: 'RELAKS', bg: '#9a3412', border: '#fed7aa', fg: '#fff7ed' }
};

const signFaceMatCache = new Map<string, THREE.MeshBasicMaterial>();

function getSignFaceMaterial(type: BuildingType): THREE.MeshBasicMaterial {
  const cached = signFaceMatCache.get(type);
  if (cached) return cached;

  const spec = BUILDING_SIGN_SPECS[type];
  let mat: THREE.MeshBasicMaterial;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = spec.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = spec.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
      ctx.fillStyle = spec.fg;
      ctx.font = 'bold 30px Fredoka, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.label, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 20);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      mat = new THREE.MeshBasicMaterial({ map: tex });
    } else {
      mat = new THREE.MeshBasicMaterial({ color: spec.bg });
    }
  } else {
    mat = new THREE.MeshBasicMaterial({ color: spec.bg });
  }

  signFaceMatCache.set(type, mat);
  return mat;
}

function addBuildingSign3D(parent: THREE.Object3D, type: BuildingType): void {
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 0.1, 0.4);
  signGroup.rotation.x = -0.65;

  const backing = new THREE.Mesh(GEO_BOX, getMat('#5c3a1c'));
  backing.scale.set(0.68, 0.17, 0.025);
  backing.castShadow = true;
  signGroup.add(backing);

  const face = new THREE.Mesh(GEO_PLANE, getSignFaceMaterial(type));
  face.scale.set(0.64, 0.15, 1);
  face.position.z = 0.014;
  signGroup.add(face);

  parent.add(signGroup);
}

export function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(GEO_BOX, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

export function addCyl(
  parent: THREE.Object3D,
  diam: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(GEO_CYL, mat);
  m.scale.set(diam, h, diam);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addPitchedRoof(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  colorHex: string
): THREE.Mesh {
  const m = new THREE.Mesh(GEO_PYRAMID, getMat(colorHex, { roughness: 0.68 }));
  m.rotation.y = Math.PI / 4;
  m.scale.set(w, h, d);
  m.position.set(x, y + h * 0.5, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addWindowStrip(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number
): void {
  addBox(parent, w, h, 0.03, x, y, z, windowGlowMaterial, false, false);
}

export function createTreeClusterMesh(seed: number, biome: BiomePalette): THREE.Group {
  const g = new THREE.Group();
  const [c0, c1, c2, c3] = biome.treePalette;
  const isConifer = biome.id === 'mountains' || biome.id === 'alps' || seed % 3 === 0;
  const trunkMat = getMat('#5c3a1c');

  const offsets = [
    { x: -0.2 + (seed % 3) * 0.05, z: -0.16, s: 1.0, col: c1 },
    { x: 0.22, z: 0.14, s: 0.82, col: c2 },
    { x: -0.06, z: 0.24, s: 0.68, col: c3 }
  ];

  offsets.forEach((o, i) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(o.x, 0, o.z);
    tGroup.scale.setScalar(o.s);
    addCyl(tGroup, 0.1, 0.26, 0, 0.13, 0, trunkMat);

    if (isConifer || i === 1) {
      const m1 = new THREE.Mesh(GEO_CONE, getMat(c0));
      m1.scale.set(0.46, 0.42, 0.46);
      m1.position.y = 0.36;
      m1.castShadow = true;
      tGroup.add(m1);

      const m2 = new THREE.Mesh(GEO_CONE, getMat(o.col));
      m2.scale.set(0.36, 0.36, 0.36);
      m2.position.y = 0.56;
      m2.castShadow = true;
      tGroup.add(m2);

      const m3 = new THREE.Mesh(GEO_CONE, getMat(c3));
      m3.scale.set(0.24, 0.28, 0.24);
      m3.position.y = 0.74;
      m3.castShadow = true;
      tGroup.add(m3);
    } else {
      const f1 = new THREE.Mesh(GEO_SPHERE, getMat(o.col));
      f1.scale.set(0.44, 0.38, 0.44);
      f1.position.set(0, 0.4, 0);
      f1.castShadow = true;
      tGroup.add(f1);

      const f2 = new THREE.Mesh(GEO_SPHERE, getMat(c3));
      f2.scale.set(0.3, 0.28, 0.3);
      f2.position.set(0.06, 0.54, -0.04);
      f2.castShadow = true;
      tGroup.add(f2);
    }
    g.add(tGroup);
  });

  return g;
}

export function createVehicle3DMesh(
  kind: 'car' | 'camper' | 'caravan_rig',
  colorHex: string
): THREE.Group {
  const root = new THREE.Group();
  const wheelMat = getMat('#1e293b');
  const glassMat = getMat('#7dd3fc', { roughness: 0.25, metalness: 0.2 });

  if (kind === 'camper') {
    addBox(root, 0.42, 0.2, 0.22, 0, 0.14, 0, getMat('#f8fafc'));
    // Overcab alcove
    addBox(root, 0.18, 0.1, 0.21, 0.12, 0.26, 0, getMat('#e2e8f0'));
    addBox(root, 0.43, 0.04, 0.23, 0, 0.14, 0, getMat('#0284c7'));
    addBox(root, 0.08, 0.09, 0.19, 0.18, 0.17, 0, glassMat, false);
    // Headlights (+X is forward)
    addBox(root, 0.02, 0.03, 0.04, 0.215, 0.1, -0.07, headlightGlowMaterial, false);
    addBox(root, 0.02, 0.03, 0.04, 0.215, 0.1, 0.07, headlightGlowMaterial, false);
    [-0.12, 0.13].forEach((wx) => {
      [-0.1, 0.1].forEach((wz) => {
        addBox(root, 0.07, 0.07, 0.03, wx, 0.045, wz, wheelMat, false);
      });
    });
    return root;
  }

  if (kind === 'caravan_rig') {
    // Tow car in front
    addBox(root, 0.26, 0.11, 0.18, 0.1, 0.09, 0, getMat(colorHex));
    addBox(root, 0.14, 0.08, 0.16, 0.09, 0.17, 0, getMat(colorHex));
    addBox(root, 0.15, 0.06, 0.165, 0.1, 0.17, 0, glassMat, false);
    addBox(root, 0.02, 0.03, 0.035, 0.235, 0.09, -0.06, headlightGlowMaterial, false);
    addBox(root, 0.02, 0.03, 0.035, 0.235, 0.09, 0.06, headlightGlowMaterial, false);
    // Tow bar + Caravan behind
    addBox(root, 0.12, 0.02, 0.02, -0.07, 0.06, 0, wheelMat, false);
    addBox(root, 0.28, 0.2, 0.21, -0.25, 0.14, 0, getMat('#fefce8'));
    addBox(root, 0.29, 0.035, 0.215, -0.25, 0.12, 0, getMat('#eab308'));
    addBox(root, 0.1, 0.07, 0.22, -0.25, 0.17, 0, windowGlowMaterial, false);
    return root;
  }

  // Standard car
  addBox(root, 0.28, 0.1, 0.18, 0, 0.085, 0, getMat(colorHex));
  addBox(root, 0.15, 0.08, 0.16, -0.01, 0.165, 0, getMat(colorHex));
  addBox(root, 0.16, 0.06, 0.165, 0, 0.165, 0, glassMat, false);
  addBox(root, 0.02, 0.03, 0.035, 0.145, 0.085, -0.06, headlightGlowMaterial, false);
  addBox(root, 0.02, 0.03, 0.035, 0.145, 0.085, 0.06, headlightGlowMaterial, false);
  [-0.08, 0.09].forEach((wx) => {
    [-0.09, 0.09].forEach((wz) => {
      addBox(root, 0.06, 0.06, 0.025, wx, 0.04, wz, wheelMat, false);
    });
  });
  return root;
}

export function createWalker3DMesh(shirtHex: string, hatHex: string): THREE.Group {
  const g = new THREE.Group();
  addCyl(g, 0.09, 0.14, 0, 0.09, 0, getMat(shirtHex));
  const head = new THREE.Mesh(GEO_SPHERE, getMat('#fed7aa'));
  head.scale.setScalar(0.085);
  head.position.y = 0.2;
  head.castShadow = true;
  g.add(head);

  const hat = new THREE.Mesh(GEO_CYL, getMat(hatHex));
  hat.scale.set(0.12, 0.025, 0.12);
  hat.position.y = 0.245;
  g.add(hat);
  return g;
}

export function createLanternPostMesh(): THREE.Group {
  const g = new THREE.Group();
  addCyl(g, 0.04, 0.42, 0, 0.21, 0, getMat('#334155'));
  const bulb = new THREE.Mesh(GEO_SPHERE, lanternBulbMaterial);
  bulb.scale.setScalar(0.11);
  bulb.position.y = 0.44;
  g.add(bulb);
  addCyl(g, 0.13, 0.025, 0, 0.49, 0, getMat('#1e293b'));
  return g;
}

function addBookedGuestUnit(parent: THREE.Group, vehicleType: VehicleType): void {
  if (vehicleType === 'tent') {
    const tent = new THREE.Mesh(GEO_PYRAMID, getMat('#f97316'));
    tent.rotation.y = Math.PI / 4;
    tent.scale.set(0.36, 0.24, 0.32);
    tent.position.set(0.05, 0.15, 0.04);
    tent.castShadow = true;
    parent.add(tent);
    return;
  }

  const veh = createVehicle3DMesh(vehicleType === 'camper' ? 'camper' : 'caravan_rig', '#0284c7');
  veh.position.set(0.04, 0.03, -0.05);
  veh.rotation.y = Math.PI * 0.12;
  parent.add(veh);

  // Cozy side awning & camp table
  addBox(parent, 0.28, 0.02, 0.18, 0.04, 0.24, 0.14, getMat('#fb923c'));
  addBox(parent, 0.14, 0.07, 0.1, 0.05, 0.065, 0.18, getMat('#a16207'));
}

export function createBuilding3DMesh(
  b: BuildingInstance,
  booking: ActiveBooking | undefined,
  parkedCount = 0
): { group: THREE.Group; roofAnchorY: number } {
  const g = new THREE.Group();
  const lvl = b.level;
  let roofY = 0.65;

  // Grounded stone/timber plinth
  const padColor =
    b.type === 'free_meadow'
      ? '#8fb654'
      : b.type === 'parking'
        ? '#475569'
        : '#d6cbb5';
  addBox(g, 0.9, 0.04, 0.9, 0, 0.02, 0, getMat(padColor, { roughness: 0.88 }), false, true);

  switch (b.type) {
    case 'reception': {
      const w = lvl >= 3 ? 0.78 : lvl === 2 ? 0.68 : 0.56;
      const h = lvl >= 3 ? 0.44 : lvl === 2 ? 0.34 : 0.28;
      addBox(g, w, h, 0.52, 0, 0.04 + h / 2, -0.04, getMat('#f3e8d2'));
      addPitchedRoof(g, w + 0.12, 0.24, 0.64, 0, 0.04 + h, -0.04, lvl >= 2 ? '#c2410c' : '#9a5b25');
      // Porch canopy & door
      addBox(g, 0.3, 0.03, 0.18, 0, 0.22, 0.28, getMat('#7c4a21'));
      addBox(g, 0.12, 0.18, 0.03, 0, 0.13, 0.22, getMat('#5c3a1c'));
      addWindowStrip(g, 0.16, 0.1, -0.18, 0.2, 0.22);
      addWindowStrip(g, 0.16, 0.1, 0.18, 0.2, 0.22);
      if (lvl >= 3) {
        // Clock tower cupola
        addBox(g, 0.22, 0.22, 0.22, 0, 0.04 + h + 0.2, -0.04, getMat('#fef3c7'));
        addPitchedRoof(g, 0.28, 0.18, 0.28, 0, 0.04 + h + 0.31, -0.04, '#b91c1c');
        roofY = 0.88;
      } else {
        roofY = 0.04 + h + 0.18;
      }
      break;
    }

    case 'parking': {
      // Painted bay lines
      [-0.26, 0, 0.26].forEach((lx) => {
        addBox(g, 0.02, 0.01, 0.58, lx, 0.045, -0.06, getMat('#e2e8f0'), false);
      });
      // Yellow parking meter
      addBox(g, 0.08, 0.22, 0.08, -0.36, 0.15, 0.32, getMat('#eab308'));
      const carsToShow = Math.min(4, parkedCount);
      const carPalette = ['#38bdf8', '#f97316', '#22c55e', '#e879f9'];
      for (let i = 0; i < carsToShow; i++) {
        const car = createVehicle3DMesh('car', carPalette[i % carPalette.length]);
        car.scale.setScalar(0.76);
        car.rotation.y = Math.PI / 2;
        car.position.set(-0.27 + i * 0.2, 0.04, -0.08);
        g.add(car);
      }
      if (lvl >= 3) {
        // Solar EV Carport canopy
        addBox(g, 0.82, 0.03, 0.54, 0, 0.36, -0.08, getMat('#1e3a8a', { metalness: 0.35, roughness: 0.3 }));
        addCyl(g, 0.04, 0.32, -0.35, 0.2, -0.26, getMat('#64748b'));
        addCyl(g, 0.04, 0.32, 0.35, 0.2, -0.26, getMat('#64748b'));
        roofY = 0.36;
      } else {
        roofY = 0.22;
      }
      break;
    }

    case 'parcel_std':
    case 'parcel_prem': {
      const isPrem = b.type === 'parcel_prem';
      const hedgeCol = isPrem ? '#15803d' : '#2f7a3e';
      // Perimeter green hedges
      addBox(g, 0.84, 0.12, 0.09, 0, 0.1, -0.38, getMat(hedgeCol));
      addBox(g, 0.09, 0.12, 0.72, -0.38, 0.1, 0, getMat(hedgeCol));
      if (lvl >= 2 || isPrem) {
        addBox(g, 0.09, 0.12, 0.72, 0.38, 0.1, 0, getMat(hedgeCol));
      }
      // Power hookup pillar (+ blue water tap on Premium)
      addBox(g, 0.07, 0.2, 0.07, -0.28, 0.14, -0.26, getMat('#eab308'));
      if (isPrem) {
        addCyl(g, 0.05, 0.18, -0.18, 0.13, -0.26, getMat('#0284c7'));
      }
      if (lvl >= 3) {
        // Wooden terrace + hot-tub on VIP Lvl 3
        addBox(g, 0.42, 0.03, 0.32, 0.14, 0.055, 0.18, getMat('#b45309'));
        if (isPrem) {
          addCyl(g, 0.22, 0.13, 0.22, 0.12, 0.2, getMat('#92400e'));
          addCyl(g, 0.18, 0.14, 0.22, 0.13, 0.2, getMat('#38bdf8', { roughness: 0.2 }));
        }
      }
      if (booking) {
        addBookedGuestUnit(g, booking.vehicleType);
      }
      roofY = 0.52;
      break;
    }

    case 'glamping': {
      if (lvl === 1) {
        // Classic steep wooden A-Frame "Domek Brda"
        addBox(g, 0.68, 0.04, 0.72, 0, 0.06, 0.02, getMat('#92400e'));
        const brda = new THREE.Mesh(GEO_PYRAMID, getMat('#9a5b25'));
        brda.rotation.y = Math.PI / 4;
        brda.scale.set(0.62, 0.52, 0.66);
        brda.position.set(0, 0.34, -0.02);
        brda.castShadow = true;
        g.add(brda);
        addWindowStrip(g, 0.22, 0.2, 0, 0.2, 0.24);
        roofY = 0.68;
      } else if (lvl === 2) {
        // Geodesic Glamping Dome
        addBox(g, 0.76, 0.05, 0.76, 0, 0.065, 0, getMat('#b45309'));
        const dome = new THREE.Mesh(GEO_DOME, getMat('#f8fafc', { roughness: 0.55 }));
        dome.scale.set(0.62, 0.48, 0.62);
        dome.position.set(0, 0.26, -0.02);
        dome.castShadow = true;
        g.add(dome);
        addWindowStrip(g, 0.26, 0.16, 0, 0.22, 0.28);
        roofY = 0.66;
      } else {
        // Forest Luxury Chalet + Cedar Hot Tub
        addBox(g, 0.8, 0.05, 0.78, 0, 0.065, 0, getMat('#78350f'));
        addBox(g, 0.52, 0.34, 0.5, -0.1, 0.26, -0.06, getMat('#d97706'));
        addPitchedRoof(g, 0.62, 0.2, 0.6, -0.1, 0.43, -0.06, '#334155');
        addWindowStrip(g, 0.28, 0.18, -0.1, 0.25, 0.2);
        // Steaming cedar hot tub on deck
        addCyl(g, 0.24, 0.14, 0.24, 0.15, 0.18, getMat('#92400e'));
        addCyl(g, 0.19, 0.15, 0.24, 0.16, 0.18, getMat('#38bdf8', { roughness: 0.2 }));
        roofY = 0.74;
      }
      break;
    }

    case 'free_meadow': {
      const tentColors = ['#f97316', '#0ea5e9', '#eab308', '#ec4899', '#22c55e'];
      const tentSpots = [
        { x: -0.24, z: -0.22 },
        { x: 0.24, z: -0.2 },
        { x: -0.24, z: 0.22 },
        { x: 0.25, z: 0.22 },
        { x: 0, z: -0.28 }
      ];
      const count = Math.min(5, b.campers || 0);
      for (let i = 0; i < count; i++) {
        const sp = tentSpots[i];
        const t = new THREE.Mesh(GEO_PYRAMID, getMat(tentColors[i % tentColors.length]));
        t.rotation.y = Math.PI / 4 + i * 0.4;
        t.scale.set(0.28, 0.2, 0.26);
        t.position.set(sp.x, 0.14, sp.z);
        t.castShadow = true;
        g.add(t);
      }
      if (lvl >= 2) {
        // Central campfire ring
        addCyl(g, 0.18, 0.04, 0, 0.06, 0.02, getMat('#64748b'));
        const flame = new THREE.Mesh(
          GEO_CONE,
          getMat('#f97316', { emissive: '#fb923c', emissiveIntensity: 0.9 })
        );
        flame.scale.set(0.11, 0.16, 0.11);
        flame.position.set(0, 0.14, 0.02);
        g.add(flame);
      }
      if (lvl >= 3) {
        // Timber picnic gazebo
        addCyl(g, 0.34, 0.03, 0, 0.34, -0.02, getMat('#92400e'));
        addPitchedRoof(g, 0.38, 0.14, 0.38, 0, 0.35, -0.02, '#78350f');
      }
      roofY = 0.48;
      break;
    }

    case 'rental': {
      addBox(g, 0.54, 0.3, 0.46, -0.08, 0.19, -0.06, getMat('#e0f2fe'));
      addPitchedRoof(g, 0.64, 0.2, 0.56, -0.08, 0.34, -0.06, '#0284c7');
      addWindowStrip(g, 0.2, 0.11, -0.08, 0.2, 0.18);
      // Kayak / SUP rack beside boathouse
      addBox(g, 0.22, 0.04, 0.42, 0.28, 0.1, 0.08, getMat('#f97316'));
      addBox(g, 0.22, 0.04, 0.42, 0.28, 0.18, 0.08, getMat('#22c55e'));
      if (lvl >= 2) {
        addBox(g, 0.22, 0.04, 0.42, 0.28, 0.26, 0.08, getMat('#eab308'));
      }
      roofY = 0.64;
      break;
    }

    case 'sanitary': {
      const w = lvl >= 3 ? 0.74 : lvl === 2 ? 0.66 : 0.56;
      const wallCol = lvl >= 3 ? '#e7d8c1' : '#f8fafc';
      const roofCol = lvl >= 3 ? '#0f766e' : '#0284c7';
      addBox(g, w, 0.32, 0.54, 0, 0.2, 0, getMat(wallCol));
      addBox(g, w + 0.06, 0.06, 0.6, 0, 0.38, 0, getMat(roofCol));
      // Skylights & twin doors
      addWindowStrip(g, 0.18, 0.06, -0.14, 0.28, 0.28);
      addWindowStrip(g, 0.18, 0.06, 0.14, 0.28, 0.28);
      addBox(g, 0.1, 0.18, 0.03, -0.12, 0.13, 0.28, getMat('#0ea5e9'));
      addBox(g, 0.1, 0.18, 0.03, 0.12, 0.13, 0.28, getMat('#14b8a6'));
      roofY = 0.42;
      break;
    }

    case 'bar': {
      addBox(g, 0.58, 0.3, 0.46, 0, 0.19, -0.1, getMat('#92400e'));
      addPitchedRoof(g, 0.68, 0.18, 0.56, 0, 0.34, -0.1, '#dc2626');
      // Striped front awning + counter
      addBox(g, 0.56, 0.04, 0.2, 0, 0.27, 0.2, getMat('#f59e0b'));
      addWindowStrip(g, 0.34, 0.1, 0, 0.19, 0.14);
      if (lvl >= 2) {
        // Outdoor patio umbrella
        addCyl(g, 0.03, 0.24, 0.26, 0.16, 0.26, getMat('#78350f'));
        const umb = new THREE.Mesh(GEO_CONE, getMat('#ef4444'));
        umb.scale.set(0.28, 0.1, 0.28);
        umb.position.set(0.26, 0.3, 0.26);
        g.add(umb);
      }
      roofY = 0.48;
      break;
    }

    case 'restaurant': {
      const w = lvl >= 3 ? 0.8 : 0.72;
      addBox(g, w, 0.38, 0.58, 0, 0.23, -0.06, getMat('#fef3c7'));
      addPitchedRoof(g, w + 0.1, 0.26, 0.68, 0, 0.42, -0.06, '#b91c1c');
      // Stone chimney
      addBox(g, 0.11, 0.28, 0.11, 0.24, 0.54, -0.16, getMat('#64748b'));
      addWindowStrip(g, 0.2, 0.12, -0.2, 0.22, 0.24);
      addWindowStrip(g, 0.2, 0.12, 0.2, 0.22, 0.24);
      addBox(g, 0.13, 0.2, 0.03, 0, 0.14, 0.24, getMat('#78350f'));
      roofY = 0.64;
      break;
    }

    case 'shop': {
      addBox(g, 0.56, 0.3, 0.48, 0, 0.19, -0.06, getMat('#faf5e8'));
      addPitchedRoof(g, 0.66, 0.18, 0.58, 0, 0.34, -0.06, '#16a34a');
      addBox(g, 0.54, 0.04, 0.18, 0, 0.26, 0.24, getMat('#22c55e'));
      addWindowStrip(g, 0.28, 0.1, 0, 0.19, 0.19);
      // Produce crates outside
      addBox(g, 0.14, 0.07, 0.1, -0.16, 0.075, 0.28, getMat('#ef4444'));
      addBox(g, 0.14, 0.07, 0.1, 0.16, 0.075, 0.28, getMat('#eab308'));
      roofY = 0.48;
      break;
    }

    case 'playground': {
      // Sandpit pad + colorful slide tower + swing frame
      addBox(g, 0.78, 0.02, 0.78, 0, 0.045, 0, getMat('#fde68a'), false, true);
      addBox(g, 0.22, 0.28, 0.22, -0.2, 0.18, -0.14, getMat('#d97706'));
      addPitchedRoof(g, 0.3, 0.16, 0.3, -0.2, 0.32, -0.14, '#ef4444');
      // Slide chute
      const slide = addBox(g, 0.12, 0.03, 0.32, -0.2, 0.14, 0.1, getMat('#0ea5e9'));
      slide.rotation.x = 0.48;
      // Swing crossbar
      addBox(g, 0.32, 0.03, 0.03, 0.2, 0.28, -0.1, getMat('#b45309'));
      addCyl(g, 0.03, 0.26, 0.06, 0.15, -0.1, getMat('#92400e'));
      addCyl(g, 0.03, 0.26, 0.34, 0.15, -0.1, getMat('#92400e'));
      if (lvl >= 3) {
        addCyl(g, 0.28, 0.07, 0.2, 0.08, 0.22, getMat('#38bdf8'));
      }
      roofY = 0.42;
      break;
    }
  }

  addBuildingSign3D(g, b.type);

  return { group: g, roofAnchorY: roofY };
}
