import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from './game/config';
import { BootScene } from './game/scenes/BootScene';
import { VillageScene } from './game/scenes/VillageScene';
import { InteriorScene } from './game/interiors/core/InteriorScene';
import { ensureInteriorsRegistered } from './game/interiors/maps';
import { getInteriorDefinition } from './game/interiors/core/InteriorRegistry';
import {
  InteractiveStationDefinition,
  InteriorDefinition,
  InteriorFacilityId,
  InteriorNPCDefinition,
  PersistedInteriorProgress,
} from './game/interiors/core/InteriorDefinition';
import { InteriorHUD } from './ui/interiors/InteriorHUD';
import { InteriorStationModal } from './ui/interiors/InteriorStationModal';
import { InteriorNpcModal } from './ui/interiors/InteriorNpcModal';
import { RiceMill3DExperience } from './features/rice-mill-3d/RiceMill3DExperience';
import { VirtualJoystick } from './ui/hud/VirtualJoystick';
import { ZonePrompt } from './ui/hud/ZonePrompt';
import { HoverCard } from './ui/hud/HoverCard';
import { FactBubble } from './ui/hud/FactBubble';
import { NpcDialogueModal } from './ui/hud/NpcDialogueModal';
import { VillageEventBanner } from './ui/hud/VillageEventBanner';
import { LabPanel } from './ui/lab/LabPanel';
import { LearningHouseModal } from './ui/lab/LearningHouseModal';
import { HospitalModal } from './ui/civic/HospitalModal';
import { RailwayStationModal } from './ui/civic/RailwayStationModal';
import { VillageMarketModal } from './ui/civic/VillageMarketModal';
import { CooperativeBankModal } from './ui/civic/CooperativeBankModal';
import { NcertConceptModal, NcertModalTarget } from './ui/curriculum/NcertConceptModal';
import { StartScreen } from './ui/screens/StartScreen';
import { AvatarPreviewCanvas } from './ui/screens/AvatarPreviewCanvas';
import { ProgressScreen } from './ui/screens/ProgressScreen';
import { MitraHelper } from './ui/mitra/MitraHelper';
import {
  SimulatorPanelType,
  VillageSimulatorDock,
} from './ui/simulation/VillageSimulatorDock';
import { MissionBoardModal } from './ui/simulation/MissionBoardModal';
import { WhatIfModal } from './ui/simulation/WhatIfModal';
import { SustainabilityDashboardModal } from './ui/simulation/SustainabilityDashboardModal';
import { FarmJourneyModal } from './ui/simulation/FarmJourneyModal';
import { BuilderTerrainModal } from './ui/simulation/BuilderTerrainModal';
import { villageSimStore, VillageStoreSnapshot } from './simulation/villageStore';
import { QuestBanner } from './ui/story/QuestBanner';
import { StoryJournal } from './ui/story/StoryJournal';
import { InvestigationPanel } from './ui/story/InvestigationPanel';
import { StoryChoicePanel } from './ui/story/StoryChoicePanel';
import { storyRunner, StoryRunnerSnapshot } from './story/StoryRunner';
import { StoryClueNode } from './story/StoryState';
import { VILLAGE_BUILDINGS, BuildingPlacement } from './game/data/villageEntities';
import { CivicCenterId, VillageEventDef, VillageNpcDef } from './game/data/civicExpansionData';
import { decodeAvatarId } from './game/graphics/avatarAppearance';
import { normalizeSupportedGrade } from './learning/curriculum/curriculumMapper';
import { CurriculumFrameworkId } from './learning/curriculum/packSchema';
import { mapBoardIdToFramework, packLoader } from './learning/curriculum/packLoader';
import { WorldBinder } from './learning/curriculum/worldBinder';
import {
  VillageWorldState,
  createInitialWorldState,
  worldStateEngine,
} from './learning/worldStateEngine';
import { ZoneId, Lang, Question, Evaluation } from './learning/types';
import { eventBus } from './game/eventBus';
import { createDefaultInteriorProgress, progressStore } from './storage/progressStore';
import { UserProfileRecord } from './storage/db';

