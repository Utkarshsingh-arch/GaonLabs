import { NPCStoryMemory } from '../StoryState';

export const NPCMemoryManager = {
  recordFirstMeet(
    memoryMap: Record<string, NPCStoryMemory>,
    npcId: string,
    activeStoryId?: string
  ): Record<string, NPCStoryMemory> {
    const existing = memoryMap[npcId] || {
      npcId,
      firstMet: true,
      completedStoryIds: [],
      previousDecisions: [],
      unlockedFollowUps: [],
    };
    return {
      ...memoryMap,
      [npcId]: {
        ...existing,
        firstMet: true,
        activeStoryId: activeStoryId ?? existing.activeStoryId,
        lastInteractedAt: Date.now(),
      },
    };
  },

  recordStoryResolution(
    memoryMap: Record<string, NPCStoryMemory>,
    params: {
      npcId: string;
      storyId: string;
      decisionLabel: string;
      followupIds: string[];
    }
  ): Record<string, NPCStoryMemory> {
    const { npcId, storyId, decisionLabel, followupIds } = params;
    const existing = memoryMap[npcId] || {
      npcId,
      firstMet: true,
      completedStoryIds: [],
      previousDecisions: [],
      unlockedFollowUps: [],
    };

    const completedStoryIds = existing.completedStoryIds.includes(storyId)
      ? existing.completedStoryIds
      : [...existing.completedStoryIds, storyId];

    const previousDecisions = existing.previousDecisions.includes(decisionLabel)
      ? existing.previousDecisions
      : [...existing.previousDecisions, decisionLabel];

    const unlockedSet = new Set([...existing.unlockedFollowUps, ...followupIds]);

    return {
      ...memoryMap,
      [npcId]: {
        ...existing,
        firstMet: true,
        activeStoryId: undefined,
        completedStoryIds,
        previousDecisions,
        unlockedFollowUps: Array.from(unlockedSet),
        lastInteractedAt: Date.now(),
      },
    };
  },
};
