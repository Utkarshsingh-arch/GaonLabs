import Dexie, { Table } from 'dexie';
import { Lang, ZoneId } from '../learning/types';
import { SupportedGrade } from '../learning/curriculum/ncertRegistry';
import { CurriculumFrameworkId, CurriculumPack } from '../learning/curriculum/packSchema';
import { VillageSimulationState } from '../simulation/simulationTypes';
import { PersistedStoryEngineState } from '../story/StoryState';
import { PersistedInteriorProgress } from '../game/interiors/core/InteriorDefinition';
import { PersistedRiceMill3DState } from '../features/rice-mill-3d/learning/RiceMillMission';

export interface UserProfileRecord {
  id: string; // 'current'
  nickname: string;
  avatarId: string;
  lang: Lang;
  grade: SupportedGrade;
  framework?: CurriculumFrameworkId;
  xp: number;
  aiFeaturesEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CompletedLabRecord {
  zoneId: ZoneId;
  completedAt: number;
  score: number;
  questionsCount: number;
}

export interface ConceptMasteryRecord {
  concept: string;
  zoneId: ZoneId;
  attempts: number;
  correctCount: number;
  masteryScore: number; // 0..1
  lastAttemptAt: number;
}

export interface BadgeRecord {
  badgeId: string;
  zoneId: ZoneId;
  title: Record<Lang, string>;
  icon: string;
  description: Record<Lang, string>;
  earnedAt: number;
}

export interface SavedSimulationRecord {
  id: string; // 'current'
  state: VillageSimulationState;
  updatedAt: number;
}

export interface MissionProgressRecord {
  missionId: string;
  status: 'available' | 'active' | 'completed';
  actionsApplied: number;
  questionAnsweredCorrect: boolean;
  xpAwarded: number;
  completedAt?: number;
  updatedAt: number;
}

export interface SavedWhatIfRecord {
  id: string;
  title: string;
  createdAt: number;
  waterSavedL: number;
  netProfitDeltaInr: number;
  snapshotState: VillageSimulationState;
}

export interface SimQuestionHistoryRecord {
  id?: number;
  contextKey: string;
  concept: string;
  format: string;
  prompt: string;
  correct: boolean;
  timestamp: number;
}

export interface CurriculumPackCacheRecord {
  packKey: string;
  framework: CurriculumFrameworkId;
  grade: number;
  language: Lang;
  version: number;
  contentHash: string;
  payload: CurriculumPack;
  downloadedAt: number;
}

export interface PackMetadataRecord {
  packKey: string;
  framework: CurriculumFrameworkId;
  grade: number;
  language: Lang;
  version: number;
  contentHash: string;
  downloadedAt: number;
}

export interface VillageWorldStateRecord {
  id: string;
  water: number;
  power: number;
  cropYield: number;
  coins: number;
  riceInventoryKg?: number;
  millRevenueInr?: number;
  flags: Record<string, boolean>;
  entityStates: Record<string, string>;
  isNightMode: boolean;
  updatedAt: number;
}

export interface QuestProgressRecord {
  questId: string;
  status: 'active' | 'completed' | 'failed';
  attempts: number;
  updatedAt: number;
}

export class VillageExplorerDB extends Dexie {
  profile!: Table<UserProfileRecord, string>;
  completedLabs!: Table<CompletedLabRecord, ZoneId>;
  conceptMastery!: Table<ConceptMasteryRecord, string>;
  badges!: Table<BadgeRecord, string>;
  villageSimState!: Table<SavedSimulationRecord, string>;
  missionProgress!: Table<MissionProgressRecord, string>;
  whatIfScenarios!: Table<SavedWhatIfRecord, string>;
  simQuestionHistory!: Table<SimQuestionHistoryRecord, number>;
  storyEngineState!: Table<PersistedStoryEngineState, string>;
  interiorProgress!: Table<PersistedInteriorProgress, string>;
  riceMill3dProgress!: Table<PersistedRiceMill3DState, string>;
  curriculumPacks!: Table<CurriculumPackCacheRecord, string>;
  packMetadata!: Table<PackMetadataRecord, string>;
  worldState!: Table<VillageWorldStateRecord, string>;
  questState!: Table<QuestProgressRecord, string>;

  constructor() {
    super('VillageExplorerDB');

    this.version(1).stores({
      profile: 'id',
      completedLabs: 'zoneId, completedAt',
      conceptMastery: 'concept, zoneId, masteryScore',
      badges: 'badgeId, zoneId, earnedAt',
    });

    // Backward-compatible additive version 2 for Living Village Simulator
    this.version(2).stores({
      profile: 'id',
      completedLabs: 'zoneId, completedAt',
      conceptMastery: 'concept, zoneId, masteryScore',
      badges: 'badgeId, zoneId, earnedAt',
      villageSimState: 'id',
      missionProgress: 'missionId, status',
      whatIfScenarios: 'id, createdAt',
      simQuestionHistory: '++id, contextKey, timestamp',
    });

    // Backward-compatible additive version 3 for Procedural Village Story Engine
    this.version(3).stores({
      profile: 'id',
      completedLabs: 'zoneId, completedAt',
      conceptMastery: 'concept, zoneId, masteryScore',
      badges: 'badgeId, zoneId, earnedAt',
      villageSimState: 'id',
      missionProgress: 'missionId, status',
      whatIfScenarios: 'id, createdAt',
      simQuestionHistory: '++id, contextKey, timestamp',
      storyEngineState: 'id',
    });

    // Backward-compatible additive version 4 for 2.5D Isometric Enterable Worlds
    this.version(4).stores({
      profile: 'id',
      completedLabs: 'zoneId, completedAt',
      conceptMastery: 'concept, zoneId, masteryScore',
      badges: 'badgeId, zoneId, earnedAt',
      villageSimState: 'id',
      missionProgress: 'missionId, status',
      whatIfScenarios: 'id, createdAt',
      simQuestionHistory: '++id, contextKey, timestamp',
      storyEngineState: 'id',
      interiorProgress: 'id',
    });

    // Backward-compatible additive version 5 for isolated 3D Rice Mill Experience
    this.version(5).stores({
      profile: 'id',
      completedLabs: 'zoneId, completedAt',
      conceptMastery: 'concept, zoneId, masteryScore',
      badges: 'badgeId, zoneId, earnedAt',
      villageSimState: 'id',
      missionProgress: 'missionId, status',
      whatIfScenarios: 'id, createdAt',
      simQuestionHistory: '++id, contextKey, timestamp',
      storyEngineState: 'id',
      interiorProgress: 'id',
      riceMill3dProgress: 'id',
    });

    // Backward-compatible additive version 6 for Data-Driven Curriculum Packs & Reactive World State
    this.version(6).stores({
      profile: 'id',
      completedLabs: 'zoneId, completedAt',
      conceptMastery: 'concept, zoneId, masteryScore',
      badges: 'badgeId, zoneId, earnedAt',
      villageSimState: 'id',
      missionProgress: 'missionId, status',
      whatIfScenarios: 'id, createdAt',
      simQuestionHistory: '++id, contextKey, timestamp',
      storyEngineState: 'id',
      interiorProgress: 'id',
      riceMill3dProgress: 'id',
      curriculumPacks: 'packKey, framework, grade, language, contentHash',
      packMetadata: 'packKey, framework, grade, language, downloadedAt',
      worldState: 'id, updatedAt',
      questState: 'questId, status, updatedAt',
    });
  }
}

export const db = new VillageExplorerDB();
