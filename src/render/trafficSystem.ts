import { GRID_COLS } from '../config/constants';
import type { TrafficEvent } from '../engine/simulation';

interface Point {
  x: number;
  y: number;
}

interface ActiveVehicle {
  id: number;
  kind: TrafficEvent['vehicle'];
  color: string;
  waypoints: Point[];
  segIndex: number;
  segProgress: number;
  speedPxPerSec: number;
  delaySec: number;
  gatePauseDone: boolean;
  pauseRemainingSec: number;
  x: number;
  y: number;
  angleDeg: number;
  opacity: number;
}

const CAR_COLORS = [
  '#0ea5e9',
  '#f97316',
  '#ef4444',
  '#eab308',
  '#22c55e',
  '#a855f7',
  '#14b8a6'
];

let nextVehicleId = 1;
const vehicles: ActiveVehicle[] = [];
let barrierOpen = false;

function buildArrivalWaypoints(targetTileIndex: number, fromLeft: boolean): Point[] {
  const r = Math.floor(targetTileIndex / GRID_COLS);
  const c = targetTileIndex % GRID_COLS;
  const targetX = c * 100 + 50;
  const targetY = r * 100 + 50;

  const roadEntry: Point[] = fromLeft
    ? [
        { x: -38, y: 764 },
        { x: 250, y: 764 }
      ]
    : [
        { x: 638, y: 734 },
        { x: 250, y: 734 }
      ];

  // Parking tile (r=6, c=2 => index 38)
  if (r === 6 && c === 2) {
    const bayX = fromLeft ? 224 : 276;
    const bayY = fromLeft ? 644 : 658;
    return [
      ...roadEntry,
      { x: 250, y: 712 },
      { x: 250, y: 650 },
      { x: bayX, y: bayY }
    ];
  }

  const gateToSpine: Point[] = [
    { x: 250, y: 712 },
    { x: 250, y: 628 },
    { x: 276, y: 602 },
    { x: 298, y: 602 }
  ];

  if (c <= 1 && r <= 5) {
    return [
      ...roadEntry,
      ...gateToSpine,
      { x: 112, y: 602 },
      { x: 98, y: 582 },
      { x: 98, y: targetY },
      { x: targetX, y: targetY }
    ];
  }

  if (c >= 4) {
    return [
      ...roadEntry,
      ...gateToSpine,
      { x: 298, y: 445 },
      { x: 435, y: 445 },
      { x: targetX, y: targetY }
    ];
  }

  return [
    ...roadEntry,
    ...gateToSpine,
    { x: 298, y: targetY },
    { x: targetX, y: targetY }
  ];
}

function buildDepartureWaypoints(targetTileIndex: number, exitRight: boolean): Point[] {
  const r = Math.floor(targetTileIndex / GRID_COLS);
  const c = targetTileIndex % GRID_COLS;
  const startX = c * 100 + 50;
  const startY = r * 100 + 50;

  const roadExit: Point[] = exitRight
    ? [
        { x: 250, y: 764 },
        { x: 642, y: 764 }
      ]
    : [
        { x: 250, y: 734 },
        { x: -42, y: 734 }
      ];

  if (r === 6 && c === 2) {
    return [
      { x: exitRight ? 274 : 226, y: 652 },
      { x: 250, y: 652 },
      { x: 250, y: 710 },
      ...roadExit
    ];
  }

  if (c <= 1 && r <= 5) {
    return [
      { x: startX, y: startY },
      { x: 98, y: startY },
      { x: 98, y: 582 },
      { x: 118, y: 602 },
      { x: 276, y: 602 },
      { x: 250, y: 628 },
      { x: 250, y: 710 },
      ...roadExit
    ];
  }

  return [
    { x: startX, y: startY },
    { x: 298, y: startY },
    { x: 298, y: 602 },
    { x: 276, y: 602 },
    { x: 250, y: 628 },
    { x: 250, y: 710 },
    ...roadExit
  ];
}

