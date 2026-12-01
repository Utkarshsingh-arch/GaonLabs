import React, { useEffect, useRef, useState } from 'react';
import { Lang } from '../../learning/types';
import { SupportedGrade } from '../../learning/curriculum/ncertRegistry';
import { decodeAvatarId } from '../../game/graphics/avatarAppearance';
import { progressStore } from '../../storage/progressStore';
import { eventBus } from '../../game/eventBus';
import { VirtualJoystick } from '../../ui/hud/VirtualJoystick';
import { RiceMillSceneController } from './core/RiceMillScene';
import { detectWebGL2Support } from './core/RiceMillRenderer';
import { NearbyTarget } from './core/InteractionRaycaster';
import { RICE_MILL_STATIONS, RiceMillStationDef } from './learning/FactoryInteractions';
import {
  createDefaultRiceMill3DState,
  PersistedRiceMill3DState,
} from './learning/RiceMillMission';
import { FactoryHUD } from './ui/FactoryHUD';
import { InteractionPrompt } from './ui/InteractionPrompt';
import { ProductionPanel } from './ui/ProductionPanel';

interface RiceMill3DExperienceProps {
  avatarId?: string | null;
  lang: Lang;
  grade: SupportedGrade;
  aiEnabled: boolean;
  xp: number;
  onXpUpdated: () => Promise<void>;
  onOpenMitra: () => void;
  onExit: () => void;
}

