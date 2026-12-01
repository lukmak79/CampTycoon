import { GRID_COLS } from '../config/constants';
import { computeRoadRouteFromGate } from '../config/roadNetworks';
import { ENTRANCE_ROW, PARKING_COL } from '../engine/state';
import type { TrafficEvent } from '../engine/simulation';
import type { BiomePalette } from '../engine/types';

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

const GATE_X = PARKING_COL * 100 + 50; // 350 on 7x9
const ROAD_LOWER_LANE_Y = 864;
const ROAD_UPPER_LANE_Y = 834;
const GATE_STOP_Y = 812;

let nextVehicleId = 1;
const vehicles: ActiveVehicle[] = [];
let barrierOpen = false;
let activeBiomeId: BiomePalette['id'] = 'river';

export function setActiveTrafficBiome(biomeId: BiomePalette['id']): void {
  activeBiomeId = biomeId;
}

export function buildArrivalWaypoints(
  targetTileIndex: number,
  fromLeft: boolean,
  biomeId: BiomePalette['id'] = activeBiomeId
): Point[] {
  const r = Math.floor(targetTileIndex / GRID_COLS);
  const c = targetTileIndex % GRID_COLS;

  const roadEntry: Point[] = fromLeft
    ? [
        { x: -38, y: ROAD_LOWER_LANE_Y },
        { x: GATE_X, y: ROAD_LOWER_LANE_Y }
      ]
    : [
        { x: 738, y: ROAD_UPPER_LANE_Y },
        { x: GATE_X, y: ROAD_UPPER_LANE_Y }
      ];

  // Parking tile (r=7, c=3 => index 52)
  if (r === ENTRANCE_ROW && c === PARKING_COL) {
    const bayX = fromLeft ? GATE_X - 26 : GATE_X + 26;
    const bayY = fromLeft ? 744 : 758;
    return [
      ...roadEntry,
      { x: GATE_X, y: GATE_STOP_Y },
      { x: GATE_X, y: 750 },
      { x: bayX, y: bayY }
    ];
  }

  const internalRoute = computeRoadRouteFromGate(biomeId, targetTileIndex);
  return [...roadEntry, { x: GATE_X, y: GATE_STOP_Y }, ...internalRoute];
}

export function buildDepartureWaypoints(
  targetTileIndex: number,
  exitRight: boolean,
  biomeId: BiomePalette['id'] = activeBiomeId
): Point[] {
  const r = Math.floor(targetTileIndex / GRID_COLS);
  const c = targetTileIndex % GRID_COLS;

  const roadExit: Point[] = exitRight
    ? [
        { x: GATE_X, y: ROAD_LOWER_LANE_Y },
        { x: 742, y: ROAD_LOWER_LANE_Y }
      ]
    : [
        { x: GATE_X, y: ROAD_UPPER_LANE_Y },
        { x: -42, y: ROAD_UPPER_LANE_Y }
      ];

  if (r === ENTRANCE_ROW && c === PARKING_COL) {
    return [
      { x: exitRight ? GATE_X + 24 : GATE_X - 24, y: 752 },
      { x: GATE_X, y: 752 },
      { x: GATE_X, y: 810 },
      ...roadExit
    ];
  }

  const internalReversed = [...computeRoadRouteFromGate(biomeId, targetTileIndex)].reverse();
  return [...internalReversed, { x: GATE_X, y: 810 }, ...roadExit];
}

export function enqueueTrafficEvents(events: TrafficEvent[], motionAllowed: boolean): void {
  if (!motionAllowed || events.length === 0) return;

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
    const activeDelay = vehicles.length * 0.95 + idx * 0.85;

    vehicles.push({
      id: nextVehicleId++,
      kind: ev.vehicle,
      color: CAR_COLORS[nextVehicleId % CAR_COLORS.length],
      waypoints: pts,
      segIndex: 0,
      segProgress: 0,
      speedPxPerSec: ev.vehicle === 'car' ? 112 : 95,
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
        <line x1="-8" y1="0" x2="-14" y2="0" stroke="#334155" stroke-width="2"/>
        <rect x="-34" y="-7.8" width="20" height="15.6" rx="4.5" fill="#fefce8" stroke="#475569" stroke-width="1.2"/>
        <rect x="-28" y="-4.5" width="8" height="9" rx="1.5" fill="#bae6fd"/>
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

export interface VehicleRenderSnapshot {
  id: number;
  kind: TrafficEvent['vehicle'];
  color: string;
  x: number;
  y: number;
  angleDeg: number;
  opacity: number;
}

export function getVisibleVehiclesSnapshot(): VehicleRenderSnapshot[] {
  return vehicles
    .filter((v) => v.delaySec <= 0)
    .map((v) => ({
      id: v.id,
      kind: v.kind,
      color: v.color,
      x: v.x,
      y: v.y,
      angleDeg: v.angleDeg,
      opacity: v.opacity
    }));
}

export function isBarrierGateOpen(): boolean {
  return barrierOpen;
}

export function updateAndRenderTraffic(dtSec: number, gameSpeed: number, motionAllowed: boolean): void {
  const layer = document.getElementById('layer-traffic');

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

    if (Math.abs(v.x - GATE_X) < 34 && v.y >= 762 && v.y <= 834) {
      anyNearGate = true;
      if (!v.gatePauseDone && v.y <= 816 && v.y >= 804) {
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

    if (v.segIndex === v.waypoints.length - 2 && clampedT > 0.72) {
      v.opacity = Math.max(0.15, 1 - (clampedT - 0.72) / 0.28);
    }

    if (v.segIndex >= v.waypoints.length - 2 && v.segProgress >= 1) {
      vehicles.splice(i, 1);
    }
  }

  setBarrierVisualState(anyNearGate);

  if (layer) {
    layer.innerHTML = vehicles
      .filter((v) => v.delaySec <= 0)
      .map(renderTopDownVehicleSVG)
      .join('');
  }
}
