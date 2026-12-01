import {
  db,
  UserProfileRecord,
  CompletedLabRecord,
  BadgeRecord,
  ConceptMasteryRecord,
  MissionProgressRecord,
  SavedWhatIfRecord,
  SimQuestionHistoryRecord,
} from './db';
import { Lang, ZoneId } from '../learning/types';
import { VillageSimulationState } from '../simulation/simulationTypes';
import { hydrateCompatibleSimulationState } from '../simulation/VillageSimulationEngine';
import { PersistedStoryEngineState } from '../story/StoryState';
import {
  ExteriorReturnState,
  GridPoint,
  InteriorFacilityId,
  PersistedInteriorProgress,
} from '../game/interiors/core/InteriorDefinition';
import {
  createDefaultRiceMill3DState,
  PersistedRiceMill3DState,
} from '../features/rice-mill-3d/learning/RiceMillMission';

export const BADGE_DEFINITIONS: Record<
  ZoneId,
  { title: Record<Lang, string>; icon: string; description: Record<Lang, string> }
> = {
  house: {
    icon: '🏛️',
    title: {
      en: 'Eco-Architect',
      hi: 'पर्यावरण-वास्तुकार',
      kn: 'ಪರಿಸರ-ವಾಸ್ತುಶಿಲ್ಪಿ',
    },
    description: {
      en: 'Mastered passive cooling, rainwater harvesting, and vernacular architecture.',
      hi: 'प्राकृतिक ठंडक, वर्षा जल संचयन और ग्रामीण भवन निर्माण में दक्षता।',
      kn: 'ನೈಸರ್ಗಿಕ ತಂಪಾಗಿಸುವಿಕೆ ಮತ್ತು ಮಳೆನೀರು ಕೊಯ್ಲಿನ ಪರಿಕಲ್ಪನೆಯನ್ನು ಕರಗತ ಮಾಡಿಕೊಂಡಿದ್ದಾರೆ.',
    },
  },
  well: {
    icon: '🌊',
    title: {
      en: 'Hydrology Pioneer',
      hi: 'जल-अन्वेषक',
      kn: 'ಜಲ-ಅನ್ವೇಷಕ',
    },
    description: {
      en: 'Mastered pulleys, groundwater tables, and hydrostatic volume.',
      hi: 'घिरनी प्रणाली, भूजल स्तर और जल आयतन गणना में दक्षता।',
      kn: 'ಕಪ್ಪಿ, ಅಂತರ್ಜಲ ಮಟ್ಟ ಮತ್ತು ಜಲಸ್ಥಿತಿ ಗಾತ್ರದ ಲೆಕ್ಕಾಚಾರದಲ್ಲಿ ಪರಿಣತಿ.',
    },
  },
  farm: {
    icon: '🌾',
    title: {
      en: 'Agri-Scientist',
      hi: 'कृषि-वैज्ञानिक',
      kn: 'ಕೃಷಿ-ವಿಜ್ಞಾನಿ',
    },
    description: {
      en: 'Mastered crop water efficiency, field geometry, and nitrogen cycles.',
      hi: 'फसल जल दक्षता, खेत का क्षेत्रफल और नाइट्रोजन चक्र में महारत।',
      kn: 'ಬೆಳೆಗಳ ನೀರಿನ ಅಗತ್ಯ, ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ ಮತ್ತು ಸಾರಜನಕ ಚಕ್ರದ ಕರಗತ.',
    },
  },
  tank: {
    icon: '🗼',
    title: {
      en: 'Pressure Engineer',
      hi: 'दाब-अभियंता',
      kn: 'ಒತ್ತಡ-ಎಂಜಿನಿಯರ್',
    },
    description: {
      en: 'Mastered hydrostatic pressure, potential energy, and hydraulic head.',
      hi: 'जलस्थैतिक दबाव (P = ρgh), स्थितिज ऊर्जा और ऊंचाई के सिद्धांत में दक्षता।',
      kn: 'ಜಲಸ್ಥಿತಿ ಒತ್ತಡ ಮತ್ತು ಸ್ಥಿತಿಜ ಶಕ್ತಿಯ ತತ್ವಗಳಲ್ಲಿ ಪರಿಣಿತಿ.',
    },
  },
  solar: {
    icon: '⚡',
    title: {
      en: 'Solar Dynamo',
      hi: 'सौर-ऊर्जावान',
      kn: 'ಸೌರ-ಡೈನಮೊ',
    },
    description: {
      en: 'Mastered the photovoltaic effect, electrical power (P=VI), and solar geometry.',
      hi: 'फोटोवोल्टाइक प्रभाव, सौर ऊर्जा उत्पादन (P = V × I) और पैनल संरेखण में दक्षता।',
      kn: 'ದ್ಯುತಿವಿದ್ಯುತ್ ಪರಿಣಾಮ ಮತ್ತು ಸೌರ ವಿದ್ಯುತ್ ಉತ್ಪಾದನೆಯಲ್ಲಿ ಪರಿಣತಿ.',
    },
  },
  soil: {
    icon: '🧪',
    title: {
      en: 'Soil Alchemist',
      hi: 'मृदा-रसायनज्ञ',
      kn: 'ಮಣ್ಣಿನ-ರಸಾಯನತಜ್ಞ',
    },
    description: {
      en: 'Mastered soil pH, acid neutralization with lime, and vermicompost biology.',
      hi: 'मिट्टी का pH, अम्लता सुधार और जैविक खाद के सिद्धांतों में दक्षता।',
      kn: 'ಮಣ್ಣಿನ pH, ಆಮ್ಲೀಯತೆ ತಟಸ್ಥೀಕರಣ ಮತ್ತು ಸಾವಯವ ಕೃಷಿಯ ಪರಿಣತಿ.',
    },
  },
};

