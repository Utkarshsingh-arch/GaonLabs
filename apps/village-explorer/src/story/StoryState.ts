import { Lang, ZoneId } from '../learning/types';
import { CivicCenterId } from '../game/data/civicExpansionData';

export type StoryFamilyId =
  | 'water_mysteries'
  | 'agricultural_mysteries'
  | 'village_engineering'
  | 'health_hygiene'
  | 'energy_electricity'
  | 'market_business'
  | 'nature_biodiversity'
  | 'railway_transportation';

export type PlayerRoleId =
  | 'farmer'
  | 'engineer'
  | 'scientist'
  | 'entrepreneur'
  | 'environmentalist'
  | 'explorer';

export type DifficultyPath = 'explorer' | 'builder' | 'strategist';

export type QuestLifecycleStage =
  | 'AVAILABLE'
  | 'INTRODUCED'
  | 'ACTIVE'
  | 'INVESTIGATING'
  | 'EVIDENCE_COLLECTED'
  | 'EXPERIMENTING'
  | 'DECISION_PENDING'
  | 'RESOLVED'
  | 'COMPLETED'
  | 'FOLLOW_UP_UNLOCKED';

export interface StoryClueNode {
  id: string;
  locationId: string;
  locationName: string;
  tileX: number;
  tileY: number;
  icon: string;
  title: Record<Lang, string>;
  observationText: Record<Lang, string>;
  evidenceLabel: Record<Lang, string>;
}

export interface StoryDecisionOption {
  id: string;
  label: Record<Lang, string>;
  scientificReasoning: Record<Lang, string>;
  outcomeType: 'resolved_optimal' | 'partial_improvement' | 'followup_needed';
  outcomeFeedback: Record<Lang, string>;
  simulationActionHint?: 'drip' | 'ragi' | 'drainage' | 'solar' | 'diversify' | 'rainwater';
  xpBonus: number;
}

export interface StoryQuestionVariant {
  id: string;
  difficulty: DifficultyPath;
  format: 'mcq' | 'numeric' | 'fill_blank' | 'scenario';
  concept: string;
  prompt: Record<Lang, string>;
  options?: Record<Lang, string[]>;
  correctIndex?: number;
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  blankAnswers?: string[];
  hint: Record<Lang, string>;
  explanation: Record<Lang, string>;
}

export interface StoryVariationTemplate {
  variantId: string;
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  problemStatement: Record<Lang, string>;
  npcId: string;
  npcName: Record<Lang, string>;
  npcIntroDialogue: Record<Lang, string>;
  npcCompletionDialogue: Record<Lang, string>;
  mitraIntro: Record<Lang, string>;
  requiredLocations: string[];
  minCluesRequired: number;
  cluePool: StoryClueNode[];
  targetLabKind: 'core_lab' | 'learning_house' | 'civic_center';
  targetLabId: ZoneId | CivicCenterId | string;
  targetLabLabel: Record<Lang, string>;
  ncertCurriculumId?: string;
  questionVariants: StoryQuestionVariant[];
  decisions: StoryDecisionOption[];
  followupStoryIds: string[];
  baseXp: number;
}

export interface StoryTemplate {
  id: string;
  family: StoryFamilyId;
  recommendedRoles: PlayerRoleId[];
  minGrade: 6 | 7 | 8;
  concepts: string[];
  variations: StoryVariationTemplate[];
}

export interface StoryInstance {
  instanceId: string;
  storyId: string;
  family: StoryFamilyId;
  variantId: string;
  seed: number;
  stage: QuestLifecycleStage;
  difficulty: DifficultyPath;
  startedAt: number;
  updatedAt: number;
  completedAt?: number;
  npcId: string;
  npcName: Record<Lang, string>;
  title: Record<Lang, string>;
  problemStatement: Record<Lang, string>;
  mitraIntro: Record<Lang, string>;
  clueTargets: StoryClueNode[];
  minCluesRequired: number;
  collectedClueIds: string[];
  visitedLocationIds: string[];
  targetLabKind: 'core_lab' | 'learning_house' | 'civic_center';
  targetLabId: string;
  targetLabLabel: Record<Lang, string>;
  labExperimentCompleted: boolean;
  question: StoryQuestionVariant;
  questionAnsweredCorrect: boolean;
  decisions: StoryDecisionOption[];
  chosenDecisionId?: string;
  outcomeSummary?: string;
  xpAwarded: number;
  unlockedFollowUpIds: string[];
}

export interface NPCStoryMemory {
  npcId: string;
  firstMet: boolean;
  completedStoryIds: string[];
  activeStoryId?: string;
  previousDecisions: string[];
  unlockedFollowUps: string[];
  lastInteractedAt?: number;
}

export interface PassportStampDef {
  id: string;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
  icon: string;
  concept: string;
  location: string;
  ncertRef?: string;
  bonusXp: number;
}

export interface PersistedStoryEngineState {
  id: 'current';
  activeStory: StoryInstance | null;
  completedStoryIds: string[];
  recentStoryIds: string[];
  unlockedFollowUpIds: string[];
  npcMemory: Record<string, NPCStoryMemory>;
  discoveredTreeVarieties: string[];
  discoveredLocations: string[];
  completedCivicIds: string[];
  unlockedStampIds: string[];
  awardedStampXpIds: string[];
  preferredRole: PlayerRoleId | null;
  difficulty: DifficultyPath;
  updatedAt: number;
}
