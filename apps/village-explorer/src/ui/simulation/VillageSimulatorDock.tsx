import React from 'react';
import { VillageStoreSnapshot } from '../../simulation/villageStore';

export type SimulatorPanelType =
  | 'missions'
  | 'what_if'
  | 'dashboard'
  | 'farm_journey'
  | 'builder_terrain';

interface VillageSimulatorDockProps {
  snapshot: VillageStoreSnapshot;
  onOpenPanel: (panel: SimulatorPanelType) => void;
  onOpenMitraChallenge: () => void;
  onDismissToast: () => void;
}

export const VillageSimulatorDock: React.FC<VillageSimulatorDockProps> = ({
  snapshot,
  onOpenPanel,
  onOpenMitraChallenge,
  onDismissToast,
}) => {
  const { indicators, scenario } = snapshot.simulation;
  const toast = snapshot.lastMitraToast;

  return (
    <>
      {/* Context-Aware Mitra 2.0 Guidance Toast (Dismissible, Non-Blocking) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 sm:bottom-20 left-3.5 z-20 max-w-xs sm:max-w-sm pointer-events-auto"
        >
          <div className="bg-[#FFFFFF]/96 backdrop-blur-md border border-[#FFD9B8] rounded-2xl p-3 shadow-soft-lg text-[#352F2A] space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#D47220]">
                <span>🤖</span>
                <span>{toast.title}</span>
              </div>
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Dismiss Mitra message"
                className="text-[#9E9B97] hover:text-[#352F2A] text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-[11px] font-medium text-[#636160] leading-snug">{toast.body}</p>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[10px] font-bold text-[#389461]">{toast.relatedConcept}</span>
              <button
                type="button"
                onClick={onOpenMitraChallenge}
                className="text-[10px] font-extrabold text-[#D47220] hover:underline cursor-pointer"
              >
                Ask Mitra Challenge →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Floating Living Village Simulator Dock */}
      <div className="fixed bottom-3.5 left-3.5 right-3.5 sm:right-auto z-20 pointer-events-none flex flex-col gap-1.5">
        {/* Live 4 KPI Sustainability Summary Pills */}
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1.5 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] px-2.5 py-1.5 rounded-2xl shadow-soft-md text-[11px] font-extrabold text-[#352F2A]">
          {scenario !== 'normal' && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 uppercase text-[10px]">
              ⚠ {scenario.replace('_', ' ')}
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpenPanel('dashboard')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E8F7EE] text-[#389461] cursor-pointer"
            title="Water Health Indicator"
          >
            <span>💧</span>
            <span>{indicators.waterHealth.score}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('dashboard')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFEEDD] text-[#D47220] cursor-pointer"
            title="Energy Indicator"
          >
            <span>⚡</span>
            <span>{indicators.energy.score}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('dashboard')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E8F7EE] text-[#389461] cursor-pointer"
            title="Agri & Environment Indicator"
          >
            <span>🌿</span>
            <span>{indicators.agricultureEnvironment.score}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('dashboard')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FAF5EF] text-[#352F2A] border border-[#EFECE6] cursor-pointer"
            title="Economy Indicator"
          >
            <span>🪙</span>
            <span>{indicators.economy.score}</span>
          </button>
        </div>

        {/* Action Launchers */}
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1.5 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] p-1.5 rounded-2xl shadow-soft-lg">
          <button
            type="button"
            onClick={() => onOpenPanel('missions')}
            className="px-2.5 py-1.5 rounded-xl bg-[#FFEEDD] hover:bg-[#FFD9B8] text-[#D47220] border border-[#FFD9B8] text-xs font-extrabold transition-colors cursor-pointer"
          >
            🎯 Missions
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('what_if')}
            className="px-2.5 py-1.5 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] text-[#352F2A] border border-[#EFECE6] text-xs font-extrabold transition-colors cursor-pointer"
          >
            🔀 What-If?
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('dashboard')}
            className="px-2.5 py-1.5 rounded-xl bg-[#E8F7EE] hover:bg-[#CEECDA] text-[#389461] border border-[#CEECDA] text-xs font-extrabold transition-colors cursor-pointer"
          >
            📊 Dashboard
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('farm_journey')}
            className="px-2.5 py-1.5 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] text-[#352F2A] border border-[#EFECE6] text-xs font-extrabold transition-colors cursor-pointer"
          >
            🌾 Farm Journey
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('builder_terrain')}
            className="px-2.5 py-1.5 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] text-[#352F2A] border border-[#EFECE6] text-xs font-extrabold transition-colors cursor-pointer"
          >
            🏗️ Build &amp; Terrain
          </button>
        </div>
      </div>
    </>
  );
};
