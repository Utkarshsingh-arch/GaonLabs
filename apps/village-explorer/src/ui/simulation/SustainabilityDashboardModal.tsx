import React from 'react';
import { VillageStoreSnapshot } from '../../simulation/villageStore';

interface SustainabilityDashboardModalProps {
  snapshot: VillageStoreSnapshot;
  onClose: () => void;
}

const STATUS_BADGE = {
  healthy: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]',
  moderate: 'bg-[#FFEEDD] text-[#D47220] border-[#FFD9B8]',
  critical: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const SustainabilityDashboardModal: React.FC<SustainabilityDashboardModalProps> = ({
  snapshot,
  onClose,
}) => {
  const { simulation } = snapshot;
  const { indicators, water, energy, environment, economy, land } = simulation;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Village Sustainability Dashboard"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-5xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#352F2A] flex items-center gap-2">
              <span>📊</span>
              <span>Village Sustainability Dashboard</span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] border border-[#FFD9B8] uppercase">
                Scenario: {simulation.scenario.replace('_', ' ')}
              </span>
            </h2>
            <p className="text-xs text-[#636160] font-medium">
              Live indicators derived deterministically from your buildings, crops, irrigation, energy, and terrain choices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Dashboard"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] flex items-center justify-center text-sm font-bold text-[#636160] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* 4 Main Indicator Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. WATER HEALTH */}
            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <span>💧</span> Water Health
                </h3>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[indicators.waterHealth.status]}`}
                >
                  {indicators.waterHealth.score}/100 ({indicators.waterHealth.status})
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className="h-full bg-[#48AF76] transition-all"
                  style={{ width: `${indicators.waterHealth.score}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Available: <strong>{Math.round(water.availableWaterL / 1000).toLocaleString()} kL</strong></div>
                <div>Demand: <strong>{Math.round(water.estimatedDemandL / 1000).toLocaleString()} kL</strong></div>
                <div>Storage: <strong>{Math.round(water.storageCapacityL / 1000).toLocaleString()} kL</strong></div>
                <div>Irr. Efficiency: <strong>{water.irrigationEfficiencyPct}%</strong></div>
              </div>
              <p className="text-[10px] text-[#9E9B97]">{indicators.waterHealth.formulaNote}</p>
              {indicators.waterHealth.alerts.map((al, i) => (
                <div key={i} className="text-[11px] font-bold text-[#D47220]">⚠️ {al}</div>
              ))}
            </div>

            {/* 2. ENERGY */}
            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <span>⚡</span> Energy Balance
                </h3>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[indicators.energy.status]}`}
                >
                  {indicators.energy.score}/100 ({indicators.energy.status})
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className="h-full bg-[#FA9C4D] transition-all"
                  style={{ width: `${indicators.energy.score}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Solar Gen: <strong>{energy.solarGenerationKwhPerDay} kWh/day</strong></div>
                <div>Grid Supply: <strong>{energy.gridSupplyKwhPerDay} kWh/day</strong></div>
                <div>Pump Demand: <strong>{energy.pumpDemandKwhPerDay} kWh/day</strong></div>
                <div>Solar Share: <strong>{energy.solarSharePct}%</strong></div>
              </div>
              <p className="text-[10px] text-[#9E9B97]">{indicators.energy.formulaNote}</p>
              {indicators.energy.alerts.map((al, i) => (
                <div key={i} className="text-[11px] font-bold text-[#D47220]">⚠️ {al}</div>
              ))}
            </div>

            {/* 3. AGRICULTURE & ENVIRONMENT */}
            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <span>🌿</span> Agriculture &amp; Environment
                </h3>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[indicators.agricultureEnvironment.status]}`}
                >
                  {indicators.agricultureEnvironment.score}/100 ({indicators.agricultureEnvironment.status})
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className="h-full bg-[#48AF76] transition-all"
                  style={{ width: `${indicators.agricultureEnvironment.score}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Cultivated: <strong>{land.agriculturalAcres} acres</strong></div>
                <div>Trees: <strong>{environment.treeCount} ({environment.treesRemoved} removed)</strong></div>
                <div>Soil Health: <strong>{environment.soilConditionScore}/100</strong></div>
                <div>Waterlogging Risk: <strong>{environment.waterloggingRiskPct}%</strong></div>
              </div>
              <p className="text-[10px] text-[#9E9B97]">
                {indicators.agricultureEnvironment.formulaNote}
              </p>
              {indicators.agricultureEnvironment.alerts.map((al, i) => (
                <div key={i} className="text-[11px] font-bold text-[#D47220]">⚠️ {al}</div>
              ))}
            </div>

            {/* 4. VILLAGE ECONOMY */}
            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <span>🪙</span> Village Economy
                </h3>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[indicators.economy.status]}`}
                >
                  {indicators.economy.score}/100 ({indicators.economy.status})
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className="h-full bg-[#FA9C4D] transition-all"
                  style={{ width: `${indicators.economy.score}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Budget Left: <strong>₹{economy.remainingBudgetInr.toLocaleString()}</strong></div>
                <div>Revenue: <strong>₹{economy.estimatedRevenueInr.toLocaleString()}</strong></div>
                <div>Operating + Hidden: <strong>₹{(economy.operatingExpensesInr + economy.hiddenExpensesInr).toLocaleString()}</strong></div>
                <div>
                  Net Profit:{' '}
                  <strong className={economy.netProfitOrLossInr >= 0 ? 'text-[#389461]' : 'text-rose-600'}>
                    ₹{economy.netProfitOrLossInr.toLocaleString()}
                  </strong>
                </div>
              </div>
              <p className="text-[10px] text-[#9E9B97]">{indicators.economy.formulaNote}</p>
              {indicators.economy.alerts.map((al, i) => (
                <div key={i} className="text-[11px] font-bold text-[#D47220]">⚠️ {al}</div>
              ))}
            </div>
          </div>

          {/* Land Distribution Bar */}
          <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#636160]">
              Village Land Breakdown (Simulated Scale: {land.totalPlayableAreaM2.toLocaleString()} m² / {land.totalPlayableAcres} Acres)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                <span className="text-[#9E9B97] block text-[10px]">Agriculture</span>
                <strong>{land.agriculturalAreaM2.toLocaleString()} m²</strong>
              </div>
              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                <span className="text-[#9E9B97] block text-[10px]">Residential</span>
                <strong>{land.residentialAreaM2.toLocaleString()} m²</strong>
              </div>
              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                <span className="text-[#9E9B97] block text-[10px]">Roads</span>
                <strong>{land.roadAreaM2.toLocaleString()} m²</strong>
              </div>
              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                <span className="text-[#9E9B97] block text-[10px]">Civic &amp; Labs</span>
                <strong>{land.facilitiesAreaM2.toLocaleString()} m²</strong>
              </div>
              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                <span className="text-[#9E9B97] block text-[10px]">Unused / Open</span>
                <strong>{land.unusedAreaM2.toLocaleString()} m²</strong>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] text-[11px] text-[#5C2D08] font-medium">
            ℹ️ <strong>Educational Simulation Notice:</strong> {simulation.assumptionsNote}{' '}
            {indicators.waterHealth.disclaimer}
          </div>
        </div>
      </div>
    </div>
  );
};