export function enqueueTrafficEvents(events: TrafficEvent[], motionAllowed: boolean): void {
  if (!motionAllowed || events.length === 0) return;

  // Cap active simultaneous vehicles to keep map crisp
  const maxQueue = 6;
  events.forEach((ev, idx) => {
    if (vehicles.length >= maxQueue) return;
    const coinFlip = (nextVehicleId + idx) % 2 === 0;
    const pts =
      ev.direction === 'in'
        ? buildArrivalWaypoints(ev.targetTileIndex, coinFlip)
        : buildDepartureWaypoints(ev.targetTileIndex, coinFlip);

    if (pts.length < 2) return;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    const initialAngle = (Math.atan2(dy, dx) * 180) / Math.PI;

    // Stagger vehicles that start near the same time
    const activeDelay = vehicles.length * 0.95 + idx * 0.85;

    vehicles.push({
      id: nextVehicleId++,
      kind: ev.vehicle,
      color: CAR_COLORS[nextVehicleId % CAR_COLORS.length],
      waypoints: pts,
      segIndex: 0,
      segProgress: 0,
      speedPxPerSec: ev.vehicle === 'car' ? 108 : 92,
      delaySec: activeDelay,
      gatePauseDone: ev.direction === 'out',
      pauseRemainingSec: 0,
      x: pts[0].x,
      y: pts[0].y,
      angleDeg: initialAngle,
      opacity: 1
    });
  });
}

export function clearTraffic(): void {
  vehicles.length = 0;
  setBarrierVisualState(false);
  const layer = document.getElementById('layer-traffic');
  if (layer) layer.innerHTML = '';
}

function setBarrierVisualState(open: boolean): void {
  if (barrierOpen === open) return;
  barrierOpen = open;
  const arm = document.getElementById('barrier-arm-group');
  const lamp = document.getElementById('barrier-lamp');
  if (arm) {
    arm.style.transform = open ? 'rotate(-74deg)' : 'rotate(0deg)';
  }
  if (lamp) {
    lamp.setAttribute('fill', open ? '#4ade80' : '#fca5a5');
  }
}

function renderTopDownVehicleSVG(v: ActiveVehicle): string {
  if (v.kind === 'camper') {
    return `
      <g transform="translate(${v.x.toFixed(1)}, ${v.y.toFixed(1)}) rotate(${v.angleDeg.toFixed(1)})" opacity="${v.opacity.toFixed(2)}" filter="url(#softShadow)">
        <rect x="-16" y="-8.5" width="32" height="17" rx="4.5" fill="#f8fafc" stroke="#334155" stroke-width="1.3"/>
        <rect x="6" y="-6.8" width="7" height="13.6" rx="2" fill="#38bdf8" stroke="#0284c7" stroke-width="0.9"/>
        <rect x="-11" y="-5" width="12" height="10" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.8"/>
        <circle cx="15.5" cy="-5.2" r="1.5" fill="#fef08a"/>
        <circle cx="15.5" cy="5.2" r="1.5" fill="#fef08a"/>
      </g>
    `;
  }

  if (v.kind === 'caravan_rig') {
    return `
      <g transform="translate(${v.x.toFixed(1)}, ${v.y.toFixed(1)}) rotate(${v.angleDeg.toFixed(1)})" opacity="${v.opacity.toFixed(2)}" filter="url(#softShadow)">
        <!-- Towed Caravan -->
        <line x1="-8" y1="0" x2="-14" y2="0" stroke="#334155" stroke-width="2"/>
        <rect x="-34" y="-7.8" width="20" height="15.6" rx="4.5" fill="#fefce8" stroke="#475569" stroke-width="1.2"/>
        <rect x="-28" y="-4.5" width="8" height="9" rx="1.5" fill="#bae6fd"/>
        <!-- Tow Car -->
        <rect x="-8" y="-7" width="21" height="14" rx="4" fill="${v.color}" stroke="#1e293b" stroke-width="1.2"/>
        <rect x="2" y="-5.2" width="6.5" height="10.4" rx="1.8" fill="#bae6fd"/>
        <circle cx="12.5" cy="-4.5" r="1.4" fill="#fef08a"/>
        <circle cx="12.5" cy="4.5" r="1.4" fill="#fef08a"/>
      </g>
    `;
  }

  return `
    <g transform="translate(${v.x.toFixed(1)}, ${v.y.toFixed(1)}) rotate(${v.angleDeg.toFixed(1)})" opacity="${v.opacity.toFixed(2)}" filter="url(#softShadow)">
      <rect x="-11" y="-6.8" width="22" height="13.6" rx="4.2" fill="${v.color}" stroke="#1e293b" stroke-width="1.2"/>
      <rect x="1.5" y="-5" width="6" height="10" rx="1.6" fill="#e0f2fe"/>
      <rect x="-7.5" y="-4.8" width="4.5" height="9.6" rx="1.2" fill="#bae6fd" opacity="0.85"/>
      <circle cx="10.5" cy="-4.3" r="1.4" fill="#fef08a"/>
      <circle cx="10.5" cy="4.3" r="1.4" fill="#fef08a"/>
    </g>
  `;
}

