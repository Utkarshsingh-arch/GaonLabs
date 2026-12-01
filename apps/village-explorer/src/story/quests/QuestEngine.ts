import { StoryInstance } from '../StoryState';
import { QuestEvaluator } from './QuestEvaluator';

export class QuestEngine {
  public static acceptStory(story: StoryInstance): StoryInstance {
    return {
      ...story,
      stage: story.collectedClueIds.length > 0 ? 'INVESTIGATING' : 'ACTIVE',
      updatedAt: Date.now(),
    };
  }

  public static recordClueCollected(
    story: StoryInstance,
    clueId: string,
    locationId: string
  ): { updated: StoryInstance; newlyCollected: boolean } {
    const alreadyHas = story.collectedClueIds.includes(clueId);
    const collectedClueIds = alreadyHas ? story.collectedClueIds : [...story.collectedClueIds, clueId];
    const visitedLocationIds = story.visitedLocationIds.includes(locationId)
      ? story.visitedLocationIds
      : [...story.visitedLocationIds, locationId];

    const draft: StoryInstance = {
      ...story,
      collectedClueIds,
      visitedLocationIds,
      updatedAt: Date.now(),
    };
    draft.stage = QuestEvaluator.deriveLifecycleStage(draft);
    return { updated: draft, newlyCollected: !alreadyHas };
  }

  public static recordExperimentActivity(story: StoryInstance, labId: string): StoryInstance {
    if (story.targetLabId !== labId && !story.visitedLocationIds.includes(labId)) {
      return story;
    }
    const draft: StoryInstance = {
      ...story,
      labExperimentCompleted: story.targetLabId === labId ? true : story.labExperimentCompleted,
      visitedLocationIds: story.visitedLocationIds.includes(labId)
        ? story.visitedLocationIds
        : [...story.visitedLocationIds, labId],
      stage:
        story.stage === 'EVIDENCE_COLLECTED' || story.collectedClueIds.length >= story.minCluesRequired
          ? 'DECISION_PENDING'
          : 'EXPERIMENTING',
      updatedAt: Date.now(),
    };
    draft.stage = QuestEvaluator.deriveLifecycleStage(draft);
    return draft;
  }

  public static recordQuestionSolved(story: StoryInstance): StoryInstance {
    const draft: StoryInstance = {
      ...story,
      questionAnsweredCorrect: true,
      updatedAt: Date.now(),
    };
    draft.stage = QuestEvaluator.deriveLifecycleStage(draft);
    return draft;
  }

  public static applyFinalDecision(
    story: StoryInstance,
    decisionId: string
  ): { updated: StoryInstance; bonusXp: number; outcomeSummary: string } {
    const option = story.decisions.find((d) => d.id === decisionId) || story.decisions[0];
    const now = Date.now();
    const updated: StoryInstance = {
      ...story,
      chosenDecisionId: option.id,
      outcomeSummary: option.outcomeFeedback.en,
      completedAt: now,
      stage: story.unlockedFollowUpIds.length > 0 ? 'FOLLOW_UP_UNLOCKED' : 'COMPLETED',
      updatedAt: now,
    };
    return {
      updated,
      bonusXp: option.xpBonus,
      outcomeSummary: option.outcomeFeedback.en,
    };
  }
}
