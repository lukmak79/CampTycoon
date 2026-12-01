import { BUILDINGS } from './buildings';
import {
  formatMoney,
  getCurrentLocation,
  getNextLocation,
  getOwnerAddress,
  getReceptionLevel,
  getSanitaryCapacityStats
} from '../engine/economy';
import type { GameState } from '../engine/types';

export interface PhaseStepDef {
  label: string;
  done: boolean;
}

export interface PhaseMilestoneStatus {
  phaseNumber: 1 | 2 | 3;
  phaseTitle: string;
  steps: [PhaseStepDef, PhaseStepDef, PhaseStepDef];
  completedSteps: number;
  totalSteps: 3;
  chestId: string;
  chestReward: number;
  chestReady: boolean;
  allPhasesClaimedOnLevel: boolean;
}

function getPhaseChestId(worldLevel: number, phaseNum: 1 | 2 | 3): string {
  return `lv${worldLevel}_phase${phaseNum}`;
}

function buildPhaseSteps(state: GameState, phaseNum: 1 | 2 | 3): [PhaseStepDef, PhaseStepDef, PhaseStepDef] {
  const loc = getCurrentLocation(state);
  const nextLoc = getNextLocation(state);
  const parcelCount = state.grid.filter(
    (t) => t.building && BUILDINGS[t.building.type].isParcel
  ).length;
  const freeOrGlampCount = state.grid.filter(
    (t) => t.building && (t.building.type === 'free_meadow' || t.building.type === 'glamping')
  ).length;
  const hasFoodOrShop = state.grid.some(
    (t) =>
      t.building &&
      !t.building.broken &&
      (t.building.type === 'bar' ||
        t.building.type === 'restaurant' ||
        t.building.type === 'shop')
  );
  const recLvl = getReceptionLevel(state);
  const totalUpgradesOnMap = state.grid.reduce(
    (sum, t) => sum + (t.building ? Math.max(0, t.building.level - 1) : 0),
    0
  );
  const sanCap = getSanitaryCapacityStats(state).capacity;

  if (phaseNum === 1) {
    return [
      { label: 'Posiadaj min. 3 Parcele', done: parcelCount >= 3 },
      { label: 'Rozbuduj łąkę lub domki (min. 3 działki)', done: freeOrGlampCount >= 3 },
      { label: 'Otwórz Bar, Restaurację lub Sklepik', done: hasFoodOrShop }
    ];
  }

  if (phaseNum === 2) {
    const targetRating = Number(Math.min(4.4, 3.8 + (loc.level - 1) * 0.12).toFixed(1));
    return [
      { label: 'Ulepsz Recepcję do Lvl 2', done: recLvl >= 2 },
      {
        label: 'Wykonaj min. 3 ulepszenia obiektów',
        done: Math.max(state.stats.upgradesDone || 0, totalUpgradesOnMap) >= 3
      },
      { label: `Osiągnij ocenę min. ${targetRating.toFixed(1)}`, done: state.rating >= targetRating }
    ];
  }

  const finalRating = nextLoc ? nextLoc.reqRating : 4.75;
  return [
    {
      label: 'Posiadaj min. 6 działek noclegowych',
      done: parcelCount + freeOrGlampCount >= 6
    },
    { label: 'Przepustowość łazienek min. 14 osób', done: sanCap >= 14 },
    { label: `Osiągnij ocenę min. ${finalRating.toFixed(2)}`, done: state.rating >= finalRating }
  ];
}

function getPhaseRewardAmount(state: GameState, phaseNum: 1 | 2 | 3): number {
  const mult = getCurrentLocation(state).costMult;
  const base = phaseNum === 1 ? 650 : phaseNum === 2 ? 1150 : 1850;
  return Math.round((base * mult) / 50) * 50;
}

export function getPhaseStatus(state: GameState): PhaseMilestoneStatus {
  const claimed = new Set(state.claimedPhaseChests || []);
  const lvl = state.worldLevel || 1;

  const titles: Record<1 | 2 | 3, string> = {
    1: 'Rozruch pola',
    2: 'Rozbudowa kurortu',
    3: 'Gotowość ekspansji'
  };

  for (const p of [1, 2, 3] as const) {
    const cId = getPhaseChestId(lvl, p);
    if (!claimed.has(cId)) {
      const steps = buildPhaseSteps(state, p);
      const completedSteps = steps.filter((s) => s.done).length;
      return {
        phaseNumber: p,
        phaseTitle: titles[p],
        steps,
        completedSteps,
        totalSteps: 3,
        chestId: cId,
        chestReward: getPhaseRewardAmount(state, p),
        chestReady: completedSteps >= 3,
        allPhasesClaimedOnLevel: false
      };
    }
  }

  const steps3 = buildPhaseSteps(state, 3);
  return {
    phaseNumber: 3,
    phaseTitle: titles[3],
    steps: steps3,
    completedSteps: 3,
    totalSteps: 3,
    chestId: getPhaseChestId(lvl, 3),
    chestReward: getPhaseRewardAmount(state, 3),
    chestReady: false,
    allPhasesClaimedOnLevel: true
  };
}

export function claimReadyPhaseChest(
  state: GameState
): { ok: boolean; reward: number; message: string } | null {
  const status = getPhaseStatus(state);
  if (!status.chestReady || status.allPhasesClaimedOnLevel) {
    return null;
  }
  if (!Array.isArray(state.claimedPhaseChests)) {
    state.claimedPhaseChests = [];
  }
  if (state.claimedPhaseChests.includes(status.chestId)) {
    return null;
  }

  state.claimedPhaseChests.push(status.chestId);
  state.money += status.chestReward;
  state.stats.totalRevenue += status.chestReward;

  const owner = getOwnerAddress(state);
  return {
    ok: true,
    reward: status.chestReward,
    message: `Otwarto Skrzynię Etapu ${status.phaseNumber}/3, ${owner}! Premia +${formatMoney(status.chestReward)}!`
  };
}
