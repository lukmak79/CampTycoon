import { GRID_COLS } from './constants';
import type { BiomePalette } from '../engine/types';

export interface RoadPoint {
  x: number;
  y: number;
}

export interface RoadSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Single source of truth for internal campground roads per biome.
 * Both SVG road rendering and vehicle pathfinding read these exact segments,
 * guaranteeing vehicles never drive across grass or water.
 * All segments are strictly horizontal or vertical along tile seams (multiples of 50/100)
 * and connect to the barrier gate spine at (250, 705) -> (250, 600).
 */
export const BIOME_ROAD_SEGMENTS: Record<BiomePalette['id'], RoadSegment[]> = {
  river: [
    // Gate spine through Parking (6,2)
    { x1: 250, y1: 705, x2: 250, y2: 600 },
    // Southern collector behind Reception, Parking & Sanitary
    { x1: 50, y1: 600, x2: 450, y2: 600 },
    // West parcel lane (serves cols 0 & 1)
    { x1: 100, y1: 600, x2: 100, y2: 150 },
    // Central parcel spine (serves cols 2 & 3)
    { x1: 300, y1: 600, x2: 300, y2: 150 },
    // Upper cross-connector
    { x1: 100, y1: 300, x2: 300, y2: 300 },
    // Free Zone meadow access spur
    { x1: 300, y1: 450, x2: 460, y2: 450 }
  ],

  lake: [
    // Gate spine
    { x1: 250, y1: 705, x2: 250, y2: 600 },
    // Southern peninsula collector
    { x1: 50, y1: 600, x2: 450, y2: 600 },
    // West grove lane (serves cols 0 & 1 up to lakeshore)
    { x1: 100, y1: 600, x2: 100, y2: 150 },
    // Central peninsula lane (serves cols 2 & 3 in rows 3..5)
    { x1: 300, y1: 600, x2: 300, y2: 300 },
    // Marina promenade connecting west lane, central lane & T-Marina pier
    { x1: 100, y1: 300, x2: 400, y2: 300 },
    { x1: 400, y1: 600, x2: 400, y2: 150 },
    { x1: 300, y1: 150, x2: 400, y2: 150 }
  ],

  baltic: [
    // Gate spine
    { x1: 250, y1: 705, x2: 250, y2: 600 },
    // Southern pine collector
    { x1: 50, y1: 600, x2: 550, y2: 600 },
    // Three vertical lanes serving all 6 columns of lower parcel forest (rows 3..6)
    { x1: 100, y1: 600, x2: 100, y2: 300 },
    { x1: 300, y1: 600, x2: 300, y2: 200 },
    { x1: 500, y1: 600, x2: 500, y2: 300 },
    // Horizontal coastal promenade separating beachfront dunes (rows 1..2) from parcels
    { x1: 50, y1: 300, x2: 550, y2: 300 },
    // Upper dune walk behind beach
    { x1: 150, y1: 200, x2: 450, y2: 200 }
  ],

  mountains: [
    // Gate spine
    { x1: 250, y1: 705, x2: 250, y2: 600 },
    // Southern valley collector
    { x1: 50, y1: 600, x2: 450, y2: 600 },
    // West bank parcel lanes (stream occupies col 3 in rows 1..3)
    { x1: 100, y1: 600, x2: 100, y2: 150 },
    { x1: 200, y1: 600, x2: 200, y2: 150 },
    // Rustic Log Bridge crossing over the mountain stream at y=250
    { x1: 100, y1: 250, x2: 400, y2: 250 },
    // Lower valley seam trail south of stream (along y=500 seam)
    { x1: 200, y1: 500, x2: 400, y2: 500 },
    // East wilderness bank seam trail (along x=400 seam)
    { x1: 400, y1: 600, x2: 400, y2: 200 }
  ],

  alps: [
    // Gate spine
    { x1: 250, y1: 705, x2: 250, y2: 600 },
    // Southern terrace collector
    { x1: 50, y1: 600, x2: 550, y2: 600 },
    // Lower west lane (below west fjord arm at rows 1..2, col 0)
    { x1: 100, y1: 600, x2: 100, y2: 350 },
    // Central-west & central-east VIP peninsula boulevards (between twin fjord arms)
    { x1: 200, y1: 600, x2: 200, y2: 150 },
    { x1: 400, y1: 600, x2: 400, y2: 150 },
    // Upper fjord terrace cross-boulevard
    { x1: 200, y1: 200, x2: 400, y2: 200 },
    // Mid-peninsula cross-connector & glamping seam lane
    { x1: 100, y1: 400, x2: 500, y2: 400 },
    { x1: 500, y1: 600, x2: 500, y2: 400 }
  ]
};

