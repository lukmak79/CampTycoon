import { getFreeZoneCapacity } from '../engine/economy';
import type {
  ActiveBooking,
  BiomePalette,
  BuildingType,
  VehicleType
} from '../engine/types';

export function getTreeSVG(seed: number, biome: BiomePalette): string {
  const offsetX = ((seed % 3) - 1) * 6;
  const offsetY = (((seed * 7) % 3) - 1) * 5;
  const [c0, c1, c2, c3] = biome.treePalette;

  if (biome.id === 'mountains' || biome.id === 'alps') {
    // Conifer spruce/fir silhouettes for mountain & alpine levels
    return `
      <g class="svg-tree-sway" transform="translate(${offsetX}, ${offsetY})" filter="url(#softShadow)">
        <rect x="47" y="66" width="6" height="10" rx="1.5" fill="#5c3a1c"/>
        <polygon points="50,20 72,68 28,68" fill="${c0}"/>
        <polygon points="50,18 68,54 32,54" fill="${c1}"/>
        <polygon points="50,14 62,40 38,40" fill="${c3}"/>
      </g>
    `;
  }

  return `
    <g class="svg-tree-sway" transform="translate(${offsetX}, ${offsetY})" filter="url(#softShadow)">
      <ellipse cx="52" cy="60" rx="22" ry="18" fill="${c0}"/>
      <circle cx="42" cy="46" r="18" fill="${c1}"/>
      <circle cx="60" cy="48" r="16" fill="${c2}"/>
      <circle cx="50" cy="36" r="14" fill="${c3}"/>
      <circle cx="47" cy="33" r="6" fill="#92ce82" opacity="0.65"/>
    </g>
  `;
}

export function getBiomeShoreAndBoatSVG(biome: BiomePalette): string {
  let boat = '';
  if (biome.boatVariant === 'kayak') {
    boat = `
      <g class="svg-boat" filter="url(#softShadow)">
        <ellipse cx="428" cy="48" rx="22" ry="7" fill="#ea580c" stroke="#9a3412" stroke-width="1.4"/>
        <ellipse cx="428" cy="48" rx="10" ry="3.8" fill="#431407"/>
        <line x1="421" y1="36" x2="435" y2="60" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>
      </g>
    `;
  } else if (biome.boatVariant === 'sailboat') {
    boat = `
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 406,54 L 452,54 L 444,64 L 414,64 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.4"/>
        <polygon points="429,18 429,51 448,51" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <polygon points="426,24 426,51 412,51" fill="#fde68a"/>
      </g>
    `;
  } else if (biome.boatVariant === 'cutter') {
    boat = `
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 404,50 L 454,50 L 446,62 L 410,62 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.4"/>
        <rect x="418" y="38" width="16" height="12" rx="2" fill="#f8fafc" stroke="#475569" stroke-width="1.2"/>
      </g>
    `;
  } else if (biome.boatVariant === 'raft') {
    boat = `
      <g class="svg-boat" filter="url(#softShadow)">
        <rect x="408" y="42" width="40" height="16" rx="8" fill="#f59e0b" stroke="#92400e" stroke-width="1.6"/>
        <rect x="414" y="46" width="28" height="8" rx="4" fill="#fde68a"/>
      </g>
    `;
  } else {
    boat = `
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 398,50 L 458,50 L 448,62 L 408,62 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
        <path d="M 412,42 L 440,42 L 446,50 L 410,50 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1"/>
      </g>
    `;
  }

  let shoreDetails = '';
  if (biome.shoreFeature === 'windbreaks') {
    // Polish Baltic beach windbreaks (parawany)
    shoreDetails = `
      <g stroke-width="2.5" stroke-linecap="round">
        <path d="M 118,95 Q 134,88 150,96" fill="none" stroke="#ef4444"/>
        <path d="M 124,93 Q 134,89 144,94" fill="none" stroke="#fef08a"/>
        <path d="M 510,96 Q 528,89 546,97" fill="none" stroke="#0284c7"/>
        <circle cx="164" cy="96" r="6" fill="#f97316" stroke="#ffffff" stroke-width="1"/>
      </g>
    `;
  } else if (biome.shoreFeature === 'boulders') {
    shoreDetails = `
      <g fill="#78716c" stroke="#44403c" stroke-width="1">
        <ellipse cx="122" cy="96" rx="11" ry="6.5"/>
        <ellipse cx="138" cy="100" rx="7" ry="4.5" fill="#a8a29e"/>
        <ellipse cx="520" cy="96" rx="12" ry="7"/>
        <ellipse cx="538" cy="99" rx="8" ry="5" fill="#a8a29e"/>
      </g>
    `;
  } else if (biome.shoreFeature === 'peaks') {
    shoreDetails = `
      <g opacity="0.92">
        <polygon points="96,26 118,4 140,26" fill="#cbd5e1"/>
        <polygon points="110,12 118,4 126,12" fill="#ffffff"/>
        <polygon points="128,28 154,2 180,28" fill="#94a3b8"/>
        <polygon points="145,11 154,2 163,11" fill="#ffffff"/>
        <ellipse cx="525" cy="97" rx="10" ry="5.5" fill="#94a3b8"/>
      </g>
    `;
  } else if (biome.shoreFeature === 'marina') {
    shoreDetails = `
      <g>
        <rect x="314" y="56" width="24" height="8" rx="2" fill="#9c6b3b" stroke="#694522" stroke-width="1.2"/>
        <circle cx="148" cy="97" r="6" fill="#3f7d43"/>
        <circle cx="158" cy="100" r="5" fill="#4d8f4f"/>
        <circle cx="538" cy="96" r="6.5" fill="#3f7d43"/>
      </g>
    `;
  } else {
    shoreDetails = `
      <g>
        <ellipse cx="122" cy="98" rx="6" ry="4" fill="#9ca3af"/>
        <ellipse cx="131" cy="102" rx="4" ry="3" fill="#b4b9c2"/>
        <ellipse cx="515" cy="99" rx="7" ry="4.5" fill="#9ca3af"/>
        <g fill="#3f7d43">
          <circle cx="152" cy="96" r="6"/><circle cx="162" cy="100" r="5"/><circle cx="146" cy="101" r="4.5"/>
          <circle cx="545" cy="94" r="6.5"/><circle cx="556" cy="97" r="5"/><circle cx="536" cy="98" r="4.5"/>
        </g>
      </g>
    `;
  }

  return `${boat}${shoreDetails}`;
}

