import { runSimulation } from '../VillageSimulationEngine';
import { SimulationResult, VillageSimulationState } from '../simulationTypes';
import { CrisisMissionId, MissionDefinition } from './MissionContext';
import { evaluateMissionState, MissionEvaluationResult } from './MissionEvaluator';
import { MISSION_REGISTRY } from './MissionRegistry';

export interface MissionStartOutcome {
  mission: MissionDefinition;
  nextState: VillageSimulationState;
  simulation: SimulationResult;
  evaluation: MissionEvaluationResult;
}

export const MissionEngine = {
  startMission(state: VillageSimulationState, missionId: CrisisMissionId): MissionStartOutcome {
    const mission = MISSION_REGISTRY[missionId];
    const nextState = mission.applyTriggerConditions(state);
    nextState.updatedAt = Date.now();
    const simulation = runSimulation(nextState);
    const evaluation = evaluateMissionState(missionId, nextState, simulation);
    return { mission, nextState, simulation, evaluation };
  },

  clearScenarioToNormal(state: VillageSimulationState): VillageSimulationState {
    const next = structuredClone(state);
    next.conditions.scenario = 'normal';
    next.conditions.rainfallMm = 140;
    next.conditions.temperatureC = 29;
    next.conditions.gridAvailabilityFactor = 1.0;
    next.conditions.marketPriceMultiplier = 1.0;
    next.updatedAt = Date.now();
    return next;
  },

  applyMissionAction(
    state: VillageSimulationState,
    missionId: CrisisMissionId,
    actionId: string
  ): { nextState: VillageSimulationState; simulation: SimulationResult; evaluation: MissionEvaluationResult } {
    const mission = MISSION_REGISTRY[missionId];
    const action = mission.recommendedActions.find((a) => a.id === actionId);
    const updated = action ? action.apply(state) : structuredClone(state);
    updated.updatedAt = Date.now();
    const simulation = runSimulation(updated);
    const evaluation = evaluateMissionState(missionId, updated, simulation);
    return { nextState: updated, simulation, evaluation };
  },
};
