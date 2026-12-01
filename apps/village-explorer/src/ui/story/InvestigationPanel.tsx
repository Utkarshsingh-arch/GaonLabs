import React, { useState } from 'react';
import { Lang, ZoneId } from '../../learning/types';
import { SupportedGrade } from '../../learning/curriculum/ncertRegistry';
import { StoryContextQuestionGenerator } from '../../story/learning/ContextQuestionGenerator';
import { QuestEvaluator } from '../../story/quests/QuestEvaluator';
import { storyRunner } from '../../story/StoryRunner';
import { StoryClueNode, StoryInstance } from '../../story/StoryState';

interface InvestigationPanelProps {
  story: StoryInstance;
  focusedClue: StoryClueNode | null;
  lang: Lang;
  grade: SupportedGrade;
  aiEnabled: boolean;
  onClose: () => void;
  onLaunchLab: (kind: StoryInstance['targetLabKind'], id: string) => void;
  onProceedToDecision: () => void;
}

export const InvestigationPanel: React.FC<InvestigationPanelProps> = ({
  story,
  focusedClue,
  lang,
  grade,
  aiEnabled,
  onClose,
  onLaunchLab,
  onProceedToDecision,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textAnswer, setTextAnswer] = useState<string>('');
  const [hintText, setHintText] = useState<string | null>(null);
  const [evalMessage, setEvalMessage] = useState<{ correct: boolean; text: string } | null>(null);

  const evalRes = QuestEvaluator.evaluate(story);
  const q = story.question;

  const handleGetHint = async () => {
    const h = await StoryContextQuestionGenerator.getAdaptiveStoryHint({
      story,
      lang,
      grade,
      aiEnabled,
    });
    setHintText(h);
  };

  const handleCheckQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = q.format === 'numeric' || q.format === 'fill_blank' ? textAnswer : (selectedOption ?? -1);
    const result = await storyRunner.submitStoryQuestionAnswer(val, lang);
    setEvalMessage({
      correct: result.correct,
      text: result.feedback,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Village Mystery Investigation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-3xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#D47220]">
              🔍 Investigation Log • {story.stage.replace('_', ' ')}
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#352F2A]">
              {story.title[lang] || story.title.en}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Investigation Panel"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] flex items-center justify-center text-sm font-bold text-[#636160] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Focused Physical Clue Highlight if triggered from Phaser Map */}
          {focusedClue && (
            <div className="p-4 rounded-2xl bg-[#FFF9F4] border-2 border-[#FA9C4D] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#D47220]">
                  <span>{focusedClue.icon}</span>
                  <span>{focusedClue.title[lang] || focusedClue.title.en}</span>
                </div>
                <span className="text-[10px] font-bold text-[#636160]">
                  📍 {focusedClue.locationName}
                </span>
              </div>
              <p className="text-xs text-[#352F2A] font-medium leading-relaxed">
                {focusedClue.observationText[lang] || focusedClue.observationText.en}
              </p>
              {!story.collectedClueIds.includes(focusedClue.id) ? (
                <button
                  type="button"
                  onClick={() => storyRunner.collectClue(focusedClue.id)}
                  className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
                >
                  🔎 Record Observation into Evidence Journal
                </button>
              ) : (
                <span className="inline-block text-xs font-extrabold text-[#389461]">
                  ✓ Clue Recorded: {focusedClue.evidenceLabel[lang] || focusedClue.evidenceLabel.en}
                </span>
              )}
            </div>
          )}

          {/* Mitra Prompt & Branching Investigation Clues */}
          <div className="p-3.5 rounded-2xl bg-[#E8F7EE]/70 border border-[#CEECDA] text-xs font-semibold text-[#235E3D]">
            🤖 <strong>Mitra:</strong> {story.mitraIntro[lang] || story.mitraIntro.en}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#636160]">
                1. Evidence Locations ({evalRes.cluesCollected}/{evalRes.cluesRequired} required)
              </h3>
              <span className="text-[11px] font-bold text-[#D47220]">
                Walk to markers on the village map or inspect below
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {story.clueTargets.map((clue) => {
                const collected = story.collectedClueIds.includes(clue.id);
                return (
                  <div
                    key={clue.id}
                    className={`p-3 rounded-2xl border space-y-1.5 ${
                      collected
                        ? 'bg-[#E8F7EE]/60 border-[#CEECDA]'
                        : 'bg-[#FBFAF9] border-[#EFECE6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">
                        {clue.icon} {clue.title[lang] || clue.title.en}
                      </span>
                      <span className="text-[10px] font-bold text-[#9E9B97]">
                        ({Math.round(clue.tileX)}, {Math.round(clue.tileY)})
                      </span>
                    </div>
                    <p className="text-[11px] text-[#636160]">
                      {clue.observationText[lang] || clue.observationText.en}
                    </p>
                    {collected ? (
                      <div className="text-[11px] font-bold text-[#389461]">
                        ✓ {clue.evidenceLabel[lang] || clue.evidenceLabel.en}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => storyRunner.collectClue(clue.id)}
                        className="px-3 py-1 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Inspect &amp; Collect Clue
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 2: Existing STEM Lab / Civic Centre Trigger */}
          <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold">
                2. Test Science in Existing STEM Lab:{' '}
                <span className="text-[#D47220]">{story.targetLabLabel[lang] || story.targetLabLabel.en}</span>
              </div>
              <p className="text-[11px] text-[#636160]">
                {story.labExperimentCompleted
                  ? '✓ Experiment activity completed and linked to your investigation!'
                  : 'Run the interactive simulation inside the lab to verify your hypothesis.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchLab(story.targetLabKind, story.targetLabId as ZoneId);
              }}
              className="shrink-0 px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
            >
              🔬 Open {story.targetLabLabel[lang] || story.targetLabLabel.en}
            </button>
          </div>

          {/* Step 3: Contextual Scientific Reasoning Check */}
          <form
            onSubmit={handleCheckQuestion}
            className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#D47220]">
                3. Scientific Reasoning Check ({story.difficulty.toUpperCase()} Path)
              </span>
              <button
                type="button"
                onClick={handleGetHint}
                className="text-[11px] font-bold text-[#389461] underline cursor-pointer"
              >
                Ask Mitra for Hint
              </button>
            </div>

            <p className="text-xs sm:text-sm font-bold text-[#352F2A]">
              {q.prompt[lang] || q.prompt.en}
            </p>

            {hintText && (
              <div className="p-2.5 rounded-xl bg-[#FFF9F4] border border-[#FFD9B8] text-xs font-semibold text-[#5C2D08]">
                💡 {hintText}
              </div>
            )}

            {q.options && (
              <div className="space-y-1.5">
                {(q.options[lang] || q.options.en).map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      selectedOption === idx
                        ? 'bg-[#FFEEDD] border-[#FA9C4D] font-extrabold'
                        : 'bg-[#FFFFFF] border-[#EFECE6]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {(q.format === 'numeric' || q.format === 'fill_blank') && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder={q.format === 'numeric' ? `Enter number (${q.unit || ''})` : 'Type exact term...'}
                  className="flex-1 bg-[#FFFFFF] border-2 border-[#EFECE6] focus:border-[#FA9C4D] rounded-xl px-3 py-2 text-xs font-bold outline-none"
                />
                {q.unit && <span className="text-xs font-bold">{q.unit}</span>}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
              >
                Verify Scientific Reasoning
              </button>
              {evalMessage && (
                <span
                  className={`text-xs font-bold ${
                    evalMessage.correct ? 'text-[#389461]' : 'text-[#D47220]'
                  }`}
                >
                  {evalMessage.text}
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FAF5EF] border-t border-[#EFECE6] flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#636160]">
            Next: {evalRes.nextSuggestedStep}
          </span>
          <button
            type="button"
            disabled={!evalRes.canResolve}
            onClick={onProceedToDecision}
            className="px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
          >
            Make Final Solution Decision →
          </button>
        </div>
      </div>
    </div>
  );
};