export function getInlandWaterTileSVG(r: number, c: number, biome: BiomePalette): string {
  const [w0, w1, w2] = biome.waterStops;
  const [s0, s1] = biome.shoreStops;

  if (biome.id === 'lake') {
    // Masurian sailboat cove at (1,2) and (1,3)
    const isLeft = c === 2;
    const extras = isLeft
      ? `<g class="svg-boat" filter="url(#softShadow)">
           <ellipse cx="56" cy="48" rx="18" ry="8" fill="#f8fafc" stroke="#334155" stroke-width="1.3"/>
           <polygon points="56,22 56,46 70,46" fill="#fef08a" stroke="#ca8a04" stroke-width="0.9"/>
         </g>`
      : `<rect x="64" y="26" width="22" height="8" rx="2" fill="#9c6b3b" stroke="#694522" stroke-width="1.2"/>
         <circle cx="24" cy="76" r="5" fill="#3f7d43"/>
         <circle cx="32" cy="80" r="4" fill="#4d8f4f"/>`;
    return `
      <g>
        <path d="M 4,-8 L 96,-8 L 94,76 Q 50,94 6,76 Z" fill="${s0}" stroke="${s1}" stroke-width="2"/>
        <path d="M 10,-8 L 90,-8 L 86,66 Q 50,82 14,66 Z" fill="${w1}"/>
        <path d="M 18,28 Q 50,40 82,28" fill="none" stroke="${biome.foamColor}" stroke-width="2.2" opacity="0.7"/>
        ${extras}
      </g>
    `;
  }

  if (biome.id === 'baltic') {
    // Wide Baltic beach lagoon & Lifeguard Tower at (1,4) and (1,5)
    const isTower = c === 5;
    const feature = isTower
      ? `<g filter="url(#softShadow)">
           <line x1="56" y1="84" x2="62" y2="54" stroke="#f8fafc" stroke-width="2.6"/>
           <line x1="82" y1="84" x2="76" y2="54" stroke="#f8fafc" stroke-width="2.6"/>
           <rect x="56" y="42" width="26" height="15" rx="2.5" fill="#dc2626" stroke="#ffffff" stroke-width="1.5"/>
           <polygon points="53,42 69,32 85,42" fill="#f8fafc" stroke="#dc2626" stroke-width="1.2"/>
         </g>`
      : `<g>
           <path d="M 22,78 Q 42,68 62,79" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
           <circle cx="74" cy="74" r="9" fill="#0284c7" stroke="#ffffff" stroke-width="1.4"/>
         </g>`;
    return `
      <g>
        <path d="M 0,-8 L 100,-8 L 100,88 Q 52,98 4,82 Z" fill="${s0}"/>
        <path d="M 4,-8 L 100,-8 L 100,56 Q 52,68 10,50 Z" fill="${w2}"/>
        <path d="M 12,46 Q 52,60 96,50" fill="none" stroke="${biome.foamColor}" stroke-width="3" opacity="0.85"/>
        ${feature}
      </g>
    `;
  }

  if (biome.id === 'mountains') {
    // Bieszczady rocky mountain stream along column 0 (r=1, r=2) with timber footbridge on r=2
    const bridge =
      r === 2
        ? `<g filter="url(#softShadow)">
             <rect x="14" y="38" width="66" height="18" rx="3" fill="#9c6b3b" stroke="#5c3a1c" stroke-width="1.5"/>
             <line x1="26" y1="38" x2="26" y2="56" stroke="#5c3a1c" stroke-width="1.3"/>
             <line x1="46" y1="38" x2="46" y2="56" stroke="#5c3a1c" stroke-width="1.3"/>
             <line x1="66" y1="38" x2="66" y2="56" stroke="#5c3a1c" stroke-width="1.3"/>
           </g>`
        : '';
    return `
      <g>
        <path d="M 8,-8 L 82,-8 Q 92,48 74,94 L 12,94 Q 4,48 8,-8 Z" fill="${s0}"/>
        <path d="M 18,-8 L 70,-8 Q 80,48 62,94 L 22,94 Q 12,48 18,-8 Z" fill="${w1}"/>
        <path d="M 38,6 Q 48,46 36,86" fill="none" stroke="${biome.foamColor}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
        <ellipse cx="18" cy="26" rx="9" ry="6" fill="#78716c" stroke="#44403c" stroke-width="1"/>
        <ellipse cx="74" cy="72" rx="10" ry="6.5" fill="#78716c" stroke="#44403c" stroke-width="1"/>
        ${bridge}
      </g>
    `;
  }

  // Alpine twin glacial fjord inlets at (1,0) and (1,5)
  return `
    <g>
      <path d="M 4,-8 L 96,-8 L 90,82 Q 50,96 10,82 Z" fill="${s0}" stroke="${s1}" stroke-width="1.8"/>
      <path d="M 12,-8 L 88,-8 L 82,70 Q 50,84 18,70 Z" fill="${w0}"/>
      <path d="M 20,-4 L 80,-4 L 74,56 Q 50,68 26,56 Z" fill="${w2}" opacity="0.82"/>
      <ellipse cx="${c === 0 ? 78 : 22}" cy="78" rx="11" ry="6" fill="#94a3b8" stroke="#475569" stroke-width="1"/>
    </g>
  `;
}

