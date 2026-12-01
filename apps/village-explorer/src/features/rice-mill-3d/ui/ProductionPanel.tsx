import React, { useMemo, useState } from 'react';
import { Lang } from '../../../learning/types';
import { SupportedGrade } from '../../../learning/curriculum/ncertRegistry';
import { aiClient } from '../../../learning/aiClient';
import { RiceMillStationDef } from '../learning/FactoryInteractions';
import {
  calculateRiceMillProduction,
  RiceMillProductionInputs,
} from '../learning/ProductionCalculations';

interface ProductionPanelProps {
  station: RiceMillStationDef;
  inputs: RiceMillProductionInputs;
  isCompleted: boolean;
  isRunningMachine: boolean;
  lang: Lang;
  grade: SupportedGrade;
  aiEnabled: boolean;
  onUpdateInputs: (next: Partial<RiceMillProductionInputs>) => void;
  onToggleMachine: (running: boolean) => void;
  onCompleteStation: (stationId: RiceMillStationDef['id'], correct: boolean) => Promise<void>;
  onClose: () => void;
}

export const ProductionPanel: React.FC<ProductionPanelProps> = ({
  station,
  inputs,
  isCompleted,
  isRunningMachine,
  lang,
  grade,
  aiEnabled,
  onUpdateInputs,
  onToggleMachine,
  onCompleteStation,
  onClose,
}) => {
  const [predictionChoice, setPredictionChoice] = useState<string | null>(
    station.prediction ? null : 'ok'
  );
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [textVal, setTextVal] = useState('');
  const [hintText, setHintText] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const report = useMemo(() => calculateRiceMillProduction(inputs), [inputs]);
  const q = station.question;

  const handleRequestHint = async () => {
    const deterministic = q.hint[lang] || q.hint.en;
    const online = typeof navigator !== 'undefined' && navigator.onLine;
    if (!aiEnabled || !online) {
      setHintText(deterministic);
      return;
    }
    try {
      const socratic = await aiClient.getSocraticHint(
        {
          id: q.id,
          zone: station.relatedZone,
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
      setHintText(socratic && socratic.trim().length > 6 ? socratic : deterministic);
    } catch {
      setHintText(deterministic);
    }
  };

  const handleVerifyAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    let correct = false;
    if (q.format === 'numeric') {
      const parsed = parseFloat(textVal.replace(/[^0-9.\-]/g, ''));
      if (!Number.isNaN(parsed) && q.numericAnswer !== undefined) {
        correct = Math.abs(parsed - q.numericAnswer) <= (q.tolerance ?? 1);
      }
    } else if (q.format === 'fill_blank') {
      const clean = textVal.trim().toLowerCase().replace(/[.,!?;:]/g, '');
      correct = (q.blankAnswers || []).some((a) => a.toLowerCase() === clean);
    } else {
      correct = selectedOpt === q.correctIndex;
    }

    setFeedback({
      correct,
      text: correct
        ? q.explanation[lang] || q.explanation.en
        : q.hint[lang] || q.hint.en,
    });

    setSubmitting(true);
    try {
      await onCompleteStation(station.id, correct);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={station.title[lang] || station.title.en}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto font-['Plus_Jakarta_Sans',system-ui,sans-serif]"
    >
      <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl">{station.icon}</span>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#D47220]">
                {station.ncertMappingNote} • {isCompleted ? '✅ Completed' : `+${station.xpReward} XP`}
              </div>
              <h2 className="text-sm sm:text-base font-extrabold truncate">
                {station.title[lang] || station.title.en}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Station Panel"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Supervisor Lakshmi Guidance */}
          <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-medium text-[#1E293B]">
            <strong>👷‍♀️ Lakshmi (Supervisor):</strong>{' '}
            {station.lakshmiBrief[lang] || station.lakshmiBrief.en}
          </div>

          {/* PREDICT Step (when applicable, e.g., Area 4 Milling Mass Balance) */}
          {station.prediction && (
            <div className="p-3.5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-2">
              <div className="text-[11px] font-extrabold uppercase text-[#D47220]">
                1️⃣ PREDICT before running equipment
              </div>
              <p className="text-xs font-bold">
                {station.prediction.prompt[lang] || station.prediction.prompt.en}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {station.prediction.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPredictionChoice(opt.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
                      predictionChoice === opt.id
                        ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                        : 'bg-[#FFFFFF] border-[#EFECE6] hover:bg-[#FAF5EF]'
                    }`}
                  >
                    {opt.label[lang] || opt.label.en}
                  </button>
                ))}
              </div>
              {predictionChoice && (
                <p className="text-[11px] font-semibold text-[#389461]">
                  {station.prediction.feedback[lang] || station.prediction.feedback.en}
                </p>
              )}
            </div>
          )}

          {/* EXPERIMENT & OBSERVE Live Deterministic Machinery Controls */}
          <div
            className={`p-3.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-3 ${
              !predictionChoice ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-[#0369A1]">
                2️⃣ EXPERIMENT &amp; OBSERVE LIVE PRODUCTION
              </span>
              <button
                type="button"
                onClick={() => onToggleMachine(!isRunningMachine)}
                className={`px-3 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                  isRunningMachine
                    ? 'bg-[#EF4444] text-white'
                    : 'bg-[#48AF76] hover:bg-[#389461] text-white'
                }`}
              >
                {isRunningMachine ? '⏹ Stop Machine' : '▶ Start Machine Animation'}
              </button>
            </div>

            {/* Area-specific interactive controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(station.id === 'area_receiving' || station.id === 'area_cleaning') && (
                <>
                  <label className="block space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>Incoming Paddy Batch</span>
                      <span className="text-[#D47220]">{inputs.incomingPaddyKg} kg</span>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={1000}
                      step={50}
                      value={inputs.incomingPaddyKg}
                      onChange={(e) => onUpdateInputs({ incomingPaddyKg: Number(e.target.value) })}
                      className="w-full accent-[#FA9C4D]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>Illustrative Impurity %</span>
                      <span className="text-[#0369A1]">{inputs.impurityRatePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={inputs.impurityRatePct}
                      onChange={(e) => onUpdateInputs({ impurityRatePct: Number(e.target.value) })}
                      className="w-full accent-[#0284c7]"
                    />
                  </label>
                </>
              )}

              {(station.id === 'area_dehusking' || station.id === 'area_milling') && (
                <>
                  <label className="block space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>Recovery Rate (Editable Model)</span>
                      <span className="text-[#389461]">{inputs.riceRecoveryRatePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={55}
                      max={72}
                      step={1}
                      value={inputs.riceRecoveryRatePct}
                      onChange={(e) =>
                        onUpdateInputs({ riceRecoveryRatePct: Number(e.target.value) })
                      }
                      className="w-full accent-[#48AF76]"
                    />
                  </label>
                  <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-[11px] text-[#636160]">
                    Editable educational demonstration rate (default <strong>65%</strong> &rarr;{' '}
                    <strong>{report.estimatedRiceOutputKg} kg</strong> rice from{' '}
                    {report.incomingPaddyKg} kg paddy).
                  </div>
                </>
              )}

              {station.id === 'area_packaging' && (
                <>
                  <label className="block space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>Packet Size</span>
                      <span className="text-[#389461]">{inputs.packetSizeKg} kg</span>
                    </div>
                    <div className="flex gap-1.5">
                      {[5, 10, 25, 50].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onUpdateInputs({ packetSizeKg: sz })}
                          className={`flex-1 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                            inputs.packetSizeKg === sz
                              ? 'bg-[#FFEEDD] border-[#FA9C4D] text-[#D47220]'
                              : 'bg-[#FFFFFF] border-[#EFECE6]'
                          }`}
                        >
                          {sz}kg
                        </button>
                      ))}
                    </div>
                  </label>
                  <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-xs font-bold">
                    Result: {report.packetsProduced} full bags ({report.remainderLooseKg} kg loose)
                  </div>
                </>
              )}

              {station.id === 'area_warehouse' && (
                <>
                  <label className="block space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>Order Bags to Dispatch</span>
                      <span className="text-[#D47220]">{report.dispatchedPackets} bags</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, report.packetsProduced)}
                      step={1}
                      value={report.dispatchedPackets}
                      onChange={(e) =>
                        onUpdateInputs({ dispatchOrderPackets: Number(e.target.value) })
                      }
                      className="w-full accent-[#FA9C4D]"
                    />
                  </label>
                  <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-xs font-bold">
                    Remaining Stock: {report.remainingStockPackets} bags
                  </div>
                </>
              )}
            </div>

            {/* Live Calculation Summary Grid (Full Financial Report in Area 6!) */}
            <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] space-y-2 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-2 rounded-lg bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#636160]">Incoming Paddy</div>
                  <div className="font-extrabold">
                    {report.incomingPaddyKg} kg ({report.incomingPaddyGrams.toLocaleString()} g)
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#636160]">Clean / Impurities</div>
                  <div className="font-extrabold">
                    {report.cleanPaddyKg} / {report.impuritiesRemovedKg} kg
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#636160]">Milled Rice Output</div>
                  <div className="font-extrabold text-[#389461]">
                    {report.estimatedRiceOutputKg} kg ({inputs.riceRecoveryRatePct}%)
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#636160]">Husk &amp; Bran Byproduct</div>
                  <div className="font-extrabold text-[#D97706]">
                    {report.huskByproductKg + report.branAndLossesKg} kg
                  </div>
                </div>
              </div>

              {station.id === 'area_warehouse' && (
                <div className="pt-2 border-t border-[#EFECE6] space-y-1.5 text-[11px]">
                  <div className="font-extrabold text-[#352F2A]">
                    📊 Final Production &amp; Illustrative Economics Report
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    <div>Paddy Input: ₹{report.paddyPurchaseCostInr}</div>
                    <div>
                      Energy ({report.energyUsedKwh} kWh): ₹{report.energyCostInr}
                    </div>
                    <div>Labour Expense: ₹{report.labourCostInr}</div>
                    <div>Packaging Bags: ₹{report.packagingMaterialCostInr}</div>
                    <div>Storage &amp; Transport: ₹{report.storageTransportCostInr}</div>
                    <div className="font-bold">Total Cost: ₹{report.estimatedTotalCostInr}</div>
                  </div>
                  <div className="flex flex-wrap gap-3 font-extrabold text-xs pt-1">
                    <span className="text-[#0369A1]">
                      Illustrative Revenue: ₹{report.illustrativeRevenueInr}
                    </span>
                    <span
                      className={
                        report.estimatedProfitOrLossInr >= 0 ? 'text-[#389461]' : 'text-[#DC2626]'
                      }
                    >
                      Est. {report.estimatedProfitOrLossInr >= 0 ? 'Net Margin' : 'Loss'}: ₹
                      {report.estimatedProfitOrLossInr}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#636160] italic">
                    ℹ️ {report.isEducationalModelNotice}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* EXPLAIN & VERIFY STEM Question */}
          <form
            onSubmit={handleVerifyAnswer}
            className="p-3.5 rounded-2xl bg-[#FFFFFF] border-2 border-[#CEECDA] space-y-3"
          >
            <div className="flex items-center justify-between">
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
                {(q.options[lang] || q.options.en).map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOpt(idx)}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
                      selectedOpt === idx
                        ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                        : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type={q.format === 'numeric' ? 'number' : 'text'}
                  step="any"
                  value={textVal}
                  onChange={(e) => setTextVal(e.target.value)}
                  placeholder={q.unit ? `Enter value (${q.unit})` : 'Type answer...'}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#FA9C4D]"
                />
                {q.unit && <span className="text-xs font-extrabold text-[#636160]">{q.unit}</span>}
              </div>
            )}

            {feedback && (
              <div
                className={`p-2.5 rounded-xl text-xs font-semibold ${
                  feedback.correct
                    ? 'bg-[#E8F7EE] text-[#065F46] border border-[#6EE7B7]'
                    : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]'
                }`}
              >
                {feedback.correct ? '✅ ' : '🔄 '}
                {feedback.text}
              </div>
            )}

            <div className="flex justify-end gap-2">
              {feedback?.correct ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
                >
                  Continue on Factory Floor →
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Verify & Record Station ✓'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
