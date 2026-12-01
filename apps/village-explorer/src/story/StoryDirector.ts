import { StoryGenerator } from './StoryGenerator';
import { StorySelectionContext, StorySelector } from './StorySelector';
import { StoryInstance } from './StoryState';

export class StoryDirector {
  public static createRecommendedStory(ctx: StorySelectionContext): StoryInstance {
    const { template, variation, seed } = StorySelector.selectNextStory(ctx);
    return StoryGenerator.buildInstance({
      template,
      variation,
      seed,
      difficulty: ctx.difficulty ?? ctx.storyState.difficulty ?? 'builder',
    });
  }
}
