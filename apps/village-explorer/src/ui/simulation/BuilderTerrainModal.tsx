import React, { useState } from 'react';
import { STRUCTURE_COSTS_INR, TERRAIN_ZONE_LABELS } from '../../simulation/cropsAndCosts';
import { PlacedStructureType, TerrainZoneType } from '../../simulation/simulationTypes';
import { villageSimStore, VillageStoreSnapshot } from '../../simulation/villageStore';

interface BuilderTerrainModalProps {
  snapshot: VillageStoreSnapshot;
  onClose: () => void;
}

export const BuilderTerrainModal: React.FC<BuilderTerrainModalProps> = ({
  snapshot,
  onClose,
}) => {
  const [selectedTerrain, setSelectedTerrain] = useState<TerrainZoneType>('low_lying_basin');
  const { state, simulation } = snapshot;

  const placedStructures = state.buildings.filter((b) => b.removable);
  const activeFarm = state.farms.find((f) => f.id === state.selectedPlotId) || state.farms[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Village Builder & Terrain Studio"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-4xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
              <span>🏗️</span>
              <span>Village Builder, Terrain &amp; Ecology Studio</span>
            </h2>
            <p className="text-xs text-[#636160] font-medium">
              Budget Left: <strong>₹{simulation.economy.remainingBudgetInr.toLocaleString()}</strong> • Simulated Terrain Elevations &amp; Infrastructure Placement
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Builder Studio"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] flex items-center justify-center text-sm font-bold text-[#636160] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Simulated Relative Terrain Selector */}
          <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#636160]">
              1. Select Simulated Elevation Zone for Construction / Farm Placement
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.keys(TERRAIN_ZONE_LABELS) as TerrainZoneType[]).map((tz) => {
                const info = TERRAIN_ZONE_LABELS[tz];
                const active = selectedTerrain === tz;
                return (
                  <button
                    key={tz}
                    type="button"
                    onClick={() => setSelectedTerrain(tz)}
                    className={`p-3 rounded-2xl border-2 text-left cursor-pointer ${
                      active
                        ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                        : 'bg-[#FFFFFF] border-[#EFECE6]'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{info.label}</div>
                    <div className="text-[11px] text-[#636160]">
                      Simulated Runoff Risk: {Math.round(info.runoffRisk * 100)}%
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span>
                Active Farm Terrain: <strong>{TERRAIN_ZONE_LABELS[activeFarm.terrainZone].label}</strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  villageSimStore.updateFarmPlot(
                    activeFarm.id,
                    { terrainZone: selectedTerrain },
                    'TERRAIN_CHANGED'
                  )
                }
                className="px-3 py-1 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] hover:border-[#FA9C4D] font-bold text-[#D47220] cursor-pointer"
              >
                Move Active Farm to Selected Terrain
              </button>
            </div>
          </div>

          {/* Construct Structures */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#636160]">
              2. Place Village Infrastructure
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(Object.keys(STRUCTURE_COSTS_INR) as PlacedStructureType[]).map((stype) => {
                const item = STRUCTURE_COSTS_INR[stype];
                return (
                  <button
                    key={stype}
                    type="button"
                    onClick={() => villageSimStore.placeStructure(stype, selectedTerrain)}
                    className="p-3 rounded-2xl bg-[#FBFAF9] hover:bg-[#FFEEDD]/60 border border-[#EFECE6] hover:border-[#FA9C4D] text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xl">{item.icon}</span>
                      <span className="text-[11px] font-extrabold text-[#D47220]">
                        ₹{item.costInr.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold">{item.name}</div>
                    <p className="text-[10px] text-[#636160] mt-0.5">{item.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tree Cover & Ecology Control */}
          <div className="p-4 rounded-2xl bg-[#E8F7EE]/70 border border-[#CEECDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-[#389461]">
                🌳 Village Tree Cover &amp; Soil Erosion Control
              </div>
              <p className="text-[11px] text-[#352F2A]">
                Current Trees: <strong>{simulation.environment.treeCount}</strong> • Biodiversity Score:{' '}
                <strong>{simulation.environment.biodiversityScore}/100</strong> • Erosion Risk:{' '}
                <strong>{simulation.environment.erosionRiskPct}%</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => villageSimStore.modifyTrees(-2)}
                className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-xs font-bold text-[#D47220] cursor-pointer"
              >
                -2 Trees (Clear Land)
              </button>
              <button
                type="button"
                onClick={() => villageSimStore.modifyTrees(2)}
                className="px-3 py-1.5 rounded-xl bg-[#48AF76] text-white text-xs font-bold cursor-pointer"
              >
                +2 Trees (Reforest)
              </button>
            </div>
          </div>

          {/* Placed Structures List */}
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#636160]">
              Student-Placed Structures ({placedStructures.length})
            </h4>
            {placedStructures.length === 0 ? (
              <p className="text-xs text-[#9E9B97]">
                No custom structures added yet — place solar panels, drainage channels, rainwater harvesters, or grain storage above!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {placedStructures.map((b) => (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] flex items-center justify-between text-xs"
                  >
                    <div>
                      <strong>{b.name}</strong>
                      <span className="text-[10px] text-[#636160] block">
                        Zone: {TERRAIN_ZONE_LABELS[b.terrainZone].label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => villageSimStore.removeStructure(b.id)}
                      className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