export function getVehicleSVG(vehicleType: VehicleType): string {
  if (vehicleType === 'camper') {
    return `
      <g filter="url(#softShadow)">
        <rect x="24" y="54" width="42" height="16" rx="2" fill="#f59e0b" stroke="#b45309" stroke-width="1"/>
        <line x1="34" y1="54" x2="34" y2="70" stroke="#fef3c7" stroke-width="2"/>
        <line x1="48" y1="54" x2="48" y2="70" stroke="#fef3c7" stroke-width="2"/>
        <line x1="60" y1="54" x2="60" y2="70" stroke="#fef3c7" stroke-width="2"/>
        <rect x="20" y="28" width="58" height="27" rx="6" fill="#f8fafc" stroke="#475569" stroke-width="1.6"/>
        <rect x="64" y="31" width="11" height="21" rx="3" fill="#38bdf8" stroke="#0284c7" stroke-width="1"/>
        <rect x="28" y="34" width="22" height="14" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/>
        <rect x="36" y="37" width="10" height="8" rx="1.5" fill="#cbd5e1"/>
      </g>
    `;
  }
  if (vehicleType === 'caravan') {
    return `
      <g filter="url(#softShadow)">
        <rect x="26" y="54" width="38" height="15" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="1"/>
        <rect x="24" y="30" width="44" height="24" rx="8" fill="#fefce8" stroke="#64748b" stroke-width="1.5"/>
        <line x1="68" y1="42" x2="77" y2="42" stroke="#475569" stroke-width="2.5"/>
        <rect x="34" y="36" width="18" height="11" rx="2" fill="#bae6fd" stroke="#0284c7" stroke-width="1"/>
      </g>
    `;
  }
  return `
    <g filter="url(#softShadow)">
      <polygon points="50,24 76,62 24,62" fill="#ea580c" stroke="#9a3412" stroke-width="1.6"/>
      <polygon points="50,24 64,62 36,62" fill="#fb923c"/>
      <polygon points="50,46 57,62 43,62" fill="#431407"/>
    </g>
  `;
}

export interface BuildingSpriteExtra {
  parcelCode?: string;
  activeBooking?: ActiveBooking;
  campers?: number;
  parkedCars?: number;
  parkingCapacity?: number;
}

