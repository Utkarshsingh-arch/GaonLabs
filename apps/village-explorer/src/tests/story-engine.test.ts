import { beforeEach, describe, expect, it } from 'vitest';
import { StoryDirector } from '../story/StoryDirector';
import { StoryGenerator } from '../story/StoryGenerator';
import { StoryRegistry } from '../story/StoryRegistry';
import { StorySelector } from '../story/StorySelector';
import { storyRunner } from '../story/StoryRunner';
import { StoryFamilyId } from '../story/StoryState';
import { buildNpcMemoryGreeting } from '../story/data/npcStories';
import { NPCMemoryManager } from '../story/memory/NPCStoryMemory';
import { QuestEngine } from '../story/quests/QuestEngine';
import { QuestEvaluator } from '../story/quests/QuestEvaluator';
import { DiscoveryPassportEngine, PASSPORT_STAMPS } from '../story/achievements/DiscoveryPassport';
import { StoryContextQuestionGenerator } from '../story/learning/ContextQuestionGenerator';
import {
  createDefaultStoryState,
  hydrateCompatibleStoryState,
  progressStore,
} from '../storage/progressStore';

describe('GaonLabs Procedural Village Story Engine & Living Adventure', () => {
  beforeEach(async () => {
    await storyRunner.resetForTests();
  });

  it('registers all 8 STEM Story Families and validates every variation against real village buildings and NPCs', () => {
    const templates = StoryRegistry.getAllTemplates();
    const expectedFamilies: StoryFamilyId[] = [
      'water_mysteries',
      'agricultural_mysteries',
      'village_engineering',
      'health_hygiene',
      'energy_electricity',
      'market_business',
      'nature_biodiversity',
      'railway_transportation',
    ];

    const presentFamilies = new Set(templates.map((t) => t.family));
    expectedFamilies.forEach((fam) => {
      expect(presentFamilies.has(fam)).toBe(true);
    });

    let totalVariations = 0;
    for (const template of templates) {
      expect(template.variations.length).toBeGreaterThanOrEqual(1);
      template.variations.forEach((_, idx) => {
        totalVariations += 1;
        expect(StoryRegistry.isVariationWorldValid(template, idx)).toBe(true);
      });
    }
    expect(totalVariations).toBeGreaterThanOrEqual(15);
  });

  it('produces deterministic seeded stories, prioritizes Drying Farm for new players, and respects anti-repetition cooldown', () => {
    const baseState = createDefaultStoryState();

    // New player gets "The Mystery of the Drying Farm" with fixed seed repeatability
    const first = StoryDirector.createRecommendedStory({
      storyState: baseState,
      grade: 6,
      completedLabIds: new Set(),
      conceptMastery: [],
      role: 'scientist',
      difficulty: 'builder',
      seedHint: 424242,
    });
    const repeated = StoryDirector.createRecommendedStory({
      storyState: baseState,
      grade: 6,
      completedLabIds: new Set(),
      conceptMastery: [],
      role: 'scientist',
      difficulty: 'builder',
      seedHint: 424242,
    });

    expect(first.variantId).toBe('drying_farm_canal_drip');
    expect(first.title.en).toBe('The Mystery of the Drying Farm');
    expect(first.title.en).toBe(repeated.title.en);
    expect(first.clueTargets.length).toBe(repeated.clueTargets.length);
    expect(first.question.id).toBe(repeated.question.id);

    // Anti-repetition cooldown shifts recommendation away from recently completed story
    const postCompletionState = {
      ...baseState,
      completedStoryIds: [first.variantId, first.storyId],
      recentStoryIds: [first.variantId, first.storyId],
    };
    const nextStory = StoryDirector.createRecommendedStory({
      storyState: postCompletionState,
      grade: 7,
      completedLabIds: new Set(['farm']),
      conceptMastery: [
        {
          concept: 'Solar Energy Conversion',
          zoneId: 'solar',
          attempts: 2,
          correctCount: 0,
          masteryScore: 0,
          lastAttemptAt: Date.now(),
        },
      ],
      role: 'engineer',
      difficulty: 'strategist',
      seedHint: 999111,
    });
    expect(nextStory.variantId).not.toBe(first.variantId);
    expect(nextStory.difficulty).toBe('strategist');
  });

  it('executes full quest lifecycle & end-to-end "The Mystery of the Drying Farm" adventure via storyRunner', async () => {
    await storyRunner.hydrate();
    const initialXp = (await progressStore.getProfile())?.xp ?? 0;

    // Start recommended adventure (Drying Farm)
    const started = await storyRunner.startActiveStory();
    expect(started.variantId).toBe('drying_farm_canal_drip');
    expect(started.npcId).toBe('npc_farmer_ramu');
    expect(started.stage).toBe('ACTIVE');

    // Collect clues physically across Well + Farm
    await storyRunner.collectClue(started.clueTargets[0].id);
    let snap = storyRunner.getSnapshot();
    expect(snap.storyState.activeStory?.stage).toBe('INVESTIGATING');
    expect(QuestEvaluator.evaluate(snap.storyState.activeStory!).canResolve).toBe(false);

    await storyRunner.collectClue(started.clueTargets[1].id);
    snap = storyRunner.getSnapshot();
    expect(snap.storyState.activeStory?.stage).toBe('EVIDENCE_COLLECTED');

    // Visit target Farm Lab to mark experiment activity
    await storyRunner.recordLabOrCivicVisited('farm', false);
    snap = storyRunner.getSnapshot();
    expect(snap.storyState.activeStory?.labExperimentCompleted).toBe(true);
    expect(snap.storyState.activeStory?.stage).toBe('DECISION_PENDING');
    expect(QuestEvaluator.evaluate(snap.storyState.activeStory!).canResolve).toBe(true);

    // Evaluate contextual STEM reasoning question deterministically
    const activeQ = snap.storyState.activeStory!.question;
    const ans =
      activeQ.format === 'numeric'
        ? activeQ.numericAnswer ?? 0
        : activeQ.format === 'fill_blank'
          ? (activeQ.blankAnswers?.[0] ?? '')
          : (activeQ.correctIndex ?? 0);
    const qResult = await storyRunner.submitStoryQuestionAnswer(ans, 'en');
    expect(qResult.correct).toBe(true);

    // Resolve with engineering solution decision
    const resolved = await storyRunner.resolveWithDecision('drip_repair');
    expect(resolved.completedStory).not.toBeNull();
    expect(resolved.bonusXp).toBeGreaterThan(0);

    const postSnap = storyRunner.getSnapshot();
    expect(postSnap.storyState.activeStory).toBeNull();
    expect(postSnap.storyState.completedStoryIds).toContain('drying_farm_canal_drip');
    expect(postSnap.storyState.unlockedFollowUpIds.length).toBeGreaterThan(0);

    const afterXp = (await progressStore.getProfile())?.xp ?? 0;
    expect(afterXp).toBeGreaterThan(initialXp);

    // Verify Farmer Ramu's NPC memory remembers the decision
    const ramuMem = postSnap.storyState.npcMemory['npc_farmer_ramu'];
    expect(ramuMem).toBeDefined();
    expect(ramuMem.completedStoryIds).toContain(resolved.completedStory!.storyId);
    const greeting = buildNpcMemoryGreeting('npc_farmer_ramu', postSnap.storyState.npcMemory, 'Aarav', 'en');
    expect(greeting).toBeTruthy();
    expect(greeting!.toLowerCase()).toContain('drip');
  });

  it('maintains NPC memory & multilingual greetings cleanly', () => {
    let memMap = NPCMemoryManager.recordFirstMeet({}, 'npc_sarpanch', 'story_drying_farm');
    expect(memMap['npc_sarpanch'].firstMet).toBe(true);

    memMap = NPCMemoryManager.recordStoryResolution(memMap, {
      npcId: 'npc_sarpanch',
      storyId: 'story_drying_farm',
      decisionLabel: 'Seal Bunds & Install Drip Irrigation',
      followupIds: ['story_agriculture_crop_yield'],
    });
    expect(memMap['npc_sarpanch'].completedStoryIds).toContain('story_drying_farm');
    expect(memMap['npc_sarpanch'].unlockedFollowUps).toContain('story_agriculture_crop_yield');
    expect(buildNpcMemoryGreeting('npc_sarpanch', memMap, 'Meera', 'hi')).toContain('Seal Bunds');
    expect(buildNpcMemoryGreeting('npc_sarpanch', memMap, 'Meera', 'kn')).toContain('Seal Bunds');
  });

  it('unlocks My Village STEM Passport stamps and prevents duplicate bonus XP awards', () => {
    let state = createDefaultStoryState();
    state.discoveredTreeVarieties = ['neem', 'banyan', 'mango', 'coconut', 'banana', 'oak'];
    state.completedCivicIds = [
      'village_hospital',
      'railway_station',
      'village_marketplace',
      'cooperative_bank',
    ];
    state.completedStoryIds = ['story_drying_farm'];

    const completedLabs = new Set(['well', 'solar']);
    const firstEval = DiscoveryPassportEngine.evaluateStamps({
      storyState: state,
      completedLabIds: completedLabs,
    });

    expect(firstEval.unlockedStampIds).toContain('passport_mechanics');
    expect(firstEval.unlockedStampIds).toContain('passport_energy');
    expect(firstEval.unlockedStampIds).toContain('passport_nature');
    expect(firstEval.unlockedStampIds).toContain('passport_community');
    expect(firstEval.unlockedStampIds).toContain('passport_water');
    expect(firstEval.xpToAward).toBeGreaterThan(0);

    // Once awardedStampXpIds records them, re-evaluating must award 0 duplicate XP
    state = {
      ...state,
      unlockedStampIds: firstEval.unlockedStampIds,
      awardedStampXpIds: [...firstEval.unlockedStampIds],
    };
    const repeatEval = DiscoveryPassportEngine.evaluateStamps({
      storyState: state,
      completedLabIds: completedLabs,
    });
    expect(repeatEval.xpToAward).toBe(0);
    expect(PASSPORT_STAMPS.length).toBe(8);
  });

  it('persists story state across reloads and safely hydrates partial legacy saves', async () => {
    const partialLegacy = hydrateCompatibleStoryState({
      preferredRole: 'farmer',
      completedStoryIds: ['story_drying_farm'],
    });
    expect(partialLegacy.id).toBe('current');
    expect(partialLegacy.preferredRole).toBe('farmer');
    expect(partialLegacy.difficulty).toBe('builder');
    expect(Array.isArray(partialLegacy.unlockedStampIds)).toBe(true);

    await progressStore.saveStoryEngineState(partialLegacy);
    const reloaded = await progressStore.getStoryEngineState();
    expect(reloaded.preferredRole).toBe('farmer');
    expect(reloaded.completedStoryIds).toContain('story_drying_farm');
  });

  it('safely handles deterministic question grading and offline AI-disabled hints', async () => {
    const template = StoryRegistry.getTemplateById('story_drying_farm')!;
    const instance = StoryGenerator.buildInstance({
      template,
      variation: template.variations[0],
      seed: 12345,
      difficulty: 'explorer',
    });

    // Wrong option returns helpful deterministic hint without crashing
    const wrong = StoryContextQuestionGenerator.evaluateAnswer(instance, 99, 'en');
    expect(wrong.correct).toBe(false);
    expect(wrong.feedback.length).toBeGreaterThan(10);

    // Offline adaptive hint resolves deterministically
    const offlineHint = await StoryContextQuestionGenerator.getAdaptiveStoryHint({
      story: instance,
      lang: 'en',
      grade: 6,
      aiEnabled: false,
    });
    expect(offlineHint).toBe(instance.question.hint.en);

    // QuestEngine manual stage transition check
    const accepted = QuestEngine.acceptStory(instance);
    expect(accepted.stage).toBe('ACTIVE');
    const clued = QuestEngine.recordClueCollected(
      accepted,
      instance.clueTargets[0].id,
      instance.clueTargets[0].locationId
    );
    expect(clued.newlyCollected).toBe(true);
    expect(clued.updated.collectedClueIds.length).toBe(1);

    // Selector handles strict filter fallback without returning null
    const fallbackSel = StorySelector.selectNextStory({
      storyState: createDefaultStoryState(),
      grade: 6,
      completedLabIds: new Set(['well', 'farm', 'house', 'tank', 'solar', 'soil']),
      conceptMastery: [],
      role: 'explorer',
      difficulty: 'explorer',
      seedHint: 77,
    });
    expect(fallbackSel.template).toBeDefined();
    expect(fallbackSel.variation).toBeDefined();
  });
});
