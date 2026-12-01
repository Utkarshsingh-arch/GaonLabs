import React from 'react';
import { Lang } from '../../../learning/types';
import { NearbyTarget } from '../core/InteractionRaycaster';

interface InteractionPromptProps {
  target: NearbyTarget;
  lang: Lang;
  onActivate: () => void;
}

export const InteractionPrompt: React.FC<InteractionPromptProps> = ({
  target,
  lang,
  onActivate,
}) => {
  if (!target) return null;

  let label = '';
  if (target.kind === 'exit') {
    label =
      lang === 'hi'
        ? 'E दबाएँ: गाँव वापस जाएँ'
        : lang === 'kn'
        ? 'E ಒತ್ತಿ: ಗ್ರಾಮಕ್ಕೆ ಹಿಂತಿರುಗಿ'
        : 'PRESS E / TAP TO EXIT RICE MILL';
  } else if (target.kind === 'npc') {
    label =
      lang === 'hi'
        ? 'E दबाएँ: लक्ष्मी से बात करें'
        : lang === 'kn'
        ? 'E ಒತ್ತಿ: ಲಕ್ಷ್ಮಿ ಜೊತೆ ಮಾತನಾಡಿ'
        : 'PRESS E / TAP TO TALK TO SUPERVISOR LAKSHMI';
  } else {
    const title = target.station.areaLabel[lang] || target.station.areaLabel.en;
    label =
      lang === 'hi'
        ? `E दबाएँ: ${title} चलाएँ`
        : lang === 'kn'
        ? `E ಒತ್ತಿ: ${title} ನಿರ್ವಹಿಸಿ`
        : `PRESS E / TAP TO OPERATE ${title.toUpperCase()}`;
  }

  return (
    <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-30 animate-bounce">
      <button
        type="button"
        onClick={onActivate}
        aria-label={label}
        className={`flex items-center gap-3 px-5 py-3 rounded-2xl border-2 font-extrabold shadow-soft-lg cursor-pointer transition-transform active:scale-95 ${
          target.kind === 'exit'
            ? 'bg-[#48AF76] hover:bg-[#389461] text-white border-[#CEECDA]'
            : target.kind === 'npc'
            ? 'bg-[#0284c7] hover:bg-[#0369a1] text-white border-[#BAE6FD]'
            : 'bg-[#FA9C4D] hover:bg-[#EB8833] text-white border-[#FFD9B8] shadow-orange-glow'
        }`}
      >
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#FFFFFF] text-[#352F2A] font-mono text-xs font-extrabold">
          E
        </span>
        <span className="text-xs sm:text-sm tracking-wide">{label}</span>
        <span className="text-base">
          {target.kind === 'exit' ? '🚪' : target.kind === 'npc' ? '👷‍♀️' : target.station.icon}
        </span>
      </button>
    </div>
  );
};