export function getBuildingSVG(
  type: BuildingType,
  level = 1,
  extra: BuildingSpriteExtra = {}
): string {
  switch (type) {
    case 'reception': {
      const officeWing =
        level >= 2
          ? `<rect x="74" y="16" width="18" height="36" rx="4" fill="#9a6432" stroke="#5c3616" stroke-width="1.4"/>
             <rect x="77" y="21" width="12" height="10" rx="2" fill="#bae6fd" stroke="#0369a1" stroke-width="1"/>`
          : '';
      const flags =
        level === 2
          ? `<line x1="12" y1="8" x2="12" y2="26" stroke="#f8fafc" stroke-width="1.6"/>
             <polygon points="12,8 23,12 12,16" fill="#f59e0b"/>`
          : level >= 3
            ? `<line x1="10" y1="6" x2="10" y2="26" stroke="#fef3c7" stroke-width="1.6"/>
               <polygon points="10,6 22,10 10,14" fill="#f59e0b"/>
               <line x1="90" y1="6" x2="90" y2="26" stroke="#fef3c7" stroke-width="1.6"/>
               <polygon points="90,6 78,10 90,14" fill="#10b981"/>`
            : '';
      const roofFill = level >= 3 ? '#1e3528' : 'url(#woodRoof)';
      const roofStroke = level >= 3 ? '#facc15' : '#5c3616';
      const awning =
        level >= 2
          ? `<rect x="20" y="48" width="56" height="8" rx="2" fill="${level >= 3 ? '#d97706' : '#0284c7'}" stroke="#fef3c7" stroke-width="1"/>`
          : `<rect x="30" y="52" width="40" height="8" rx="2" fill="#b4834e" stroke="#6b4420" stroke-width="1.2"/>`;
      const vipRoundabout =
        level >= 3
          ? `<circle cx="48" cy="70" r="8" fill="#4d8a3f" stroke="#fef3c7" stroke-width="1.3"/>
             <circle cx="48" cy="70" r="3" fill="#fde047"/>`
          : `<text x="48" y="75" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="9.5" font-weight="700" fill="#5c4d35">MELDUNEK</text>`;
      return `
        <g filter="url(#dropShadow)">
          <rect x="8" y="54" width="84" height="32" rx="7" fill="${level >= 3 ? '#e7dcc2' : '#dfd0b0'}" stroke="${level >= 3 ? '#c69352' : '#b9a57f'}" stroke-width="1.6"/>
          <line x1="26" y1="62" x2="26" y2="80" stroke="#ffffff" stroke-width="1.4" opacity="0.85"/>
          <line x1="70" y1="62" x2="70" y2="80" stroke="#ffffff" stroke-width="1.4" opacity="0.85"/>
          ${vipRoundabout}
          <circle cx="12" cy="36" r="6" fill="#3a6b2d"/>
          <circle cx="88" cy="36" r="6" fill="#3a6b2d"/>
          ${officeWing}
          <rect x="${level >= 2 ? 12 : 15}" y="10" width="${level >= 2 ? 66 : 70}" height="44" rx="5" fill="${roofFill}" stroke="${roofStroke}" stroke-width="1.8"/>
          <line x1="16" y1="32" x2="${level >= 2 ? 75 : 83}" y2="32" stroke="${level >= 3 ? '#fde68a' : '#e8c391'}" stroke-width="2.4" stroke-linecap="round"/>
          ${level === 1 ? '<rect x="65" y="15" width="9" height="9" rx="1.5" fill="#7f1d1d" stroke="#450a0a" stroke-width="1"/>' : ''}
          ${awning}
          <rect x="21" y="23" width="52" height="17" rx="4" fill="${level >= 3 ? '#92400e' : '#1e3528'}" stroke="#fef3c7" stroke-width="1.2"/>
          <text x="47" y="35" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="${level >= 3 ? '9.5' : '10.5'}" font-weight="700" fill="#fef3c7">${level >= 3 ? 'CENTRUM' : 'RECEP'}</text>
          ${flags}
        </g>
      `;
    }

    case 'parking': {
      const parked = extra.parkedCars ?? 0;
      const cap = extra.parkingCapacity ?? (level >= 3 ? 10 : level === 2 ? 7 : 4);
      const lotFill = level >= 2 ? '#4b5563' : '#576066';
      const curbStroke = level >= 3 ? '#facc15' : level === 2 ? '#cbd5e1' : '#9ca3af';

      const slotPositions = [
        { x: 10, y: 20 },
        { x: 64, y: 20 },
        { x: 10, y: 36 },
        { x: 64, y: 36 },
        { x: 10, y: 52 },
        { x: 64, y: 52 },
        { x: 10, y: 68 },
        { x: 64, y: 68 },
        { x: 10, y: 82 },
        { x: 64, y: 82 }
      ];

      const carColors = [
        '#0ea5e9',
        '#f97316',
        '#ef4444',
        '#eab308',
        '#22c55e',
        '#a855f7',
        '#f8fafc',
        '#14b8a6',
        '#fb7185',
        '#60a5fa'
      ];

      let markingsSVG = '';
      for (let i = 0; i < Math.min(cap, slotPositions.length); i++) {
        const s = slotPositions[i];
        markingsSVG += `<rect x="${s.x}" y="${s.y}" width="26" height="12" rx="2" fill="none" stroke="#e2e8f0" stroke-width="1" opacity="0.62"/>`;
      }

      let carsSVG = '';
      for (let i = 0; i < Math.min(parked, cap, slotPositions.length); i++) {
        const s = slotPositions[i];
        const col = carColors[i % carColors.length];
        carsSVG += `
          <g transform="translate(${s.x + 2}, ${s.y + 1})" filter="url(#softShadow)">
            <rect x="0" y="0" width="22" height="10" rx="3" fill="${col}" stroke="#1e293b" stroke-width="1"/>
            <rect x="5" y="1.5" width="11" height="7" rx="1.5" fill="#bae6fd"/>
          </g>
        `;
      }

      const lamps =
        level >= 2
          ? `<circle cx="9" cy="14" r="3.2" fill="#fde047" stroke="#78350f" stroke-width="0.9"/>
             <circle cx="91" cy="14" r="3.2" fill="#fde047" stroke="#78350f" stroke-width="0.9"/>
             <rect x="38" y="12" width="6" height="8" rx="1.5" fill="#0284c7" stroke="#e0f2fe" stroke-width="0.9"/>`
          : '';

      const solarCarport =
        level >= 3
          ? `<g opacity="0.82">
               <rect x="8" y="18" width="30" height="62" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
               <line x1="8" y1="38" x2="38" y2="38" stroke="#38bdf8" stroke-width="0.8"/>
               <line x1="8" y1="58" x2="38" y2="58" stroke="#38bdf8" stroke-width="0.8"/>
               <rect x="62" y="18" width="30" height="62" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
               <line x1="62" y1="38" x2="92" y2="38" stroke="#38bdf8" stroke-width="0.8"/>
               <line x1="62" y1="58" x2="92" y2="58" stroke="#38bdf8" stroke-width="0.8"/>
             </g>`
          : '';

      return `
        <g filter="url(#softShadow)">
          <!-- Paved Parking Lot Apron -->
          <rect x="5" y="10" width="90" height="84" rx="8" fill="${lotFill}" stroke="${curbStroke}" stroke-width="1.8"/>
          <!-- Central Through Driveway -->
          <rect x="40" y="10" width="20" height="84" fill="#374151"/>
          <line x1="50" y1="16" x2="50" y2="88" stroke="#fde68a" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.8"/>
          ${markingsSVG}
          ${carsSVG}
          ${solarCarport}
          ${lamps}
          <!-- Top P Sign -->
          <rect x="42" y="6" width="16" height="14" rx="3.5" fill="#0284c7" stroke="#ffffff" stroke-width="1.1"/>
          <text x="50" y="16.5" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10" font-weight="700" fill="#ffffff">P</text>
          <!-- Occupancy Counter Badge -->
          <rect x="62" y="78" width="31" height="15" rx="5" fill="#162b1f" stroke="#fef3c7" stroke-width="1"/>
          <text x="77.5" y="88.5" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="8.8" font-weight="700" fill="#fef3c7">${parked}/${cap}</text>
        </g>
      `;
    }

    case 'parcel_std':
    case 'parcel_prem': {
      const isPrem = type === 'parcel_prem';
      const padColor = isPrem
        ? level >= 2
          ? '#e5dbc5'
          : '#d7ccb2'
        : level >= 2
          ? '#7ab258'
          : '#85b864';
      const borderColor = isPrem
        ? level >= 3
          ? '#f59e0b'
          : '#d97706'
        : level >= 2
          ? '#2b5820'
          : '#3a6b2d';
      const booking = extra.activeBooking;
      const code = extra.parcelCode || 'P1';

      let extrasSVG = '';
      if (!isPrem) {
        if (level >= 2) {
          extrasSVG += `<rect x="16" y="72" width="68" height="14" rx="4" fill="#dfd0b0" opacity="0.85"/>`;
        }
        if (level >= 3) {
          extrasSVG += `
            <rect x="12" y="66" width="34" height="20" rx="3" fill="#b97b45" stroke="#6b4420" stroke-width="1.2"/>
            <line x1="12" y1="73" x2="46" y2="73" stroke="#885428" stroke-width="1"/>
            <line x1="12" y1="80" x2="46" y2="80" stroke="#885428" stroke-width="1"/>
            <circle cx="29" cy="76" r="4.5" fill="#fef3c7" stroke="#b45309" stroke-width="1"/>
          `;
        }
      } else {
        if (level >= 2) {
          extrasSVG += `
            <rect x="25" y="12" width="9" height="10" rx="2" fill="#0284c7" stroke="#bae6fd" stroke-width="1.1"/>
            <circle cx="14" cy="84" r="5" fill="#2d6a32"/>
            <circle cx="86" cy="84" r="5" fill="#2d6a32"/>
          `;
        }
        if (level >= 3) {
          extrasSVG += `
            <rect x="12" y="68" width="40" height="18" rx="4" fill="#a1622e" stroke="#fef3c7" stroke-width="1.1"/>
            <line x1="20" y1="68" x2="20" y2="86" stroke="#fde68a" stroke-width="1.4" opacity="0.7"/>
            <line x1="32" y1="68" x2="32" y2="86" stroke="#fde68a" stroke-width="1.4" opacity="0.7"/>
            <line x1="44" y1="68" x2="44" y2="86" stroke="#fde68a" stroke-width="1.4" opacity="0.7"/>
            <circle cx="72" cy="77" r="9" fill="#38bdf8" stroke="#f8fafc" stroke-width="2"/>
            <circle cx="72" cy="77" r="4.5" fill="#bae6fd" opacity="0.7"/>
          `;
        }
      }

      return `
        <g>
          <rect x="6" y="6" width="88" height="88" rx="12" fill="${padColor}" stroke="${borderColor}" stroke-width="${isPrem || level >= 2 ? 3.5 : 2.6}" stroke-dasharray="${isPrem || level >= 2 ? 'none' : '16 4'}"/>
          ${isPrem ? '<rect x="12" y="12" width="76" height="76" rx="8" fill="#efe6d2" opacity="0.55"/>' : ''}
          ${extrasSVG}
          <rect x="12" y="12" width="10" height="10" rx="2" fill="#334155" stroke="#facc15" stroke-width="1.2"/>
          <circle cx="17" cy="17" r="2" fill="#facc15"/>
          <rect x="60" y="9" width="30" height="18" rx="6" fill="${isPrem ? '#92400e' : '#162b1f'}" stroke="#fef3c7" stroke-width="1.3"/>
          <text x="75" y="21.5" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="11" font-weight="700" fill="#fef3c7">${code}</text>
          ${
            booking
              ? getVehicleSVG(booking.vehicleType)
              : `<text x="50" y="53" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="11" font-weight="700" fill="#162b1f" opacity="0.88">${isPrem ? 'VIP WOLNA' : 'WOLNA'}</text>`
          }
        </g>
      `;
    }

    case 'free_meadow': {
      const campers = extra.campers || 0;
      const maxCap = getFreeZoneCapacity(level);
      const tentColors = [
        { main: '#0284c7', light: '#38bdf8' },
        { main: '#d97706', light: '#fbbf24' },
        { main: '#be123c', light: '#fb7185' },
        { main: '#7c3aed', light: '#a78bfa' },
        { main: '#0d9488', light: '#2dd4bf' }
      ];
      const positions = [
        { x: 25, y: 30 },
        { x: 72, y: 32 },
        { x: 26, y: 68 },
        { x: 52, y: 24 },
        { x: 74, y: 58 }
      ];
      let tentsSVG = '';
      for (let i = 0; i < Math.min(campers, maxCap); i++) {
        const p = positions[i];
        const col = tentColors[i % tentColors.length];
        tentsSVG += `
          <g transform="translate(${p.x - 14}, ${p.y - 12}) scale(0.86)" filter="url(#softShadow)">
            <polygon points="16,2 30,24 2,24" fill="${col.main}" stroke="#1e293b" stroke-width="1.2"/>
            <polygon points="16,2 23,24 9,24" fill="${col.light}"/>
            <polygon points="16,14 20,24 12,24" fill="#1e293b"/>
          </g>
        `;
      }
      const benches =
        level >= 2
          ? `<rect x="42" y="40" width="16" height="4" rx="1.5" fill="#885428" stroke="#451a03" stroke-width="0.8"/>
             <rect x="42" y="64" width="16" height="4" rx="1.5" fill="#885428" stroke="#451a03" stroke-width="0.8"/>`
          : '';
      const shelter =
        level >= 3
          ? `<g filter="url(#softShadow)">
               <rect x="10" y="8" width="28" height="14" rx="3" fill="#b97b45" stroke="#5c3616" stroke-width="1.3"/>
               <line x1="12" y1="15" x2="36" y2="15" stroke="#fef3c7" stroke-width="1.3" opacity="0.8"/>
             </g>`
          : '';
      return `
        <g>
          <rect x="8" y="8" width="84" height="84" rx="18" fill="${level >= 3 ? '#b2d56e' : '#a8cb67'}" stroke="${level >= 2 ? '#557d29' : '#6d923a'}" stroke-width="${level >= 2 ? 2.2 : 1.8}" stroke-dasharray="${level >= 3 ? 'none' : '6 5'}" opacity="0.88"/>
          ${shelter}
          ${benches}
          <circle cx="50" cy="54" r="${level >= 2 ? 10 : 8.5}" fill="#78716c" stroke="#44403c" stroke-width="1.5"/>
          ${
            campers > 0
              ? `<g class="svg-fire">
                   <circle cx="50" cy="54" r="5" fill="#f97316"/>
                   <circle cx="50" cy="54" r="2.5" fill="#fde047"/>
                 </g>`
              : `<circle cx="50" cy="54" r="4" fill="#292524"/>`
          }
          ${tentsSVG}
          <rect x="64" y="72" width="26" height="16" rx="6" fill="#1e3528" stroke="#ecfccb" stroke-width="1"/>
          <text x="77" y="83.5" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="9.5" font-weight="700" fill="#ecfccb">${campers}/${maxCap}</text>
        </g>
      `;
    }

    case 'sanitary': {
      if (level === 1) {
        return `
          <g filter="url(#dropShadow)">
            <rect x="16" y="20" width="68" height="54" rx="7" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>
            <rect x="20" y="24" width="60" height="44" rx="4" fill="#7dd3fc"/>
            <line x1="50" y1="24" x2="50" y2="68" stroke="#0284c7" stroke-width="2"/>
            <rect x="24" y="35" width="52" height="21" rx="5" fill="#075985"/>
            <text x="50" y="49" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10" font-weight="700" fill="#ffffff">WC i NATRYSK</text>
          </g>
        `;
      }
      if (level === 2) {
        return `
          <g filter="url(#dropShadow)">
            <rect x="12" y="16" width="76" height="60" rx="8" fill="#bae6fd" stroke="#0369a1" stroke-width="2.2"/>
            <rect x="16" y="20" width="68" height="50" rx="5" fill="#38bdf8"/>
            <rect x="22" y="23" width="18" height="8" rx="2" fill="#e0f2fe" opacity="0.9"/>
            <rect x="60" y="23" width="18" height="8" rx="2" fill="#e0f2fe" opacity="0.9"/>
            <line x1="16" y1="45" x2="84" y2="45" stroke="#0284c7" stroke-width="2"/>
            <rect x="22" y="34" width="56" height="22" rx="5" fill="#075985" stroke="#bae6fd" stroke-width="1"/>
            <text x="50" y="49" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10.5" font-weight="700" fill="#ffffff">ŁAZIENKI</text>
          </g>
        `;
      }
      return `
        <g filter="url(#dropShadow)">
          <rect x="8" y="54" width="84" height="22" rx="5" fill="#d9a066" stroke="#7c4a21" stroke-width="1.3"/>
          <rect x="10" y="12" width="80" height="54" rx="9" fill="#0f766e" stroke="#99f6e4" stroke-width="2"/>
          <rect x="15" y="17" width="70" height="44" rx="6" fill="#14b8a6"/>
          <circle cx="15" cy="70" r="5" fill="#3a6b2d"/>
          <circle cx="85" cy="70" r="5" fill="#3a6b2d"/>
          <rect x="22" y="27" width="56" height="23" rx="6" fill="#134e4a" stroke="#fde68a" stroke-width="1.3"/>
          <text x="50" y="42" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10.5" font-weight="700" fill="#fef3c7">SPA i WC</text>
        </g>
      `;
    }

    case 'bar': {
      const terrace =
        level >= 2
          ? `<rect x="10" y="54" width="80" height="34" rx="5" fill="#d9a066" stroke="#7c4a21" stroke-width="1.4"/>`
          : '';
      const umbrellas =
        level >= 3
          ? `<circle cx="24" cy="70" r="10" fill="#f43f5e" stroke="#fff" stroke-width="1.2"/>
             <circle cx="76" cy="70" r="10" fill="#0ea5e9" stroke="#fff" stroke-width="1.2"/>`
          : level === 2
            ? `<circle cx="26" cy="71" r="8" fill="#f59e0b" stroke="#fff" stroke-width="1.2"/>`
            : '';
      return `
        <g filter="url(#dropShadow)">
          ${terrace}
          <rect x="16" y="14" width="68" height="44" rx="6" fill="url(#woodRoof)" stroke="#5c3616" stroke-width="1.8"/>
          <rect x="16" y="48" width="68" height="9" fill="${level >= 3 ? '#06b6d4' : '#f59e0b'}"/>
          <rect x="26" y="22" width="48" height="20" rx="5" fill="#1e3528" stroke="#fcd34d" stroke-width="1.4"/>
          <text x="50" y="36" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="11.5" font-weight="700" fill="#fcd34d">${level >= 3 ? 'BEACH' : 'BAR'}</text>
          ${umbrellas}
        </g>
      `;
    }

    case 'restaurant': {
      const patio =
        level >= 2
          ? `<rect x="8" y="60" width="84" height="28" rx="5" fill="#e7d7bc" stroke="#a68a64" stroke-width="1.3"/>`
          : '';
      const tables =
        level >= 2
          ? `<circle cx="26" cy="74" r="6" fill="#ffffff" stroke="#b91c1c" stroke-width="1.2"/>
             <circle cx="50" cy="74" r="6" fill="#ffffff" stroke="#b91c1c" stroke-width="1.2"/>
             <circle cx="74" cy="74" r="6" fill="#ffffff" stroke="#b91c1c" stroke-width="1.2"/>`
          : '';
      return `
        <g filter="url(#dropShadow)">
          ${patio}
          <rect x="12" y="12" width="76" height="50" rx="7" fill="url(#terracottaRoof)" stroke="${level >= 3 ? '#fde047' : '#7c2d12'}" stroke-width="2"/>
          <line x1="15" y1="37" x2="85" y2="37" stroke="#fed7aa" stroke-width="2.4" opacity="0.8"/>
          ${level >= 3 ? '<circle cx="80" cy="20" r="6" fill="#facc15" stroke="#7c2d12" stroke-width="1"/><circle cx="20" cy="20" r="5" fill="#facc15" stroke="#7c2d12" stroke-width="1"/>' : ''}
          <rect x="18" y="26" width="64" height="21" rx="5" fill="#451a03" stroke="#fde68a" stroke-width="1.3"/>
          <text x="50" y="40" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10" font-weight="700" fill="#fef3c7">KARCZMA</text>
          ${tables}
        </g>
      `;
    }

    case 'shop': {
      const awningColor = level === 1 ? '#dc2626' : level === 2 ? '#16a34a' : '#7c3aed';
      const crates =
        level >= 2
          ? `<rect x="18" y="72" width="16" height="10" rx="2" fill="#f59e0b" stroke="#78350f" stroke-width="1"/>
             <rect x="66" y="72" width="16" height="10" rx="2" fill="#ef4444" stroke="#7f1d1d" stroke-width="1"/>`
          : '';
      const roofW = level >= 3 ? 76 : 68;
      const roofX = level >= 3 ? 12 : 16;
      return `
        <g filter="url(#dropShadow)">
          <rect x="${roofX}" y="16" width="${roofW}" height="54" rx="6" fill="${level >= 3 ? '#fde68a' : '#fef3c7'}" stroke="${level >= 3 ? '#7c3aed' : '#92400e'}" stroke-width="1.8"/>
          <rect x="${roofX - 2}" y="54" width="${roofW + 4}" height="14" rx="3" fill="${awningColor}"/>
          <rect x="26" y="54" width="11" height="14" fill="#ffffff"/>
          <rect x="49" y="54" width="11" height="14" fill="#ffffff"/>
          <rect x="72" y="54" width="10" height="14" fill="#ffffff"/>
          <rect x="20" y="26" width="60" height="20" rx="4" fill="#1e3528" stroke="${level >= 3 ? '#fde047' : 'none'}" stroke-width="1.2"/>
          <text x="50" y="40" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="10" font-weight="700" fill="#fde68a">${level === 1 ? 'SKLEP' : level === 2 ? 'MARKET' : 'DELIKATESY'}</text>
          ${crates}
        </g>
      `;
    }

    case 'playground': {
      const hammocks =
        level >= 2
          ? `<path d="M 56,22 Q 70,32 82,22" fill="none" stroke="#ec4899" stroke-width="4" stroke-linecap="round"/>
             <path d="M 56,34 Q 70,44 82,34" fill="none" stroke="#06b6d4" stroke-width="4" stroke-linecap="round"/>
             <circle cx="56" cy="22" r="2.2" fill="#78350f"/><circle cx="82" cy="22" r="2.2" fill="#78350f"/>
             <circle cx="56" cy="34" r="2.2" fill="#78350f"/><circle cx="82" cy="34" r="2.2" fill="#78350f"/>`
          : '';
      const parkExtras =
        level >= 3
          ? `<circle cx="30" cy="68" r="13" fill="#1e293b" stroke="#38bdf8" stroke-width="2.2"/>
             <circle cx="30" cy="68" r="8" fill="#0f172a"/>
             <circle cx="68" cy="66" r="14" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
             <circle cx="68" cy="66" r="5" fill="#ffffff" opacity="0.8"/>`
          : `<circle cx="66" cy="64" r="16" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
             <circle cx="62" cy="61" r="4" fill="#38bdf8"/>
             <circle cx="71" cy="67" r="3" fill="#ec4899"/>`;
      return `
        <g filter="url(#softShadow)">
          <rect x="10" y="10" width="80" height="80" rx="16" fill="${level >= 3 ? '#d9f99d' : '#f2dfba'}" stroke="${level >= 3 ? '#65a30d' : '#c2a470'}" stroke-width="2"/>
          <rect x="18" y="20" width="26" height="24" rx="5" fill="#f97316" stroke="#9a3412" stroke-width="1.5"/>
          <polygon points="31,14 47,28 15,28" fill="#ef4444"/>
          ${hammocks}
          ${parkExtras}
        </g>
      `;
    }

    default:
      return '';
  }
}
