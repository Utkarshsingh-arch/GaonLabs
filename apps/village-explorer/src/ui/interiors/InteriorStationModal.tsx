import React, { useMemo, useState } from 'react';
import { Lang } from '../../learning/types';
import { SupportedGrade } from '../../learning/curriculum/ncertRegistry';
import { aiClient } from '../../learning/aiClient';
import {
  InteractiveStationDefinition,
  InteriorFacilityId,
} from '../../game/interiors/core/InteriorDefinition';
import {
  gradeStationQuestion,
  runInteriorStationSimulation,
} from '../../game/interiors/learning/InteriorSimulationEngine';

interface InteriorStationModalProps {
  facilityId: InteriorFacilityId;
  station: InteractiveStationDefinition;
  isAlreadyCompleted: boolean;
  lang: Lang;
  grade: SupportedGrade;
  aiEnabled: boolean;
  onComplete: (resultSummary: string) => Promise<void>;
  onClose: () => void;
}

/**
 * Interactive 4-stage PREDICT -> EXPERIMENT -> OBSERVE -> EXPLAIN panel
 * overlay that keeps the isometric factory faintly visible behind it.
 */
export const InteriorStationModal: React.FC<InteriorStationModalProps> = ({
  station,
  isAlreadyCompleted,
  lang,
  grade,
  aiEnabled,
  onComplete,
  onClose,
}) => {
  const [predictionPickedId, setPredictionPickedId] = useState<string | null>(
    station.prediction ? null : 'skipped'
  );
  const [params, setParams] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    station.simulation.params.forEach((p) => {
      init[p.key] = p.defaultValue;
    });
    return init;
  });
  const [experimentRan, setExperimentRan] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [textInput, setTextInput] = useState('');
  const [hintText, setHintText] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<{ correct: boolean; feedback: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const simOutput = useMemo(
    () => runInteriorStationSimulation(station.simulation, params),
    [station.simulation, params]
  );

  const q = station.question;
  const predictionDone = !station.prediction || predictionPickedId !== null;

  const handleRequestHint = async () => {
    const localHint = q.hint[lang] || q.hint.en;
    const online = typeof navigator !== 'undefined' && navigator.onLine;
    if (!aiEnabled || !online) {
      setHintText(localHint);
      return;
    }
    try {
      const socratic = await aiClient.getSocraticHint(
        {
          id: q.id,
          zone: q.relatedZone,
          grade: Math.min(8, Math.max(6, grade)) as 6 | 7 | 8,
          difficulty: 2,
          type: q.format,
          concept: q.concept,
          text: q.prompt,
          hints: { en: [q.hint.en], hi: [q.hint.hi], kn: [q.hint.kn] },
          explanation: q.explanation,
        },
        lang
      );
      setHintText(socratic && socratic.trim().length > 6 ? socratic : localHint);
    } catch {
      setHintText(localHint);
    }
  };

  const handleCheckAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = q.format === 'mcq' ? (selectedIdx ?? -1) : textInput;
    const res = gradeStationQuestion(station, val, lang);
    setGradeResult(res);

    if (res.correct) {
      setSaving(true);
      try {
        await onComplete(simOutput.headline[lang] || simOutput.headline.en);
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={station.name[lang] || station.name.en}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface w-full max-w-2xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl">{station.icon}</span>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0369A1]">
                {station.ncertRef} {isAlreadyCompleted ? '• ✅ Completed' : `• +${station.xpReward} XP`}
              </div>
              <h2 className="text-sm sm:text-base font-extrabold truncate">
                {station.name[lang] || station.name.en}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Station Activity"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Mitra contextual intro */}
          <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-medium text-[#1E293B]">
            <strong>🤖 Mitra:</strong> {station.mitraIntro[lang] || station.mitraIntro.en}
          </div>

          {/* Educational disclaimer when present (Construction Engineering site) */}
          {station.simulation.scientificDisclaimer && (
            <div className="p-2.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[11px] font-semibold text-[#92400E]">
              ℹ️ {station.simulation.scientificDisclaimer[lang] || station.simulation.scientificDisclaimer.en}
            </div>
          )}

          {/* STEP 1: PREDICT */}
          {station.prediction && (
            <div className="p-3.5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-2">
              <div className="text-[11px] font-extrabold uppercase text-[#D47220]">
                1️⃣ PREDICT before running equipment
              </div>
              <p className="text-xs font-bold">
                {station.prediction.prompt[lang] || station.prediction.prompt.en}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {station.prediction.options.map((opt) => {
                  const chosen = predictionPickedId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPredictionPickedId(opt.id)}
                      className={`p-2.5 rounded-xl border text-left text-xs font-semibold cursor-pointer transition-all ${
                        chosen
                          ? 'bg-[#FFEEDD] border-[#FA9C4D] text-[#352F2A]'
                          : 'bg-[#FFFFFF] border-[#EFECE6] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      {opt.label[lang] || opt.label.en}
                    </button>
                  );
                })}
              </div>
              {predictionPickedId && (
                <p className="text-[11px] font-semibold text-[#389461]">
                  {station.prediction.explainFeedback[lang] || station.prediction.explainFeedback.en}
                </p>
              )}
            </div>
          )}

          {/* STEP 2 & 3: EXPERIMENT & OBSERVE */}
          <div
            className={`p-3.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-3 ${
              !predictionDone ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase text-[#0369A1]">
                2️⃣ EXPERIMENT &amp; OBSERVE
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  simOutput.visualState === 'optimal'
                    ? 'bg-[#E8F7EE] text-[#389461]'
                    : simOutput.visualState === 'overload'
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#FEF3C7] text-[#B45309]'
                }`}
              >
                {simOutput.visualState === 'optimal'
                  ? '● Optimal Run'
                  : simOutput.visualState === 'overload'
                  ? '▲ Overload / Unsafe'
                  : '◐ Sub-Optimal'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {station.simulation.params.map((p) => (
                <label key={p.key} className="block text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{p.label[lang] || p.label.en}</span>
                    <span className="text-[#0369A1]">
                      {params[p.key]} {p.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={p.min}
                    max={p.max}
                    step={p.step}
                    value={params[p.key]}
                    onChange={(e) => {
                      setParams((prev) => ({ ...prev, [p.key]: parseFloat(e.target.value) }));
                      setExperimentRan(true);
                    }}
                    className="w-full accent-[#FA9C4D] cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] space-y-2">
              <div className="text-xs font-extrabold text-[#352F2A]">
                {simOutput.headline[lang] || simOutput.headline.en}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {simOutput.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="p-2 rounded-lg bg-[#FBFAF9] border border-[#EFECE6]"
                  >
                    <div className="text-[10px] text-[#636160] truncate">{m.label}</div>
                    <div
                      className={`text-xs font-extrabold ${
                        m.good ? 'text-[#389461]' : 'text-[#D97706]'
                      }`}
                    >
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                <strong>Science Note:</strong> {simOutput.explanation[lang] || simOutput.explanation.en}
              </p>
              {!experimentRan && (
                <button
                  type="button"
                  onClick={() => setExperimentRan(true)}
                  className="w-full py-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-extrabold cursor-pointer"
                >
                  ▶ Run Equipment Simulation
                </button>
              )}
            </div>
          </div>

          {/* STEP 4: EXPLAIN & CHECK UNDERSTANDING */}
          <form
            onSubmit={handleCheckAnswer}
            className="p-3.5 rounded-2xl bg-[#FFFFFF] border-2 border-[#CEECDA] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-[#389461]">
                3️⃣ EXPLAIN &amp; VERIFY ({q.concept})
              </span>
              <button
                type="button"
                onClick={handleRequestHint}
                className="text-[11px] font-bold text-[#D47220] hover:underline cursor-pointer"
              >
                💡 Hint
              </button>
            </div>

            <p className="text-xs sm:text-sm font-bold">{q.prompt[lang] || q.prompt.en}</p>

            {hintText && (
              <div className="p-2 rounded-xl bg-[#FEF3C7] text-[11px] font-medium text-[#92400E]">
                💡 {hintText}
              </div>
            )}

            {q.format === 'mcq' && q.options ? (
              <div className="space-y-1.5">
                {(q.options[lang] || q.options.en).map((optText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
                      selectedIdx === idx
                        ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                        : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                    }`}
                  >
                    {optText}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type={q.format === 'numeric' ? 'number' : 'text'}
                  step="any"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={q.unit ? `Enter value (${q.unit})` : 'Type your answer...'}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#FA9C4D]"
                />
                {q.unit && <span className="text-xs font-extrabold text-[#636160]">{q.unit}</span>}
              </div>
            )}

            {gradeResult && (
              <div
                className={`p-2.5 rounded-xl text-xs font-semibold ${
                  gradeResult.correct
                    ? 'bg-[#E8F7EE] text-[#065F46] border border-[#6EE7B7]'
                    : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]'
                }`}
              >
                {gradeResult.correct ? '✅ ' : '🔄 '}
                {gradeResult.feedback}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              {gradeResult?.correct ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
                >
                  Continue Exploring →
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Check & Save Progress ✓'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
