import React from 'react';

interface RiceMill3DLauncherProps {
  onEnterFactory: () => void;
}

/**
 * Isolated optional launcher pill exposing the standalone 3D Rice Mill experience
 * without modifying the protected Village Explorer tilemap or scenes.
 */
export const RiceMill3DLauncher: React.FC<RiceMill3DLauncherProps> = ({ onEnterFactory }) => {
  return (
    <div className="fixed top-20 right-3.5 z-20 pointer-events-auto">
      <div className="bg-[#FFFFFF]/95 backdrop-blur-md border-2 border-[#FFD9B8] rounded-2xl p-2 shadow-soft-lg flex flex-col gap-1">
        <span className="px-1.5 text-[9px] font-extrabold uppercase tracking-wider text-[#636160]">
          EXPLORE 3D FACILITIES
        </span>
        <button
          type="button"
          onClick={onEnterFactory}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold shadow-soft-sm transition-transform active:scale-95 cursor-pointer"
        >
          <span>🌾🏭</span>
          <span>RICE MILL – ENTER FACTORY</span>
        </button>
      </div>
    </div>
  );
};