// In-memory fallback stores for non-browser / unit test environments
const memProfile: Map<string, UserProfileRecord> = new Map();
const memCompletedLabs: Map<string, CompletedLabRecord> = new Map();
const memConcepts: Map<string, ConceptMasteryRecord> = new Map();
const memBadges: Map<string, BadgeRecord> = new Map();
let memSimState: VillageSimulationState | null = null;
const memMissions: Map<string, MissionProgressRecord> = new Map();
const memWhatIfs: Map<string, SavedWhatIfRecord> = new Map();
const memSimQuestions: SimQuestionHistoryRecord[] = [];
let memStoryState: PersistedStoryEngineState | null = null;
let memInteriorProgress: PersistedInteriorProgress | null = null;
let memRiceMill3dState: PersistedRiceMill3DState | null = null;

export function hydrateCompatibleRiceMill3dProgress(
  raw?: Partial<PersistedRiceMill3DState> | null
): PersistedRiceMill3DState {
  const base = createDefaultRiceMill3DState();
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    completedStationIds: Array.isArray(raw.completedStationIds) ? raw.completedStationIds : [],
    answerHistory: Array.isArray(raw.answerHistory) ? raw.answerHistory : [],
    inputs: { ...base.inputs, ...(raw.inputs || {}) },
    playerPosition: raw.playerPosition || base.playerPosition,
  };
}

export function createDefaultInteriorProgress(): PersistedInteriorProgress {
  return {
    id: 'current',
    activeFacilityId: null,
    visitedFacilityIds: [],
    completedStationIds: {},
    completedMissionIds: [],
    experimentResults: {},
    updatedAt: Date.now(),
  };
}

export function hydrateCompatibleInteriorProgress(
  raw?: Partial<PersistedInteriorProgress> | null
): PersistedInteriorProgress {
  const base = createDefaultInteriorProgress();
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    visitedFacilityIds: Array.isArray(raw.visitedFacilityIds) ? raw.visitedFacilityIds : [],
    completedStationIds:
      raw.completedStationIds && typeof raw.completedStationIds === 'object'
        ? raw.completedStationIds
        : {},
    completedMissionIds: Array.isArray(raw.completedMissionIds) ? raw.completedMissionIds : [],
    experimentResults:
      raw.experimentResults && typeof raw.experimentResults === 'object'
        ? raw.experimentResults
        : {},
  };
}

