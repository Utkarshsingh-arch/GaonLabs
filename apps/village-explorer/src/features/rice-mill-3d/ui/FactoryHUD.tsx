import React, { useState } from 'react';
import { Lang } from '../../../learning/types';
import { RICE_MILL_STATIONS, RiceMillStationDef } from '../learning/FactoryInteractions';
import { getNextMissionObjective, PersistedRiceMill3DState } from '../learning/RiceMillMission';
import { calculateRiceMillProduction } from '../learning/ProductionCalculations';

interface FactoryHUDProps {
  lang: Lang;
  state: PersistedRiceMill3DState;
  xp: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onZoom: (delta: number) => void;
  onOrbit: (deltaRad: number) => void;
  onOpenStation: (station: RiceMillStationDef) => void;
  onOpenMitra: () => void;
  onExit: () => void;
}

export const FactoryHUD: React.FC<FactoryHUDProps> = ({
  lang,
  state,
  xp,
  isPaused,
  onTogglePause,
  onZoom,
  onOrbit,
  onOpenStation,
  onOpenMitra,
  onExit,
}) => {
  const [showBoard, setShowBoard] = useState(false);
  const report = calculateRiceMillProduction(state.inputs);
  const nextObj = getNextMissionObjective(state.completedStationIds);

  return (
    <div className="fixed top-2.5 left-3 right-3 z-30 pointer-events-none flex flex-col items-center gap-2 font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
      <div className="pointer-events-auto w-full max-w-6xl bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] rounded-2xl px-3 py-1.5 shadow-soft-md flex items-center justify-between gap-2 text-[#352F2A] min-h-[46px]">
        {/* Left: Rice Mill Title & Active Objective */}
        <div className="flex items-center gap-2 min-w-0 shrink">
          <span className="text-lg shrink-0">🌾🏭</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
              <span>Rice Mill 3D</span>
              <span className="hidden xl:inline px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] text-[10px] font-bold">
                Interactive Process
              </span>
            </div>
            <div className="text-[10px] text-[#636160] truncate hidden sm:block">
              🎯{' '}
              {state.missionCompleted
                ? 'Shift Certified'
                : nextObj.areaLabel[lang] || nextObj.areaLabel.en}
            </div>
          </div>
        </div>

        {/* Center Compact Production Progress & Inventory Chip */}
        <div className="hidden 2xl:flex items-center gap-2 text-[11px] font-bold bg-[#FAF5EF] border border-[#EFECE6] rounded-xl px-2.5 py-1 whitespace-nowrap">
          <span>📥 {report.incomingPaddyKg} kg Paddy</span>
          <span className="text-[#D9D6D0]">→</span>
          <span className="text-[#389461]">🌾 {report.estimatedRiceOutputKg} kg Rice</span>
          <span className="text-[#D9D6D0]">•</span>
          <span>📦 {report.packetsProduced}×{report.packetSizeKg}kg</span>
        </div>

        {/* Right Controls — keep cleanly on a single row */}
        <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setShowBoard((p) => !p)}
            className="px-2 py-1 rounded-xl bg-[#FFEEDD] hover:bg-[#FFD9B8] text-[#D47220] border border-[#FFD9B8] text-[11px] font-extrabold cursor-pointer"
          >
            🏭 {state.completedStationIds.length}/6
          </button>

          <button
            type="button"
            onClick={onOpenMitra}
            className="px-2 py-1 rounded-xl bg-[#E8F7EE] hover:bg-[#CEECDA] text-[#389461] border border-[#CEECDA] text-[11px] font-extrabold cursor-pointer"
          >
            🤖 Mitra
          </button>

          <span className="hidden md:inline px-2 py-1 rounded-xl bg-[#FAF5EF] border border-[#EFECE6] text-[11px] font-extrabold text-[#D47220]">
            ⚡ {xp}
          </span>

          <div className="hidden sm:flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onOrbit(-0.15)}
              title="Rotate Camera Left (Q)"
              className="w-7 h-7 rounded-lg bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-bold cursor-pointer"
            >
              ⟲
            </button>
            <button
              type="button"
              onClick={() => onOrbit(0.15)}
              title="Rotate Camera Right (R)"
              className="w-7 h-7 rounded-lg bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-bold cursor-pointer"
            >
              ⟳
            </button>
            <button
              type="button"
              onClick={() => onZoom(-0.1)}
              title="Zoom Out"
              className="w-7 h-7 rounded-lg bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-bold cursor-pointer"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.1)}
              title="Zoom In"
              className="w-7 h-7 rounded-lg bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-bold cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            className="px-2 py-1 rounded-xl bg-[#FAF5EF] hover:bg-[#EFECE6] border border-[#EFECE6] text-[11px] font-extrabold cursor-pointer"
          >
            {isPaused ? '▶ Resume' : '⏸ Pause'}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="px-2.5 py-1 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
          >
            🚪 Exit
          </button>
        </div>
      </div>

      {/* Collapsible Production Mission Checklist + Lakshmi Guidance */}
      {showBoard && (
        <div className="pointer-events-auto w-full max-w-2xl bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] rounded-2xl p-3.5 shadow-soft-lg text-xs text-[#352F2A] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-[#D47220]">
              📋 Mission: PROCESS TODAY’S PADDY ORDER ({report.incomingPaddyKg} kg)
            </span>
            <button
              type="button"
              onClick={() => setShowBoard(false)}
              className="text-[#9E9B97] hover:text-[#352F2A] font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {RICE_MILL_STATIONS.map((st) => {
              const done = state.completedStationIds.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setShowBoard(false);
                    onOpenStation(st);
                  }}
                  className={`p-2 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                    done
                      ? 'bg-[#E8F7EE] border-[#CEECDA] text-[#389461]'
                      : 'bg-[#FAF5EF] border-[#EFECE6] hover:bg-[#FFEEDD]'
                  }`}
                >
                  <span className="font-bold truncate">
                    {done ? '✅' : st.icon} {st.areaLabel[lang] || st.areaLabel.en}
                  </span>
                  <span className="text-[10px] font-extrabold">Open →</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
