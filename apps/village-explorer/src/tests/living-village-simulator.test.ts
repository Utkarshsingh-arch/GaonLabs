import { describe, it, expect, beforeEach } from 'vitest';
import {
  compareWhatIfScenarios,
  createDefaultSimulationState,
  hydrateCompatibleSimulationState,
  runSimulation,
} from '../simulation/VillageSimulationEngine';
import { MissionEngine } from '../simulation/missions/MissionEngine';
import { evaluateMissionState } from '../simulation/missions/MissionEvaluator';
import { MitraMentorEngine } from '../learning/mitraEngine';
import { progressStore } from '../storage/progressStore';
import { villageSimStore } from '../simulation/villageStore';

describe('MSRIT Living Village Simulator — Engine, Missions, What-If, Dashboard, Mitra 2.0 & Persistence', () => {
  beforeEach(async () => {
    await villageSimStore.resetSimulationForNewRun();
  });

  it('Phase 1: calculates land, crops, water, energy, environment, and economy deterministically', () => {
    const state = createDefaultSimulationState();
    const sim = runSimulation(state);

    expect(sim.land.totalPlayableAreaM2).toBeGreaterThan(0);
    expect(sim.land.agriculturalAcres).toBeCloseTo(1.5, 2);
    expect(sim.farmBreakdowns.length).toBe(1);
    expect(sim.farmBreakdowns[0].cropWaterRequirementL).toBeGreaterThan(0);
    expect(sim.farmBreakdowns[0].hiddenCostsInr).toBeGreaterThan(0);
    expect(sim.water.irrigationEfficiencyPct).toBe(45); // Default flood
    expect(sim.indicators.waterHealth.score).toBeGreaterThanOrEqual(0);
    expect(sim.indicators.waterHealth.score).toBeLessThanOrEqual(100);
    expect(sim.indicators.energy.formulaNote.length).toBeGreaterThan(10);
    expect(sim.assumptionsNote).toContain('educational simulation assumptions');
  });

  it('Mission 1 (Drought): drops rainfall/water supply and resolves when switching to drip + ragi + rainwater harvesting', () => {
    const initial = createDefaultSimulationState();
    const start = MissionEngine.startMission(initial, 'drought');

    expect(start.nextState.conditions.scenario).toBe('drought');
    expect(start.nextState.conditions.rainfallMm).toBe(58);
    expect(start.evaluation.passed).toBe(false);

    const step1 = MissionEngine.applyMissionAction(start.nextState, 'drought', 'drought_switch_drip');
    const step2 = MissionEngine.applyMissionAction(step1.nextState, 'drought', 'drought_switch_ragi');
    const step3 = MissionEngine.applyMissionAction(step2.nextState, 'drought', 'drought_add_rwh');

    expect(step3.simulation.water.irrigationEfficiencyPct).toBe(90);
    expect(step3.evaluation.passed).toBe(true);
    expect(step3.evaluation.question.numericAnswer).toBe(50);
  });

  it('Mission 2 (Flood): evaluates low-lying risk and resolves when building drainage channels + stormwater recharge', () => {
    const base = createDefaultSimulationState();
    base.buildings.push({
      id: 'low_house_test',
      name: 'Low-Basin House',
      type: 'village_house',
      tileX: 28,
      tileY: 42,
      terrainZone: 'low_lying_basin',
      costInr: 15000,
      dailyEnergyDemandKwh: 1.2,
      dailyWaterDemandL: 550,
      removable: true,
    });
    const start = MissionEngine.startMission(base, 'flood');
    expect(start.simulation.environment.waterloggingRiskPct).toBeGreaterThanOrEqual(35);
    expect(start.evaluation.passed).toBe(false);

    const s1 = MissionEngine.applyMissionAction(start.nextState, 'flood', 'flood_add_drainage');
    const s2 = MissionEngine.applyMissionAction(s1.nextState, 'flood', 'flood_add_drainage');
    const s3 = MissionEngine.applyMissionAction(s2.nextState, 'flood', 'flood_harvest_stormwater');

    expect(s3.simulation.environment.waterloggingRiskPct).toBeLessThan(35);
    expect(s3.simulation.environment.drainageCapacityScore).toBeGreaterThanOrEqual(70);
    expect(s3.evaluation.passed).toBe(true);
  });

  it('Mission 3 (Power Shortage): simulates 35% grid drop and resolves via solar units + solar pump', () => {
    const base = createDefaultSimulationState();
    const start = MissionEngine.startMission(base, 'power');

    expect(start.nextState.conditions.gridAvailabilityFactor).toBe(0.35);
    expect(start.evaluation.passed).toBe(false);

    const s1 = MissionEngine.applyMissionAction(start.nextState, 'power', 'power_add_solar');
    const s2 = MissionEngine.applyMissionAction(s1.nextState, 'power', 'power_add_solar');
    const s3 = MissionEngine.applyMissionAction(s2.nextState, 'power', 'power_solar_pump');

    expect(s3.simulation.energy.deficitOrSurplusKwhPerDay).toBeGreaterThanOrEqual(0);
    expect(s3.simulation.energy.solarSharePct).toBeGreaterThanOrEqual(45);
    expect(s3.evaluation.passed).toBe(true);
  });

  it('Mission 4 (Market Crash): calculates profit loss under 38% drop and recovers with diversification + grain storage', () => {
    const base = createDefaultSimulationState();
    const start = MissionEngine.startMission(base, 'market');

    expect(start.nextState.conditions.marketPriceMultiplier).toBe(0.62);
    const s1 = MissionEngine.applyMissionAction(start.nextState, 'market', 'market_diversify');
    const s2 = MissionEngine.applyMissionAction(s1.nextState, 'market', 'market_grain_storage');

    expect(s2.simulation.economy.netProfitOrLossInr).toBeGreaterThanOrEqual(3000);
    expect(s2.evaluation.passed).toBe(true);
  });

  it('Phase 3 (What-If): compares Drip vs Flood without mutating the baseline VillageSimulationState', () => {
    const baselineState = createDefaultSimulationState();
    const beforeCrop = baselineState.farms[0].crop;
    const beforeIrr = baselineState.farms[0].irrigation;

    const comparison = compareWhatIfScenarios(baselineState, (cloned) => {
      cloned.farms[0].irrigation = 'drip';
      cloned.farms[0].crop = 'ragi';
      return cloned;
    });

    // Baseline untouched!
    expect(baselineState.farms[0].crop).toBe(beforeCrop);
    expect(baselineState.farms[0].irrigation).toBe(beforeIrr);
    expect(comparison.baseline.water.irrigationEfficiencyPct).toBe(45);
    expect(comparison.alternative.water.irrigationEfficiencyPct).toBe(90);
    expect(comparison.differences.waterSavedL).toBeGreaterThan(1_000_000);
  });

  it('Phase 5 (Mitra 2.0): generates contextual questions grounded in live state with deterministic offline answers', () => {
    const state = createDefaultSimulationState();
    state.farms[0].areaAcres = 2.0;
    const sim = runSimulation(state);

    const numQ = MitraMentorEngine.generateOfflineContextualQuestion(
      {
        state,
        simulation: sim,
        activeMissionId: null,
        studentGrade: 7,
        lang: 'en',
        masteryRecords: [],
      },
      'numeric'
    );

    expect(numQ.format).toBe('numeric');
    expect(numQ.numericAnswer).toBe(2 * 4047);
    expect(numQ.prompt).toContain('2 acres');

    const msg = MitraMentorEngine.reactToDomainEvent(
      'TERRAIN_CHANGED',
      {
        state: { ...state, terrain: { ...state.terrain, treesRemoved: 2 } },
        simulation: sim,
        activeMissionId: null,
        studentGrade: 8,
        lang: 'en',
        masteryRecords: [],
      },
      { detail: 'tree_removed' }
    );
    expect(msg?.severity).toBe('warning');
  });

  it('Phase 7 (Persistence & Backward Compatibility): hydrates partial legacy save safely and preserves simulation updates', async () => {
    const legacyPartial = hydrateCompatibleSimulationState({
      resources: {
        availableWaterL: 3000000,
        availableEnergyKwhPerDay: 20,
        budgetInr: 80000,
        initialBudgetInr: 120000,
        solarPanelsCount: 6,
        extraTankCapacityL: 250000,
        rainwaterHarvestingUnits: 1,
      },
    });
    expect(legacyPartial.farms.length).toBeGreaterThan(0);
    expect(legacyPartial.resources.solarPanelsCount).toBe(6);

    await progressStore.saveVillageSimulationState(legacyPartial);
    const loaded = await progressStore.getVillageSimulationState();
    expect(loaded?.resources.solarPanelsCount).toBe(6);

    await villageSimStore.hydrate();
    await villageSimStore.startMission('drought');
    const snap = villageSimStore.getSnapshot();
    expect(snap.activeMissionId).toBe('drought');
    const evalRes = evaluateMissionState('drought', snap.state, snap.simulation);
    expect(evalRes.missionId).toBe('drought');
  });
});
