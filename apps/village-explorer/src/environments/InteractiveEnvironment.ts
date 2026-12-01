import { Lang } from '../learning/types';
import { CurriculumFrameworkId } from '../learning/curriculum/packSchema';
import { WorldBinder } from '../learning/curriculum/worldBinder';
import type { VillageWorldState } from '../learning/worldStateEngine';

export interface EnvironmentContext {
  learnerKey?: string;
  framework: CurriculumFrameworkId;
  grade: number;
  language: Lang;
  worldBinder?: WorldBinder;
  worldState: VillageWorldState;
}

export interface EnvironmentOutcome {
  environmentId: string;
  completed: boolean;
  score: number; // 0..100
  summary: string;
  conceptsPracticed: string[];
  worldEffects: {
    riceProducedKg: number;
    brokenRiceKg: number;
    revenueInr: number;
    energyUsedKwh: number;
  };
}

export interface InteractiveEnvironment<TState = unknown> {
  readonly id: string;
  initialize(context: EnvironmentContext): void;
  pause(): void;
  resume(): void;
  dispose(): void;
  getOutcome(): EnvironmentOutcome;
  getState(): TState;
}