export function createDefaultStoryState(): PersistedStoryEngineState {
  return {
    id: 'current',
    activeStory: null,
    completedStoryIds: [],
    recentStoryIds: [],
    unlockedFollowUpIds: [],
    npcMemory: {},
    discoveredTreeVarieties: [],
    discoveredLocations: [],
    completedCivicIds: [],
    unlockedStampIds: [],
    awardedStampXpIds: [],
    preferredRole: null,
    difficulty: 'builder',
    updatedAt: Date.now(),
  };
}

export function hydrateCompatibleStoryState(
  raw?: Partial<PersistedStoryEngineState> | null
): PersistedStoryEngineState {
  const base = createDefaultStoryState();
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    completedStoryIds: Array.isArray(raw.completedStoryIds) ? raw.completedStoryIds : [],
    recentStoryIds: Array.isArray(raw.recentStoryIds) ? raw.recentStoryIds : [],
    unlockedFollowUpIds: Array.isArray(raw.unlockedFollowUpIds) ? raw.unlockedFollowUpIds : [],
    npcMemory: raw.npcMemory && typeof raw.npcMemory === 'object' ? raw.npcMemory : {},
    discoveredTreeVarieties: Array.isArray(raw.discoveredTreeVarieties)
      ? raw.discoveredTreeVarieties
      : [],
    discoveredLocations: Array.isArray(raw.discoveredLocations) ? raw.discoveredLocations : [],
    completedCivicIds: Array.isArray(raw.completedCivicIds) ? raw.completedCivicIds : [],
    unlockedStampIds: Array.isArray(raw.unlockedStampIds) ? raw.unlockedStampIds : [],
    awardedStampXpIds: Array.isArray(raw.awardedStampXpIds) ? raw.awardedStampXpIds : [],
  };
}

const isIndexedDbAvailable = () => typeof indexedDB !== 'undefined';

