import React from 'react';
import { Lang } from '../../learning/types';
import { QuestEvaluator } from '../../story/quests/QuestEvaluator';
import { StoryRunnerSnapshot, storyRunner } from '../../story/StoryRunner';

interface QuestBannerProps {
  lang: Lang;
  snapshot: StoryRunnerSnapshot;
  onOpenJournal: () => void;
  onOpenInvestigation: () => void;
  onOpenDecision: () => void;
  embedded?: boolean;
}

export const QuestBanner: React.FC<QuestBannerProps> = ({
  lang,
  snapshot,
  onOpenJournal,
  onOpenInvestigation,
  onOpenDecision,
  embedded = false,
}) => {
  const { activeStory } = snapshot.storyState;
  const offer = snapshot.recommendedPreview;
  const banner = snapshot.lastUnlockBanner;

  return (
    <>
      {/* Achievement / Completion Toast */}
      {banner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-30 max-w-md w-[92%] pointer-events-auto"
        >
          <div className="bg-[#FFFFFF] border-2 border-[#48AF76] rounded-2xl px-4 py-2.5 shadow-soft-lg flex items-center justify-between gap-3 text-[#352F2A]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl shrink-0">{banner.icon}</span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#389461] truncate">
                  {banner.title}
                </div>
                <div className="text-[11px] font-medium text-[#636160] line-clamp-2">
                  {banner.detail}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => storyRunner.dismissBanner()}
              className="text-xs font-bold text-[#9E9B97] hover:text-[#352F2A] cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Compact Story / Adventure Pill */}
      <div
        className={
          embedded
            ? 'pointer-events-none flex justify-center w-auto max-w-full'
            : 'fixed top-20 sm:top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex justify-center w-auto max-w-[94vw]'
        }
      >
        {activeStory ? (
          (() => {
            const evalRes = QuestEvaluator.evaluate(activeStory);
            const title = activeStory.title[lang] || activeStory.title.en;
            return (
              <div className="pointer-events-auto flex items-center gap-2 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#FFD9B8] px-3 py-1.5 rounded-2xl shadow-soft-md text-xs text-[#352F2A]">
                <span className="px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] text-[10px] font-extrabold uppercase">
                  📖 {activeStory.stage.replace('_', ' ')}
                </span>
                <span className="font-extrabold truncate max-w-[170px] sm:max-w-[230px]">
                  {title}
                </span>
                <span className="hidden md:inline text-[11px] font-bold text-[#389461]">
                  Clues {evalRes.cluesCollected}/{evalRes.cluesRequired}
                </span>

                {evalRes.canResolve ? (
                  <button
                    type="button"
                    onClick={onOpenDecision}
                    className="px-2.5 py-1 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-[11px] font-extrabold cursor-pointer"
                  >
                    Resolve ✓
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenInvestigation}
                    className="px-2.5 py-1 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-[11px] font-extrabold cursor-pointer"
                  >
                    Investigate
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenJournal}
                  className="px-2.5 py-1 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-[11px] font-bold text-[#352F2A] cursor-pointer"
                >
                  📓 Journal
                </button>
              </div>
            );
          })()
        ) : offer ? (
          <div className="pointer-events-auto flex items-center gap-2 bg-[#FFFFFF]/95 backdrop-blur-md border border-[#EFECE6] px-3 py-1.5 rounded-2xl shadow-soft-md text-xs text-[#352F2A]">
            <span className="text-sm">🧭</span>
            <span className="font-bold truncate max-w-[190px] sm:max-w-[260px]">
              Story: {offer.title[lang] || offer.title.en}
            </span>
            <button
              type="button"
              onClick={() => storyRunner.startActiveStory(offer)}
              className="px-2.5 py-1 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-[11px] font-extrabold cursor-pointer"
            >
              Start Adventure
            </button>
            <button
              type="button"
              onClick={onOpenJournal}
              className="px-2 py-1 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-[11px] font-bold cursor-pointer"
            >
              📓 Stories
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
};
