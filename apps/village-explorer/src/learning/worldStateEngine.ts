import { db, QuestProgressRecord, VillageWorldStateRecord } from '../storage/db';
import { eventBus } from '../game/eventBus';
import { AllowlistedEffect } from './curriculum/packSchema';

export interface VillageWorldState {
  water: number;
  power: number;
  cropYield: number;
  coins: number;
  riceInventoryKg: number;
  millRevenueInr: number;
  flags: Record<string, boolean>;
  entityStates: Record<string, string>;
  isNightMode: boolean;
}

export interface SolarEvaluationInput {
  timeHour: number;
  cleanlinessPercent: number;
  ratedPowerW?: number;
}

export interface SolarEvaluationResult {
  passed: boolean;
  powerW: number;
  ledBulbsPowered: number;
  canRunPump: boolean;
}

export interface TankEvaluationInput {
  standHeightM: number;
  waterDepthM: number;
}

export interface TankEvaluationResult {
  passed: boolean;
  pressureKPa: number;
  exitVelocityMs: number;
  dailyLitresEstimate: number;
}

export const ALLOWLISTED_TARGETS = new Set<string>([
  'village_lights',
  'pump_01',
  'farm_irrigation',
  'solar_array',
]);

export function evaluateSolarOutput(
  input: SolarEvaluationInput,
  minPowerW: number = 300
): SolarEvaluationResult {
  const ratedPowerW = input.ratedPowerW ?? 500;
  const normalizedTime = (input.timeHour - 6) / 12;
  const sunAngleRad = normalizedTime * Math.PI;
  const sinAngle = Math.max(0, Math.sin(sunAngleRad));
  const powerW = Math.round(ratedPowerW * sinAngle * (input.cleanlinessPercent / 100));
  const ledBulbsPowered = Math.floor(powerW / 15);
  const canRunPump = powerW >= minPowerW;
  return {
    passed: canRunPump,
    powerW,
    ledBulbsPowered,
    canRunPump,
  };
}

export function evaluateTankSizing(
  input: TankEvaluationInput,
  minPressureKPa: number = 65
): TankEvaluationResult {
  const totalHeadM = input.standHeightM + input.waterDepthM;
  const pressureKPa = Math.round((1000 * 9.8 * totalHeadM) / 1000);
  const exitVelocityMs = Math.round(Math.sqrt(2 * 9.8 * totalHeadM) * 10) / 10;
  const dailyLitresEstimate = Math.round(input.waterDepthM * 220);
  return {
    passed: pressureKPa >= minPressureKPa && dailyLitresEstimate >= 600,
    pressureKPa,
    exitVelocityMs,
    dailyLitresEstimate,
  };
}

export const EVALUATOR_REGISTRY = {
  solarOutput: (metrics: Record<string, number>, target: Record<string, number>) => {
    if (typeof metrics.powerW === 'number') {
      return metrics.powerW >= (target.minPowerW ?? 300);
    }
    return evaluateSolarOutput(
      {
        timeHour: metrics.timeHour ?? 12,
        cleanlinessPercent: metrics.cleanlinessPercent ?? 90,
      },
      target.minPowerW ?? 300
    ).passed;
  },
  tankSizing: (metrics: Record<string, number>, target: Record<string, number>) => {
    const minPressure = target.minPressureKPa ?? 65;
    if (typeof metrics.pressureKPa === 'number' && typeof metrics.dailyLitresEstimate === 'number') {
      return metrics.pressureKPa >= minPressure && metrics.dailyLitresEstimate >= (target.dailyLitres ?? 600);
    }
    return evaluateTankSizing(
      {
        standHeightM: metrics.standHeightM ?? 6,
        waterDepthM: metrics.waterDepthM ?? 3,
      },
      minPressure
    ).passed;
  },
  farmYield: (metrics: Record<string, number>, target: Record<string, number>) => {
    return (metrics.yieldScore ?? 0) >= (target.minYield ?? 70);
  },
} as const;

export function createInitialWorldState(): VillageWorldState {
  return {
    water: 40,
    power: 0,
    cropYield: 50,
    coins: 100,
    riceInventoryKg: 0,
    millRevenueInr: 0,
    flags: {
      'solar.installed': false,
      'tank.full': false,
      'rice_mill.delivered': false,
    },
    entityStates: {
      village_lights: 'unlit',
      pump_01: 'idle',
      farm_irrigation: 'dry',
    },
    isNightMode: false,
  };
}

const isIndexedDbAvailable = () => typeof indexedDB !== 'undefined';

