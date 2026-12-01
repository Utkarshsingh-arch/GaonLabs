import React, { useState } from 'react';
import {
  EnvironmentOutcome,
} from '../../../environments/InteractiveEnvironment';
import {
  ProcessStationId,
  RiceMillControls,
  RiceMillProcessState,
} from '../../../environments/rice-mill/RiceMillSimulation';

interface ProcessControlHUDProps {
  simState: RiceMillProcessState;
  outcome: EnvironmentOutcome;
  boardLabel: string;
  grade: number;
  selectedStation: ProcessStationId;
  onSelectStation: (station: ProcessStationId) => void;
  onUpdateControls: (patch: Partial<RiceMillControls>) => void;
  onDeliverToVillage: () => Promise<void>;
  onResetShift: () => void;
  onExit: () => void;
}

export const ProcessControlHUD: React.FC<ProcessControlHUDProps> = ({
  simState,
  outcome,
  boardLabel,
  grade,
  selectedStation,
  onSelectStation,
  onUpdateControls,
  onDeliverToVillage,
  onResetShift,
  onExit,
}) => {
  const [delivered, setDelivered] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const { controls, telemetry, faults, batches, totals, scenario } = simState;
  const moistureOk = telemetry.outMoisturePct <= scenario.targetMoistureMax;
  const brokenOk = telemetry.brokenRicePct <= scenario.maxBrokenPct;
  const completedCount = batches.filter((b) => b.stage === 'completed').length;

  const handleDeliver = async () => {
    if (delivering || delivered) return;
    setDelivering(true);
    try {
      await onDeliverToVillage();
      setDelivered(true);
    } finally {
      setDelivering(false);
    }
  };

  return (
    <>
      {/* Top-Left Live Factory Telemetry & Batch Pipeline (positioned cleanly below FactoryHUD) */}
      <div className="fixed top-[68px] left-3 z-20 w-[295px] max-w-[calc(100vw-24px)] space-y-2 pointer-events-auto">
        <div className="bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2.5 text-slate-100 shadow-2xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {boardLabel} Class {grade}
                </span>
                <span className="text-[10px] font-bold text-amber-300">
                  {telemetry.qualityGrade}
                </span>
              </div>
              <h2 className="text-[11px] font-extrabold text-white mt-0.5 truncate">{scenario.title}</h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateControls({ conveyorRunning: !controls.conveyorRunning })}
                className={`px-2 py-1 rounded-xl text-[10px] font-extrabold cursor-pointer ${
                  controls.conveyorRunning
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {controls.conveyorRunning ? '⏸ Pause' : '▶ Run'}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                title={collapsed ? 'Expand HUD' : 'Minimize HUD'}
                className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300 cursor-pointer"
              >
                {collapsed ? '▾' : '▴'}
              </button>
            </div>
          </div>

          {!collapsed && (
            <>

          {/* Real-time Process Gauges */}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div
              className={`rounded-xl p-2 border ${
                moistureOk
                  ? 'bg-emerald-950/50 border-emerald-500/40'
                  : 'bg-rose-950/70 border-rose-500/60'
              }`}
            >
              <div className="text-[9px] uppercase text-slate-400 font-bold">Moisture</div>
              <div
                className={`text-sm font-black ${
                  moistureOk ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {telemetry.outMoisturePct}%
              </div>
              <div className="text-[9px] text-slate-400">
                In {telemetry.inMoisturePct}% • ≤{scenario.targetMoistureMax}%
              </div>
            </div>

            <div
              className={`rounded-xl p-2 border ${
                brokenOk
                  ? 'bg-emerald-950/50 border-emerald-500/40'
                  : 'bg-rose-950/70 border-rose-500/60'
              }`}
            >
              <div className="text-[9px] uppercase text-slate-400 font-bold">Broken Rice</div>
              <div
                className={`text-sm font-black ${
                  brokenOk ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {telemetry.brokenRicePct}%
              </div>
              <div className="text-[9px] text-slate-400">Limit ≤{scenario.maxBrokenPct}%</div>
            </div>

            <div className="rounded-xl p-2 border bg-slate-900/80 border-slate-700">
              <div className="text-[9px] uppercase text-slate-400 font-bold">Power / Flow</div>
              <div className="text-sm font-black text-amber-300">{telemetry.powerDrawKw} kW</div>
              <div className="text-[9px] text-slate-400">{telemetry.throughputKgPerMin} kg/m</div>
            </div>
          </div>

          {/* Live Batch Pipeline */}
          <div className="space-y-1">
            {batches.map((b) => {
              const pct = Math.max(0, Math.min(100, Math.round(b.progress * 100)));
              return (
                <div key={b.id} className="text-[10px]">
                  <div className="flex justify-between text-slate-300 font-semibold">
                    <span>
                      {b.label} ({b.initialMoisturePct}%)
                    </span>
                    <span className="uppercase text-amber-300 font-bold">{b.stage}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                    <div
                      className={`h-full transition-all ${
                        b.stage === 'completed' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Fault Diagnostics */}
          {faults.length > 0 ? (
            <div className="space-y-1">
              {faults.slice(0, 2).map((f) => (
                <button
                  key={f.code}
                  type="button"
                  onClick={() => onSelectStation(f.station)}
                  className={`w-full text-left rounded-xl px-2.5 py-2 border text-[11px] cursor-pointer ${
                    f.severity === 'critical'
                      ? 'bg-rose-950/85 border-rose-500/70 text-rose-100'
                      : 'bg-amber-950/75 border-amber-500/60 text-amber-100'
                  }`}
                >
                  <div className="font-extrabold">
                    {f.severity === 'critical' ? '🚨' : '⚠️'} {f.message}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">Fix → {f.remedy}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl px-2.5 py-1.5 bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
              ✅ All 3 stations calibrated — producing Grade-A head rice ({telemetry.headRiceRecoveryPct}% recovery)
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {/* Right-Side Live Station Operator Controls */}
      {!collapsed && (
      <div className="fixed top-[68px] right-3 z-20 w-[285px] max-w-[calc(100vw-24px)] space-y-2 pointer-events-auto">
        <div className="bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2.5 text-slate-100 shadow-2xl space-y-2.5">
          {/* Station Selector Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
            {(
              [
                { id: 'drying' as const, label: '🔥 Dryer' },
                { id: 'husking' as const, label: '⚙️ Husker' },
                { id: 'polishing' as const, label: '✨ Polisher' },
              ] as const
            ).map((tab) => {
              const hasFault = faults.some((f) => f.station === tab.id);
              const active = selectedStation === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectStation(tab.id)}
                  className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer relative ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-extrabold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                  {hasFault && (
                    <span className="ml-1 inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Drying Controls */}
          {selectedStation === 'drying' && (
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Dryer Temperature</span>
                  <span className="text-amber-300">{controls.dryerTempC} °C</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={90}
                  step={1}
                  value={controls.dryerTempC}
                  onChange={(e) => onUpdateControls({ dryerTempC: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Residence Duration</span>
                  <span className="text-amber-300">{controls.dryerDurationMin} min</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={55}
                  step={1}
                  value={controls.dryerDurationMin}
                  onChange={(e) => onUpdateControls({ dryerDurationMin: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Target: bring paddy moisture to {scenario.targetMoistureMin}–{scenario.targetMoistureMax}% without overheating (&gt;74 °C causes fissures).
              </p>
            </div>
          )}

          {/* Husking Controls */}
          {selectedStation === 'husking' && (
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Rubber Roller Gap</span>
                  <span className="text-amber-300">{controls.huskerRollerGapMm.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={1.4}
                  max={3.0}
                  step={0.05}
                  value={controls.huskerRollerGapMm}
                  onChange={(e) => onUpdateControls({ huskerRollerGapMm: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Roller Speed</span>
                  <span className="text-amber-300">{controls.huskerSpeedRpm} RPM</span>
                </div>
                <input
                  type="range"
                  min={600}
                  max={1150}
                  step={20}
                  value={controls.huskerSpeedRpm}
                  onChange={(e) => onUpdateControls({ huskerSpeedRpm: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Too tight (&lt;1.85 mm) crushes grains; too wide (&gt;2.42 mm) leaves paddy unhulled.
              </p>
            </div>
          )}

          {/* Polishing Controls */}
          {selectedStation === 'polishing' && (
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Polisher Pressure</span>
                  <span className="text-amber-300">{controls.polisherPressureBar.toFixed(1)} bar</span>
                </div>
                <input
                  type="range"
                  min={1.2}
                  max={4.8}
                  step={0.1}
                  value={controls.polisherPressureBar}
                  onChange={(e) => onUpdateControls({ polisherPressureBar: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Balanced pressure (2.0–3.2 bar) removes bran cleanly for ₹54/kg Grade-A rice without spiking kW load.
              </p>
            </div>
          )}

          {/* Output Totals & Village Delivery */}
          <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Head Rice Output:</span>
              <span className="font-extrabold text-emerald-300">{totals.headRiceKg} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Broken / Bran:</span>
              <span className="font-bold text-amber-300">
                {totals.brokenRiceKg} kg / {totals.branKg} kg
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Est. Shift Value:</span>
              <span className="font-extrabold text-white">
                ₹{totals.estimatedRevenueInr} ({totals.energyUsedKwh} kWh)
              </span>
            </div>

            {totals.paddyProcessedKg > 0 && !delivered && (
              <button
                type="button"
                onClick={handleDeliver}
                disabled={delivering}
                className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg cursor-pointer"
              >
                🚚 Deliver {totals.headRiceKg} kg Rice to Village Market ({completedCount}/3)
              </button>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Bottom Live Factory Ticker */}
      {simState.eventLog.length > 0 && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-full px-3.5 py-1 text-[11px] font-semibold text-amber-200 shadow-lg pointer-events-none truncate">
          🏭 {simState.eventLog[0]}
        </div>
      )}

      {/* Post-Operation Debrief Modal when all 3 batches finish or delivered */}
      {(simState.status === 'completed' || delivered) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 pointer-events-auto">
          <div className="max-w-lg w-full bg-slate-900 border-2 border-emerald-400/60 rounded-3xl p-5 text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                  Post-Operation Debrief • {boardLabel} Class {grade}
                </span>
                <h3 className="text-lg font-black text-white">Rice Mill Shift Complete</h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-black text-sm">
                Score {outcome.score}/100
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-slate-800/80 rounded-xl p-2.5">
                <div className="text-slate-400 text-[10px]">Head Rice</div>
                <div className="text-base font-black text-emerald-300">{totals.headRiceKg} kg</div>
              </div>
              <div className="bg-slate-800/80 rounded-xl p-2.5">
                <div className="text-slate-400 text-[10px]">Broken Rice</div>
                <div className="text-base font-black text-amber-300">{totals.brokenRiceKg} kg</div>
              </div>
              <div className="bg-slate-800/80 rounded-xl p-2.5">
                <div className="text-slate-400 text-[10px]">Energy Used</div>
                <div className="text-base font-black text-sky-300">{totals.energyUsedKwh} kWh</div>
              </div>
              <div className="bg-slate-800/80 rounded-xl p-2.5">
                <div className="text-slate-400 text-[10px]">Market Value</div>
                <div className="text-base font-black text-white">₹{totals.estimatedRevenueInr}</div>
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-1.5">
              <div className="text-[11px] font-bold text-amber-300 uppercase">
                STEM Concepts Practiced Through Operation
              </div>
              <div className="flex flex-wrap gap-1.5">
                {scenario.concepts.map((c) => (
                  <span
                    key={c}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-[11px] font-semibold"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {delivered && (
              <div className="rounded-xl bg-emerald-950/80 border border-emerald-500/50 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
                ✅ Rice delivered to Village Market inventory! Visit the Village Market to sell your rice and deposit profits into the Cooperative Bank.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDelivered(false);
                  onResetShift();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold cursor-pointer"
              >
                ↻ Run Another Shift
              </button>
              {!delivered && (
                <button
                  type="button"
                  onClick={handleDeliver}
                  disabled={delivering}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  🚚 Deliver Rice to Village Market
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Return to Village →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