function pointKey(p: RoadPoint): string {
  return `${Math.round(p.x)}:${Math.round(p.y)}`;
}

function isHorizontal(s: RoadSegment): boolean {
  return Math.abs(s.y1 - s.y2) < 0.5;
}

function isPointOnSegment(px: number, py: number, s: RoadSegment): boolean {
  const minX = Math.min(s.x1, s.x2) - 0.5;
  const maxX = Math.max(s.x1, s.x2) + 0.5;
  const minY = Math.min(s.y1, s.y2) - 0.5;
  const maxY = Math.max(s.y1, s.y2) + 0.5;
  if (px < minX || px > maxX || py < minY || py > maxY) return false;
  if (isHorizontal(s)) return Math.abs(py - s.y1) < 0.5;
  return Math.abs(px - s.x1) < 0.5;
}

export function isSegmentOnBiomeRoad(
  biomeId: BiomePalette['id'],
  a: RoadPoint,
  b: RoadPoint
): boolean {
  const segs = BIOME_ROAD_SEGMENTS[biomeId] || BIOME_ROAD_SEGMENTS.river;
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  return segs.some(
    (s) =>
      isPointOnSegment(a.x, a.y, s) &&
      isPointOnSegment(b.x, b.y, s) &&
      isPointOnSegment(midX, midY, s)
  );
}

/**
 * Computes an orthogonal path strictly along BIOME_ROAD_SEGMENTS from the gate (250, 705)
 * to the road point nearest to the target tile center, then turns directly into the tile pad.
 */
