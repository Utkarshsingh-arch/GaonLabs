import { Lang } from '../../learning/types';
import { ScenarioId, SimulationResult, VillageSimulationState } from '../simulationTypes';

export type CrisisMissionId = 'drought' | 'flood' | 'power' | 'market';

export interface MissionActionOption {
  id: string;
  label: Record<Lang, string>;
  costNote: string;
  apply: (state: VillageSimulationState) => VillageSimulationState;
}

export interface MissionContextualQuestion {
  id: string;
  type: 'mcq' | 'numeric';
  concept: string;
  prompt: Record<Lang, string>;
  options?: Record<Lang, string[]>;
  correctIndex?: number;
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  hint: Record<Lang, string>;
  explanation: Record<Lang, string>;
}

export interface MissionDefinition {
  id: CrisisMissionId;
  scenario: ScenarioId;
  icon: string;
  xpReward: number;
  title: Record<Lang, string>;
  objective: Record<Lang, string>;
  situation: Record<Lang, string>;
  mitraPrompt: Record<Lang, string>;
  triggerConditionDescription: Record<Lang, string>;
  educationalConcepts: string[];
  recommendedActions: MissionActionOption[];
  applyTriggerConditions: (state: VillageSimulationState) => VillageSimulationState;
  evaluateSuccess: (state: VillageSimulationState, sim: SimulationResult) => {
    passed: boolean;
    progressPct: number;
    statusMessage: string;
  };
  buildContextualQuestion: (state: VillageSimulationState, sim: SimulationResult) => MissionContextualQuestion;
}

export interface MissionContext {
  state: VillageSimulationState;
  simulation: SimulationResult;
  activeMissionId: CrisisMissionId | null;
}
