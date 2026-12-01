import React from 'react';
import { Lang } from '../../learning/types';
import { InteriorNPCDefinition } from '../../game/interiors/core/InteriorDefinition';

interface InteriorNpcModalProps {
  npc: InteriorNPCDefinition;
  lang: Lang;
  onClose: () => void;
}

export const InteriorNpcModal: React.FC<InteriorNpcModalProps> = ({ npc, lang, onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={npc.name[lang] || npc.name.en}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg p-5 space-y-3 text-[#352F2A]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">{npc.icon}</span>
            <div>
              <div className="text-sm font-extrabold">{npc.name[lang] || npc.name.en}</div>
              <div className="text-[11px] font-semibold text-[#0369A1]">
                {npc.role[lang] || npc.role.en}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="w-8 h-8 rounded-full bg-[#FAF5EF] border border-[#EFECE6] text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed bg-[#FAF5EF] p-3.5 rounded-2xl border border-[#EFECE6]">
          {npc.greeting[lang] || npc.greeting.en}
        </p>

        <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-medium text-[#1E293B]">
          💡 {npc.tip[lang] || npc.tip.en}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
        >
          Back to Facility Floor →
        </button>
      </div>
    </div>
  );
};
