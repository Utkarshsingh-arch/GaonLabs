import { SupportedGrade } from '../learning/curriculum/ncertRegistry';
import { ConceptMasteryRecord } from '../storage/db';
import { StoryRegistry } from './StoryRegistry';
import {
  DifficultyPath,
  PersistedStoryEngineState,
  PlayerRoleId,
  StoryTemplate,
  StoryVariationTemplate,
} from './StoryState';

export interface StorySelectionContext {
  storyState: PersistedStoryEngineState;
  grade: SupportedGrade;
  completedLabIds: Set<string>;
  conceptMastery: ConceptMasteryRecord[];
  role?: PlayerRoleId | null;
  difficulty?: DifficultyPath;
  seedHint?: number;
}

/** Deterministic seeded PRNG (Mulberry32) */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class StorySelector {
  public static selectNextStory(ctx: StorySelectionContext): {
    template: StoryTemplate;
    variation: StoryVariationTemplate;
    seed: number;
  } {
    const templates = StoryRegistry.getAllTemplates();
    const recentSet = new Set(ctx.storyState.recentStoryIds.slice(-3));
    const completedSet = new Set(ctx.storyState.completedStoryIds);
    const unlockedSet = new Set(ctx.storyState.unlockedFollowUpIds);
    const discoveredLocs = new Set(ctx.storyState.discoveredLocations);
    const weakConcepts = new Set(
      ctx.conceptMastery.filter((c) => c.masteryScore < 0.65).map((c) => c.concept)
    );

    const activeRole = ctx.role ?? ctx.storyState.preferredRole;
    const baseSeed =
      ctx.seedHint ??
      ((Date.now() ^ ((ctx.storyState.completedStoryIds.length + 1) * 2654435761)) >>> 0);
    const rng = seededRandom(baseSeed);

    const candidates: Array<{
      template: StoryTemplate;
      variation: StoryVariationTemplate;
      weight: number;
    }> = [];

    for (const tmpl of templates) {
      if (ctx.grade < tmpl.minGrade) continue;

      tmpl.variations.forEach((variation, vIdx) => {
        if (!StoryRegistry.isVariationWorldValid(tmpl, vIdx)) return;

        let weight = 10;

        // First story hook prioritization ("The Mystery of the Drying Farm") for brand-new players
        if (
          ctx.storyState.completedStoryIds.length === 0 &&
          variation.variantId === 'drying_farm_canal_drip'
        ) {
          weight += 80;
        }

        // Anti-repetition cooldown
        if (recentSet.has(variation.variantId) || recentSet.has(tmpl.id)) {
          weight -= 8;
        }

        // Prefer uncompleted variants / stories
        if (!completedSet.has(variation.variantId) && !completedSet.has(tmpl.id)) {
          weight += 25;
        }

        // Prefer unlocked follow-up stories
        if (unlockedSet.has(tmpl.id)) {
          weight += 22;
        }

        // Prefer role alignment cleanly (without locking anything!)
        if (activeRole && tmpl.recommendedRoles.includes(activeRole)) {
          weight += 18;
        }

        // Prefer unexplored NPCs & unexplored buildings
        const npcMem = ctx.storyState.npcMemory[variation.npcId];
        if (!npcMem || !npcMem.firstMet) {
          weight += 14;
        }
        if (variation.requiredLocations.some((loc) => !discoveredLocs.has(loc))) {
          weight += 12;
        }

        // Prefer stories reinforcing weak concepts
        if (tmpl.concepts.some((c) => weakConcepts.has(c))) {
          weight += 16;
        }

        // Small seeded jitter so equally good candidates rotate fresh
        weight += rng() * 6;

        candidates.push({
          template: tmpl,
          variation,
          weight: Math.max(1, weight),
        });
      });
    }

    // Safe fallback if filters left zero candidates
    if (candidates.length === 0) {
      const fallbackTemplate = templates[0];
      return {
        template: fallbackTemplate,
        variation: fallbackTemplate.variations[0],
        seed: baseSeed,
      };
    }

    candidates.sort((a, b) => b.weight - a.weight);
    const chosen = candidates[0];
    return {
      template: chosen.template,
      variation: chosen.variation,
      seed: baseSeed,
    };
  }
}
