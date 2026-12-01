import { QuestLifecycleStage, StoryInstance } from '../StoryState';

export interface QuestEvaluationSummary {
  cluesCollected: number;
  cluesRequired: number;
  hasEnoughClues: boolean;
  experimentDone: boolean;
  questionSolved: boolean;
  decisionMade: boolean;
  canResolve: boolean;
  nextSuggestedStep: string;
}

export class QuestEvaluator {
  public static evaluate(story: StoryInstance): QuestEvaluationSummary {
    const cluesCollected = story.collectedClueIds.length;
    const cluesRequired = story.minCluesRequired;
    const hasEnoughClues = cluesCollected >= cluesRequired;
    const experimentDone = story.labExperimentCompleted;
    const questionSolved = story.questionAnsweredCorrect;
    const decisionMade = Boolean(story.chosenDecisionId);

    const canResolve = hasEnoughClues && (experimentDone || questionSolved);

    let nextSuggestedStep = 'Talk to the villager or walk to an investigation clue marker.';
    if (!hasEnoughClues) {
      nextSuggestedStep = `Inspect ${cluesRequired - cluesCollected} more village clue(s) on the map.`;
    } else if (!experimentDone) {
      nextSuggestedStep = `Open ${story.targetLabLabel.en} to run an interactive experiment.`;
    } else if (!questionSolved) {
      nextSuggestedStep = 'Answer Mitra’s contextual STEM challenge in the Investigation Panel.';
    } else if (!decisionMade) {
      nextSuggestedStep = 'Choose your final scientific solution in the Decision Panel.';
    } else {
      nextSuggestedStep = 'Mission Complete! Explore the unlocked follow-up adventure.';
    }

    return {
      cluesCollected,
      cluesRequired,
      hasEnoughClues,
      experimentDone,
      questionSolved,
      decisionMade,
      canResolve,
      nextSuggestedStep,
    };
  }

  public static deriveLifecycleStage(story: StoryInstance): QuestLifecycleStage {
    if (story.chosenDecisionId && story.unlockedFollowUpIds.length > 0 && story.completedAt) {
      return 'FOLLOW_UP_UNLOCKED';
    }
    if (story.completedAt) {
      return 'COMPLETED';
    }
    if (story.chosenDecisionId) {
      return 'RESOLVED';
    }
    const evalRes = this.evaluate(story);
    if (evalRes.hasEnoughClues && (evalRes.experimentDone || evalRes.questionSolved)) {
      return 'DECISION_PENDING';
    }
    if (evalRes.hasEnoughClues) {
      return 'EVIDENCE_COLLECTED';
    }
    if (story.collectedClueIds.length > 0 || story.visitedLocationIds.length > 0) {
      return 'INVESTIGATING';
    }
    return story.stage === 'INTRODUCED' ? 'INTRODUCED' : 'ACTIVE';
  }
}
