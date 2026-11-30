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

export function getBiomePathsSVG(biome: BiomePalette): string {
  const strokeOuter = biome.id === 'alps' ? '#94a3b8' : '#c3b18a';
  const strokeInner = biome.id === 'alps' ? '#e2e8f0' : '#e5d7b8';

  if (biome.id === 'lake') {
    // Masurian peninsula winding marina lane
    const paths = `
      <path d="M 250,705 L 250,602 L 150,602 Q 98,602 98,552 L 98,255 Q 98,205 148,205 L 360,205 L 435,245" />
      <path d="M 250,602 L 350,602 Q 395,602 395,550 L 395,355 L 480,355" />
      <path d="M 250,664 L 175,664" />
    `;
    return `
      <g fill="none" stroke="${strokeOuter}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
      <g fill="none" stroke="${strokeInner}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
    `;
  }

  if (biome.id === 'baltic') {
    // Horizontal coastal promenade at y=300 + wooden beach boardwalk ramps
    const paths = `
      <path d="M 250,705 L 250,302" />
      <path d="M 55,302 L 545,302" />
      <path d="M 95,502 L 505,502" />
      <path d="M 250,664 L 175,664" />
    `;
    const boardwalks = `
      <g fill="#a16b3b" stroke="#694522" stroke-width="1.2">
        <rect x="186" y="96" width="24" height="58" rx="2"/>
        <rect x="390" y="96" width="24" height="58" rx="2"/>
      </g>
    `;
    return `
      <g fill="none" stroke="${strokeOuter}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
      <g fill="none" stroke="${strokeInner}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
      ${boardwalks}
    `;
  }

  if (biome.id === 'mountains') {
    // Bieszczady trails on west bank + crossing the rustic log bridge at (2,3) & southern trail at y=450
    const paths = `
      <path d="M 250,705 L 250,252 L 455,252" />
      <path d="M 250,585 L 105,585 L 105,252 L 250,252" />
      <path d="M 250,450 L 495,450" />
      <path d="M 250,664 L 175,664" />
    `;
    return `
      <g fill="none" stroke="${strokeOuter}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
      <g fill="none" stroke="${strokeInner}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
    `;
  }

  if (biome.id === 'alps') {
    // Crisp paved Alpine VIP peninsula boulevard
    const paths = `
      <path d="M 250,705 L 250,198" />
      <path d="M 148,198 L 448,198 L 448,355" />
      <path d="M 148,198 L 148,555 L 352,555" />
      <path d="M 250,445 L 495,445" />
      <path d="M 250,664 L 175,664" />
    `;
    return `
      <g fill="none" stroke="${strokeOuter}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
      <g fill="none" stroke="${strokeInner}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
    `;
  }

  // Default Lv 1 Dolina Rzeki classic loop
  const riverPaths = `
    <path d="M 250,705 L 250,628 Q 250,602 276,602 L 298,602 L 298,136" />
    <path d="M 250,664 L 185,664 Q 162,664 162,642" />
    <path d="M 298,302 L 120,302 Q 98,302 98,324 L 98,576 Q 98,602 124,602 L 276,602" />
    <path d="M 298,445 L 435,445 Q 485,445 505,410" />
  `;
  return `
    <g fill="none" stroke="${strokeOuter}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round">${riverPaths}</g>
    <g fill="none" stroke="${strokeInner}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">${riverPaths}</g>
  `;
}

