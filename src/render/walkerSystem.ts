import { getCampEventMetrics } from '../config/eventsAndReviews';
import { BIOME_ROAD_SEGMENTS, type RoadSegment } from '../config/roadNetworks';
import { formatMoney, getOwnerAddress } from '../engine/economy';
import { countActiveGuests } from '../engine/simulation';
import type { BiomePalette, GameState } from '../engine/types';

interface StrollingWalker {
  id: number;
  segIdx: number;
  t: number;
  dir: 1 | -1;
  speedPxPerSec: number;
  hatColor: string;
  shirtColor: string;
  bobPhase: number;
  x: number;
  y: number;
}

export interface ActiveWalkerTip {
  walkerId: number;
  label: string;
  cashBonus: number;
  ratingBonus: number;
  ttlSec: number;
}

const HAT_COLORS = ['#fde047', '#f97316', '#38bdf8', '#f43f5e', '#4ade80', '#e879f9'];
const SHIRT_COLORS = ['#0284c7', '#16a34a', '#dc2626', '#9333ea', '#d97706', '#0d9488'];

let walkers: StrollingWalker[] = [];
let activeBiome: BiomePalette['id'] = 'river';
let activeTip: ActiveWalkerTip | null = null;
let tipCooldownSec = 55;
let nextWalkerId = 1;

export function clearWalkers(): void {
  walkers = [];
  activeTip = null;
  tipCooldownSec = 55;
  const layer = document.getElementById('layer-walkers');
  if (layer) layer.innerHTML = '';
  const tipBtn = document.getElementById('walker-tip-btn') as HTMLButtonElement | null;
  if (tipBtn) tipBtn.hidden = true;
}

function getWalkableSegments(biomeId: BiomePalette['id']): RoadSegment[] {
  // Exclude the gate entry spine (idx 0) so walkers stroll inside the camp lanes
  const all = BIOME_ROAD_SEGMENTS[biomeId] || BIOME_ROAD_SEGMENTS.river;
  return all.length > 1 ? all.slice(1) : all;
}

function syncWalkerPopulation(targetCount: number, segs: RoadSegment[]): void {
  while (walkers.length > targetCount) {
    const removed = walkers.pop();
    if (removed && activeTip?.walkerId === removed.id) {
      activeTip = null;
    }
  }

  while (walkers.length < targetCount && segs.length > 0) {
    const id = nextWalkerId++;
    const segIdx = id % segs.length;
    const t = 0.2 + ((id * 37) % 60) / 100;
    const s = segs[segIdx];
    walkers.push({
      id,
      segIdx,
      t,
      dir: id % 2 === 0 ? 1 : -1,
      speedPxPerSec: 22 + (id % 4) * 4,
      hatColor: HAT_COLORS[id % HAT_COLORS.length],
      shirtColor: SHIRT_COLORS[(id + 2) % SHIRT_COLORS.length],
      bobPhase: id * 1.3,
      x: s.x1 + (s.x2 - s.x1) * t,
      y: s.y1 + (s.y2 - s.y1) * t
    });
  }
}

function spawnWalkerTip(state: GameState): void {
  if (walkers.length === 0) return;
  const w = walkers[Math.floor(Math.random() * walkers.length)];
  const m = getCampEventMetrics(state);
  const cash = Math.max(
    35,
    Math.round(((40 + m.extraBuildingLevels * 4 + m.activeGuests * 3) * m.prestigeMult) / 10) * 10
  );

  const roll = Math.random();
  if (roll < 0.7) {
    activeTip = {
      walkerId: w.id,
      label: `Super klimat! Napiwek +${formatMoney(cash)}`,
      cashBonus: cash,
      ratingBonus: 0,
      ttlSec: 12
    };
  } else {
    const smallCash = Math.max(25, Math.round(cash * 0.55));
    activeTip = {
      walkerId: w.id,
      label: `Piątka dla gospodarza! +0.03 oceny i +${formatMoney(smallCash)}`,
      cashBonus: smallCash,
      ratingBonus: 0.03,
      ttlSec: 12
    };
  }
}

export function claimActiveWalkerTip(
  state: GameState
): { ok: boolean; message: string; xPct: number; yPct: number } | null {
  if (!activeTip) return null;
  const tip = activeTip;
  const w = walkers.find((item) => item.id === tip.walkerId);
  activeTip = null;
  tipCooldownSec = 65 + Math.random() * 35;

  const tipBtn = document.getElementById('walker-tip-btn') as HTMLButtonElement | null;
  if (tipBtn) tipBtn.hidden = true;

  state.money += tip.cashBonus;
  state.stats.totalRevenue += tip.cashBonus;
  state.stats.walkerTipsCollected = (state.stats.walkerTipsCollected || 0) + 1;
  if (tip.ratingBonus > 0) {
    state.rating = Math.min(5.0, Number((state.rating + tip.ratingBonus).toFixed(2)));
  }

  const owner = getOwnerAddress(state);
  return {
    ok: true,
    message:
      tip.ratingBonus > 0
        ? `Gość pozdrawia Cię na alejce, ${owner}: +${formatMoney(tip.cashBonus)} i +${tip.ratingBonus} oceny!`
        : `Odebrano napiwek od spacerowicza, ${owner}: +${formatMoney(tip.cashBonus)}!`,
    xPct: w ? (w.x / 700) * 100 : 50,
    yPct: w ? (w.y / 900) * 100 : 50
  };
}

