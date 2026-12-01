import { eventBus } from '../game/eventBus';
import { normalizeSupportedGrade } from '../learning/curriculum/curriculumMapper';
import { Lang } from '../learning/types';
import { createDefaultStoryState, progressStore } from '../storage/progressStore';
import { villageSimStore } from '../simulation/villageStore';
import { DiscoveryPassportEngine, PASSPORT_STAMPS } from './achievements/DiscoveryPassport';
import { StoryContextQuestionGenerator } from './learning/ContextQuestionGenerator';
import { NPCMemoryManager } from './memory/NPCStoryMemory';
import { QuestEngine } from './quests/QuestEngine';
import { QuestEvaluator } from './quests/QuestEvaluator';
import { StoryDirector } from './StoryDirector';
import { StoryRegistry } from './StoryRegistry';
import {
  DifficultyPath,
  PersistedStoryEngineState,
  PlayerRoleId,
  StoryClueNode,
  StoryInstance,
} from './StoryState';

export interface StoryRunnerSnapshot {
  hydrated: boolean;
  storyState: PersistedStoryEngineState;
  recommendedPreview: StoryInstance | null;
  activeClueInspect: StoryClueNode | null;
  lastUnlockBanner: { icon: string; title: string; detail: string } | null;
}

type StoryListener = (snap: StoryRunnerSnapshot) => void;

class StoryRunnerController {
  private hydrated = false;
  private storyState: PersistedStoryEngineState = createDefaultStoryState();
  private recommendedPreview: StoryInstance | null = null;
  private activeClueInspect: StoryClueNode | null = null;
  private lastUnlockBanner: { icon: string; title: string; detail: string } | null = null;
  private listeners: Set<StoryListener> = new Set();
  private busBound = false;

  public subscribe(cb: StoryListener): () => void {
    this.listeners.add(cb);
    cb(this.getSnapshot());
    return () => {
      this.listeners.delete(cb);
    };
  }

  public getSnapshot(): StoryRunnerSnapshot {
    return {
      hydrated: this.hydrated,
      storyState: this.storyState,
      recommendedPreview: this.recommendedPreview,
      activeClueInspect: this.activeClueInspect,
      lastUnlockBanner: this.lastUnlockBanner,
    };
  }

