import { eventBus } from '../game/eventBus';
import {
  MitraGuidanceMessage,
  MitraMentorEngine,
  VillageDomainEventType,
} from '../learning/mitraEngine';
import { normalizeSupportedGrade } from '../learning/curriculum/curriculumMapper';
import { Lang } from '../learning/types';
import { MissionProgressRecord } from '../storage/db';
import { progressStore } from '../storage/progressStore';
import { STRUCTURE_COSTS_INR } from './cropsAndCosts';
import { CrisisMissionId } from './missions/MissionContext';
import { MissionEngine } from './missions/MissionEngine';
import { evaluateMissionState, MissionEvaluationResult } from './missions/MissionEvaluator';
import {
  PlacedStructureType,
  SimBuilding,
  SimFarmPlot,
  SimulationResult,
  TerrainZoneType,
  VillageSimulationState,
} from './simulationTypes';
import {
  createDefaultSimulationState,
  hydrateCompatibleSimulationState,
  runSimulation,
} from './VillageSimulationEngine';

type Listener = (snapshot: VillageStoreSnapshot) => void;

export interface VillageStoreSnapshot {
  hydrated: boolean;
  state: VillageSimulationState;
  simulation: SimulationResult;
  activeMissionId: CrisisMissionId | null;
  missionEvaluation: MissionEvaluationResult | null;
  missionProgress: Record<string, MissionProgressRecord>;
  lastMitraToast: MitraGuidanceMessage | null;
}