export function updateAndRenderTraffic(dtSec: number, gameSpeed: number, motionAllowed: boolean): void {
  const layer = document.getElementById('layer-traffic');
  if (!layer) return;

  if (!motionAllowed) {
    if (vehicles.length > 0 || barrierOpen) {
      clearTraffic();
    }
    return;
  }

  if (gameSpeed <= 0 || vehicles.length === 0) {
    if (vehicles.length === 0 && barrierOpen) {
      setBarrierVisualState(false);
    }
    return;
  }

  const stepDt = dtSec * Math.min(2, Math.max(0.8, gameSpeed));
  let anyNearGate = false;

  for (let i = vehicles.length - 1; i >= 0; i--) {
    const v = vehicles[i];
    if (v.delaySec > 0) {
      v.delaySec -= stepDt;
      continue;
    }

    // Check if near the barrier gate (x ~ 250, y ~ 698)
    if (Math.abs(v.x - 250) < 34 && v.y >= 662 && v.y <= 734) {
      anyNearGate = true;
      if (!v.gatePauseDone && v.y <= 716 && v.y >= 704) {
        v.gatePauseDone = true;
        v.pauseRemainingSec = 0.28;
      }
    }

    if (v.pauseRemainingSec > 0) {
      v.pauseRemainingSec -= stepDt;
      continue;
    }

    const pA = v.waypoints[v.segIndex];
    const pB = v.waypoints[v.segIndex + 1];
    if (!pA || !pB) {
      vehicles.splice(i, 1);
      continue;
    }

    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const segLen = Math.max(1, Math.hypot(dx, dy));
    const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI;

    v.angleDeg = targetAngle;
    v.segProgress += (v.speedPxPerSec * stepDt) / segLen;

    while (v.segProgress >= 1 && v.segIndex < v.waypoints.length - 2) {
      v.segProgress -= 1;
      v.segIndex += 1;
      const nA = v.waypoints[v.segIndex];
      const nB = v.waypoints[v.segIndex + 1];
      v.angleDeg = (Math.atan2(nB.y - nA.y, nB.x - nA.x) * 180) / Math.PI;
    }

    const curA = v.waypoints[v.segIndex];
    const curB = v.waypoints[v.segIndex + 1];
    const clampedT = Math.min(1, v.segProgress);
    v.x = curA.x + (curB.x - curA.x) * clampedT;
    v.y = curA.y + (curB.y - curA.y) * clampedT;

    // Fade in/out slightly on final parking approach
    if (v.segIndex === v.waypoints.length - 2 && clampedT > 0.72) {
      v.opacity = Math.max(0.15, 1 - (clampedT - 0.72) / 0.28);
    }

    if (v.segIndex >= v.waypoints.length - 2 && v.segProgress >= 1) {
      vehicles.splice(i, 1);
    }
  }

  setBarrierVisualState(anyNearGate);

  layer.innerHTML = vehicles
    .filter((v) => v.delaySec <= 0)
    .map(renderTopDownVehicleSVG)
    .join('');
}
