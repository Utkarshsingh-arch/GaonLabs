import React, { useState } from 'react';
import { Lang } from '../../learning/types';
import { storyRunner } from '../../story/StoryRunner';
import { StoryInstance } from '../../story/StoryState';

interface StoryChoicePanelProps {
  story: StoryInstance;
  lang: Lang;
  onClose: () => void;
}

export const StoryChoicePanel: React.FC<StoryChoicePanelProps> = ({
  story,
  lang,
  onClose,
}) => {
  const [selectedDecisionId, setSelectedDecisionId] = useState<string>(story.decisions[0]?.id || '');
  const [resolvedOutcome, setResolvedOutcome] = useState<{
    xpAwarded: number;
    summary: string;
    followups: string[];
  } | null>(null);

  const handleConfirmDecision = async () => {
    const res = await storyRunner.resolveWithDecision(selectedDecisionId);
    if (res.completedStory) {
      setResolvedOutcome({
        xpAwarded: res.bonusXp,
        summary: res.outcomeSummary,
        followups: res.completedStory.unlockedFollowUpIds,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Village Story Solution Decision"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-2xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[90vh] overflow-hidden text-[#352F2A]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#389461]">
              ⚖️ Evidence-Based Resolution
            </span>
            <h2 className="text-base font-extrabold">{story.title[lang] || story.title.en}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Decision Panel"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-[#EFECE6] text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {!resolvedOutcome ? (
            <>
              <div className="p-3.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] text-xs space-y-1">
                <div>
                  <strong>Observation Summary:</strong> Collected {story.collectedClueIds.length} clue(s) across{' '}
                  {story.visitedLocationIds.join(', ') || 'village sites'}.
                </div>
                <div>
                  <strong>Choose the best solution for {story.npcName[lang] || story.npcName.en}:</strong>
                </div>
              </div>

              <div className="space-y-2.5">
                {story.decisions.map((dec) => {
                  const active = selectedDecisionId === dec.id;
                  return (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => setSelectedDecisionId(dec.id)}
                      className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                          : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-extrabold">
                        {dec.label[lang] || dec.label.en}
                      </div>
                      <p className="text-[11px] text-[#636160] mt-1">
                        Hypothesis &amp; Reasoning: {dec.scientificReasoning[lang] || dec.scientificReasoning.en}
                      </p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleConfirmDecision}
                className="w-full py-3 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs sm:text-sm font-extrabold shadow-orange-glow cursor-pointer"
              >
                ✓ Implement Solution in Village
              </button>
            </>
          ) : (
            <div className="space-y-4 text-center py-2">
              <div className="text-4xl">🎉</div>
              <h3 className="text-lg font-extrabold text-[#389461]">
                Adventure Resolved! (+{resolvedOutcome.xpAwarded} XP)
              </h3>
              <p className="text-xs sm:text-sm text-[#352F2A] bg-[#E8F7EE] border border-[#CEECDA] rounded-2xl p-4 font-semibold leading-relaxed">
                {resolvedOutcome.summary}
              </p>
              {resolvedOutcome.followups.length > 0 && (
                <div className="p-3 rounded-2xl bg-[#FFEEDD] border border-[#FFD9B8] text-xs font-bold text-[#D47220]">
                  🔓 Follow-Up Mystery Unlocked! Check the Story Banner or Journal to begin your next chapter.
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
              >
                Return to Village Map
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