export function getBiomeWaterSceneSVG(biome: BiomePalette): string {
  const f = biome.foamColor;

  if (biome.id === 'lake') {
    // Lv 2 Kraina Mazur: L-shaped Lake wrapping North (r=0) AND East Bay ((1,4), (1,5), (2,5)) with T-Marina Pier!
    return `
      <path d="M 0,0 L 600,0 L 600,304 L 504,304 Q 486,302 486,274 L 486,208 L 414,208 Q 392,208 392,182 L 392,106 Q 270,118 140,102 Q 60,94 0,104 Z" fill="url(#sandGrad)" />
      <path d="M 0,0 L 600,0 L 600,290 L 516,290 Q 504,288 504,268 L 504,192 L 424,192 Q 406,192 406,170 L 406,90 Q 270,102 140,86 Q 60,78 0,88 Z" fill="url(#riverGrad)" />
      <path d="M 0,83 Q 60,74 140,82 Q 270,97 410,85 L 410,168 Q 410,186 430,186 L 509,186 L 509,266 Q 509,284 528,284 L 600,284" fill="none" stroke="${f}" stroke-width="3.5" opacity="0.75" />

      <g class="svg-wave-1" stroke="#e0f7ff" stroke-width="2" fill="none" stroke-linecap="round">
        <path d="M 95,34 Q 115,28 135,34 T 175,34" />
        <path d="M 455,120 Q 475,114 495,120 T 535,120" />
        <path d="M 528,236 Q 548,230 568,236" />
      </g>

      <!-- Big Wooden T-Shaped Yacht Marina Pier -->
      <g filter="url(#softShadow)">
        <rect x="386" y="138" width="92" height="20" rx="3" fill="#9c6b3b" stroke="#5c3a1c" stroke-width="1.5"/>
        <rect x="466" y="108" width="20" height="80" rx="3" fill="#9c6b3b" stroke="#5c3a1c" stroke-width="1.5"/>
        <circle cx="476" cy="116" r="4" fill="#fde047" stroke="#78350f" stroke-width="1"/>
        <circle cx="476" cy="180" r="4" fill="#fde047" stroke="#78350f" stroke-width="1"/>
      </g>

      <!-- Sailboats in Lake & Marina Bay -->
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 286,52 L 334,52 L 326,63 L 294,63 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.4"/>
        <polygon points="310,16 310,49 330,49" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <polygon points="307,22 307,49 292,49" fill="#fde68a"/>
      </g>
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 518,144 L 564,144 L 556,155 L 526,155 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.4"/>
        <polygon points="541,110 541,141 559,141" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <polygon points="538,116 538,141 524,141" fill="#fb923c"/>
      </g>

      <!-- Masurian Reed Clusters -->
      <g fill="#3f7d43">
        <circle cx="422" cy="196" r="6"/><circle cx="432" cy="199" r="5"/>
        <circle cx="512" cy="292" r="6.5"/><circle cx="524" cy="295" r="5"/>
      </g>
    `;
  }

  if (biome.id === 'baltic') {
    // Lv 3 Wybrzeże Bałtyku: Wide golden sandy beach crescent + coves at (1,0) and (1,5), Lighthouse & Lifeguard Tower!
    return `
      <path d="M 0,0 L 600,0 L 600,202 L 504,202 Q 488,200 488,132 Q 300,148 112,132 Q 112,200 96,202 L 0,202 Z" fill="url(#sandGrad)" />
      <path d="M 0,0 L 600,0 L 600,168 L 512,168 Q 496,165 496,92 Q 300,108 104,92 Q 104,165 88,168 L 0,168 Z" fill="url(#riverGrad)" />
      <path d="M 0,160 L 84,160 Q 100,156 100,86 Q 300,102 500,86 Q 500,156 516,160 L 600,160" fill="none" stroke="${f}" stroke-width="4" opacity="0.88" />

      <g class="svg-wave-1" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round">
        <path d="M 140,42 Q 165,34 190,42 T 240,42" />
        <path d="M 350,36 Q 375,28 400,36 T 450,36" />
      </g>

      <!-- Red-and-White Striped Baltic Lighthouse on West Headland (1,0) -->
      <g filter="url(#dropShadow)">
        <ellipse cx="46" cy="176" rx="32" ry="14" fill="#d6c59a" stroke="#b5a173" stroke-width="1.4"/>
        <polygon points="36,174 41,112 51,112 56,174" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.3"/>
        <polygon points="38,154 39.5,134 52.5,134 54,154" fill="#ffffff"/>
        <rect x="38" y="102" width="16" height="10" rx="2" fill="#fde047" stroke="#78350f" stroke-width="1.2"/>
        <polygon points="35,102 46,91 57,102" fill="#7f1d1d"/>
      </g>

      <!-- Lifeguard Tower on East Cove (1,5) -->
      <g filter="url(#softShadow)">
        <line x1="538" y1="190" x2="545" y2="152" stroke="#f8fafc" stroke-width="2.8"/>
        <line x1="570" y1="190" x2="563" y2="152" stroke="#f8fafc" stroke-width="2.8"/>
        <rect x="537" y="136" width="34" height="18" rx="3" fill="#dc2626" stroke="#ffffff" stroke-width="1.6"/>
        <polygon points="533,136 554,124 575,136" fill="#ffffff" stroke="#dc2626" stroke-width="1.3"/>
      </g>

      <!-- Fishing Cutter & Colorful Polish Beach Windbreaks (Parawany) -->
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 412,52 L 464,52 L 455,65 L 419,65 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.4"/>
        <rect x="427" y="39" width="17" height="13" rx="2" fill="#f8fafc" stroke="#475569" stroke-width="1.2"/>
      </g>
      <g stroke-width="3" stroke-linecap="round">
        <path d="M 132,114 Q 152,105 172,115" fill="none" stroke="#ef4444"/>
        <path d="M 252,120 Q 274,111 296,121" fill="none" stroke="#0284c7"/>
        <path d="M 432,116 Q 452,107 472,117" fill="none" stroke="#eab308"/>
      </g>
    `;
  }

  if (biome.id === 'mountains') {
    // Lv 4 Bieszczadzka Dzicz: Rocky Mountain Ridge & Winding Torrent down the CENTER ((1,3),(2,3),(3,3)) + Log Bridge!
    return `
      <!-- Northern Rocky Escarpment + Central Stream Bed -->
      <path d="M 0,0 L 600,0 L 600,98 L 396,98 C 402,175 388,245 394,325 L 390,394 Q 350,404 310,394 L 306,325 C 312,245 298,175 304,98 L 0,98 Z" fill="url(#sandGrad)" />
      <path d="M 0,0 L 600,0 L 600,82 L 382,82 C 388,170 374,245 380,325 L 376,386 Q 350,395 324,386 L 320,325 C 326,245 312,170 318,82 L 0,82 Z" fill="url(#riverGrad)" />

      <!-- Whitewater Foam Cascades down the Central Stream -->
      <path d="M 350,68 C 358,145 340,215 352,295 C 358,335 346,365 350,382" fill="none" stroke="${f}" stroke-width="4" stroke-dasharray="16 10" stroke-linecap="round" opacity="0.88" />
      <path d="M 0,76 Q 150,86 318,76 M 382,76 Q 490,86 600,76" fill="none" stroke="${f}" stroke-width="3" opacity="0.7" />

      <!-- Mossy River Boulders -->
      <g fill="#78716c" stroke="#44403c" stroke-width="1.2">
        <ellipse cx="312" cy="142" rx="11" ry="7"/>
        <ellipse cx="388" cy="184" rx="12" ry="7.5"/>
        <ellipse cx="314" cy="336" rx="12" ry="7"/>
        <ellipse cx="386" cy="358" rx="10" ry="6.5"/>
        <ellipse cx="350" cy="392" rx="34" ry="8" fill="#57534e"/>
      </g>

      <!-- Wide Timber Log Bridge across (2,3) connecting West Parcels & East Wilderness -->
      <g filter="url(#dropShadow)">
        <rect x="294" y="232" width="112" height="38" rx="4" fill="#9c6b3b" stroke="#4a2e14" stroke-width="2"/>
        <line x1="312" y1="232" x2="312" y2="270" stroke="#5c3a1c" stroke-width="1.6"/>
        <line x1="331" y1="232" x2="331" y2="270" stroke="#5c3a1c" stroke-width="1.6"/>
        <line x1="350" y1="232" x2="350" y2="270" stroke="#5c3a1c" stroke-width="1.6"/>
        <line x1="369" y1="232" x2="369" y2="270" stroke="#5c3a1c" stroke-width="1.6"/>
        <line x1="388" y1="232" x2="388" y2="270" stroke="#5c3a1c" stroke-width="1.6"/>
        <rect x="294" y="229" width="112" height="5" rx="2" fill="#6b4420"/>
        <rect x="294" y="268" width="112" height="5" rx="2" fill="#6b4420"/>
      </g>

      <!-- Mountain Raft at Top -->
      <g class="svg-boat" filter="url(#softShadow)">
        <rect x="438" y="36" width="42" height="17" rx="8" fill="#f59e0b" stroke="#92400e" stroke-width="1.6"/>
        <rect x="444" y="40" width="30" height="9" rx="4" fill="#fde68a"/>
      </g>
    `;
  }

  if (biome.id === 'alps') {
    // Lv 5 Alpy VIP Resort: Deep U-shaped Glacial Fjord framing BOTH West ((1,0),(2,0)) & East ((1,5),(2,5)) + Snow Peaks!
    return `
      <!-- Stone Retaining Quay &Twin Fjord Arms -->
      <path d="M 0,0 L 600,0 L 600,298 L 512,298 Q 498,296 498,274 L 498,102 L 102,102 L 102,274 Q 102,296 88,298 L 0,298 Z" fill="url(#sandGrad)" stroke="#94a3b8" stroke-width="2" />
      <path d="M 0,0 L 600,0 L 600,284 L 520,284 Q 508,282 508,264 L 508,88 L 92,88 L 92,264 Q 92,282 80,284 L 0,284 Z" fill="url(#riverGrad)" />
      <path d="M 0,278 L 78,278 Q 88,276 88,260 L 88,83 L 512,83 L 512,260 Q 512,276 522,278 L 600,278" fill="none" stroke="${f}" stroke-width="3.2" opacity="0.85" />

      <!-- Snow-Capped Alpine Peaks Horizon -->
      <g opacity="0.94">
        <polygon points="88,30 116,3 144,30" fill="#cbd5e1"/>
        <polygon points="106,13 116,3 126,13" fill="#ffffff"/>
        <polygon points="130,32 162,2 194,32" fill="#94a3b8"/>
        <polygon points="150,13 162,2 174,13" fill="#ffffff"/>
        <polygon points="430,30 460,4 490,30" fill="#cbd5e1"/>
        <polygon points="449,14 460,4 471,14" fill="#ffffff"/>
      </g>

      <!-- VIP Motor Yacht & Panoramic Fjord Decks -->
      <g class="svg-boat" filter="url(#softShadow)">
        <path d="M 336,44 L 398,44 L 388,57 L 346,57 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
        <path d="M 350,35 L 380,35 L 386,44 L 348,44 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1"/>
      </g>
      <g filter="url(#softShadow)">
        <rect x="282" y="64" width="36" height="40" rx="3" fill="#9c6b3b" stroke="#5c3a1c" stroke-width="1.5"/>
      </g>
    `;
  }

  // Default Lv 1 Dolina Rzeki
  return `
    <path d="M 0,0 L 600,0 L 600,108 Q 520,122 440,104 Q 350,86 260,108 Q 160,126 70,104 Q 30,94 0,102 Z" fill="url(#sandGrad)" />
    <path d="M 0,0 L 600,0 L 600,88 Q 520,102 440,86 Q 350,70 260,89 Q 160,106 70,86 Q 30,78 0,84 Z" fill="url(#riverGrad)" />
    <path d="M 0,80 Q 30,74 70,82 Q 160,101 260,85 Q 350,66 440,82 Q 520,97 600,83" fill="none" stroke="${f}" stroke-width="3.5" opacity="0.68" />

    <g class="svg-wave-1" stroke="#e0f7ff" stroke-width="2" fill="none" stroke-linecap="round">
      <path d="M 90,32 Q 110,26 130,32 T 170,32" />
      <path d="M 320,24 Q 340,18 360,24 T 400,24" />
      <path d="M 480,52 Q 500,46 520,52 T 560,52" />
    </g>

    <g filter="url(#softShadow)">
      <rect x="338" y="48" width="32" height="58" rx="3" fill="#9c6b3b" stroke="#694522" stroke-width="1.5" />
      <line x1="339" y1="60" x2="369" y2="60" stroke="#694522" stroke-width="1.2" />
      <line x1="339" y1="72" x2="369" y2="72" stroke="#694522" stroke-width="1.2" />
      <line x1="339" y1="84" x2="369" y2="84" stroke="#694522" stroke-width="1.2" />
      <line x1="339" y1="96" x2="369" y2="96" stroke="#694522" stroke-width="1.2" />
    </g>

    <g class="svg-boat" filter="url(#softShadow)">
      <ellipse cx="428" cy="48" rx="22" ry="7" fill="#ea580c" stroke="#9a3412" stroke-width="1.4"/>
      <ellipse cx="428" cy="48" rx="10" ry="3.8" fill="#431407"/>
      <line x1="421" y1="36" x2="435" y2="60" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>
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