export default function App(): React.JSX.Element {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  // User Profile & Progress State
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [showStartScreen, setShowStartScreen] = useState<boolean>(false);
  const [showProgressScreen, setShowProgressScreen] = useState<boolean>(false);
  const [showMitraHelper, setShowMitraHelper] = useState<boolean>(false);
  const [mitraInitialTab, setMitraInitialTab] = useState<'context' | 'challenge' | 'labs'>('context');
  const [activeSimPanel, setActiveSimPanel] = useState<SimulatorPanelType | null>(null);
  const [simSnapshot, setSimSnapshot] = useState<VillageStoreSnapshot>(() =>
    villageSimStore.getSnapshot()
  );
  const [storySnapshot, setStorySnapshot] = useState<StoryRunnerSnapshot>(() =>
    storyRunner.getSnapshot()
  );
  const [storyModal, setStoryModal] = useState<'journal' | 'investigation' | 'decision' | null>(null);
  const [focusedClue, setFocusedClue] = useState<StoryClueNode | null>(null);
  const [activeLabZoneId, setActiveLabZoneId] = useState<ZoneId | null>(null);
  const [activeLearningHouse, setActiveLearningHouse] = useState<BuildingPlacement | null>(null);
  const [activeCivicCenter, setActiveCivicCenter] = useState<CivicCenterId | null>(null);
  const [activeNpc, setActiveNpc] = useState<{ npc: VillageNpcDef; dialogueIndex: number } | null>(null);
  const [activeNcertTarget, setActiveNcertTarget] = useState<NcertModalTarget | null>(null);
  const [activeInteriorDef, setActiveInteriorDef] = useState<InteriorDefinition | null>(null);
  const [interiorProgress, setInteriorProgress] = useState<PersistedInteriorProgress>(() =>
    createDefaultInteriorProgress()
  );
  const [activeInteriorStation, setActiveInteriorStation] =
    useState<InteractiveStationDefinition | null>(null);
  const [activeInteriorNpc, setActiveInteriorNpc] = useState<InteriorNPCDefinition | null>(null);
  const [resumeFacilityOffer, setResumeFacilityOffer] = useState<{
    facilityId: InteriorFacilityId;
    name: string;
    gridPos?: { x: number; y: number };
  } | null>(null);
  const [showRiceMill3D, setShowRiceMill3D] = useState<boolean>(false);
  const [completedLabs, setCompletedLabs] = useState<Set<string>>(new Set());
  const [totalXp, setTotalXp] = useState<number>(0);
  const [worldBinder, setWorldBinder] = useState<WorldBinder | undefined>(undefined);
  const [packSource, setPackSource] = useState<string>('loading');
  const [worldState, setWorldState] = useState<VillageWorldState>(() => createInitialWorldState());
  const [worldToast, setWorldToast] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gaonlab_sound_muted') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSound = () => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('gaonlab_sound_muted', String(next));
      } catch { }
      eventBus.emit('sound:mute', next);
      return next;
    });
  };

  // Keyboard accessibility: ESC closes active dialogs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeNcertTarget) handleCloseNcertModal();
        else if (storyModal) {
          setStoryModal(null);
          setFocusedClue(null);
          eventBus.emit('lab:close');
        }
        else if (activeSimPanel) {
          setActiveSimPanel(null);
          eventBus.emit('lab:close');
        }
        else if (activeNpc) handleCloseNpc();
        else if (activeCivicCenter) handleCloseCivicCenter();
        else if (activeLabZoneId) handleCloseLab();
        else if (activeLearningHouse) handleCloseLearningHouse();
        else if (activeInteriorStation) {
          setActiveInteriorStation(null);
          eventBus.emit('interior:modalClose');
        } else if (activeInteriorNpc) {
          setActiveInteriorNpc(null);
          eventBus.emit('interior:modalClose');
        }
        else if (showMitraHelper) setShowMitraHelper(false);
        else if (showProgressScreen) setShowProgressScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeNcertTarget, storyModal, activeSimPanel, activeNpc, activeCivicCenter, activeLabZoneId, activeLearningHouse, activeInteriorStation, activeInteriorNpc, showMitraHelper, showProgressScreen]);

  // Learner identity & curriculum context are hydrated from Dexie or origin-checked postMessage handshake

  // Initialize and Hydrate from Dexie IndexedDB
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const existingProfile = await progressStore.getProfile();
      const loadedWorld = await worldStateEngine.getState();
      if (!mounted) return;

      setWorldState(loadedWorld);
      if (existingProfile) {
        setProfile(existingProfile);
        setTotalXp(existingProfile.xp);
      } else {
        setShowStartScreen(true);
      }

      const labs = await progressStore.getCompletedLabs();
      if (!mounted) return;
      const labSet = new Set(labs.map((l) => l.zoneId));
      setCompletedLabs(labSet);

      // Inform Phaser scene of already completed labs, world state & saved avatar once scene is ready
      eventBus.on('scene:ready', () => {
        if (existingProfile?.avatarId) {
          eventBus.emit('avatar:update', existingProfile.avatarId);
        }
        labSet.forEach((zoneId) => {
          eventBus.emit('lab:completed', zoneId);
        });
        eventBus.emit('world:state-updated', loadedWorld);
      });
    }

    hydrate();

    const onWorldState = (next: VillageWorldState) => {
      setWorldState(next);
    };
    const onWorldEvent = (payload: { event: string }) => {
      const messages: Record<string, string> = {
        'solar.grid.activated': '⚡ Solar Grid Installed! Street lights powered & water pump running!',
        'solar.insufficient.power': '⚠️ Solar output below 300 W — adjust Sun Angle or clean panel dust.',
        'tank.irrigation.ready': '💧 Tank calibrated! Farm irrigation & crop water supply increased.',
        'tank.low.pressure': '⚠️ Pressure too low for 600 L irrigation — increase tower height.',
        'rice_mill.batch.delivered': '🌾 Rice Mill output delivered to Village Market inventory!',
        'market.rice.sold': '🪙 Milled rice sold at Village Market — Cooperative treasury updated!',
      };
      const msg = messages[payload.event];
      if (msg) {
        setWorldToast(msg);
        window.setTimeout(() => setWorldToast((curr) => (curr === msg ? null : curr)), 5000);
      }
    };
    eventBus.on('world:state-updated', onWorldState);
    eventBus.on('world:event-spawned', onWorldEvent);

    const unsubSim = villageSimStore.subscribe((snap) => {
      setSimSnapshot(snap);
    });
    villageSimStore.hydrate();

    const handleOpenSimPanel = (panel: SimulatorPanelType) => {
      setActiveLabZoneId(null);
      setActiveLearningHouse(null);
      setActiveCivicCenter(null);
      setActiveSimPanel(panel);
      eventBus.emit('lab:open', panel);
    };
    eventBus.on('sim:openPanel', handleOpenSimPanel);

    const unsubStory = storyRunner.subscribe((snap) => {
      setStorySnapshot(snap);
    });
    storyRunner.hydrate();

    const refreshProfileXp = async () => {
      const p = await progressStore.getProfile();
      if (p) {
        setProfile(p);
        setTotalXp(p.xp);
      }
    };

    const handleOpenClueInspect = (clue: StoryClueNode) => {
      setFocusedClue(clue);
      setStoryModal('investigation');
      eventBus.emit('lab:open', clue.id);
    };

    eventBus.on('story:openClueInspect', handleOpenClueInspect);
    eventBus.on('story:completed', refreshProfileXp);
    eventBus.on('passport:updated', refreshProfileXp);

    ensureInteriorsRegistered();
    progressStore.getInteriorProgress().then((ip) => {
      setInteriorProgress(ip);
      if (ip.activeFacilityId) {
        const def = getInteriorDefinition(ip.activeFacilityId);
        if (def) {
          setResumeFacilityOffer({
            facilityId: ip.activeFacilityId,
            name: def.name.en,
            gridPos: ip.playerGridPos,
          });
        }
      }
    });

    const handleInteriorEntered = async (d: { definition: InteriorDefinition }) => {
      setActiveInteriorDef(d.definition);
      setResumeFacilityOffer(null);
      setActiveInteriorStation(null);
      setActiveInteriorNpc(null);
      const updated = await progressStore.getInteriorProgress();
      setInteriorProgress(updated);
    };

    const handleInteriorExited = async () => {
      setActiveInteriorDef(null);
      setActiveInteriorStation(null);
      setActiveInteriorNpc(null);
      const updated = await progressStore.getInteriorProgress();
      setInteriorProgress(updated);
    };

    const handleStationOpen = (d: { station: InteractiveStationDefinition }) => {
      setActiveInteriorNpc(null);
      setActiveInteriorStation(d.station);
      eventBus.emit('interior:modalOpen');
    };

    const handleInteriorNpcTalk = (d: { npc: InteriorNPCDefinition }) => {
      setActiveInteriorStation(null);
      setActiveInteriorNpc(d.npc);
      eventBus.emit('interior:modalOpen');
    };

    eventBus.on('interior:entered', handleInteriorEntered);
    eventBus.on('interior:exited', handleInteriorExited);
    eventBus.on('interior:stationOpen', handleStationOpen);
    eventBus.on('interior:npcTalk', handleInteriorNpcTalk);

    return () => {
      mounted = false;
      unsubSim();
      unsubStory();
      eventBus.off('world:state-updated', onWorldState);
      eventBus.off('world:event-spawned', onWorldEvent);
      eventBus.off('sim:openPanel', handleOpenSimPanel);
      eventBus.off('story:openClueInspect', handleOpenClueInspect);
      eventBus.off('story:completed', refreshProfileXp);
      eventBus.off('passport:updated', refreshProfileXp);
      eventBus.off('interior:entered', handleInteriorEntered);
      eventBus.off('interior:exited', handleInteriorExited);
      eventBus.off('interior:stationOpen', handleStationOpen);
      eventBus.off('interior:npcTalk', handleInteriorNpcTalk);
    };
  }, []);

  // Load Curriculum Pack via PackLoader whenever framework, grade, or language changes
  useEffect(() => {
    let active = true;
    const framework: CurriculumFrameworkId = profile?.framework || 'ncert';
    const grade = normalizeSupportedGrade(profile?.grade);
    const language: Lang = profile?.lang || 'en';

    packLoader.loadCurriculumPack({ framework, grade, language }).then((res) => {
      if (!active) return;
      setWorldBinder(new WorldBinder(res.pack, { completedLabs }));
      setPackSource(res.source);
    });

    return () => {
      active = false;
    };
  }, [profile?.framework, profile?.grade, profile?.lang, completedLabs]);

  // Origin-checked postMessage handshake with host shell (@gaonlab/web VillageBuilderPage)
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || data.type !== 'gaonlab:learner-context' || !data.payload) return;

      const p = data.payload as {
        framework?: CurriculumFrameworkId;
        boardId?: string;
        grade?: number;
        language?: Lang;
        displayName?: string;
      };
      const nextFramework: CurriculumFrameworkId =
        p.framework || mapBoardIdToFramework(p.boardId);
      const nextGrade = normalizeSupportedGrade(p.grade);
      const nextLang: Lang = p.language && ['en', 'hi', 'kn'].includes(p.language) ? p.language : 'en';

      const updated = await progressStore.saveProfile({
        nickname: p.displayName || profile?.nickname || 'Learner',
        framework: nextFramework,
        grade: nextGrade,
        lang: nextLang,
      });
      setProfile(updated);
      setTotalXp(updated.xp);
      setShowStartScreen(false);
    };

    window.addEventListener('message', handleMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'gaonlab:explorer-ready' }, window.location.origin);
    }
    return () => window.removeEventListener('message', handleMessage);
  }, [profile?.nickname]);

  // Initialize Phaser Game instance
  useEffect(() => {
    if (!gameContainerRef.current) return;

    if (!gameRef.current) {
      const config = createGameConfig(gameContainerRef.current, [
        BootScene,
        VillageScene,
        InteriorScene,
      ]);
      gameRef.current = new Phaser.Game(config);
    }

    // Zone & Lab Event Listeners
    const handleZoneEnter = (data: { id: string }) => {
      setActiveLearningHouse(null);
      setActiveLabZoneId(data.id as ZoneId);
      eventBus.emit('lab:open', data.id);
    };

    const handleHouseEnter = (data: { id: string }) => {
      const found = VILLAGE_BUILDINGS.find((b) => b.id === data.id && b.category === 'learning_house');
      if (found) {
        setActiveLabZoneId(null);
        setActiveCivicCenter(null);
        setActiveLearningHouse(found);
        eventBus.emit('lab:open', found.id);
      }
    };

    const handleCivicEnter = (data: { id: string }) => {
      setActiveLabZoneId(null);
      setActiveLearningHouse(null);
      setActiveNpc(null);
      setActiveCivicCenter(data.id as CivicCenterId);
      eventBus.emit('lab:open', data.id);
    };

    const handleNpcInteract = (payload: { npc: VillageNpcDef; dialogueIndex: number }) => {
      setActiveNpc(payload);
      eventBus.emit('lab:open', payload.npc.id);
    };

    const handleLabCompleted = async (zoneId: string) => {
      await progressStore.completeLab(zoneId as ZoneId, 1.0, 6);
      setCompletedLabs((prev) => new Set(prev).add(zoneId));
      setTotalXp((xp) => xp + 100);
      setProfile((prev) => prev ? { ...prev, xp: prev.xp + 100 } : null);
    };

    eventBus.on('zone:enter', handleZoneEnter);
    eventBus.on('house:enter', handleHouseEnter);
    eventBus.on('civic:enter', handleCivicEnter);
    eventBus.on('npc:interact', handleNpcInteract);
    eventBus.on('lab:completed', handleLabCompleted);

    return () => {
      eventBus.off('zone:enter', handleZoneEnter);
      eventBus.off('house:enter', handleHouseEnter);
      eventBus.off('civic:enter', handleCivicEnter);
      eventBus.off('npc:interact', handleNpcInteract);
      eventBus.off('lab:completed', handleLabCompleted);

      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  const handleLanguageChange = async (newLang: Lang) => {
    if (profile) {
      const updated = await progressStore.saveProfile({ lang: newLang });
      setProfile(updated);
    }
  };

  const handleStartProfile = (newProfile: UserProfileRecord) => {
    setProfile(newProfile);
    setTotalXp(newProfile.xp);
    setShowStartScreen(false);
    eventBus.emit('avatar:update', newProfile.avatarId);
  };

  const handleCloseLab = () => {
    setActiveLabZoneId(null);
    eventBus.emit('lab:close');
  };

  const handleCloseLearningHouse = () => {
    setActiveLearningHouse(null);
    eventBus.emit('lab:close');
  };

  const handleCloseCivicCenter = () => {
    setActiveCivicCenter(null);
    eventBus.emit('lab:close');
  };

  const handleCloseNpc = () => {
    setActiveNpc(null);
    eventBus.emit('lab:close');
  };

  const handleAwardXp = async (amount: number, _reason: string) => {
    const updatedXp = await progressStore.addXp(amount);
    setTotalXp(updatedXp);
    setProfile((prev) => (prev ? { ...prev, xp: updatedXp } : null));
  };

  const handleAcceptNpcChallenge = () => {
    if (!activeNpc) return;
    const npc = activeNpc.npc;
    setActiveNpc(null);
    if (npc.targetKind === 'civic') {
      setActiveCivicCenter(npc.targetId as CivicCenterId);
    } else if (npc.targetKind === 'core_lab') {
      setActiveLabZoneId(npc.targetId as ZoneId);
    }
  };

  const handleJoinVillageEvent = (ev: VillageEventDef) => {
    eventBus.emit('lab:open', ev.id);
    if (ev.targetKind === 'civic') {
      setActiveCivicCenter(ev.targetId as CivicCenterId);
    } else {
      setActiveLabZoneId(ev.targetId as ZoneId);
    }
  };

  const handleOpenRelatedLab = (zoneId: ZoneId) => {
    setActiveLearningHouse(null);
    setActiveLabZoneId(zoneId);
  };

  const handleOpenNcertModal = (target: NcertModalTarget) => {
    setActiveNcertTarget(target);
    if (!activeLabZoneId && !activeLearningHouse && !activeCivicCenter) {
      eventBus.emit('lab:open', target.entityKey);
    }
  };

  const handleCloseNcertModal = () => {
    setActiveNcertTarget(null);
    if (!activeLabZoneId && !activeLearningHouse && !activeCivicCenter) {
      eventBus.emit('lab:close');
    }
  };

  const handleQuestionAnswered = (question: Question, evalResult: Evaluation) => {
    progressStore.recordConceptAttempt(question.concept, question.zone, evalResult.correct);
  };

  const handleDemoEvaluate = async (
    zoneId: ZoneId,
    result: { passed: boolean; metrics: Record<string, number> }
  ) => {
    if (zoneId === 'solar') {
      const outcome = await worldStateEngine.applySolarOutcome({
        timeHour: result.metrics.timeHour ?? 12,
        cleanlinessPercent: result.metrics.cleanlinessPercent ?? 90,
      });
      await worldStateEngine.recordQuestResult('q-solar-village-01', outcome.evaluation.passed);
      if (outcome.newlyInstalled) {
        await handleAwardXp(40, 'Solar Grid Installed');
      }
    } else if (zoneId === 'tank') {
      const outcome = await worldStateEngine.applyTankOutcome({
        standHeightM: result.metrics.standHeightM ?? 6,
        waterDepthM: result.metrics.waterDepthM ?? 3,
      });
      await worldStateEngine.recordQuestResult('q-farm-water-01', outcome.evaluation.passed);
      if (outcome.newlyCompleted) {
        await handleAwardXp(40, 'Water Tank Irrigation Calibrated');
      }
    }
  };

  const handleSwitchFrameworkPreset = async (target: 'ncert8' | 'ktbs7') => {
    const updated =
      target === 'ktbs7'
        ? await progressStore.saveProfile({ framework: 'ktbs', grade: 7, lang: 'kn' })
        : await progressStore.saveProfile({ framework: 'ncert', grade: 8, lang: 'en' });
    setProfile(updated);
  };

  const handleToggleNightMode = async () => {
    await worldStateEngine.setNightMode(!worldState.isNightMode);
  };

  const currentLang: Lang = profile?.lang || 'en';
  const currentGrade = normalizeSupportedGrade(profile?.grade);
  const currentFramework: CurriculumFrameworkId = profile?.framework || 'ncert';

  return (
    <div className="gaonlab-theme relative w-screen h-screen min-h-[320px] min-w-[300px] bg-[#FBFAF9] text-[#352F2A] flex flex-col items-center justify-center overflow-hidden">
      {/* Phaser Canvas Container */}
      <div ref={gameContainerRef} className="w-full h-full min-h-[300px] absolute inset-0 z-0" />

      {/* Organized Non-Overlapping Top HUD Column (Row 1: Hero + Controls | Row 2: Discovery, Story, Events) */}
      {!showRiceMill3D && (
        <div className="fixed top-3 left-3.5 right-3.5 z-20 flex flex-col gap-2 pointer-events-none">
        {/* Row 1: Hero Badge & Right Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          {/* Left: Branding, Nickname & Grade */}
          <div className="flex items-center gap-3 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] px-3.5 py-2 rounded-2xl shadow-soft-md pointer-events-auto">
            <button
              type="button"
              onClick={() => setShowStartScreen(true)}
              className="p-0.5 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] hover:border-[#FFD9B8] transition-colors cursor-pointer flex items-center justify-center"
              title="Profile & Character Settings"
            >
              <AvatarPreviewCanvas
                appearance={decodeAvatarId(profile?.avatarId)}
                size={34}
                animate={false}
              />
            </button>
            <div>
              <h1 className="font-extrabold text-[#352F2A] text-sm leading-tight flex items-center gap-2">
                <span>{profile?.nickname || 'Learner'}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#E8F7EE] text-[#389461] text-[10px] font-bold border border-[#CEECDA]">
                  {currentFramework.toUpperCase()} • Class {profile?.grade || 7}
                </span>
              </h1>
              <p className="text-[11px] text-[#636160] font-medium flex items-center gap-2 mt-0.5">
                <span>WASD / Touch to Walk</span>
                <span className="text-[#D9D6D0]">•</span>
                <span className="text-[#389461] font-bold">
                  ★ {completedLabs.size}/6 Labs
                </span>
                <span className="text-[#D9D6D0]">•</span>
                <span
                  className={`font-bold ${
                    worldState.flags['solar.installed'] ? 'text-[#D47220]' : 'text-[#9E9B97]'
                  }`}
                  title={`Pack source: ${packSource}`}
                >
                  ⚡ {worldState.power}W • {worldState.entityStates.pump_01 === 'running' ? '💧 Pump ON' : '⏸️ Pump OFF'}
                </span>
                <span className="text-[#D9D6D0]">•</span>
                <span className="font-bold text-[#7C5A2C]" title="Village Rice Inventory & Community Coins">
                  🌾 {worldState.riceInventoryKg}kg • ₹{worldState.coins}
                </span>
              </p>
            </div>
          </div>

          {/* Right: XP Bar, Progress Badges Button & Language Switcher */}
          <div className="flex items-center gap-1.5 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] p-1.5 rounded-2xl shadow-soft-md pointer-events-auto">
            {/* Mitra Guide Button */}
            <button
              type="button"
              onClick={() => setShowMitraHelper(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F7EE] hover:bg-[#CEECDA] text-[#389461] font-bold text-xs border border-[#CEECDA] transition-all active:scale-95 cursor-pointer"
            >
              <span>🤖 Mitra</span>
            </button>

            {/* XP & Progress Screen Launcher */}
            <button
              type="button"
              onClick={() => setShowProgressScreen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFEEDD] hover:bg-[#FFD9B8]/70 text-[#D47220] font-bold text-xs border border-[#FFD9B8] transition-all active:scale-95 cursor-pointer"
            >
              <span>⚡ {totalXp} XP</span>
              <span className="text-[#D47220]/40 text-[10px]">|</span>
              <span>🏅 Badges</span>
            </button>

            {/* Day / Night Mode Toggle */}
            <button
              type="button"
              onClick={handleToggleNightMode}
              aria-label={worldState.isNightMode ? 'Switch to Day' : 'Switch to Night'}
              title="Toggle Day / Night in Village"
              className={`px-2.5 h-8 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                worldState.isNightMode
                  ? 'bg-slate-900 text-amber-300 border-slate-700'
                  : 'bg-[#FAF5EF] hover:bg-[#FFEEDD] text-[#352F2A] border-[#EFECE6]'
              }`}
            >
              <span>{worldState.isNightMode ? '🌙' : '☀️'}</span>
              <span className="hidden sm:inline">{worldState.isNightMode ? 'Night' : 'Day'}</span>
            </button>

            {/* Quick entry into 3D Rice Mill Interactive Process Environment */}
            <button
              type="button"
              onClick={() => {
                setShowRiceMill3D(true);
                eventBus.emit('lab:open', 'rice_mill_3d');
              }}
              title="Enter 3D Rice Mill Interactive Process Environment"
              className="px-2.5 h-8 rounded-xl border bg-[#FFF4E0] hover:bg-[#FFE6BA] text-[#7C4A12] border-[#F0CFA0] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>🏭</span>
              <span className="hidden sm:inline">Rice Mill</span>
            </button>

            {/* Instant Board Switcher (NCERT Cl.8 EN <-> KTBS Cl.7 KN) */}
            <div className="hidden md:flex bg-[#FAF5EF] rounded-xl p-0.5 border border-[#EFECE6] text-[11px]">
              <button
                type="button"
                onClick={() => handleSwitchFrameworkPreset('ncert8')}
                className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  currentFramework === 'ncert'
                    ? 'bg-[#389461] text-white shadow-soft-sm'
                    : 'text-[#636160] hover:text-[#352F2A]'
                }`}
                title="Switch to NCERT Class 8 English"
              >
                NCERT 8
              </button>
              <button
                type="button"
                onClick={() => handleSwitchFrameworkPreset('ktbs7')}
                className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  currentFramework === 'ktbs'
                    ? 'bg-[#389461] text-white shadow-soft-sm'
                    : 'text-[#636160] hover:text-[#352F2A]'
                }`}
                title="Switch to KTBS Class 7 Kannada"
              >
                KTBS 7
              </button>
            </div>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              className="w-8 h-8 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] hover:border-[#FFD9B8] flex items-center justify-center text-xs text-[#352F2A] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#FA9C4D] focus-visible:outline-none"
            >
              {isMuted ? '🔇' : '🔊'}
            </button>

            {/* Language Switcher */}
            <div className="flex bg-[#FAF5EF] rounded-xl p-0.5 border border-[#EFECE6] text-xs">
              {(['en', 'hi', 'kn'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageChange(code)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${currentLang === code
                    ? 'bg-[#FA9C4D] text-white font-bold shadow-soft-sm'
                    : 'text-[#636160] hover:text-[#352F2A]'
                    }`}
                >
                  {code === 'hi' ? 'हिन्दी' : code === 'kn' ? 'ಕನ್ನಡ' : 'EN'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Structured Non-Overlapping Secondary Bar (Discovery | Story | Events) */}
        {!showStartScreen && !activeInteriorDef && !showRiceMill3D && (
          <div className="flex flex-wrap items-start justify-between gap-2 w-full">
            <div className="flex-shrink-0">
              <FactBubble
                embedded
                studentGrade={currentGrade}
                lang={currentLang}
                worldBinder={worldBinder}
                onExploreNcert={handleOpenNcertModal}
              />
            </div>

            <div className="flex flex-col items-center gap-1.5 mx-auto">
              {resumeFacilityOffer && (
                <div className="pointer-events-auto bg-[#FFFFFF]/95 backdrop-blur-md border-2 border-[#38BDF8] rounded-2xl px-4 py-1.5 shadow-soft-md flex items-center gap-3 text-xs text-[#352F2A]">
                  <span className="font-extrabold">
                    🏭 Resume {resumeFacilityOffer.name}?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      eventBus.emit('facility:enter', {
                        id: resumeFacilityOffer.facilityId,
                        resumeGridPos: resumeFacilityOffer.gridPos,
                      });
                      setResumeFacilityOffer(null);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer"
                  >
                    Enter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResumeFacilityOffer(null);
                      void progressStore.clearActiveInteriorFacility();
                    }}
                    className="text-[#9E9B97] hover:text-[#352F2A] font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              <QuestBanner
                embedded
                lang={currentLang}
                snapshot={storySnapshot}
                onOpenJournal={() => {
                  setStoryModal('journal');
                  eventBus.emit('lab:open', 'story_journal');
                }}
                onOpenInvestigation={() => {
                  setFocusedClue(null);
                  setStoryModal('investigation');
                  eventBus.emit('lab:open', 'story_investigation');
                }}
                onOpenDecision={() => {
                  setStoryModal('decision');
                  eventBus.emit('lab:open', 'story_decision');
                }}
              />
            </div>

            <div className="flex-shrink-0">
              <VillageEventBanner
                embedded
                lang={currentLang}
                onJoinEvent={handleJoinVillageEvent}
              />
            </div>
          </div>
        )}
        </div>
      )}

      {/* Floating Proximity-Only Interaction Prompt (shows only when near a facility/lab/station) */}
      {!showRiceMill3D && (
        <ZonePrompt
          lang={currentLang}
          onEnterRiceMill3D={() => {
            setShowRiceMill3D(true);
            eventBus.emit('lab:open', 'rice_mill_3d');
          }}
        />
      )}

      {/* World Reaction Toast */}
      {worldToast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 border border-emerald-400/60 text-emerald-200 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-bold pointer-events-auto"
        >
          {worldToast}
        </div>
      )}

      {/* Unified Hover Educational Card (Bottom-Right, Overworld only) */}
      {!activeInteriorDef && !showRiceMill3D && (
        <HoverCard
          studentGrade={currentGrade}
          lang={currentLang}
          worldBinder={worldBinder}
          onExploreNcert={handleOpenNcertModal}
        />
      )}

      {/* Living Village Simulator Dock (KPIs, Missions, What-If, Dashboard, Farm Journey, Builder) */}
      {!showStartScreen && !activeInteriorDef && !showRiceMill3D && (
        <VillageSimulatorDock
          snapshot={simSnapshot}
          onOpenPanel={(panel) => {
            setActiveSimPanel(panel);
            eventBus.emit('lab:open', panel);
          }}
          onOpenMitraChallenge={() => {
            setMitraInitialTab('challenge');
            setShowMitraHelper(true);
          }}
          onDismissToast={() => villageSimStore.dismissMitraToast()}
        />
      )}

      {/* Isolated Real-Time Low-Poly 3D Rice Mill Experience */}
      {showRiceMill3D && (
        <RiceMill3DExperience
          avatarId={profile?.avatarId}
          lang={currentLang}
          grade={currentGrade}
          framework={currentFramework}
          worldBinder={worldBinder}
          aiEnabled={profile?.aiFeaturesEnabled ?? true}
          xp={totalXp}
          onXpUpdated={async () => {
            const refreshed = await progressStore.getProfile();
            if (refreshed) {
              setTotalXp(refreshed.xp);
              setProfile(refreshed);
            }
          }}
          onOpenMitra={() => setShowMitraHelper(true)}
          onExit={() => {
            setShowRiceMill3D(false);
            eventBus.emit('lab:close');
          }}
        />
      )}

      {/* Mobile Virtual Joystick */}
      <VirtualJoystick />

      {/* Interactive Lab Overlay Panel */}
      {activeLabZoneId && (
        <LabPanel
          zoneId={activeLabZoneId}
          lang={currentLang}
          studentGrade={currentGrade}
          worldBinder={worldBinder}
          onClose={handleCloseLab}
          onQuestionAnswered={handleQuestionAnswered}
          onExploreNcert={handleOpenNcertModal}
          onDemoEvaluate={handleDemoEvaluate}
        />
      )}

      {/* New Interactive Learning House Preview Modal */}
      {activeLearningHouse && (
        <LearningHouseModal
          building={activeLearningHouse}
          studentGrade={currentGrade}
          lang={currentLang}
          worldBinder={worldBinder}
          onClose={handleCloseLearningHouse}
          onOpenRelatedLab={handleOpenRelatedLab}
          onExploreNcert={handleOpenNcertModal}
        />
      )}

      {/* 4 New Village Civic STEM Centres (Hospital, Railway, Marketplace, Cooperative Bank) */}
      {activeCivicCenter === 'village_hospital' && (
        <HospitalModal
          lang={currentLang}
          studentGrade={currentGrade}
          onClose={handleCloseCivicCenter}
          onAwardXp={handleAwardXp}
          onExploreNcert={handleOpenNcertModal}
        />
      )}
      {activeCivicCenter === 'railway_station' && (
        <RailwayStationModal
          lang={currentLang}
          studentGrade={currentGrade}
          onClose={handleCloseCivicCenter}
          onAwardXp={handleAwardXp}
          onExploreNcert={handleOpenNcertModal}
        />
      )}
      {activeCivicCenter === 'village_marketplace' && (
        <VillageMarketModal
          lang={currentLang}
          studentGrade={currentGrade}
          riceInventoryKg={worldState.riceInventoryKg}
          communityCoins={worldState.coins}
          onClose={handleCloseCivicCenter}
          onAwardXp={handleAwardXp}
          onExploreNcert={handleOpenNcertModal}
        />
      )}
      {activeCivicCenter === 'cooperative_bank' && (
        <CooperativeBankModal
          lang={currentLang}
          studentGrade={currentGrade}
          communityCoins={worldState.coins}
          millRevenueInr={worldState.millRevenueInr}
          onClose={handleCloseCivicCenter}
          onAwardXp={handleAwardXp}
          onExploreNcert={handleOpenNcertModal}
        />
      )}

      {/* Interactive Villager NPC Dialogue */}
      {activeNpc && (
        <NpcDialogueModal
          npc={activeNpc.npc}
          dialogueIndex={activeNpc.dialogueIndex}
          studentName={profile?.nickname || 'Adventurer'}
          studentGrade={currentGrade}
          lang={currentLang}
          worldBinder={worldBinder}
          npcMemory={storySnapshot.storyState.npcMemory}
          activeStory={storySnapshot.storyState.activeStory}
          offeredStory={storySnapshot.recommendedPreview}
          onStartStory={(inst) => storyRunner.startActiveStory(inst)}
          onOpenInvestigation={() => {
            setStoryModal('investigation');
            eventBus.emit('lab:open', 'story_investigation');
          }}
          onAccept={handleAcceptNpcChallenge}
          onDecline={handleCloseNpc}
        />
      )}

      {/* NCERT Concept Explorer & Curriculum-Aligned Practice Modal */}
      {activeNcertTarget && (
        <NcertConceptModal
          target={activeNcertTarget}
          studentGrade={currentGrade}
          lang={currentLang}
          worldBinder={worldBinder}
          onClose={handleCloseNcertModal}
        />
      )}

      {/* Start Screen Overlay */}
      {showStartScreen && (
        <StartScreen
          initialProfile={profile}
          defaultFramework={currentFramework}
          onStart={handleStartProfile}
        />
      )}

      {/* Progress & Badges Screen Overlay */}
      {showProgressScreen && profile && (
        <ProgressScreen
          profile={profile}
          lang={currentLang}
          onClose={() => setShowProgressScreen(false)}
        />
      )}

      {/* Mitra Village STEM Guide Overlay */}
      {showMitraHelper && (
        <MitraHelper
          lang={currentLang}
          grade={profile?.grade || 7}
          isOpen={showMitraHelper}
          initialTab={mitraInitialTab}
          simSnapshot={simSnapshot}
          onXpEarned={async () => {
            const refreshed = await progressStore.getProfile();
            if (refreshed) {
              setTotalXp(refreshed.xp);
              setProfile(refreshed);
            }
          }}
          onClose={() => {
            setShowMitraHelper(false);
            setMitraInitialTab('context');
          }}
        />
      )}

      {/* Living Village Simulator Modals (Missions, What-If, Dashboard, 7-Stage Farm Journey, Builder) */}
      {activeSimPanel === 'missions' && (
        <MissionBoardModal
          lang={currentLang}
          snapshot={simSnapshot}
          onXpEarned={async () => {
            const refreshed = await progressStore.getProfile();
            if (refreshed) {
              setTotalXp(refreshed.xp);
              setProfile(refreshed);
            }
          }}
          onClose={() => {
            setActiveSimPanel(null);
            eventBus.emit('lab:close');
          }}
        />
      )}
      {activeSimPanel === 'what_if' && (
        <WhatIfModal
          snapshot={simSnapshot}
          onClose={() => {
            setActiveSimPanel(null);
            eventBus.emit('lab:close');
          }}
        />
      )}
      {activeSimPanel === 'dashboard' && (
        <SustainabilityDashboardModal
          snapshot={simSnapshot}
          onClose={() => {
            setActiveSimPanel(null);
            eventBus.emit('lab:close');
          }}
        />
      )}
      {activeSimPanel === 'farm_journey' && (
        <FarmJourneyModal
          snapshot={simSnapshot}
          onOpenDashboard={() => setActiveSimPanel('dashboard')}
          onClose={() => {
            setActiveSimPanel(null);
            eventBus.emit('lab:close');
          }}
        />
      )}
      {activeSimPanel === 'builder_terrain' && (
        <BuilderTerrainModal
          snapshot={simSnapshot}
          onClose={() => {
            setActiveSimPanel(null);
            eventBus.emit('lab:close');
          }}
        />
      )}

      {/* Procedural Village Story Engine Overlays (Journal, Investigation, Decision) */}
      {storyModal === 'journal' && (
        <StoryJournal
          lang={currentLang}
          snapshot={storySnapshot}
          onOpenInvestigation={() => {
            setFocusedClue(null);
            setStoryModal('investigation');
          }}
          onOpenDecision={() => setStoryModal('decision')}
          onClose={() => {
            setStoryModal(null);
            eventBus.emit('lab:close');
          }}
        />
      )}
      {storyModal === 'investigation' && storySnapshot.storyState.activeStory && (
        <InvestigationPanel
          story={storySnapshot.storyState.activeStory}
          focusedClue={focusedClue}
          lang={currentLang}
          grade={currentGrade}
          aiEnabled={profile?.aiFeaturesEnabled ?? true}
          onLaunchLab={(kind, id) => {
            if (kind === 'civic_center') setActiveCivicCenter(id as CivicCenterId);
            else if (kind === 'learning_house') {
              const found = VILLAGE_BUILDINGS.find((b) => b.id === id);
              if (found) setActiveLearningHouse(found);
            } else {
              setActiveLabZoneId(id as ZoneId);
            }
            eventBus.emit('lab:open', id);
          }}
          onProceedToDecision={() => setStoryModal('decision')}
          onClose={() => {
            setStoryModal(null);
            setFocusedClue(null);
            eventBus.emit('lab:close');
          }}
        />
      )}
      {storyModal === 'decision' && storySnapshot.storyState.activeStory && (
        <StoryChoicePanel
          story={storySnapshot.storyState.activeStory}
          lang={currentLang}
          onClose={() => {
            setStoryModal(null);
            eventBus.emit('lab:close');
          }}
        />
      )}

      {/* 2.5D Isometric Interior World HUD & Interactive Activity Overlays */}
      {!showStartScreen && activeInteriorDef && (
        <InteriorHUD
          definition={activeInteriorDef}
          progress={interiorProgress}
          lang={currentLang}
          onExit={() => eventBus.emit('interior:exitRequested', { facilityId: activeInteriorDef.id })}
          onOpenMitra={() => setShowMitraHelper(true)}
        />
      )}
      {activeInteriorDef && activeInteriorStation && (
        <InteriorStationModal
          facilityId={activeInteriorDef.id}
          station={activeInteriorStation}
          isAlreadyCompleted={(
            interiorProgress.completedStationIds[activeInteriorDef.id] || []
          ).includes(activeInteriorStation.id)}
          lang={currentLang}
          grade={currentGrade}
          aiEnabled={profile?.aiFeaturesEnabled ?? true}
          onComplete={async (resultSummary) => {
            const res = await progressStore.recordInteriorStationComplete({
              facilityId: activeInteriorDef.id,
              stationId: activeInteriorStation.id,
              totalStationsInFacility: activeInteriorDef.stations.length,
              xpReward: activeInteriorStation.xpReward,
              resultSummary,
            });
            setInteriorProgress(res.progress);
            if (res.xpAwarded > 0) {
              const refreshed = await progressStore.getProfile();
              if (refreshed) {
                setTotalXp(refreshed.xp);
                setProfile(refreshed);
              }
            }
            eventBus.emit('interior:stationCompleted', {
              facilityId: activeInteriorDef.id,
              stationId: activeInteriorStation.id,
            });
          }}
          onClose={() => {
            setActiveInteriorStation(null);
            eventBus.emit('interior:modalClose');
          }}
        />
      )}
      {activeInteriorDef && activeInteriorNpc && (
        <InteriorNpcModal
          npc={activeInteriorNpc}
          lang={currentLang}
          onClose={() => {
            setActiveInteriorNpc(null);
            eventBus.emit('interior:modalClose');
          }}
        />
      )}
    </div>
  );
}