class VillageSimulationStore {
  private state: VillageSimulationState = createDefaultSimulationState();
  private simulation: SimulationResult = runSimulation(this.state);
  private hydrated = false;
  private activeMissionId: CrisisMissionId | null = null;
  private missionEvaluation: MissionEvaluationResult | null = null;
  private missionProgress: Record<string, MissionProgressRecord> = {};
  private lastMitraToast: MitraGuidanceMessage | null = null;
  private listeners: Set<Listener> = new Set();

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): VillageStoreSnapshot {
    return {
      hydrated: this.hydrated,
      state: this.state,
      simulation: this.simulation,
      activeMissionId: this.activeMissionId,
      missionEvaluation: this.missionEvaluation,
      missionProgress: this.missionProgress,
      lastMitraToast: this.lastMitraToast,
    };
  }

  private notify(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  public dismissMitraToast(): void {
    this.lastMitraToast = null;
    this.notify();
  }

  public async hydrate(): Promise<void> {
    if (this.hydrated) return;
    const savedState = await progressStore.getVillageSimulationState();
    const missions = await progressStore.getMissionProgress();
    const missionMap: Record<string, MissionProgressRecord> = {};
    let resumedMission: CrisisMissionId | null = null;

    missions.forEach((m) => {
      missionMap[m.missionId] = m;
      if (m.status === 'active') {
        resumedMission = m.missionId as CrisisMissionId;
      }
    });

    this.state = hydrateCompatibleSimulationState(savedState);
    this.simulation = runSimulation(this.state);
    this.missionProgress = missionMap;
    this.activeMissionId = resumedMission;
    if (this.activeMissionId) {
      this.missionEvaluation = evaluateMissionState(
        this.activeMissionId,
        this.state,
        this.simulation
      );
    }
    this.hydrated = true;

    this.emitDomainEvent('VILLAGE_LOADED');
    this.notify();
  }

  private async commitState(
    nextState: VillageSimulationState,
    eventType: VillageDomainEventType,
    detail?: string
  ): Promise<void> {
    nextState.updatedAt = Date.now();
    this.state = nextState;
    this.simulation = runSimulation(nextState);

    if (this.activeMissionId) {
      this.missionEvaluation = evaluateMissionState(
        this.activeMissionId,
        this.state,
        this.simulation
      );
      if (this.missionEvaluation.passed) {
        const existing = this.missionProgress[this.activeMissionId];
        if (!existing || existing.status !== 'completed') {
          await this.markMissionCompleted(this.activeMissionId);
        }
      }
    }

    await progressStore.saveVillageSimulationState(this.state);
    await this.emitDomainEvent(eventType, detail);
    this.notify();
  }

  private async emitDomainEvent(eventType: VillageDomainEventType, detail?: string): Promise<void> {
    eventBus.emit(eventType, { state: this.state, simulation: this.simulation, detail });
    eventBus.emit('sim:updated', {
      state: this.state,
      simulation: this.simulation,
      activeMissionId: this.activeMissionId,
    });

    const profile = await progressStore.getProfile();
    const masteryRecords = await progressStore.getConceptMastery();
    const toast = MitraMentorEngine.reactToDomainEvent(
      eventType,
      {
        state: this.state,
        simulation: this.simulation,
        activeMissionId: this.activeMissionId,
        studentGrade: normalizeSupportedGrade(profile?.grade),
        lang: (profile?.lang || 'en') as Lang,
        masteryRecords,
      },
      { detail }
    );
    if (toast) {
      this.lastMitraToast = toast;
    }
  }

  public async selectPlot(plotId: string): Promise<void> {
    const next = structuredClone(this.state);
    next.selectedPlotId = plotId;
    await this.commitState(next, 'LAND_SELECTED', plotId);
  }

  public async createFarmPlot(plot: Omit<SimFarmPlot, 'id'> & { id?: string }): Promise<SimFarmPlot> {
    const next = structuredClone(this.state);
    const created: SimFarmPlot = {
      ...plot,
      id: plot.id || `farm_${Date.now()}`,
    };
    next.farms.push(created);
    next.selectedPlotId = created.id;
    await this.commitState(next, 'FARM_CREATED', created.name);
    return created;
  }

  public async updateFarmPlot(
    plotId: string,
    patch: Partial<SimFarmPlot>,
    eventHint: VillageDomainEventType = 'CROP_SELECTED'
  ): Promise<void> {
    const next = structuredClone(this.state);
    const prevFarm = next.farms.find((f) => f.id === plotId);
    next.farms = next.farms.map((f) => (f.id === plotId ? { ...f, ...patch } : f));

    // Activate selected water source in catalog
    if (patch.waterSource) {
      next.waterSources = next.waterSources.map((ws) =>
        ws.id === patch.waterSource ? { ...ws, active: true } : ws
      );
      if (patch.waterSource === 'rainwater_harvesting' && next.resources.rainwaterHarvestingUnits === 0) {
        next.resources.rainwaterHarvestingUnits = 1;
      }
    }

    let chosenEvent: VillageDomainEventType = eventHint;
    if (patch.irrigation && prevFarm?.irrigation !== patch.irrigation) {
      chosenEvent = 'IRRIGATION_CHANGED';
    } else if (patch.waterSource && prevFarm?.waterSource !== patch.waterSource) {
      chosenEvent = 'WATER_SOURCE_SELECTED';
    } else if (patch.terrainZone || patch.contourFarming !== undefined) {
      chosenEvent = 'TERRAIN_CHANGED';
    }

    await this.commitState(next, chosenEvent, plotId);
  }

  public async updateCostAssumptions(
    patch: Partial<VillageSimulationState['costAssumptions']>
  ): Promise<void> {
    const next = structuredClone(this.state);
    next.costAssumptions = { ...next.costAssumptions, ...patch };
    await this.commitState(next, 'SCENARIO_CHANGED', 'cost_assumptions');
  }

  public async placeStructure(
    type: PlacedStructureType,
    terrainZone: TerrainZoneType,
    tileX: number = 24,
    tileY: number = 22
  ): Promise<void> {
    const next = structuredClone(this.state);
    const meta = STRUCTURE_COSTS_INR[type];
    const newBldg: SimBuilding = {
      id: `${type}_${Date.now()}`,
      name: meta.name,
      type,
      tileX,
      tileY,
      terrainZone,
      costInr: meta.costInr,
      dailyEnergyDemandKwh: type === 'village_house' ? 1.2 : type === 'grain_storage' ? 0.4 : 0,
      dailyWaterDemandL: type === 'village_house' ? 550 : 0,
      removable: true,
    };
    next.buildings.push(newBldg);

    if (type === 'drainage_channel') next.terrain.drainageChannels += 1;
    if (type === 'rainwater_harvester') next.resources.rainwaterHarvestingUnits += 1;

    const detail =
      type === 'village_house' && terrainZone === 'low_lying_basin'
        ? 'low_lying_house'
        : type === 'solar_array'
        ? 'solar_array'
        : meta.name;

    await this.commitState(next, 'BUILDING_PLACED', detail);
  }

  public async removeStructure(buildingId: string): Promise<void> {
    const next = structuredClone(this.state);
    const target = next.buildings.find((b) => b.id === buildingId && b.removable);
    if (!target) return;
    next.buildings = next.buildings.filter((b) => b.id !== buildingId);
    if (target.type === 'drainage_channel') {
      next.terrain.drainageChannels = Math.max(0, next.terrain.drainageChannels - 1);
    }
    if (target.type === 'rainwater_harvester') {
      next.resources.rainwaterHarvestingUnits = Math.max(
        0,
        next.resources.rainwaterHarvestingUnits - 1
      );
    }
    await this.commitState(next, 'BUILDING_REMOVED', target.name);
  }

  public async modifyTrees(delta: number): Promise<void> {
    const next = structuredClone(this.state);
    if (delta < 0) {
      const removed = Math.min(next.terrain.treeCount, Math.abs(delta));
      next.terrain.treeCount -= removed;
      next.terrain.treesRemoved += removed;
      await this.commitState(next, 'TERRAIN_CHANGED', 'tree_removed');
    } else if (delta > 0) {
      next.terrain.treeCount += delta;
      next.terrain.treesPlanted += delta;
      await this.commitState(next, 'TERRAIN_CHANGED', 'tree_planted');
    }
  }

  public async startMission(missionId: CrisisMissionId): Promise<void> {
    const outcome = MissionEngine.startMission(this.state, missionId);
    this.activeMissionId = missionId;
    this.missionEvaluation = outcome.evaluation;

    const existing = this.missionProgress[missionId];
    const progressRecord: MissionProgressRecord = {
      missionId,
      status: existing?.status === 'completed' ? 'completed' : 'active',
      actionsApplied: existing?.actionsApplied || 0,
      questionAnsweredCorrect: existing?.questionAnsweredCorrect || false,
      xpAwarded: existing?.xpAwarded || 0,
      completedAt: existing?.completedAt,
      updatedAt: Date.now(),
    };
    this.missionProgress = { ...this.missionProgress, [missionId]: progressRecord };
    await progressStore.saveMissionProgress(progressRecord);

    await this.commitState(outcome.nextState, 'MISSION_STARTED', missionId);
  }

  public async applyMissionAction(missionId: CrisisMissionId, actionId: string): Promise<void> {
    const res = MissionEngine.applyMissionAction(this.state, missionId, actionId);
    const existing = this.missionProgress[missionId];
    const updatedRec: MissionProgressRecord = {
      missionId,
      status: existing?.status || 'active',
      actionsApplied: (existing?.actionsApplied || 0) + 1,
      questionAnsweredCorrect: existing?.questionAnsweredCorrect || false,
      xpAwarded: existing?.xpAwarded || 0,
      completedAt: existing?.completedAt,
      updatedAt: Date.now(),
    };
    this.missionProgress = { ...this.missionProgress, [missionId]: updatedRec };
    await progressStore.saveMissionProgress(updatedRec);

    await this.commitState(res.nextState, 'IRRIGATION_CHANGED', actionId);
  }

  public async exitCrisisScenarioToNormal(): Promise<void> {
    this.activeMissionId = null;
    this.missionEvaluation = null;
    const normalState = MissionEngine.clearScenarioToNormal(this.state);
    await this.commitState(normalState, 'SCENARIO_CHANGED', 'normal');
  }

  public async markMissionCompleted(missionId: CrisisMissionId, bonusQuestionCorrect = false): Promise<void> {
    const existing = this.missionProgress[missionId];
    const xpReward = existing?.xpAwarded ? 0 : 120;
    const record: MissionProgressRecord = {
      missionId,
      status: 'completed',
      actionsApplied: existing?.actionsApplied || 1,
      questionAnsweredCorrect: Boolean(existing?.questionAnsweredCorrect || bonusQuestionCorrect),
      xpAwarded: existing?.xpAwarded || 120,
      completedAt: existing?.completedAt || Date.now(),
      updatedAt: Date.now(),
    };
    this.missionProgress = { ...this.missionProgress, [missionId]: record };
    await progressStore.saveMissionProgress(record);
    if (xpReward > 0) {
      await progressStore.addXp(xpReward);
    }
    await this.emitDomainEvent('CHALLENGE_COMPLETED', missionId);
    this.notify();
  }

  public async applyWhatIfState(
    alternativeState: VillageSimulationState,
    title: string,
    waterSavedL: number,
    netProfitDeltaInr: number
  ): Promise<void> {
    await progressStore.saveWhatIfScenario({
      id: `whatif_${Date.now()}`,
      title,
      createdAt: Date.now(),
      waterSavedL,
      netProfitDeltaInr,
      snapshotState: structuredClone(alternativeState),
    });
    await this.commitState(hydrateCompatibleSimulationState(alternativeState), 'SCENARIO_CHANGED', title);
  }

  public async resetSimulationForNewRun(): Promise<void> {
    this.activeMissionId = null;
    this.missionEvaluation = null;
    await this.commitState(createDefaultSimulationState(), 'SCENARIO_CHANGED', 'reset');
  }
}

export const villageSimStore = new VillageSimulationStore();