export interface WalkerRenderSnapshot {
  id: number;
  x: number;
  y: number;
  dir: 1 | -1;
  hatColor: string;
  shirtColor: string;
  bobPhase: number;
}

export function getWalkersSnapshot(): WalkerRenderSnapshot[] {
  return walkers.map((w) => ({
    id: w.id,
    x: w.x,
    y: w.y,
    dir: w.dir,
    hatColor: w.hatColor,
    shirtColor: w.shirtColor,
    bobPhase: w.bobPhase
  }));
}

export function getActiveWalkerTipWorldAnchor(): {
  label: string;
  mapX: number;
  mapY: number;
} | null {
  if (!activeTip) return null;
  const carrier = walkers.find((w) => w.id === activeTip!.walkerId);
  if (!carrier) return null;
  return {
    label: activeTip.label,
    mapX: carrier.x,
    mapY: carrier.y
  };
}

export function updateAndRenderWalkers(
  state: GameState,
  biomeId: BiomePalette['id'],
  dtSec: number,
  gameSpeed: number,
  motionAllowed: boolean
): void {
  const layer = document.getElementById('layer-walkers');
  const tipBtn = document.getElementById('walker-tip-btn') as HTMLButtonElement | null;

  if (activeBiome !== biomeId) {
    activeBiome = biomeId;
    clearWalkers();
  }

  const guests = countActiveGuests(state);
  if (!motionAllowed || guests <= 0) {
    if (walkers.length > 0 || activeTip) clearWalkers();
    return;
  }

  const segs = getWalkableSegments(biomeId);
  const desiredCount = Math.min(7, Math.max(2, Math.floor(guests / 2)));
  syncWalkerPopulation(desiredCount, segs);

  if (gameSpeed > 0) {
    const stepDt = dtSec * Math.min(2, Math.max(0.8, gameSpeed));

    for (const w of walkers) {
      const s = segs[w.segIdx % segs.length];
      const len = Math.max(20, Math.hypot(s.x2 - s.x1, s.y2 - s.y1));
      w.bobPhase += stepDt * 6;
      w.t += (w.dir * w.speedPxPerSec * stepDt) / len;

      if (w.t >= 1 || w.t <= 0) {
        const endX = w.t >= 1 ? s.x2 : s.x1;
        const endY = w.t >= 1 ? s.y2 : s.y1;
        w.t = Math.max(0, Math.min(1, w.t));

        // Pick another connected segment at this junction if available, otherwise turn around
        const connected: Array<{ idx: number; startAt1: boolean }> = [];
        segs.forEach((cand, idx) => {
          if (idx === w.segIdx) return;
          if (Math.hypot(cand.x1 - endX, cand.y1 - endY) < 4) {
            connected.push({ idx, startAt1: true });
          } else if (Math.hypot(cand.x2 - endX, cand.y2 - endY) < 4) {
            connected.push({ idx, startAt1: false });
          }
        });

        if (connected.length > 0) {
          const pick = connected[Math.floor(Math.random() * connected.length)];
          w.segIdx = pick.idx;
          w.t = pick.startAt1 ? 0.02 : 0.98;
          w.dir = pick.startAt1 ? 1 : -1;
        } else {
          w.dir = w.dir === 1 ? -1 : 1;
        }
      }

      const cur = segs[w.segIdx % segs.length];
      w.x = cur.x1 + (cur.x2 - cur.x1) * w.t;
      w.y = cur.y1 + (cur.y2 - cur.y1) * w.t;
    }

    if (activeTip) {
      activeTip.ttlSec -= dtSec;
      if (activeTip.ttlSec <= 0) {
        activeTip = null;
        tipCooldownSec = 60 + Math.random() * 30;
      }
    } else {
      tipCooldownSec -= dtSec;
      if (tipCooldownSec <= 0) {
        spawnWalkerTip(state);
      }
    }
  }

  if (layer) {
    layer.innerHTML = walkers
      .map((w) => {
        const bobY = Math.sin(w.bobPhase) * 1.4;
        const offsetSide = w.dir === 1 ? 4.5 : -4.5;
        return `
          <g transform="translate(${(w.x + offsetSide).toFixed(1)}, ${(w.y + bobY).toFixed(1)})" filter="url(#softShadow)">
            <ellipse cx="0" cy="4" rx="5.5" ry="3.2" fill="rgba(15,23,42,0.32)"/>
            <circle cx="0" cy="0" r="5.2" fill="${w.shirtColor}" stroke="#ffffff" stroke-width="1.1"/>
            <circle cx="0" cy="-2.2" r="3.6" fill="${w.hatColor}" stroke="#1e293b" stroke-width="0.9"/>
          </g>
        `;
      })
      .join('');
  }

  if (tipBtn) {
    const carrier = activeTip ? walkers.find((w) => w.id === activeTip!.walkerId) : undefined;
    if (activeTip && carrier) {
      tipBtn.hidden = false;
      tipBtn.textContent = activeTip.label;
      tipBtn.style.left = `${Math.max(14, Math.min(86, (carrier.x / 700) * 100)).toFixed(1)}%`;
      tipBtn.style.top = `${Math.max(10, Math.min(86, ((carrier.y - 22) / 900) * 100)).toFixed(1)}%`;
    } else {
      tipBtn.hidden = true;
    }
  }
}
