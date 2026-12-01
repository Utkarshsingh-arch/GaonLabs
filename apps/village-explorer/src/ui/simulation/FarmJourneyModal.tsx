import React, { useState } from 'react';
import {
  CROP_SPECS,
  IRRIGATION_SPECS,
  TERRAIN_ZONE_LABELS,
  WATER_SOURCE_CATALOG,
} from '../../simulation/cropsAndCosts';
import {
  CropId,
  IrrigationMethod,
  SoilType,
  TerrainZoneType,
  WaterSourceId,
} from '../../simulation/simulationTypes';
import { villageSimStore, VillageStoreSnapshot } from '../../simulation/villageStore';

interface FarmJourneyModalProps {
  snapshot: VillageStoreSnapshot;
  onClose: () => void;
  onOpenDashboard: () => void;
}

const STAGES = [
  '1. Land',
  '2. Crop',
  '3. Water Need',
  '4. Water Source',
  '5. Irrigation',
  '6. Farm Costs',
  '7. Hidden Costs',
];

export const FarmJourneyModal: React.FC<FarmJourneyModalProps> = ({
  snapshot,
  onClose,
  onOpenDashboard,
}) => {
  const [stageIdx, setStageIdx] = useState<number>(0);
  const [newPlotName, setNewPlotName] = useState<string>('South Extension Plot');
  const [newPlotAcres, setNewPlotAcres] = useState<number>(1.0);
  const [newPlotTerrain, setNewPlotTerrain] = useState<TerrainZoneType>('low_lying_basin');

  const { state, simulation } = snapshot;
  const activeFarm =
    state.farms.find((f) => f.id === state.selectedPlotId) || state.farms[0];
  const farmResult =
    simulation.farmBreakdowns.find((f) => f.plotId === activeFarm.id) ||
    simulation.farmBreakdowns[0];
  const cropSpec = CROP_SPECS[activeFarm.crop];

  const handleCreatePlot = async () => {
    const areaM2 = Math.round(newPlotAcres * 4047);
    const side = Math.round(Math.sqrt(areaM2));
    await villageSimStore.createFarmPlot({
      name: newPlotName.trim() || `Village Plot ${state.farms.length + 1}`,
      areaAcres: newPlotAcres,
      lengthM: side,
      widthM: side,
      crop: 'rice',
      secondaryCrop: 'pulses',
      cropDiversified: false,
      waterSource: 'open_well',
      irrigation: 'flood',
      soilType: 'loamy',
      terrainZone: newPlotTerrain,
      contourFarming: false,
      distanceFromWaterSourceM: newPlotTerrain === 'highland_slope' ? 220 : 120,
      solarPumpEnabled: false,
      includeHiddenCosts: true,
      storeHarvestForLater: false,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Farm Development 7-Stage Learning Journey"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-4xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#352F2A] flex items-center gap-2">
              <span>🌾</span>
              <span>Farm Development — 7-Stage Practical Journey</span>
            </h2>
            <p className="text-xs text-[#636160] font-medium">
              Active Plot: <strong>{activeFarm.name}</strong> ({activeFarm.areaAcres} acres • {farmResult?.areaM2.toLocaleString()} m²)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Farm Journey"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] flex items-center justify-center text-sm font-bold text-[#636160] cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* 7 Stage Pill Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#FBFAF9] border-b border-[#EFECE6] overflow-x-auto">
          {STAGES.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStageIdx(idx)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                stageIdx === idx
                  ? 'bg-[#FA9C4D] text-white shadow-soft-sm'
                  : 'bg-[#FFFFFF] border border-[#EFECE6] text-[#636160] hover:bg-[#FAF5EF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Stage Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* STAGE 1: LAND SELECTION */}
          {stageIdx === 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#352F2A]">
                  Stage 1 — Land Plot Selection &amp; Dimensions
                </h3>
                <p className="text-xs text-[#636160]">
                  Choose an existing plot or create a new farm plot. Area conversions use 1 acre ≈ 4,047 m².
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {state.farms.map((farm) => {
                  const selected = farm.id === activeFarm.id;
                  return (
                    <button
                      key={farm.id}
                      type="button"
                      onClick={() => villageSimStore.selectPlot(farm.id)}
                      className={`p-3 rounded-2xl border-2 text-left cursor-pointer ${
                        selected
                          ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                          : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{farm.name}</div>
                      <div className="text-[11px] text-[#636160] mt-0.5">
                        {farm.areaAcres} acres ({Math.round(farm.areaAcres * 4047).toLocaleString()} m²) •{' '}
                        {farm.lengthM}m × {farm.widthM}m • {TERRAIN_ZONE_LABELS[farm.terrainZone].label}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Adjust Area of Selected Plot */}
              <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span>Adjust Selected Plot Area:</span>
                  <span className="text-[#D47220]">
                    {activeFarm.areaAcres} Acres ({Math.round(activeFarm.areaAcres * 4047).toLocaleString()} m²)
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.5"
                  step="0.5"
                  value={activeFarm.areaAcres}
                  onChange={(e) => {
                    const acres = Number(e.target.value);
                    const side = Math.round(Math.sqrt(acres * 4047));
                    villageSimStore.updateFarmPlot(
                      activeFarm.id,
                      { areaAcres: acres, lengthM: side, widthM: side },
                      'LAND_SELECTED'
                    );
                  }}
                  className="w-full accent-[#FA9C4D]"
                />
              </div>

              {/* Create New Plot */}
              <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
                <div className="text-xs font-extrabold">Create Another Farm Plot</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newPlotName}
                    onChange={(e) => setNewPlotName(e.target.value)}
                    placeholder="Plot name"
                    className="rounded-xl px-3 py-1.5 text-xs font-bold border border-[#EFECE6] bg-[#FFFFFF]"
                  />
                  <select
                    aria-label="New plot acres"
                    value={newPlotAcres}
                    onChange={(e) => setNewPlotAcres(Number(e.target.value))}
                    className="rounded-xl px-3 py-1.5 text-xs font-bold border border-[#EFECE6] bg-[#FFFFFF]"
                  >
                    <option value={0.5}>0.5 Acre (2,024 m²)</option>
                    <option value={1.0}>1.0 Acre (4,047 m²)</option>
                    <option value={1.5}>1.5 Acres (6,071 m²)</option>
                  </select>
                  <select
                    aria-label="New plot terrain"
                    value={newPlotTerrain}
                    onChange={(e) => setNewPlotTerrain(e.target.value as TerrainZoneType)}
                    className="rounded-xl px-3 py-1.5 text-xs font-bold border border-[#EFECE6] bg-[#FFFFFF]"
                  >
                    <option value="midland_plain">Central Midland (+3m)</option>
                    <option value="highland_slope">Sloped Highland (+8m)</option>
                    <option value="low_lying_basin">Low-Lying Basin (+0m)</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleCreatePlot}
                  className="px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
                >
                  + Add Farm Plot
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: CROP SELECTION */}
          {stageIdx === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#352F2A]">
                  Stage 2 — Crop Selection &amp; Spacing Science
                </h3>
                <p className="text-xs text-[#636160]">
                  Compare Rice, Ragi, Wheat, Maize, Pulses, and Vegetables. Plant population updates dynamically from spacing!
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {Object.values(CROP_SPECS).map((c) => {
                  const selected = activeFarm.crop === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        villageSimStore.updateFarmPlot(activeFarm.id, { crop: c.id as CropId }, 'CROP_SELECTED')
                      }
                      className={`p-3 rounded-2xl border-2 text-left cursor-pointer ${
                        selected
                          ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                          : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl">{c.icon}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#EFECE6]">
                          {c.waterDepthMm} mm
                        </span>
                      </div>
                      <div className="text-xs font-extrabold mt-1">{c.name}</div>
                      <div className="text-[10px] text-[#636160]">
                        Drought tol: <strong>{c.droughtTolerance}</strong> • Yield: {c.yieldKgPerAcre} kg/ac
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <strong className="text-[#389461]">STEM Science Note:</strong>{' '}
                  <span className="text-[#352F2A]">{cropSpec.scienceNote}</span>
                  <div className="text-[11px] font-bold text-[#389461] mt-1">
                    Estimated Plants on Plot: {farmResult?.totalPlants.toLocaleString()} plants ({Math.round(cropSpec.rowSpacingM * 100)}cm × {Math.round(cropSpec.plantSpacingM * 100)}cm spacing)
                  </div>
                </div>
                <label className="flex items-center gap-2 font-bold text-[#352F2A] shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeFarm.cropDiversified}
                    onChange={(e) =>
                      villageSimStore.updateFarmPlot(activeFarm.id, {
                        cropDiversified: e.target.checked,
                        secondaryCrop: 'pulses',
                      })
                    }
                  />
                  <span>Intercrop +Pulses</span>
                </label>
              </div>
            </div>
          )}

          {/* STAGE 3: WATER REQUIREMENT */}
          {stageIdx === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold">
                Stage 3 — Water Requirement (Litres, m³ &amp; Soil Retention)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['loamy', 'clay', 'sandy'] as SoilType[]).map((soil) => (
                  <button
                    key={soil}
                    type="button"
                    onClick={() => villageSimStore.updateFarmPlot(activeFarm.id, { soilType: soil })}
                    className={`p-3 rounded-2xl border-2 text-left cursor-pointer ${
                      activeFarm.soilType === soil
                        ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                        : 'bg-[#FBFAF9] border-[#EFECE6]'
                    }`}
                  >
                    <div className="text-xs font-extrabold capitalize">{soil} Soil</div>
                    <div className="text-[11px] text-[#636160]">
                      {soil === 'sandy'
                        ? 'Drains fast (+18% water need)'
                        : soil === 'clay'
                        ? 'Holds moisture well (-10% water need)'
                        : 'Balanced retention (1.0× baseline)'}
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
                  <span className="text-[10px] font-bold uppercase text-[#9E9B97]">Net Crop Requirement</span>
                  <div className="text-base font-extrabold mt-0.5">
                    {farmResult?.cropWaterRequirementL.toLocaleString()} L
                  </div>
                  <span className="text-[11px] text-[#636160]">
                    ({Math.round((farmResult?.cropWaterRequirementL || 0) / 1000).toLocaleString()} m³)
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA]">
                  <span className="text-[10px] font-bold uppercase text-[#389461]">Effective Rain Contribution</span>
                  <div className="text-base font-extrabold text-[#389461] mt-0.5">
                    {farmResult?.effectiveRainfallSupplyL.toLocaleString()} L
                  </div>
                  <span className="text-[11px] text-[#636160]">
                    At {state.conditions.rainfallMm} mm seasonal rain
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FFEEDD] border border-[#FFD9B8]">
                  <span className="text-[10px] font-bold uppercase text-[#D47220]">Gross Irrigation Needed</span>
                  <div className="text-base font-extrabold text-[#D47220] mt-0.5">
                    {farmResult?.grossIrrigationWaterL.toLocaleString()} L
                  </div>
                  <span className="text-[11px] text-[#636160]">
                    After {Math.round(IRRIGATION_SPECS[activeFarm.irrigation].efficiency * 100)}% method eff.
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-[#636160]">
                Key Conversion: 1 cubic metre (m³) = 1,000 Litres. 1 mm rainfall on 1 m² = 1 Litre!
              </p>
            </div>
          )}

          {/* STAGE 4: WATER SOURCE & DISTANCE */}
          {stageIdx === 3 && (
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold">
                Stage 4 — Water Source, Distance &amp; Pumping Head
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.values(WATER_SOURCE_CATALOG).map((ws) => {
                  const selected = activeFarm.waterSource === ws.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() =>
                        villageSimStore.updateFarmPlot(
                          activeFarm.id,
                          { waterSource: ws.id as WaterSourceId },
                          'WATER_SOURCE_SELECTED'
                        )
                      }
                      className={`p-3 rounded-2xl border-2 text-left cursor-pointer ${
                        selected
                          ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                          : 'bg-[#FBFAF9] border-[#EFECE6]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{ws.label}</div>
                      <div className="text-[11px] text-[#636160] mt-0.5">
                        Capacity: {Math.round(ws.baseSeasonalCapacityL / 1000).toLocaleString()} kL • Lift: {ws.headHeightM}m
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span>Distance from Water Source to Farm:</span>
                  <span className="text-[#D47220]">
                    {activeFarm.distanceFromWaterSourceM} m (Loss factor {farmResult?.pumpingDistanceLossFactor}× • Pump {farmResult?.pumpEnergyKwhPerSeason} kWh/season)
                  </span>
                </div>
                <input
                  type="range"
                  min="25"
                  max="350"
                  step="25"
                  value={activeFarm.distanceFromWaterSourceM}
                  onChange={(e) =>
                    villageSimStore.updateFarmPlot(activeFarm.id, {
                      distanceFromWaterSourceM: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#FA9C4D]"
                />
                <label className="flex items-center gap-2 text-xs font-bold pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeFarm.solarPumpEnabled}
                    onChange={(e) =>
                      villageSimStore.updateFarmPlot(activeFarm.id, {
                        solarPumpEnabled: e.target.checked,
                      })
                    }
                  />
                  <span>☀️ Use Solar-Powered DC Water Pump (cuts grid electricity load 65%)</span>
                </label>
              </div>
            </div>
          )}

          {/* STAGE 5: IRRIGATION SYSTEM */}
          {stageIdx === 4 && (
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold">
                Stage 5 — Irrigation Method &amp; Water Savings Comparison
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.values(IRRIGATION_SPECS).map((irr) => {
                  const selected = activeFarm.irrigation === irr.id;
                  return (
                    <button
                      key={irr.id}
                      type="button"
                      onClick={() =>
                        villageSimStore.updateFarmPlot(
                          activeFarm.id,
                          { irrigation: irr.id as IrrigationMethod },
                          'IRRIGATION_CHANGED'
                        )
                      }
                      className={`p-3.5 rounded-2xl border-2 text-left cursor-pointer ${
                        selected
                          ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                          : 'bg-[#FBFAF9] border-[#EFECE6]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold">{irr.name}</span>
                        <span className="text-[11px] font-bold text-[#389461]">
                          {Math.round(irr.efficiency * 100)}%
                        </span>
                      </div>
                      <p className="text-[11px] text-[#636160] mt-1">{irr.waterSavingNote}</p>
                      <div className="text-[10px] font-bold text-[#D47220] mt-1.5">
                        Setup: ₹{irr.setupCostPerAcreInr.toLocaleString()}/acre
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-bold text-[#235E3D]">
                💧 Compared to Flood irrigation ({Math.round((farmResult?.floodEquivalentWaterL || 0) / 1000).toLocaleString()} kL), your selection saves{' '}
                {Math.round((farmResult?.waterSavedVsFloodL || 0) / 1000).toLocaleString()} kL this season!
              </div>
            </div>
          )}

          {/* STAGE 6: AGRICULTURAL EXPENSES */}
          {stageIdx === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-extrabold">
                  Stage 6 — Agricultural Expenses, Revenue &amp; Editable Assumptions
                </h3>
                <p className="text-xs text-[#636160]">
                  Illustrative educational model values — adjust unit assumptions below to see economic sensitivity.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
                  <span className="text-[10px] text-[#9E9B97] block">Setup Cost</span>
                  <strong>₹{farmResult?.setupCostInr.toLocaleString()}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
                  <span className="text-[10px] text-[#9E9B97] block">Operating Cost</span>
                  <strong>₹{farmResult?.operatingCostInr.toLocaleString()}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#E8F7EE] border border-[#CEECDA]">
                  <span className="text-[10px] text-[#389461] block">Est. Revenue</span>
                  <strong>₹{farmResult?.estimatedRevenueInr.toLocaleString()}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFEEDD] border border-[#FFD9B8]">
                  <span className="text-[10px] text-[#D47220] block">Net Profit / Loss</span>
                  <strong>₹{farmResult?.netProfitInr.toLocaleString()}</strong>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-[#636160] block mb-1">
                    Electricity Rate (₹/kWh)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={state.costAssumptions.electricityRatePerKwhInr}
                    onChange={(e) =>
                      villageSimStore.updateCostAssumptions({
                        electricityRatePerKwhInr: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="w-full rounded-xl px-2.5 py-1.5 border border-[#EFECE6] font-bold bg-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#636160] block mb-1">
                    Transport Rate (₹/km trip)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={600}
                    value={state.costAssumptions.transportPerKmInr}
                    onChange={(e) =>
                      villageSimStore.updateCostAssumptions({
                        transportPerKmInr: Math.max(50, Number(e.target.value)),
                      })
                    }
                    className="w-full rounded-xl px-2.5 py-1.5 border border-[#EFECE6] font-bold bg-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#636160] block mb-1">
                    Storage Fee (₹/month)
                  </label>
                  <input
                    type="number"
                    min={200}
                    max={5000}
                    value={state.costAssumptions.storageMonthlyInr}
                    onChange={(e) =>
                      villageSimStore.updateCostAssumptions({
                        storageMonthlyInr: Math.max(200, Number(e.target.value)),
                      })
                    }
                    className="w-full rounded-xl px-2.5 py-1.5 border border-[#EFECE6] font-bold bg-[#FFFFFF]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STAGE 7: HIDDEN COSTS & MITRA SCENARIOS */}
          {stageIdx === 6 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-extrabold">
                  Stage 7 — Hidden Farming Costs &amp; Real-World Trade-Offs
                </h3>
                <p className="text-xs text-[#636160]">
                  Mitra reminds farmers not to forget transport, storage, packaging, pump maintenance &amp; post-harvest loss!
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-2 text-xs">
                <div className="flex items-center justify-between font-extrabold text-[#D47220]">
                  <span>Hidden Expenses Revealed by Mitra</span>
                  <span>₹{farmResult?.hiddenCostsInr.toLocaleString()}</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-[#352F2A]">
                  <li>Produce transportation from distant fields ({activeFarm.distanceFromWaterSourceM} m access track)</li>
                  <li>Harvest grain storage bags, cold/dry warehouse fees, and packaging</li>
                  <li>Pump servicing, pipeline leak repair &amp; voltage fluctuation maintenance</li>
                </ul>
                <div className="flex flex-wrap gap-4 pt-2 border-t border-[#FFD9B8]">
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeFarm.includeHiddenCosts}
                      onChange={(e) =>
                        villageSimStore.updateFarmPlot(activeFarm.id, {
                          includeHiddenCosts: e.target.checked,
                        })
                      }
                    />
                    <span>Include Hidden Costs in Economy Dashboard</span>
                  </label>
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeFarm.storeHarvestForLater}
                      onChange={(e) =>
                        villageSimStore.updateFarmPlot(activeFarm.id, {
                          storeHarvestForLater: e.target.checked,
                        })
                      }
                    />
                    <span>Hold Harvest in Cooperative Storage</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3.5 bg-[#FAF5EF] border-t border-[#EFECE6] flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={stageIdx === 0}
            onClick={() => setStageIdx((s) => Math.max(0, s - 1))}
            className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            ← Previous Stage
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-4 py-2 rounded-xl bg-[#E8F7EE] border border-[#CEECDA] text-[#389461] text-xs font-extrabold cursor-pointer"
            >
              📊 View Economy Dashboard
            </button>
            {stageIdx < STAGES.length - 1 ? (
              <button
                type="button"
                onClick={() => setStageIdx((s) => Math.min(STAGES.length - 1, s + 1))}
                className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold cursor-pointer"
              >
                Next Stage →
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-extrabold cursor-pointer"
              >
                ✓ Complete Journey
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
