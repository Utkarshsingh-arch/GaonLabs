import { SimulationResult, VillageSimulationState } from '../simulationTypes';
import { CrisisMissionId, MissionContextualQuestion } from './MissionContext';
import { MISSION_REGISTRY } from './MissionRegistry';

export interface MissionEvaluationResult {
  missionId: CrisisMissionId;
  passed: boolean;
  progressPct: number;
  statusMessage: string;
  question: MissionContextualQuestion;
}

export function evaluateMissionState(
  missionId: CrisisMissionId,
  state: VillageSimulationState,
  simulation: SimulationResult
): MissionEvaluationResult {
  const mission = MISSION_REGISTRY[missionId];
  const check = mission.evaluateSuccess(state, simulation);
  const question = mission.buildContextualQuestion(state, simulation);
  return {
    missionId,
    passed: check.passed,
    progressPct: check.progressPct,
    statusMessage: check.statusMessage,
    question,
  };
}