  private notify(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  public dismissBanner(): void {
    this.lastUnlockBanner = null;
    this.notify();
  }

  public openClueInspection(clue: StoryClueNode | null): void {
    this.activeClueInspect = clue;
    this.notify();
  }

  private bindBusListeners(): void {
    if (this.busBound) return;
    this.busBound = true;

    // Discover tree varieties & locations automatically when student explores/hovers
    eventBus.on('entity:hover', (payload?: { id?: string; category?: string }) => {
      if (!payload?.id) return;
      if (payload.category === 'tree') {
        const variety = payload.id.split('_')[1] || payload.id;
        this.recordTreeDiscovered(variety);
      } else if (
        payload.category === 'core_lab' ||
        payload.category === 'learning_house' ||
        payload.category === 'civic_center'
      ) {
        this.recordLocationVisited(payload.id);
      }
    });

    // When student enters any lab, learning house, or civic centre -> record experiment progress!
    eventBus.on('zone:enter', (d?: { id?: string }) => {
      if (d?.id) {
        this.recordLabOrCivicVisited(d.id, false);
      }
    });
    eventBus.on('house:enter', (d?: { id?: string }) => {
      if (d?.id) {
        this.recordLabOrCivicVisited(d.id, false);
      }
    });
    eventBus.on('civic:enter', (d?: { id?: string }) => {
      if (d?.id) {
        this.recordLabOrCivicVisited(d.id, true);
      }
    });
    eventBus.on('lab:completed', (zoneId?: string) => {
      if (zoneId) {
        this.recordLabOrCivicVisited(zoneId, false);
      }
    });
    eventBus.on('npc:interact', (payload?: { npc?: { id?: string } }) => {
      if (payload?.npc?.id) {
        this.recordNpcMet(payload.npc.id);
      }
    });
  }

  public async hydrate(): Promise<void> {
    this.bindBusListeners();
    if (this.hydrated) return;

    const saved = await progressStore.getStoryEngineState();
    this.storyState = saved;
    this.hydrated = true;

    if (!this.storyState.activeStory) {
      await this.prepareRecommendedOffer();
    } else {
      eventBus.emit('story:started', this.storyState.activeStory);
    }

    await this.evaluatePassportRewards();
    this.notify();
  }

  public async prepareRecommendedOffer(seedHint?: number): Promise<StoryInstance> {
    const [profile, completedLabs, mastery] = await Promise.all([
      progressStore.getProfile(),
      progressStore.getCompletedLabs(),
      progressStore.getConceptMastery(),
    ]);

    const offer = StoryDirector.createRecommendedStory({
      storyState: this.storyState,
      grade: normalizeSupportedGrade(profile?.grade),
      completedLabIds: new Set(completedLabs.map((l) => l.zoneId)),
      conceptMastery: mastery,
      role: this.storyState.preferredRole,
      difficulty: this.storyState.difficulty,
      seedHint,
    });
    this.recommendedPreview = offer;
    eventBus.emit('story:available', offer);
    this.notify();
    return offer;
  }

  public async startActiveStory(instance?: StoryInstance): Promise<StoryInstance> {
    const chosen = instance || this.recommendedPreview || (await this.prepareRecommendedOffer());
    const active = QuestEngine.acceptStory(chosen);

    const npcMemory = NPCMemoryManager.recordFirstMeet(
      this.storyState.npcMemory,
      active.npcId,
      active.storyId
    );

    this.storyState = {
      ...this.storyState,
      activeStory: active,
      npcMemory,
      updatedAt: Date.now(),
    };
    this.recommendedPreview = null;

    await progressStore.saveStoryEngineState(this.storyState);
    eventBus.emit('story:started', active);
    eventBus.emit('story:stageChanged', { storyId: active.storyId, stage: active.stage });
    this.notify();
    return active;
  }

  public async collectClue(clueId: string): Promise<void> {
    const active = this.storyState.activeStory;
    if (!active) return;

    const clueNode = active.clueTargets.find((c) => c.id === clueId);
    if (!clueNode) return;

    const { updated, newlyCollected } = QuestEngine.recordClueCollected(
      active,
      clueNode.id,
      clueNode.locationId
    );

    const locs = this.storyState.discoveredLocations.includes(clueNode.locationId)
      ? this.storyState.discoveredLocations
      : [...this.storyState.discoveredLocations, clueNode.locationId];

    this.storyState = {
      ...this.storyState,
      activeStory: updated,
      discoveredLocations: locs,
      updatedAt: Date.now(),
    };

    await progressStore.saveStoryEngineState(this.storyState);

    if (newlyCollected) {
      eventBus.emit('story:clueFound', { clue: clueNode, story: updated });
      eventBus.emit('quest:objectiveUpdated', QuestEvaluator.evaluate(updated));
    }
    if (updated.stage !== active.stage) {
      eventBus.emit('story:stageChanged', { storyId: updated.storyId, stage: updated.stage });
    }
    this.notify();
  }

  public async recordLocationVisited(locationId: string): Promise<void> {
    const locs = this.storyState.discoveredLocations.includes(locationId)
      ? this.storyState.discoveredLocations
      : [...this.storyState.discoveredLocations, locationId];

    let active = this.storyState.activeStory;
    if (active && !active.visitedLocationIds.includes(locationId)) {
      active = {
        ...active,
        visitedLocationIds: [...active.visitedLocationIds, locationId],
      };
    }

    this.storyState = {
      ...this.storyState,
      discoveredLocations: locs,
      activeStory: active,
      updatedAt: Date.now(),
    };
    await progressStore.saveStoryEngineState(this.storyState);
    await this.evaluatePassportRewards();
    this.notify();
  }

  public async recordTreeDiscovered(variety: string): Promise<void> {
    if (!variety || this.storyState.discoveredTreeVarieties.includes(variety)) return;
    this.storyState = {
      ...this.storyState,
      discoveredTreeVarieties: [...this.storyState.discoveredTreeVarieties, variety],
      updatedAt: Date.now(),
    };
    await progressStore.saveStoryEngineState(this.storyState);
    eventBus.emit('discovery:unlocked', { kind: 'tree', id: variety });
    await this.evaluatePassportRewards();
    this.notify();
  }

  public async recordNpcMet(npcId: string): Promise<void> {
    const npcMemory = NPCMemoryManager.recordFirstMeet(
      this.storyState.npcMemory,
      npcId,
      this.storyState.activeStory?.npcId === npcId ? this.storyState.activeStory.storyId : undefined
    );
    this.storyState = {
      ...this.storyState,
      npcMemory,
      updatedAt: Date.now(),
    };
    await progressStore.saveStoryEngineState(this.storyState);
    this.notify();
  }

  public async recordLabOrCivicVisited(id: string, isCivic: boolean): Promise<void> {
    const locs = this.storyState.discoveredLocations.includes(id)
      ? this.storyState.discoveredLocations
      : [...this.storyState.discoveredLocations, id];
    const civics =
      isCivic && !this.storyState.completedCivicIds.includes(id)
        ? [...this.storyState.completedCivicIds, id]
        : this.storyState.completedCivicIds;

    let updatedStory = this.storyState.activeStory;
    if (updatedStory) {
      updatedStory = QuestEngine.recordExperimentActivity(updatedStory, id);
      if (updatedStory.stage !== this.storyState.activeStory?.stage) {
        eventBus.emit('story:stageChanged', {
          storyId: updatedStory.storyId,
          stage: updatedStory.stage,
        });
      }
    }

    this.storyState = {
      ...this.storyState,
      discoveredLocations: locs,
      completedCivicIds: civics,
      activeStory: updatedStory,
      updatedAt: Date.now(),
    };
    await progressStore.saveStoryEngineState(this.storyState);
    await this.evaluatePassportRewards();
    this.notify();
  }

  public async submitStoryQuestionAnswer(
    answer: string | number,
    lang: Lang
  ): Promise<{ correct: boolean; feedback: string }> {
    const active = this.storyState.activeStory;
    if (!active) return { correct: false, feedback: 'No active story' };

    const res = StoryContextQuestionGenerator.evaluateAnswer(active, answer, lang);
    await progressStore.recordConceptAttempt(active.question.concept, 'farm', res.correct);

    if (res.correct) {
      const updated = QuestEngine.recordQuestionSolved(active);
      this.storyState = {
        ...this.storyState,
        activeStory: updated,
        updatedAt: Date.now(),
      };
      await progressStore.saveStoryEngineState(this.storyState);
      eventBus.emit('story:objectiveCompleted', { storyId: updated.storyId, objective: 'question' });
      this.notify();
    }
    return res;
  }

  public async resolveWithDecision(decisionId: string): Promise<{
    completedStory: StoryInstance | null;
    bonusXp: number;
    outcomeSummary: string;
  }> {
    const active = this.storyState.activeStory;
    if (!active) return { completedStory: null, bonusXp: 0, outcomeSummary: '' };

    const chosenOption = active.decisions.find((d) => d.id === decisionId) || active.decisions[0];
    const { updated, bonusXp, outcomeSummary } = QuestEngine.applyFinalDecision(
      active,
      chosenOption.id
    );

    const template = StoryRegistry.getTemplateById(active.storyId);
    const variantBaseXp =
      template?.variations.find((v) => v.variantId === active.variantId)?.baseXp ?? 85;
    const totalXpGain = variantBaseXp + bonusXp;
    updated.xpAwarded = totalXpGain;

    // Update Living Village Simulation state smoothly when applicable
    const activeFarmId = villageSimStore.getSnapshot().state.selectedPlotId;
    if (chosenOption.simulationActionHint === 'drip') {
      await villageSimStore.updateFarmPlot(activeFarmId, { irrigation: 'drip' }, 'IRRIGATION_CHANGED');
    } else if (chosenOption.simulationActionHint === 'ragi') {
      await villageSimStore.updateFarmPlot(activeFarmId, { crop: 'ragi' }, 'CROP_SELECTED');
    } else if (chosenOption.simulationActionHint === 'diversify') {
      await villageSimStore.updateFarmPlot(
        activeFarmId,
        { cropDiversified: true, secondaryCrop: 'pulses' },
        'CROP_SELECTED'
      );
    } else if (chosenOption.simulationActionHint === 'drainage') {
      await villageSimStore.placeStructure('drainage_channel', 'low_lying_basin');
    } else if (chosenOption.simulationActionHint === 'solar') {
      await villageSimStore.placeStructure('solar_array', 'midland_plain');
    } else if (chosenOption.simulationActionHint === 'rainwater') {
      await villageSimStore.placeStructure('rainwater_harvester', 'midland_plain');
    }

    const completedStoryIds = Array.from(
      new Set([...this.storyState.completedStoryIds, updated.storyId, updated.variantId])
    );
    const recentStoryIds = [...this.storyState.recentStoryIds, updated.variantId].slice(-6);
    const unlockedFollowUpIds = Array.from(
      new Set([...this.storyState.unlockedFollowUpIds, ...updated.unlockedFollowUpIds])
    );

    const npcMemory = NPCMemoryManager.recordStoryResolution(this.storyState.npcMemory, {
      npcId: updated.npcId,
      storyId: updated.storyId,
      decisionLabel: chosenOption.label.en,
      followupIds: updated.unlockedFollowUpIds,
    });

    this.storyState = {
      ...this.storyState,
      activeStory: null,
      completedStoryIds,
      recentStoryIds,
      unlockedFollowUpIds,
      npcMemory,
      updatedAt: Date.now(),
    };

    await progressStore.addXp(totalXpGain);
    await progressStore.saveStoryEngineState(this.storyState);

    this.lastUnlockBanner = {
      icon: '🎉',
      title: `Story Completed: ${updated.title.en}`,
      detail: `+${totalXpGain} XP • ${outcomeSummary}`,
    };

    eventBus.emit('story:decisionMade', { decisionId: chosenOption.id, story: updated });
    eventBus.emit('story:completed', { story: updated, xpAwarded: totalXpGain });
    if (updated.unlockedFollowUpIds.length > 0) {
      eventBus.emit('story:followupUnlocked', updated.unlockedFollowUpIds);
    }

    await this.evaluatePassportRewards();
    await this.prepareRecommendedOffer();
    this.notify();

    return { completedStory: updated, bonusXp: totalXpGain, outcomeSummary };
  }

  public async setPlayerRole(role: PlayerRoleId | null): Promise<void> {
    this.storyState = {
      ...this.storyState,
      preferredRole: role,
      updatedAt: Date.now(),
    };
    await progressStore.saveStoryEngineState(this.storyState);
    if (!this.storyState.activeStory) {
      await this.prepareRecommendedOffer();
    }
    this.notify();
  }

  public async setDifficulty(difficulty: DifficultyPath): Promise<void> {
    this.storyState = {
      ...this.storyState,
      difficulty,
      updatedAt: Date.now(),
    };
    await progressStore.saveStoryEngineState(this.storyState);
    if (!this.storyState.activeStory) {
      await this.prepareRecommendedOffer();
    }
    this.notify();
  }

  public async evaluatePassportRewards(): Promise<void> {
    const completedLabs = await progressStore.getCompletedLabs();
    const completedLabIds = new Set(completedLabs.map((l) => l.zoneId));
    const evalRes = DiscoveryPassportEngine.evaluateStamps({
      storyState: this.storyState,
      completedLabIds,
    });

    if (
      evalRes.unlockedStampIds.length !== this.storyState.unlockedStampIds.length ||
      evalRes.xpToAward > 0
    ) {
      const newlyEarnedIds = PASSPORT_STAMPS.filter(
        (s) =>
          evalRes.unlockedStampIds.includes(s.id) &&
          !this.storyState.awardedStampXpIds.includes(s.id)
      ).map((s) => s.id);

      this.storyState = {
        ...this.storyState,
        unlockedStampIds: evalRes.unlockedStampIds,
        awardedStampXpIds: Array.from(
          new Set([...this.storyState.awardedStampXpIds, ...newlyEarnedIds])
        ),
        updatedAt: Date.now(),
      };
      if (evalRes.xpToAward > 0) {
        await progressStore.addXp(evalRes.xpToAward);
      }
      await progressStore.saveStoryEngineState(this.storyState);

      if (evalRes.newlyUnlocked.length > 0) {
        this.lastUnlockBanner = {
          icon: evalRes.newlyUnlocked[0].icon,
          title: `STEM Passport Unlocked: ${evalRes.newlyUnlocked[0].title.en}`,
          detail: `+${evalRes.xpToAward} XP • ${evalRes.newlyUnlocked[0].concept}`,
        };
      }
      eventBus.emit('passport:updated', evalRes.unlockedStampIds);
    }
  }

  public async resetForTests(): Promise<void> {
    this.hydrated = false;
    this.storyState = createDefaultStoryState();
    this.recommendedPreview = null;
    this.activeClueInspect = null;
    this.lastUnlockBanner = null;
    await progressStore.saveStoryEngineState(this.storyState);
    this.notify();
  }
}

export const storyRunner = new StoryRunnerController();