export const progressStore = {
  async getProfile(): Promise<UserProfileRecord | null> {
    if (!isIndexedDbAvailable()) {
      return memProfile.get('current') || null;
    }
    try {
      const profile = await db.profile.get('current');
      return profile || null;
    } catch (err) {
      console.warn('Error fetching profile from Dexie, using fallback:', err);
      return memProfile.get('current') || null;
    }
  },

  async saveProfile(data: Partial<UserProfileRecord>): Promise<UserProfileRecord> {
    const existing = await this.getProfile();
    const now = Date.now();

    const record: UserProfileRecord = {
      id: 'current',
      nickname: data.nickname || existing?.nickname || 'Learner',
      avatarId: data.avatarId || existing?.avatarId || 'avatar_1',
      lang: data.lang || existing?.lang || 'en',
      grade: data.grade || existing?.grade || 7,
      framework: data.framework || existing?.framework || 'ncert',
      xp: data.xp !== undefined ? data.xp : existing?.xp || 0,
      aiFeaturesEnabled:
        data.aiFeaturesEnabled !== undefined
          ? data.aiFeaturesEnabled
          : existing?.aiFeaturesEnabled ?? true,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (isIndexedDbAvailable()) {
      try {
        await db.profile.put(record);
      } catch (err) {
        console.warn('Dexie put profile failed:', err);
      }
    }
    memProfile.set('current', record);
    return record;
  },

  async addXp(amount: number): Promise<number> {
    const profile = await this.getProfile();
    const currentXp = profile?.xp || 0;
    const newXp = currentXp + amount;
    await this.saveProfile({ xp: newXp });
    return newXp;
  },

  async recordConceptAttempt(
    concept: string,
    zoneId: ZoneId,
    isCorrect: boolean
  ): Promise<void> {
    let existing: ConceptMasteryRecord | undefined;
    if (isIndexedDbAvailable()) {
      try {
        existing = await db.conceptMastery.get(concept);
      } catch {
        existing = memConcepts.get(concept);
      }
    } else {
      existing = memConcepts.get(concept);
    }

    const attempts = (existing?.attempts || 0) + 1;
    const correctCount = (existing?.correctCount || 0) + (isCorrect ? 1 : 0);
    const masteryScore = correctCount / attempts;

    const record: ConceptMasteryRecord = {
      concept,
      zoneId,
      attempts,
      correctCount,
      masteryScore,
      lastAttemptAt: Date.now(),
    };

    if (isIndexedDbAvailable()) {
      try {
        await db.conceptMastery.put(record);
      } catch {
        memConcepts.set(concept, record);
      }
    }
    memConcepts.set(concept, record);
  },

  async completeLab(zoneId: ZoneId, score: number, questionsCount: number): Promise<BadgeRecord> {
    const labRecord: CompletedLabRecord = {
      zoneId,
      completedAt: Date.now(),
      score,
      questionsCount,
    };
    if (isIndexedDbAvailable()) {
      try {
        await db.completedLabs.put(labRecord);
      } catch {
        memCompletedLabs.set(zoneId, labRecord);
      }
    }
    memCompletedLabs.set(zoneId, labRecord);

    await this.addXp(100);

    const badgeDef = BADGE_DEFINITIONS[zoneId];
    const badgeRecord: BadgeRecord = {
      badgeId: `badge_${zoneId}`,
      zoneId,
      title: badgeDef.title,
      icon: badgeDef.icon,
      description: badgeDef.description,
      earnedAt: Date.now(),
    };
    if (isIndexedDbAvailable()) {
      try {
        await db.badges.put(badgeRecord);
      } catch {
        memBadges.set(badgeRecord.badgeId, badgeRecord);
      }
    }
    memBadges.set(badgeRecord.badgeId, badgeRecord);

    return badgeRecord;
  },

  async getCompletedLabs(): Promise<CompletedLabRecord[]> {
    if (!isIndexedDbAvailable()) return Array.from(memCompletedLabs.values());
    try {
      return await db.completedLabs.toArray();
    } catch {
      return Array.from(memCompletedLabs.values());
    }
  },

  async getBadges(): Promise<BadgeRecord[]> {
    if (!isIndexedDbAvailable()) return Array.from(memBadges.values());
    try {
      return await db.badges.toArray();
    } catch {
      return Array.from(memBadges.values());
    }
  },

  async getConceptMastery(): Promise<ConceptMasteryRecord[]> {
    if (!isIndexedDbAvailable()) return Array.from(memConcepts.values());
    try {
      return await db.conceptMastery.toArray();
    } catch {
      return Array.from(memConcepts.values());
    }
  },

  // ---------------------------------------------------------------------------
  // LIVING VILLAGE SIMULATOR PERSISTENCE (Backward-Compatible Additive Store)
  // ---------------------------------------------------------------------------
  async getVillageSimulationState(): Promise<VillageSimulationState | null> {
    if (!isIndexedDbAvailable()) {
      return memSimState ? hydrateCompatibleSimulationState(memSimState) : null;
    }
    try {
      const saved = await db.villageSimState.get('current');
      return saved?.state ? hydrateCompatibleSimulationState(saved.state) : null;
    } catch {
      return memSimState ? hydrateCompatibleSimulationState(memSimState) : null;
    }
  },

  async saveVillageSimulationState(state: VillageSimulationState): Promise<void> {
    const clean = hydrateCompatibleSimulationState(state);
    memSimState = structuredClone(clean);
    if (isIndexedDbAvailable()) {
      try {
        await db.villageSimState.put({
          id: 'current',
          state: clean,
          updatedAt: Date.now(),
        });
      } catch {
        // Fallback already stored in memSimState
      }
    }
  },

  async getMissionProgress(): Promise<MissionProgressRecord[]> {
    if (!isIndexedDbAvailable()) return Array.from(memMissions.values());
    try {
      return await db.missionProgress.toArray();
    } catch {
      return Array.from(memMissions.values());
    }
  },

  async saveMissionProgress(record: MissionProgressRecord): Promise<void> {
    memMissions.set(record.missionId, record);
    if (isIndexedDbAvailable()) {
      try {
        await db.missionProgress.put(record);
      } catch {
        // Ignored; memory fallback saved
      }
    }
  },

  async saveWhatIfScenario(record: SavedWhatIfRecord): Promise<void> {
    memWhatIfs.set(record.id, record);
    if (isIndexedDbAvailable()) {
      try {
        await db.whatIfScenarios.put(record);
      } catch {
        // Ignored
      }
    }
  },

  async getWhatIfScenarios(): Promise<SavedWhatIfRecord[]> {
    if (!isIndexedDbAvailable()) return Array.from(memWhatIfs.values());
    try {
      return await db.whatIfScenarios.toArray();
    } catch {
      return Array.from(memWhatIfs.values());
    }
  },

  async recordSimQuestionAttempt(entry: Omit<SimQuestionHistoryRecord, 'id'>): Promise<void> {
    memSimQuestions.push(entry);
    if (isIndexedDbAvailable()) {
      try {
        await db.simQuestionHistory.add(entry);
      } catch {
        // Ignored
      }
    }
  },

  async getSimQuestionHistory(): Promise<SimQuestionHistoryRecord[]> {
    if (!isIndexedDbAvailable()) return [...memSimQuestions];
    try {
      return await db.simQuestionHistory.toArray();
    } catch {
      return [...memSimQuestions];
    }
  },

  // ---------------------------------------------------------------------------
  // PROCEDURAL VILLAGE STORY ENGINE PERSISTENCE (Dexie v3, Backward-Compatible)
  // ---------------------------------------------------------------------------
  async getStoryEngineState(): Promise<PersistedStoryEngineState> {
    if (!isIndexedDbAvailable()) {
      return hydrateCompatibleStoryState(memStoryState);
    }
    try {
      const saved = await db.storyEngineState.get('current');
      return hydrateCompatibleStoryState(saved);
    } catch {
      return hydrateCompatibleStoryState(memStoryState);
    }
  },

  async saveStoryEngineState(nextState: PersistedStoryEngineState): Promise<void> {
    const clean = hydrateCompatibleStoryState({ ...nextState, id: 'current', updatedAt: Date.now() });
    memStoryState = structuredClone(clean);
    if (isIndexedDbAvailable()) {
      try {
        await db.storyEngineState.put(clean);
      } catch {
        // Fallback already stored in memStoryState
      }
    }
  },

  // ---------------------------------------------------------------------------
  // 2.5D ISOMETRIC ENTERABLE WORLDS PERSISTENCE (Dexie v4, Backward-Compatible)
  // ---------------------------------------------------------------------------
  async getInteriorProgress(): Promise<PersistedInteriorProgress> {
    if (!isIndexedDbAvailable()) {
      return hydrateCompatibleInteriorProgress(memInteriorProgress);
    }
    try {
      const saved = await db.interiorProgress.get('current');
      return hydrateCompatibleInteriorProgress(saved);
    } catch {
      return hydrateCompatibleInteriorProgress(memInteriorProgress);
    }
  },

  async saveInteriorProgress(next: PersistedInteriorProgress): Promise<void> {
    const clean = hydrateCompatibleInteriorProgress({
      ...next,
      id: 'current',
      updatedAt: Date.now(),
    });
    memInteriorProgress = structuredClone(clean);
    if (isIndexedDbAvailable()) {
      try {
        await db.interiorProgress.put(clean);
      } catch {
        // Fallback already stored in memInteriorProgress
      }
    }
  },

  async recordInteriorVisit(
    facilityId: InteriorFacilityId,
    exteriorReturn?: ExteriorReturnState
  ): Promise<PersistedInteriorProgress> {
    const curr = await this.getInteriorProgress();
    const visited = curr.visitedFacilityIds.includes(facilityId)
      ? curr.visitedFacilityIds
      : [...curr.visitedFacilityIds, facilityId];
    const next: PersistedInteriorProgress = {
      ...curr,
      activeFacilityId: facilityId,
      exteriorReturn: exteriorReturn ?? curr.exteriorReturn,
      visitedFacilityIds: visited,
      updatedAt: Date.now(),
    };
    await this.saveInteriorProgress(next);
    return next;
  },

  async saveInteriorPosition(
    facilityId: InteriorFacilityId,
    gridPos: GridPoint
  ): Promise<void> {
    const curr = await this.getInteriorProgress();
    if (curr.activeFacilityId !== facilityId) return;
    await this.saveInteriorProgress({
      ...curr,
      playerGridPos: { x: Math.round(gridPos.x * 100) / 100, y: Math.round(gridPos.y * 100) / 100 },
    });
  },

  async clearActiveInteriorFacility(): Promise<void> {
    const curr = await this.getInteriorProgress();
    await this.saveInteriorProgress({
      ...curr,
      activeFacilityId: null,
      playerGridPos: undefined,
    });
  },

  async recordInteriorStationComplete(params: {
    facilityId: InteriorFacilityId;
    stationId: string;
    totalStationsInFacility: number;
    xpReward: number;
    resultSummary: string;
  }): Promise<{ progress: PersistedInteriorProgress; xpAwarded: number; missionCompletedNow: boolean }> {
    const curr = await this.getInteriorProgress();
    const existingList = curr.completedStationIds[params.facilityId] || [];
    const newlyCompleted = !existingList.includes(params.stationId);
    const updatedList = newlyCompleted ? [...existingList, params.stationId] : existingList;

    const allStationsDone = updatedList.length >= params.totalStationsInFacility;
    const missionNewlyCompleted =
      allStationsDone && !curr.completedMissionIds.includes(params.facilityId);
    const completedMissions = missionNewlyCompleted
      ? [...curr.completedMissionIds, params.facilityId]
      : curr.completedMissionIds;

    const xpToAward =
      (newlyCompleted ? params.xpReward : 0) + (missionNewlyCompleted ? 75 : 0);

    if (xpToAward > 0) {
      await this.addXp(xpToAward);
    }

    const next: PersistedInteriorProgress = {
      ...curr,
      completedStationIds: {
        ...curr.completedStationIds,
        [params.facilityId]: updatedList,
      },
      completedMissionIds: completedMissions,
      experimentResults: {
        ...curr.experimentResults,
        [params.stationId]: {
          summary: params.resultSummary,
          timestamp: Date.now(),
        },
      },
      updatedAt: Date.now(),
    };
    await this.saveInteriorProgress(next);
    return {
      progress: next,
      xpAwarded: xpToAward,
      missionCompletedNow: missionNewlyCompleted,
    };
  },

  // ---------------------------------------------------------------------------
  // ISOLATED 3D RICE MILL EXPERIENCE PERSISTENCE (Dexie v5)
  // ---------------------------------------------------------------------------
  async getRiceMill3dProgress(): Promise<PersistedRiceMill3DState> {
    if (!isIndexedDbAvailable()) {
      return hydrateCompatibleRiceMill3dProgress(memRiceMill3dState);
    }
    try {
      const saved = await db.riceMill3dProgress.get('current');
      return hydrateCompatibleRiceMill3dProgress(saved);
    } catch {
      return hydrateCompatibleRiceMill3dProgress(memRiceMill3dState);
    }
  },

  async saveRiceMill3dProgress(next: PersistedRiceMill3DState): Promise<void> {
    const clean = hydrateCompatibleRiceMill3dProgress({ ...next, id: 'current' });
    memRiceMill3dState = structuredClone(clean);
    if (isIndexedDbAvailable()) {
      try {
        await db.riceMill3dProgress.put(clean);
      } catch {
        // Fallback already stored in memRiceMill3dState
      }
    }
  },
};