export function computeRoadRouteFromGate(
  biomeId: BiomePalette['id'],
  targetTileIndex: number
): RoadPoint[] {
  const r = Math.floor(targetTileIndex / GRID_COLS);
  const c = targetTileIndex % GRID_COLS;
  const targetCenter: RoadPoint = { x: c * 100 + 50, y: r * 100 + 50 };
  const gateNode: RoadPoint = { x: 250, y: 705 };

  const segs = BIOME_ROAD_SEGMENTS[biomeId] || BIOME_ROAD_SEGMENTS.river;

  // Find closest perpendicular projection of targetCenter onto any road segment
  let bestProj: RoadPoint = { x: 250, y: 600 };
  let bestDist = Infinity;
  for (const s of segs) {
    const minX = Math.min(s.x1, s.x2);
    const maxX = Math.max(s.x1, s.x2);
    const minY = Math.min(s.y1, s.y2);
    const maxY = Math.max(s.y1, s.y2);
    const projX = Math.max(minX, Math.min(maxX, targetCenter.x));
    const projY = Math.max(minY, Math.min(maxY, targetCenter.y));
    const d = Math.hypot(targetCenter.x - projX, targetCenter.y - projY);
    if (d < bestDist) {
      bestDist = d;
      bestProj = { x: Math.round(projX), y: Math.round(projY) };
    }
  }

  // Collect all vertices: segment endpoints, segment-segment intersections, gateNode, and bestProj
  const nodeMap = new Map<string, RoadPoint>();
  const addNode = (p: RoadPoint): void => {
    nodeMap.set(pointKey(p), { x: Math.round(p.x), y: Math.round(p.y) });
  };

  addNode(gateNode);
  addNode(bestProj);

  for (let i = 0; i < segs.length; i++) {
    const a = segs[i];
    addNode({ x: a.x1, y: a.y1 });
    addNode({ x: a.x2, y: a.y2 });
    for (let j = i + 1; j < segs.length; j++) {
      const b = segs[j];
      const aHoriz = isHorizontal(a);
      const bHoriz = isHorizontal(b);
      if (aHoriz !== bHoriz) {
        const h = aHoriz ? a : b;
        const v = aHoriz ? b : a;
        const ix = v.x1;
        const iy = h.y1;
        if (isPointOnSegment(ix, iy, h) && isPointOnSegment(ix, iy, v)) {
          addNode({ x: ix, y: iy });
        }
      }
    }
  }

  // Build adjacency list by sorting nodes lying on each segment
  const adj = new Map<string, Array<{ to: string; cost: number }>>();
  for (const k of nodeMap.keys()) {
    adj.set(k, []);
  }

  for (const s of segs) {
    const onSeg: RoadPoint[] = [];
    for (const p of nodeMap.values()) {
      if (isPointOnSegment(p.x, p.y, s)) {
        onSeg.push(p);
      }
    }
    onSeg.sort((p1, p2) => (p1.x !== p2.x ? p1.x - p2.x : p1.y - p2.y));
    for (let k = 0; k < onSeg.length - 1; k++) {
      const u = pointKey(onSeg[k]);
      const v = pointKey(onSeg[k + 1]);
      if (u === v) continue;
      const dist = Math.hypot(onSeg[k + 1].x - onSeg[k].x, onSeg[k + 1].y - onSeg[k].y);
      adj.get(u)!.push({ to: v, cost: dist });
      adj.get(v)!.push({ to: u, cost: dist });
    }
  }

  // Dijkstra from gateNode to bestProj
  const startK = pointKey(gateNode);
  const goalK = pointKey(bestProj);
  const distMap = new Map<string, number>();
  const prevMap = new Map<string, string>();
  const visited = new Set<string>();

  for (const k of nodeMap.keys()) distMap.set(k, Infinity);
  distMap.set(startK, 0);

  while (visited.size < nodeMap.size) {
    let curK: string | null = null;
    let curD = Infinity;
    for (const [k, d] of distMap.entries()) {
      if (!visited.has(k) && d < curD) {
        curD = d;
        curK = k;
      }
    }
    if (!curK || curK === goalK) break;
    visited.add(curK);

    for (const edge of adj.get(curK) || []) {
      if (visited.has(edge.to)) continue;
      const nd = curD + edge.cost;
      if (nd < (distMap.get(edge.to) ?? Infinity)) {
        distMap.set(edge.to, nd);
        prevMap.set(edge.to, curK);
      }
    }
  }

  const rawPath: RoadPoint[] = [];
  let walk: string | undefined = goalK;
  while (walk) {
    const pt = nodeMap.get(walk);
    if (pt) rawPath.unshift(pt);
    if (walk === startK) break;
    walk = prevMap.get(walk);
  }

  if (rawPath.length === 0 || pointKey(rawPath[0]) !== startK) {
    rawPath.unshift(gateNode);
  }

  // Simplify collinear consecutive road segments while keeping the final curb->pad turn distinct
  const simplified: RoadPoint[] = [];
  for (const pt of rawPath) {
    if (simplified.length >= 2) {
      const p1 = simplified[simplified.length - 2];
      const p2 = simplified[simplified.length - 1];
      const sameX = Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p2.x - pt.x) < 0.5;
      const sameY = Math.abs(p1.y - p2.y) < 0.5 && Math.abs(p2.y - pt.y) < 0.5;
      if (sameX || sameY) {
        simplified[simplified.length - 1] = pt;
        continue;
      }
    }
    simplified.push(pt);
  }

  // Append final short driveway pull-in into the target tile pad
  const last = simplified[simplified.length - 1];
  if (Math.hypot(targetCenter.x - last.x, targetCenter.y - last.y) > 2) {
    simplified.push(targetCenter);
  }

  return simplified;
}
