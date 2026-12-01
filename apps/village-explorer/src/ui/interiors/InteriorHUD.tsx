import React, { useState } from 'react';
import { Lang } from '../../learning/types';
import { InteriorDefinition, PersistedInteriorProgress } from '../../game/interiors/core/InteriorDefinition';
import { eventBus } from '../../game/eventBus';

interface InteriorHUDProps {
  definition: InteriorDefinition;
  progress: PersistedInteriorProgress;
  lang: Lang;
  onExit: () => void;
  onOpenMitra: () => void;
}

/**
 * Lightweight, non-intrusive HUD overlay inside 2.5D Isometric Interior Worlds.
 * Keeps >90% of the Phaser isometric canvas unobstructed.
 */
export const InteriorHUD: React.FC<InteriorHUDProps> = ({
  definition,
  progress,
  lang,
  onExit,
  onOpenMitra,
}) => {
  const [showObjectives, setShowObjectives] = useState(false);

  const completedIds = progress.completedStationIds[definition.id] || [];
  const totalStations = definition.stations.length;
  const isMissionComplete = progress.completedMissionIds.includes(definition.id);

  return (
    <div className="fixed top-20 sm:top-4 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-3xl pointer-events-none flex flex-col items-center gap-2">
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] px-3.5 py-2 rounded-2xl shadow-soft-md text-[#352F2A] w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xl shrink-0">{definition.icon}</span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold truncate flex items-center gap-2">
              <span>{definition.name[lang] || definition.name.en}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E0F2FE] text-[#0369A1]">
                2.5D Isometric
              </span>
            </div>
            <div className="text-[11px] text-[#636160] truncate hidden sm:block">
              {definition.subtitle[lang] || definition.subtitle.en}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowObjectives((p) => !p)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
              isMissionComplete
                ? 'bg-[#E8F7EE] border-[#CEECDA] text-[#389461]'
                : 'bg-[#FFEEDD] border-[#FFD9B8] text-[#D47220]'
            }`}
          >
            {isMissionComplete ? '✅' : '🎯'} {completedIds.length}/{totalStations}{' '}
            {lang === 'hi' ? 'स्टेशन' : lang === 'kn' ? 'ಘಟಕಗಳು' : 'Stations'}
          </button>

          <button
            type="button"
            onClick={() => eventBus.emit('interior:zoom', -0.1)}
            aria-label="Zoom out interior"
            className="w-7 h-7 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-extrabold cursor-pointer"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => eventBus.emit('interior:zoom', 0.1)}
            aria-label="Zoom in interior"
            className="w-7 h-7 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-extrabold cursor-pointer"
          >
            +
          </button>

          <button
            type="button"
            onClick={onOpenMitra}
            className="px-2.5 py-1 rounded-xl bg-[#E8F7EE] hover:bg-[#CEECDA] text-[#389461] text-[11px] font-extrabold border border-[#CEECDA] cursor-pointer"
          >
            🤖 Mitra
          </button>

          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
          >
            🚪 {lang === 'hi' ? 'बाहर जाएँ' : lang === 'kn' ? 'ಹೊರಗೆ ಹೋಗಿ' : 'Exit Village'}
          </button>
        </div>
      </div>

      {showObjectives && (
        <div className="pointer-events-auto w-full max-w-xl bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] rounded-2xl p-3 shadow-soft-md text-xs text-[#352F2A] space-y-1.5">
          <div className="flex items-center justify-between font-extrabold text-[#0369A1]">
            <span>🎯 Facility Objectives &amp; Interactive Stations</span>
            <button
              type="button"
              onClick={() => setShowObjectives(false)}
              className="text-[#9E9B97] hover:text-[#352F2A] cursor-pointer"
            >
              ✕
            </button>
          </div>
          <ul className="space-y-1 text-[11px]">
            {definition.stations.map((st) => {
              const done = completedIds.includes(st.id);
              return (
                <li key={st.id} className="flex items-center justify-between gap-2">
                  <span className={done ? 'line-through text-[#636160]' : 'font-semibold'}>
                    {done ? '✅' : st.icon} {st.name[lang] || st.name.en}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowObjectives(false);
                      eventBus.emit('interior:stationOpen', {
                        facilityId: definition.id,
                        station: st,
                      });
                    }}
                    className="px-2 py-0.5 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] font-bold cursor-pointer"
                  >
                    {done ? 'Review' : 'Open'}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="text-[10px] text-[#636160] pt-1 border-t border-[#EFECE6]">
            {definition.ncertRefs.join(' • ')}
          </div>
        </div>
      )}
    </div>
  );
};