export const RiceMill3DExperience: React.FC<RiceMill3DExperienceProps> = ({
  avatarId,
  lang,
  grade,
  aiEnabled,
  xp,
  onXpUpdated,
  onOpenMitra,
  onExit,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<RiceMillSceneController | null>(null);

  const [state, setState] = useState<PersistedRiceMill3DState>(() =>
    createDefaultRiceMill3DState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [loadingSplash, setLoadingSplash] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const [nearby, setNearby] = useState<NearbyTarget>(null);
  const [activeStation, setActiveStation] = useState<RiceMillStationDef | null>(null);
  const [showLakshmiIntro, setShowLakshmiIntro] = useState(false);
  const [runningMachineId, setRunningMachineId] = useState<RiceMillStationDef['id'] | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Hydrate isolated Rice Mill persistence from Dexie v5
  useEffect(() => {
    let active = true;
    progressStore.getRiceMill3dProgress().then(async (saved) => {
      if (!active) return;
      const isFirstVisit = saved.visitedCount === 0;
      const updated: PersistedRiceMill3DState = {
        ...saved,
        visitedCount: saved.visitedCount + 1,
        lastVisitedAt: Date.now(),
      };
      setState(updated);
      setHydrated(true);
      await progressStore.saveRiceMill3dProgress(updated);
      if (isFirstVisit) {
        setShowLakshmiIntro(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Bridge VirtualJoystick eventBus touches cleanly into the 3D player controller
  useEffect(() => {
    const onJoy = (vec: { x: number; y: number }) => {
      controllerRef.current?.setTouchVector(vec);
    };
    const onTouchInteract = () => {
      controllerRef.current?.triggerNearbyInteraction();
    };
    eventBus.on('input:joystick', onJoy);
    eventBus.on('input:interact', onTouchInteract);
    return () => {
      eventBus.off('input:joystick', onJoy);
      eventBus.off('input:interact', onTouchInteract);
    };
  }, []);

  // Initialize Three.js WebGL2 Renderer & Scene inside isolated container
  useEffect(() => {
    if (!hydrated || !mountRef.current) return;

    const webglCheck = detectWebGL2Support();
    if (!webglCheck.supported) {
      setWebglError(webglCheck.reason || '3D WebGL2 renderer unavailable on this device.');
      setLoadingSplash(false);
      return;
    }

    setWebglError(null);
    setLoadingSplash(true);

    try {
      const appearance = decodeAvatarId(avatarId);
      const ctrl = new RiceMillSceneController({
        container: mountRef.current,
        appearance,
        initialPlayerPos: state.playerPosition,
        completedStationIds: state.completedStationIds,
        callbacks: {
          onNearbyChange: (t) => setNearby(t),
          onActivateTarget: (t) => {
            if (t.kind === 'exit') {
              onExit();
            } else if (t.kind === 'npc') {
              setShowLakshmiIntro(true);
            } else {
              setActiveStation(t.station);
            }
          },
          onPlayerMoveSave: (pos) => {
            setState((prev) => {
              const next = { ...prev, playerPosition: pos };
              void progressStore.saveRiceMill3dProgress(next);
              return next;
            });
          },
          onContextLost: (reason) => setWebglError(reason),
        },
      });
      controllerRef.current = ctrl;

      const timer = window.setTimeout(() => setLoadingSplash(false), 320);
      return () => {
        window.clearTimeout(timer);
        ctrl.dispose();
        controllerRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Failed to initialize 3D Rice Mill renderer.'
      );
      setLoadingSplash(false);
    }
  }, [hydrated, retryToken, avatarId]);

  // Pause movement/controls cleanly whenever a modal or manual pause is open
  useEffect(() => {
    controllerRef.current?.setPaused(
      isPaused || Boolean(activeStation) || showLakshmiIntro || Boolean(webglError)
    );
  }, [isPaused, activeStation, showLakshmiIntro, webglError]);

  const handleCompleteStation = async (
    stationId: RiceMillStationDef['id'],
    correct: boolean
  ) => {
    const stationDef = RICE_MILL_STATIONS.find((s) => s.id === stationId);
    if (stationDef) {
      await progressStore.recordConceptAttempt(
        stationDef.question.concept,
        stationDef.relatedZone,
        correct
      );
    }

    const alreadyDone = state.completedStationIds.includes(stationId);
    const nextCompleted =
      correct && !alreadyDone
        ? [...state.completedStationIds, stationId]
        : state.completedStationIds;
    const allDoneNow =
      nextCompleted.length >= RICE_MILL_STATIONS.length && !state.missionCompleted;

    const xpEarned =
      (correct && !alreadyDone && stationDef ? stationDef.xpReward : 0) +
      (allDoneNow ? 100 : 0);

    if (xpEarned > 0) {
      await progressStore.addXp(xpEarned);
      await onXpUpdated();
    }

    const nextState: PersistedRiceMill3DState = {
      ...state,
      completedStationIds: nextCompleted,
      missionCompleted: state.missionCompleted || allDoneNow,
      answerHistory: [
        ...state.answerHistory.slice(-40),
        { stationId, correct, timestamp: Date.now() },
      ],
    };
    setState(nextState);
    await progressStore.saveRiceMill3dProgress(nextState);
    controllerRef.current?.syncCompletedVisuals(nextCompleted, runningMachineId);
  };

  const handleToggleMachine = (running: boolean) => {
    const nextRunning = running && activeStation ? activeStation.id : null;
    setRunningMachineId(nextRunning);
    controllerRef.current?.syncCompletedVisuals(state.completedStationIds, nextRunning);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#1e293b] text-[#352F2A] overflow-hidden font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
      {/* Isolated Three.js Canvas Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Brief Cinematic Loading Overlay */}
      {loadingSplash && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF5EF] text-[#352F2A] gap-3">
          <span className="text-4xl animate-bounce">🌾🏭</span>
          <div className="text-base font-extrabold">Entering 3D Rice Mill Factory...</div>
          <div className="text-xs text-[#636160]">
            Loading 6 interactive processing sections &amp; Lakshmi Supervisor
          </div>
        </div>
      )}

      {/* WebGL2 / Fallback Graceful Screen */}
      {webglError && (
        <div className="absolute inset-0 z-45 flex items-center justify-center bg-[#FAF5EF] p-5">
          <div className="max-w-lg w-full bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl p-6 shadow-soft-lg space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🌾</span>
              <div>
                <h2 className="text-base font-extrabold text-[#352F2A]">
                  3D Graphics Fallback Mode
                </h2>
                <p className="text-xs text-[#636160]">{webglError}</p>
              </div>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Your Village Explorer remains completely safe! You can still complete all 6 Rice Mill
              learning stations here in lightweight interactive mode or retry 3D hardware rendering.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RICE_MILL_STATIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStation(st)}
                  className="p-2.5 rounded-xl border border-[#EFECE6] bg-[#FAF5EF] hover:bg-[#FFEEDD] text-left text-xs font-bold cursor-pointer"
                >
                  {state.completedStationIds.includes(st.id) ? '✅' : st.icon}{' '}
                  {st.areaLabel[lang] || st.areaLabel.en}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRetryToken((r) => r + 1)}
                className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
              >
                🔄 Retry 3D Renderer
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
              >
                🚪 Return to Village
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact 3D Factory HUD */}
      {!loadingSplash && (
        <FactoryHUD
          lang={lang}
          state={state}
          xp={xp}
          isPaused={isPaused}
          onTogglePause={() => setIsPaused((p) => !p)}
          onZoom={(d) => controllerRef.current?.adjustZoom(d)}
          onOrbit={(a) => controllerRef.current?.adjustOrbit(a)}
          onOpenStation={(st) => setActiveStation(st)}
          onOpenMitra={onOpenMitra}
          onExit={onExit}
        />
      )}

      {/* Proximity Action Prompt + Mobile Touch Joystick */}
      {!webglError && !activeStation && !showLakshmiIntro && (
        <>
          <InteractionPrompt
            target={nearby}
            lang={lang}
            onActivate={() => controllerRef.current?.triggerNearbyInteraction()}
          />
          <VirtualJoystick />
        </>
      )}

      {/* Supervisor Lakshmi Greeting & Guidance Modal */}
      {showLakshmiIntro && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lakshmi – Rice Mill Supervisor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
        >
          <div className="max-w-md w-full bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg p-5 space-y-3 text-[#352F2A]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl">👷‍♀️</span>
                <div>
                  <h3 className="text-sm font-extrabold">Lakshmi – Rice Mill Supervisor</h3>
                  <div className="text-[11px] font-bold text-[#389461]">
                    Mission: PROCESS TODAY’S PADDY ORDER (500 kg)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLakshmiIntro(false)}
                className="w-8 h-8 rounded-full bg-[#FAF5EF] border border-[#EFECE6] text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed bg-[#FAF5EF] p-3.5 rounded-2xl border border-[#EFECE6]">
              &ldquo;Welcome to our rice mill! Today we&apos;ve received a new batch of paddy.
              Let&apos;s learn how it gets processed into rice across all six production sections.&rdquo;
            </p>
            <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] text-[11px] font-medium text-[#1E293B]">
              <strong>Controls:</strong> Move with <strong>WASD</strong> / Arrows / Touch Joystick.
              Press <strong>E</strong> or click any glowing machine or 6-Area checklist to run it!
            </div>
            <button
              type="button"
              onClick={() => setShowLakshmiIntro(false)}
              className="w-full py-2.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
            >
              Start Factory Tour →
            </button>
          </div>
        </div>
      )}

      {/* Interactive 6-Stage Production Station & Calculation Modal */}
      {activeStation && (
        <ProductionPanel
          station={activeStation}
          inputs={state.inputs}
          isCompleted={state.completedStationIds.includes(activeStation.id)}
          isRunningMachine={runningMachineId === activeStation.id}
          lang={lang}
          grade={grade}
          aiEnabled={aiEnabled}
          onUpdateInputs={(partial) => {
            setState((prev) => {
              const next = { ...prev, inputs: { ...prev.inputs, ...partial } };
              void progressStore.saveRiceMill3dProgress(next);
              return next;
            });
          }}
          onToggleMachine={handleToggleMachine}
          onCompleteStation={handleCompleteStation}
          onClose={() => {
            setRunningMachineId(null);
            controllerRef.current?.syncCompletedVisuals(state.completedStationIds, null);
            setActiveStation(null);
          }}
        />
      )}
    </div>
  );
};
