import React, { useMemo, useState } from 'react';
import { CROP_SPECS, IRRIGATION_SPECS } from '../../simulation/cropsAndCosts';
import {
  CropId,
  IrrigationMethod,
  VillageSimulationState,
} from '../../simulation/simulationTypes';
import { compareWhatIfScenarios } from '../../simulation/VillageSimulationEngine';
import { WHAT_IF_PRESETS } from '../../simulation/whatIfPresets';
import { villageSimStore, VillageStoreSnapshot } from '../../simulation/villageStore';

interface WhatIfModalProps {
  snapshot: VillageStoreSnapshot;
  onClose: () => void;
}

export const WhatIfModal: React.FC<WhatIfModalProps> = ({ snapshot, onClose }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('drip_vs_flood');
  const [customCrop, setCustomCrop] = useState<CropId | null>(null);
  const [customIrrigation, setCustomIrrigation] = useState<IrrigationMethod | null>(null);
  const [customAreaAcres, setCustomAreaAcres] = useState<number | null>(null);
  const [customSolarPump, setCustomSolarPump] = useState<boolean | null>(null);
  const [customRwhDelta, setCustomRwhDelta] = useState<number>(0);
  const [customDrainageDelta, setCustomDrainageDelta] = useState<number>(0);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const selectedPreset = WHAT_IF_PRESETS.find((p) => p.id === selectedPresetId) || WHAT_IF_PRESETS[0];

  const applyCustomChanges = (draft: VillageSimulationState): VillageSimulationState => {
    let next = selectedPreset ? selectedPreset.mutate(structuredClone(draft)) : structuredClone(draft);
    next.farms = next.farms.map((f) =>
      f.id === next.selectedPlotId
        ? {
            ...f,
            crop: customCrop ?? f.crop,
            irrigation: customIrrigation ?? f.irrigation,
            areaAcres: customAreaAcres ?? f.areaAcres,
            solarPumpEnabled: customSolarPump ?? f.solarPumpEnabled,
          }
        : f
    );
    if (customRwhDelta > 0) {
      next.resources.rainwaterHarvestingUnits += customRwhDelta;
    }
    if (customDrainageDelta > 0) {
      next.terrain.drainageChannels += customDrainageDelta;
    }
    return next;
  };

  // Live comparison using temporary cloned state (baseline stays untouched!)
  const { comparison, altState } = useMemo(() => {
    let capturedAlt: VillageSimulationState = structuredClone(snapshot.state);
    const comp = compareWhatIfScenarios(snapshot.state, (cloned) => {
      capturedAlt = applyCustomChanges(cloned);
      return capturedAlt;
    });
    return { comparison: comp, altState: capturedAlt };
  }, [
    snapshot.state,
    selectedPresetId,
    customCrop,
    customIrrigation,
    customAreaAcres,
    customSolarPump,
    customRwhDelta,
    customDrainageDelta,
  ]);

  const handleSelectPreset = (id: string) => {
    setSelectedPresetId(id);
    setCustomCrop(null);
    setCustomIrrigation(null);
    setCustomAreaAcres(null);
    setCustomSolarPump(null);
    setCustomRwhDelta(0);
    setCustomDrainageDelta(0);
    setAppliedBanner(null);
  };

  const handleApplyToVillage = async () => {
    await villageSimStore.applyWhatIfState(
      altState,
      selectedPreset.title,
      comparison.differences.waterSavedL,
      comparison.differences.netProfitInr
    );
    setAppliedBanner('Alternative design applied to your live village!');
  };

  const handleDiscard = () => {
    handleSelectPreset('drip_vs_flood');
    onClose();
  };

  const baseWaterKl = Math.round(comparison.baseline.water.estimatedDemandL / 1000);
  const altWaterKl = Math.round(comparison.alternative.water.estimatedDemandL / 1000);
  const maxWaterKl = Math.max(1, baseWaterKl, altWaterKl);

  const baseYieldKg = comparison.baseline.farmBreakdowns.reduce((s, f) => s + f.effectiveYieldKg, 0);
  const altYieldKg = comparison.alternative.farmBreakdowns.reduce((s, f) => s + f.effectiveYieldKg, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="What-If Village Simulator"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-5xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#352F2A] flex items-center gap-2">
              <span>🔀</span>
              <span>What-If? Village Experiment Simulator</span>
            </h2>
            <p className="text-xs text-[#636160] font-medium">
              Test decisions safely on a copy of your village — compare baseline vs alternative before applying.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close What-If Simulator"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] flex items-center justify-center text-sm font-bold text-[#636160] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {appliedBanner && (
            <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-extrabold text-[#389461] flex items-center justify-between">
              <span>✅ {appliedBanner}</span>
              <button
                type="button"
                onClick={onClose}
                className="underline cursor-pointer"
              >
                Return to Village Map
              </button>
            </div>
          )}

          {/* 9 Preset Experiment Chips */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#636160] mb-2">
              Choose a What-If Experiment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {WHAT_IF_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FFEEDD] border-[#FA9C4D] shadow-soft-sm'
                        : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#352F2A]">
                      <span>{preset.icon}</span>
                      <span className="line-clamp-1">{preset.title}</span>
                    </div>
                    <p className="text-[10px] font-medium text-[#636160] mt-1 line-clamp-2">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Fine-Tune Knobs */}
          <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] font-extrabold uppercase text-[#9E9B97] block mb-1">
                Override Crop
              </label>
              <select
                aria-label="Override Crop"
                value={customCrop || ''}
                onChange={(e) => setCustomCrop((e.target.value || null) as CropId | null)}
                className="w-full rounded-xl px-2.5 py-1.5 text-xs font-bold border border-[#EFECE6] bg-[#FFFFFF]"
              >
                <option value="">(From Preset)</option>
                {Object.values(CROP_SPECS).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name} ({c.waterDepthMm}mm)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-extrabold uppercase text-[#9E9B97] block mb-1">
                Override Irrigation
              </label>
              <select
                aria-label="Override Irrigation"
                value={customIrrigation || ''}
                onChange={(e) =>
                  setCustomIrrigation((e.target.value || null) as IrrigationMethod | null)
                }
                className="w-full rounded-xl px-2.5 py-1.5 text-xs font-bold border border-[#EFECE6] bg-[#FFFFFF]"
              >
                <option value="">(From Preset)</option>
                {Object.values(IRRIGATION_SPECS).map((irr) => (
                  <option key={irr.id} value={irr.id}>
                    {irr.name} ({Math.round(irr.efficiency * 100)}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-extrabold uppercase text-[#9E9B97] block mb-1">
                Cultivated Acres ({customAreaAcres ?? snapshot.state.farms[0].areaAcres} ac)
              </label>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.5"
                value={customAreaAcres ?? snapshot.state.farms[0].areaAcres}
                onChange={(e) => setCustomAreaAcres(Number(e.target.value))}
                className="w-full accent-[#FA9C4D]"
              />
            </div>

            <div className="flex flex-col justify-center gap-1.5">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={customSolarPump ?? false}
                  onChange={(e) => setCustomSolarPump(e.target.checked)}
                />
                <span>☀️ Solar Pump Override</span>
              </label>
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setCustomRwhDelta((v) => v + 1)}
                  className="px-2 py-0.5 rounded-lg bg-[#FFFFFF] border border-[#EFECE6] hover:border-[#FA9C4D] cursor-pointer"
                >
                  +RWH ({customRwhDelta})
                </button>
                <button
                  type="button"
                  onClick={() => setCustomDrainageDelta((v) => v + 1)}
                  className="px-2 py-0.5 rounded-lg bg-[#FFFFFF] border border-[#EFECE6] hover:border-[#FA9C4D] cursor-pointer"
                >
                  +Drain ({customDrainageDelta})
                </button>
              </div>
            </div>
          </div>

          {/* Side-by-Side Comparison Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Baseline */}
            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-[#636160]">
                  Current Baseline Village
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFFFFF] border border-[#EFECE6]">
                  Eff: {comparison.baseline.water.irrigationEfficiencyPct}%
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#636160]">Seasonal Water Demand:</span>
                  <span className="font-extrabold">{baseWaterKl.toLocaleString()} kL</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                  <div
                    className="h-full bg-[#9E9B97]"
                    style={{ width: `${Math.round((baseWaterKl / maxWaterKl) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-[#636160]">Crop Output:</span>
                  <span className="font-bold">{baseYieldKg.toLocaleString()} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#636160]">Energy Demand:</span>
                  <span className="font-bold">{comparison.baseline.energy.totalDemandKwhPerDay} kWh/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#636160]">Projected Net Profit:</span>
                  <span className="font-extrabold">
                    ₹{comparison.baseline.economy.netProfitOrLossInr.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Alternative */}
            <div className="p-4 rounded-2xl bg-[#FFEEDD]/45 border-2 border-[#FA9C4D] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-[#D47220]">
                  Alternative What-If Result
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E8F7EE] text-[#389461] border border-[#CEECDA]">
                  Eff: {comparison.alternative.water.irrigationEfficiencyPct}%
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#636160]">Seasonal Water Demand:</span>
                  <span className="font-extrabold text-[#389461]">{altWaterKl.toLocaleString()} kL</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                  <div
                    className="h-full bg-[#48AF76]"
                    style={{ width: `${Math.round((altWaterKl / maxWaterKl) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-[#636160]">Crop Output:</span>
                  <span className="font-bold">{altYieldKg.toLocaleString()} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#636160]">Energy Demand:</span>
                  <span className="font-bold">{comparison.alternative.energy.totalDemandKwhPerDay} kWh/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#636160]">Projected Net Profit:</span>
                  <span className="font-extrabold text-[#D47220]">
                    ₹{comparison.alternative.economy.netProfitOrLossInr.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Delta Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA]">
              <div className="text-[10px] font-bold uppercase text-[#389461]">Water Saved</div>
              <div className="text-sm font-extrabold text-[#235E3D]">
                {Math.round(comparison.differences.waterSavedL / 1000).toLocaleString()} kL
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
              <div className="text-[10px] font-bold uppercase text-[#636160]">Total Cost Delta</div>
              <div className="text-sm font-extrabold text-[#352F2A]">
                {comparison.differences.estimatedCostInr >= 0 ? '+' : ''}
                ₹{comparison.differences.estimatedCostInr.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
              <div className="text-[10px] font-bold uppercase text-[#636160]">Net Profit Change</div>
              <div className="text-sm font-extrabold text-[#D47220]">
                {comparison.differences.netProfitInr >= 0 ? '+' : ''}
                ₹{comparison.differences.netProfitInr.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
              <div className="text-[10px] font-bold uppercase text-[#636160]">Environment Delta</div>
              <div className="text-sm font-extrabold text-[#389461]">
                {comparison.differences.environmentalImpactScore >= 0 ? '+' : ''}
                {comparison.differences.environmentalImpactScore} pts
              </div>
            </div>
          </div>

          <p className="text-[11px] font-medium text-[#9E9B97]">
            STEM Concept: <strong className="text-[#352F2A]">{selectedPreset.stemConcept}</strong> •{' '}
            {comparison.alternative.assumptionsNote}
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FAF5EF] border-t border-[#EFECE6] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDiscard}
            className="px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#F8F4EE] border border-[#EFECE6] text-xs font-bold text-[#636160] cursor-pointer"
          >
            Discard Alternative
          </button>
          <button
            type="button"
            onClick={handleApplyToVillage}
            className="px-5 py-2.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold shadow-orange-glow cursor-pointer"
          >
            ✓ Apply This Design to My Village
          </button>
        </div>
      </div>
    </div>
  );
};
