import React, { useState } from 'react';
import { Lang } from '../../learning/types';
import { ALL_MISSIONS, MISSION_REGISTRY } from '../../simulation/missions/MissionRegistry';
import { CrisisMissionId } from '../../simulation/missions/MissionContext';
import { evaluateMissionState } from '../../simulation/missions/MissionEvaluator';
import { villageSimStore, VillageStoreSnapshot } from '../../simulation/villageStore';
import { progressStore } from '../../storage/progressStore';

interface MissionBoardModalProps {
  lang: Lang;
  snapshot: VillageStoreSnapshot;
  onClose: () => void;
  onXpEarned?: () => void;
}

export const MissionBoardModal: React.FC<MissionBoardModalProps> = ({
  lang,
  snapshot,
  onClose,
  onXpEarned,
}) => {
  const [selectedId, setSelectedId] = useState<CrisisMissionId>(
    snapshot.activeMissionId || 'drought'
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [numericInput, setNumericInput] = useState<string>('');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);

  const mission = MISSION_REGISTRY[selectedId];
  const isThisMissionActive = snapshot.activeMissionId === selectedId;
  const evaluation = evaluateMissionState(selectedId, snapshot.state, snapshot.simulation);
  const question = evaluation.question;
  const progressRec = snapshot.missionProgress[selectedId];

  const resetQuestionState = () => {
    setSelectedOption(null);
    setNumericInput('');
    setShowHint(false);
    setFeedback(null);
  };

  const handleSelectMission = (id: CrisisMissionId) => {
    setSelectedId(id);
    resetQuestionState();
  };

  const handleStartMission = async () => {
    resetQuestionState();
    await villageSimStore.startMission(selectedId);
  };

  const handleApplyAction = async (actionId: string) => {
    await villageSimStore.applyMissionAction(selectedId, actionId);
    onXpEarned?.();
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    let correct = false;
    if (question.type === 'mcq') {
      correct = selectedOption === question.correctIndex;
    } else if (question.type === 'numeric') {
      const parsed = parseFloat(numericInput.replace(/[^0-9.\-]/g, ''));
      if (!Number.isNaN(parsed) && question.numericAnswer !== undefined) {
        correct = Math.abs(parsed - question.numericAnswer) <= (question.tolerance ?? 1);
      }
    }

    await progressStore.recordConceptAttempt(question.concept, 'farm', correct);
    await progressStore.recordSimQuestionAttempt({
      contextKey: `mission_${selectedId}`,
      concept: question.concept,
      format: question.type,
      prompt: question.prompt[lang],
      correct,
      timestamp: Date.now(),
    });

    if (correct) {
      await progressStore.addXp(30);
      if (evaluation.passed) {
        await villageSimStore.markMissionCompleted(selectedId, true);
      }
      onXpEarned?.();
      setFeedback({
        correct: true,
        message: `${question.explanation[lang]} (+30 XP)`,
      });
    } else {
      setShowHint(true);
      setFeedback({
        correct: false,
        message: `Not quite yet! Hint: ${question.hint[lang]}`,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Village Crisis Mission Board"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-4xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#352F2A] flex items-center gap-2">
              <span>🎯</span>
              <span>Village Crisis Missions Board</span>
            </h2>
            <p className="text-xs text-[#636160] font-medium">
              Face real rural challenges using live village state — solve one crisis at a time and learn STEM!
            </p>
          </div>
          <div className="flex items-center gap-2">
            {snapshot.activeMissionId && (
              <button
                type="button"
                onClick={() => villageSimStore.exitCrisisScenarioToNormal()}
                className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-xs font-bold text-[#636160] hover:text-[#D47220] cursor-pointer"
              >
                Reset to Normal Weather
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Mission Board"
              className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] flex items-center justify-center text-sm font-bold text-[#636160] cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Mission Selector Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 bg-[#FBFAF9] border-b border-[#EFECE6]">
          {ALL_MISSIONS.map((m) => {
            const prog = snapshot.missionProgress[m.id];
            const isSelected = selectedId === m.id;
            const isRunning = snapshot.activeMissionId === m.id;
            const isDone = prog?.status === 'completed';

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMission(m.id)}
                className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFEEDD] border-[#FA9C4D] shadow-soft-sm'
                    : 'bg-[#FFFFFF] border-[#EFECE6] hover:bg-[#FAF5EF]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xl">{m.icon}</span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                      isDone
                        ? 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]'
                        : isRunning
                        ? 'bg-[#FA9C4D] text-white border-[#D47220]'
                        : 'bg-[#FAF5EF] text-[#636160] border-[#EFECE6]'
                    }`}
                  >
                    {isDone ? '✓ Solved' : isRunning ? 'Active' : `+${m.xpReward} XP`}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-[#352F2A] line-clamp-2">
                  {m.title[lang]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Mission Workspace */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl">{mission.icon}</span>
                <h3 className="text-sm sm:text-base font-extrabold text-[#352F2A]">
                  {mission.title[lang]}
                </h3>
                {mission.educationalConcepts.slice(0, 4).map((c) => (
                  <span
                    key={c}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFFFFF] border border-[#EFECE6] text-[#D47220]"
                  >
                    {c}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[#636160] font-medium leading-relaxed">
                {mission.situation[lang]}
              </p>
              <p className="text-[11px] font-bold text-[#389461]">
                Objective: {mission.objective[lang]}
              </p>
            </div>

            {!isThisMissionActive ? (
              <button
                type="button"
                onClick={handleStartMission}
                className="shrink-0 px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold shadow-orange-glow transition-transform active:scale-95 cursor-pointer"
              >
                ▶ Start Crisis Scenario
              </button>
            ) : (
              <span className="shrink-0 px-3 py-1.5 rounded-xl bg-[#FFEEDD] border border-[#FFD9B8] text-[#D47220] text-xs font-extrabold">
                ⚡ Scenario Running
              </span>
            )}
          </div>

          {/* Mitra Prompt & Live Objective Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#E8F7EE]/70 border border-[#CEECDA] space-y-2">
              <div className="text-xs font-extrabold text-[#389461] flex items-center gap-1.5">
                <span>🤖</span>
                <span>Mitra Guidance</span>
              </div>
              <p className="text-xs text-[#352F2A] font-semibold leading-relaxed">
                “{mission.mitraPrompt[lang]}”
              </p>
              <p className="text-[10px] text-[#636160]">
                Trigger note: {mission.triggerConditionDescription[lang]}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span>Mission Resolution Status</span>
                <span className={evaluation.passed ? 'text-[#389461]' : 'text-[#D47220]'}>
                  {evaluation.progressPct}% Complete
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    evaluation.passed ? 'bg-[#48AF76]' : 'bg-[#FA9C4D]'
                  }`}
                  style={{ width: `${evaluation.progressPct}%` }}
                />
              </div>
              <p className="text-xs font-semibold text-[#636160]">{evaluation.statusMessage}</p>
              {evaluation.passed && progressRec?.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => villageSimStore.markMissionCompleted(selectedId)}
                  className="px-3 py-1.5 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-bold cursor-pointer"
                >
                  Claim Mission Completion (+{mission.xpReward} XP)
                </button>
              )}
            </div>
          </div>

          {/* Practical Village Decisions */}
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#636160]">
              Apply Practical Village Solutions
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {mission.recommendedActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleApplyAction(act.id)}
                  className="p-3 rounded-2xl bg-[#FFFFFF] hover:bg-[#FFEEDD]/60 border border-[#EFECE6] hover:border-[#FA9C4D] text-left transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#352F2A]">{act.label[lang]}</div>
                    <div className="text-[11px] font-semibold text-[#9E9B97] mt-0.5">
                      {act.costNote}
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#FAF5EF] text-[#D47220] text-[11px] font-extrabold border border-[#EFECE6]">
                    Apply
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Contextual STEM Check */}
          <form
            onSubmit={handleSubmitQuestion}
            className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#D47220]">
                📝 Contextual STEM Challenge (Live Village Numbers)
              </span>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="text-[11px] font-bold text-[#389461] underline cursor-pointer"
              >
                {showHint ? 'Hide Hint' : 'Need a Hint?'}
              </button>
            </div>
            <p className="text-xs sm:text-sm font-bold text-[#352F2A]">{question.prompt[lang]}</p>

            {showHint && (
              <div className="p-2.5 rounded-xl bg-[#FFF9F4] border border-[#FFD9B8] text-xs font-semibold text-[#5C2D08]">
                💡 {question.hint[lang]}
              </div>
            )}

            {question.type === 'mcq' && question.options && (
              <div className="space-y-1.5">
                {question.options[lang].map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      selectedOption === idx
                        ? 'bg-[#FFEEDD] border-[#FA9C4D] text-[#352F2A] font-extrabold'
                        : 'bg-[#FFFFFF] border-[#EFECE6] text-[#636160] hover:border-[#FFD9B8]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {question.type === 'numeric' && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={numericInput}
                  onChange={(e) => setNumericInput(e.target.value)}
                  placeholder={`Enter numeric answer (${question.unit || ''})`}
                  className="flex-1 bg-[#FFFFFF] border-2 border-[#EFECE6] focus:border-[#FA9C4D] rounded-xl px-3 py-2 text-xs font-bold outline-none"
                />
                {question.unit && (
                  <span className="text-xs font-extrabold text-[#636160]">{question.unit}</span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
              >
                Check Answer
              </button>
              {feedback && (
                <span
                  className={`text-xs font-bold ${
                    feedback.correct ? 'text-[#389461]' : 'text-[#D47220]'
                  }`}
                >
                  {feedback.message}
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
