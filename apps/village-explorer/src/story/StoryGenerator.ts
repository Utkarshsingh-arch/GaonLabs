import { seededRandom } from './StorySelector';
import {
  DifficultyPath,
  StoryInstance,
  StoryQuestionVariant,
  StoryTemplate,
  StoryVariationTemplate,
} from './StoryState';

export class StoryGenerator {
  public static buildInstance(params: {
    template: StoryTemplate;
    variation: StoryVariationTemplate;
    seed: number;
    difficulty: DifficultyPath;
  }): StoryInstance {
    const { template, variation, seed, difficulty } = params;
    const rng = seededRandom(seed);

    // Deterministic seeded shuffle of cluePool so investigation feels varied
    const clueTargets = [...variation.cluePool].sort(() => rng() - 0.5);

    // Select matching difficulty question variant or fall back gracefully
    const matchingQ: StoryQuestionVariant =
      variation.questionVariants.find((q) => q.difficulty === difficulty) ||
      variation.questionVariants[Math.floor(rng() * variation.questionVariants.length)] ||
      variation.questionVariants[0];

    const now = Date.now();
    return {
      instanceId: `inst_${variation.variantId}_${seed}`,
      storyId: template.id,
      family: template.family,
      variantId: variation.variantId,
      seed,
      stage: 'INTRODUCED',
      difficulty,
      startedAt: now,
      updatedAt: now,
      npcId: variation.npcId,
      npcName: variation.npcName,
      title: variation.title,
      problemStatement: variation.problemStatement,
      mitraIntro: variation.mitraIntro,
      clueTargets,
      minCluesRequired: Math.min(variation.minCluesRequired, clueTargets.length),
      collectedClueIds: [],
      visitedLocationIds: [],
      targetLabKind: variation.targetLabKind,
      targetLabId: variation.targetLabId,
      targetLabLabel: variation.targetLabLabel,
      labExperimentCompleted: false,
      question: matchingQ,
      questionAnsweredCorrect: false,
      decisions: variation.decisions,
      xpAwarded: 0,
      unlockedFollowUpIds: variation.followupStoryIds,
    };
  }
}