let memWorldState: VillageWorldState = createInitialWorldState();
const memQuestState = new Map<string, QuestProgressRecord>();

export const worldStateEngine = {
  async getState(): Promise<VillageWorldState> {
    if (!isIndexedDbAvailable()) {
      return {
        ...memWorldState,
        flags: { ...memWorldState.flags },
        entityStates: { ...memWorldState.entityStates },
      };
    }
    try {
      const rec = await db.worldState.get('current');
      if (!rec) return createInitialWorldState();
      const loaded: VillageWorldState = {
        water: rec.water,
        power: rec.power,
        cropYield: rec.cropYield,
        coins: rec.coins,
        riceInventoryKg: rec.riceInventoryKg ?? 0,
        millRevenueInr: rec.millRevenueInr ?? 0,
        flags: { ...rec.flags },
        entityStates: { ...rec.entityStates },
        isNightMode: rec.isNightMode,
      };
      memWorldState = loaded;
      return loaded;
    } catch {
      return {
        ...memWorldState,
        flags: { ...memWorldState.flags },
        entityStates: { ...memWorldState.entityStates },
      };
    }
  },

  async saveState(next: VillageWorldState): Promise<VillageWorldState> {
    const cloned: VillageWorldState = {
      ...next,
      flags: { ...next.flags },
      entityStates: { ...next.entityStates },
    };
    memWorldState = cloned;

    if (isIndexedDbAvailable()) {
      try {
        const rec: VillageWorldStateRecord = {
          id: 'current',
          ...cloned,
          updatedAt: Date.now(),
        };
        await db.worldState.put(rec);
      } catch (err) {
        console.warn('[WorldStateEngine] Failed to persist worldState:', err);
      }
    }

    eventBus.emit('world:state-updated', cloned);
    return cloned;
  },

  async resetForTesting(): Promise<void> {
    memWorldState = createInitialWorldState();
    memQuestState.clear();
    if (isIndexedDbAvailable()) {
      try {
        await db.worldState.clear();
        await db.questState.clear();
      } catch {}
    }
  },

  async setNightMode(isNightMode: boolean): Promise<VillageWorldState> {
    const current = await this.getState();
    return this.saveState({ ...current, isNightMode });
  },

  async applyEffects(effects: AllowlistedEffect[]): Promise<VillageWorldState> {
    const current = await this.getState();
    const next: VillageWorldState = {
      ...current,
      flags: { ...current.flags },
      entityStates: { ...current.entityStates },
    };

    const changedEntities: Array<{ target: string; state: string }> = [];
    const spawnedEvents: string[] = [];

    for (const eff of effects) {
      if (eff.effect === 'setFlag') {
        next.flags[eff.flag] = eff.value;
      } else if (eff.effect === 'setEntityState') {
        if (!ALLOWLISTED_TARGETS.has(eff.target)) {
          console.warn(`[WorldStateEngine] Rejected non-allowlisted target: ${eff.target}`);
          continue;
        }
        if (next.entityStates[eff.target] !== eff.state) {
          next.entityStates[eff.target] = eff.state;
          changedEntities.push({ target: eff.target, state: eff.state });
        }
      } else if (eff.effect === 'spawnEvent') {
        spawnedEvents.push(eff.event);
      }
    }

    const saved = await this.saveState(next);
    changedEntities.forEach((c) => eventBus.emit('world:entity-state-changed', c));
    spawnedEvents.forEach((ev) => eventBus.emit('world:event-spawned', { event: ev }));
    return saved;
  },

  /**
   * Deterministic Solar Lab -> Village Lights & Water Pump reaction.
   * Idempotent: repeated completion does not duplicate water/crop bonuses.
   */
  async applySolarOutcome(
    input: SolarEvaluationInput
  ): Promise<{ evaluation: SolarEvaluationResult; state: VillageWorldState; newlyInstalled: boolean }> {
    const evaluation = evaluateSolarOutput(input, 300);
    const current = await this.getState();

    if (!evaluation.passed) {
      eventBus.emit('world:event-spawned', { event: 'solar.insufficient.power' });
      return { evaluation, state: current, newlyInstalled: false };
    }

    const alreadyInstalled = Boolean(current.flags['solar.installed']);
    const next: VillageWorldState = {
      ...current,
      power: evaluation.powerW,
      water: alreadyInstalled ? current.water : Math.min(100, current.water + 30),
      flags: {
        ...current.flags,
        'solar.installed': true,
      },
      entityStates: {
        ...current.entityStates,
        village_lights: 'powered',
        pump_01: 'running',
      },
    };

    const saved = await this.saveState(next);
    if (!alreadyInstalled || current.entityStates.village_lights !== 'powered') {
      eventBus.emit('world:entity-state-changed', { target: 'village_lights', state: 'powered' });
    }
    if (!alreadyInstalled || current.entityStates.pump_01 !== 'running') {
      eventBus.emit('world:entity-state-changed', { target: 'pump_01', state: 'running' });
    }
    if (!alreadyInstalled) {
      eventBus.emit('world:event-spawned', { event: 'solar.grid.activated' });
    }

    return { evaluation, state: saved, newlyInstalled: !alreadyInstalled };
  },

  async applyTankOutcome(
    input: TankEvaluationInput
  ): Promise<{ evaluation: TankEvaluationResult; state: VillageWorldState; newlyCompleted: boolean }> {
    const evaluation = evaluateTankSizing(input, 65);
    const current = await this.getState();

    if (!evaluation.passed) {
      eventBus.emit('world:event-spawned', { event: 'tank.low.pressure' });
      return { evaluation, state: current, newlyCompleted: false };
    }

    const alreadyFull = Boolean(current.flags['tank.full']);
    const next: VillageWorldState = {
      ...current,
      water: alreadyFull ? current.water : Math.min(100, current.water + 25),
      cropYield: alreadyFull ? current.cropYield : Math.min(100, current.cropYield + 20),
      flags: {
        ...current.flags,
        'tank.full': true,
      },
      entityStates: {
        ...current.entityStates,
        farm_irrigation: 'active',
      },
    };

    const saved = await this.saveState(next);
    if (!alreadyFull) {
      eventBus.emit('world:entity-state-changed', { target: 'farm_irrigation', state: 'active' });
      eventBus.emit('world:event-spawned', { event: 'tank.irrigation.ready' });
    }
    return { evaluation, state: saved, newlyCompleted: !alreadyFull };
  },

  async getQuestProgress(questId: string): Promise<QuestProgressRecord | null> {
    if (!isIndexedDbAvailable()) {
      return memQuestState.get(questId) || null;
    }
    try {
      return (await db.questState.get(questId)) || memQuestState.get(questId) || null;
    } catch {
      return memQuestState.get(questId) || null;
    }
  },

  async recordQuestResult(questId: string, passed: boolean): Promise<QuestProgressRecord> {
    const existing = await this.getQuestProgress(questId);
    const record: QuestProgressRecord = {
      questId,
      status: passed ? 'completed' : existing?.status === 'completed' ? 'completed' : 'failed',
      attempts: (existing?.attempts ?? 0) + 1,
      updatedAt: Date.now(),
    };
    memQuestState.set(questId, record);
    if (isIndexedDbAvailable()) {
      try {
        await db.questState.put(record);
      } catch {}
    }
    return record;
  },

  /**
   * Connects Rice Mill Environment output into Village Inventory & Economy.
   */
  async applyRiceMillDelivery(params: {
    riceProducedKg: number;
    brokenRiceKg: number;
  }): Promise<VillageWorldState> {
    const current = await this.getState();
    const totalRice = Math.max(0, Math.round(params.riceProducedKg + params.brokenRiceKg * 0.5));
    if (totalRice <= 0) return current;

    const next: VillageWorldState = {
      ...current,
      riceInventoryKg: current.riceInventoryKg + totalRice,
      flags: {
        ...current.flags,
        'rice_mill.delivered': true,
      },
    };
    const saved = await this.saveState(next);
    eventBus.emit('world:event-spawned', { event: 'rice_mill.batch.delivered' });
    return saved;
  },

  /**
   * Sells Rice Mill inventory at the Village Market, updating coins & millRevenueInr.
   */
  async sellVillageRiceInventory(
    sellKg: number,
    pricePerKgInr: number
  ): Promise<{ soldKg: number; revenueInr: number; state: VillageWorldState }> {
    const current = await this.getState();
    const actualSellKg = Math.min(current.riceInventoryKg, Math.max(0, Math.round(sellKg)));
    if (actualSellKg <= 0) {
      return { soldKg: 0, revenueInr: 0, state: current };
    }
    const revenueInr = Math.round(actualSellKg * pricePerKgInr);
    const next: VillageWorldState = {
      ...current,
      riceInventoryKg: current.riceInventoryKg - actualSellKg,
      coins: current.coins + revenueInr,
      millRevenueInr: current.millRevenueInr + revenueInr,
    };
    const saved = await this.saveState(next);
    eventBus.emit('world:event-spawned', { event: 'market.rice.sold' });
    return { soldKg: actualSellKg, revenueInr, state: saved };
  },
};
