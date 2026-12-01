import {
  EnvironmentContext,
  EnvironmentOutcome,
  InteractiveEnvironment,
} from '../InteractiveEnvironment';

export type ProcessStationId = 'drying' | 'husking' | 'polishing';

export type ProcessFaultCode =
  | 'HIGH_MOISTURE_CLOG'
  | 'THERMAL_CRACKING'
  | 'EXCESSIVE_BROKEN_RICE'
  | 'UNHULLED_PADDY_LOSS'
  | 'OVER_POLISHING_LOSS'
  | 'UNDER_POLISHED_GRADE';

export interface ProcessFault {
  code: ProcessFaultCode;
  station: ProcessStationId;
  severity: 'warning' | 'critical';
  message: string;
  remedy: string;
}

export interface RiceMillControls {
  conveyorRunning: boolean;
  dryerTempC: number; // 35..95
  dryerDurationMin: number; // 10..60
  huskerRollerGapMm: number; // 1.4..3.2
  huskerSpeedRpm: number; // 600..1200
  polisherPressureBar: number; // 1.0..5.0
}

export interface PaddyBatch {
  id: number;
  label: string;
  massKg: number;
  initialMoisturePct: number;
  currentMoisturePct: number;
  stage: 'intake' | 'drying' | 'husking' | 'polishing' | 'completed';
  progress: number; // 0..1 across full conveyor
  headRiceKg: number;
  brokenRiceKg: number;
  huskKg: number;
  branKg: number;
}

export interface GradeScenarioConfig {
  gradeBand: '6-7' | '8' | '9-12';
  title: string;
  focusArea: string;
  batchMassKg: number;
  targetMoistureMin: number;
  targetMoistureMax: number;
  maxBrokenPct: number;
  maxKwhPer100Kg: number;
  concepts: string[];
}

export interface RiceMillTelemetry {
  inMoisturePct: number;
  outMoisturePct: number;
  brokenRicePct: number;
  unhulledLossPct: number;
  headRiceRecoveryPct: number;
  powerDrawKw: number;
  throughputKgPerMin: number;
  qualityGrade: 'Grade A' | 'Grade B' | 'Under-milled';
  pricePerKgInr: number;
}

export interface RiceMillProcessState {
  status: 'idle' | 'running' | 'paused' | 'completed';
  elapsedSec: number;
  scenario: GradeScenarioConfig;
  controls: RiceMillControls;
  telemetry: RiceMillTelemetry;
  faults: ProcessFault[];
  batches: PaddyBatch[];
  totals: {
    paddyProcessedKg: number;
    headRiceKg: number;
    brokenRiceKg: number;
    huskKg: number;
    branKg: number;
    energyUsedKwh: number;
    estimatedRevenueInr: number;
    operatingCostInr: number;
    netProfitInr: number;
  };
  eventLog: string[];
}

export function buildRiceMillScenarioForGrade(grade: number): GradeScenarioConfig {
  if (grade <= 7) {
    return {
      gradeBand: '6-7',
      title: 'Shift 1: Moisture Ratios & Mass Recovery',
      focusArea: 'Percentages, measurements, and mass balance across drying, husking, and polishing.',
      batchMassKg: 100,
      targetMoistureMin: 12.5,
      targetMoistureMax: 15.2,
      maxBrokenPct: 16,
      maxKwhPer100Kg: 12,
      concepts: ['Percentages & Recovery Ratio', 'Metric Mass Balance', 'Moisture Reduction'],
    };
  }
  if (grade === 8) {
    return {
      gradeBand: '8',
      title: 'Shift 2: Thermal Evaporation & Milling Efficiency',
      focusArea: 'Evaporation rate vs dryer temperature/time, preventing thermal stress & broken kernels.',
      batchMassKg: 120,
      targetMoistureMin: 12.2,
      targetMoistureMax: 14.6,
      maxBrokenPct: 13,
      maxKwhPer100Kg: 10,
      concepts: ['Evaporation & Heat Transfer', 'Friction & Grain Breakage', 'Energy Efficiency'],
    };
  }
  return {
    gradeBand: '9-12',
    title: 'Shift 3: Mechanical Roller Optimization & Power Economics',
    focusArea: 'Optimize power draw (kWh), roller shear gap, and Grade-A head-rice profit margin.',
    batchMassKg: 150,
    targetMoistureMin: 12.0,
    targetMoistureMax: 14.2,
    maxBrokenPct: 11,
    maxKwhPer100Kg: 9,
    concepts: ['Power & Work (kW·h)', 'Mechanical Shear & Roller Ratio', 'Industrial Yield Optimization'],
  };
}

export function evaluateRiceMillStep(
  controls: RiceMillControls,
  inMoisturePct: number,
  scenario: GradeScenarioConfig
): { telemetry: RiceMillTelemetry; faults: ProcessFault[] } {
  const faults: ProcessFault[] = [];

  // 1. Drying station: evaporation scales with temperature above ambient and residence duration
  const tempFactor = Math.max(0, (controls.dryerTempC - 32) * 0.145);
  const timeFactor = controls.dryerDurationMin / 26;
  const moistureRemoved = tempFactor * timeFactor;
  const outMoisturePct = Math.max(9.0, Math.round((inMoisturePct - moistureRemoved) * 10) / 10);

  if (outMoisturePct > scenario.targetMoistureMax) {
    faults.push({
      code: 'HIGH_MOISTURE_CLOG',
      station: 'drying',
      severity: 'critical',
      message: `Grain too wet (${outMoisturePct}% > ${scenario.targetMoistureMax}%): damp paddy clogs husker!`,
      remedy: 'Increase Dryer Temperature (54–66 °C) or Drying Duration (28–40 min).',
    });
  } else if (controls.dryerTempC > 74) {
    faults.push({
      code: 'THERMAL_CRACKING',
      station: 'drying',
      severity: 'warning',
      message: `Dryer overheated (${controls.dryerTempC} °C): rapid moisture loss causes thermal stress cracks.`,
      remedy: 'Lower Dryer Temperature below 70 °C to prevent brittle kernels.',
    });
  }

  // 2. Husking station: roller gap & RPM determine whole-kernel survival vs unhulled paddy
  let brokenRicePct = 5.5;
  let unhulledLossPct = 1.5;

  if (outMoisturePct > scenario.targetMoistureMax) {
    brokenRicePct += (outMoisturePct - scenario.targetMoistureMax) * 2.8;
  }
  if (controls.dryerTempC > 74) {
    brokenRicePct += (controls.dryerTempC - 74) * 0.7;
  }

  if (controls.huskerRollerGapMm < 1.88) {
    const squeeze = 1.88 - controls.huskerRollerGapMm;
    brokenRicePct += squeeze * 38;
  } else if (controls.huskerRollerGapMm > 2.42) {
    const slip = controls.huskerRollerGapMm - 2.42;
    unhulledLossPct += slip * 22;
  }

  if (controls.huskerSpeedRpm > 980) {
    brokenRicePct += (controls.huskerSpeedRpm - 980) * 0.032;
  } else if (controls.huskerSpeedRpm < 700) {
    unhulledLossPct += (700 - controls.huskerSpeedRpm) * 0.04;
  }

  // 3. Polishing station: pressure removes bran; excessive pressure shatters kernels & spikes power
  let polisherBranPct = 7.0 + (controls.polisherPressureBar - 2.2) * 1.4;
  polisherBranPct = Math.max(4.5, Math.min(12.5, polisherBranPct));

  if (controls.polisherPressureBar > 3.5) {
    brokenRicePct += (controls.polisherPressureBar - 3.5) * 6.5;
    faults.push({
      code: 'OVER_POLISHING_LOSS',
      station: 'polishing',
      severity: 'warning',
      message: `Polisher pressure too high (${controls.polisherPressureBar.toFixed(1)} bar): over-milling breaks head rice.`,
      remedy: 'Reduce Polisher Pressure to 2.2–3.1 bar.',
    });
  } else if (controls.polisherPressureBar < 1.85) {
    faults.push({
      code: 'UNDER_POLISHED_GRADE',
      station: 'polishing',
      severity: 'warning',
      message: `Polisher pressure too low (${controls.polisherPressureBar.toFixed(1)} bar): bran remains on grain.`,
      remedy: 'Raise Polisher Pressure to 2.2–3.1 bar for Grade A rice.',
    });
  }

  brokenRicePct = Math.min(48, Math.round(brokenRicePct * 10) / 10);
  unhulledLossPct = Math.min(30, Math.round(unhulledLossPct * 10) / 10);

  if (brokenRicePct > scenario.maxBrokenPct) {
    faults.push({
      code: 'EXCESSIVE_BROKEN_RICE',
      station: 'husking',
      severity: 'critical',
      message: `Excessive broken rice (${brokenRicePct}% > ${scenario.maxBrokenPct}% limit)!`,
      remedy: 'Widen Husker Roller Gap to 1.95–2.25 mm and keep RPM between 750–940.',
    });
  }
  if (unhulledLossPct > 7.5) {
    faults.push({
      code: 'UNHULLED_PADDY_LOSS',
      station: 'husking',
      severity: 'warning',
      message: `High unhulled paddy (${unhulledLossPct}%): rollers are too far apart or too slow.`,
      remedy: 'Narrow Husker Roller Gap to 1.95–2.25 mm or raise RPM above 750.',
    });
  }

  // Mass conservation: 100% paddy = ~20% husk + bran + unhulled + headRice + brokenRice
  const huskPct = 20;
  const edibleTotalPct = Math.max(25, 100 - huskPct - polisherBranPct - unhulledLossPct);
  const headRiceRecoveryPct = Math.max(
    18,
    Math.round((edibleTotalPct * (1 - brokenRicePct / 100)) * 10) / 10
  );

  // Power draw (kW) & throughput (kg/min)
  const dryerKw = 2.4 + Math.max(0, controls.dryerTempC - 40) * 0.095;
  const huskerKw = 1.8 + (controls.huskerSpeedRpm / 1000) * 1.9;
  const polisherKw = 1.2 + controls.polisherPressureBar * 0.95;
  const powerDrawKw = controls.conveyorRunning
    ? Math.round((dryerKw + huskerKw + polisherKw) * 10) / 10
    : 0.4;

  const clogFactor = outMoisturePct > scenario.targetMoistureMax ? 0.52 : 1.0;
  const durationFactor = Math.max(0.65, Math.min(1.25, 30 / Math.max(12, controls.dryerDurationMin)));
  const throughputKgPerMin = controls.conveyorRunning
    ? Math.round(28 * clogFactor * durationFactor * 10) / 10
    : 0;

  const qualityGrade: RiceMillTelemetry['qualityGrade'] =
    controls.polisherPressureBar < 1.85
      ? 'Under-milled'
      : brokenRicePct <= scenario.maxBrokenPct && outMoisturePct <= scenario.targetMoistureMax
      ? 'Grade A'
      : 'Grade B';

  const pricePerKgInr =
    qualityGrade === 'Grade A' ? 54 : qualityGrade === 'Grade B' ? 44 : 38;

  return {
    telemetry: {
      inMoisturePct,
      outMoisturePct,
      brokenRicePct,
      unhulledLossPct,
      headRiceRecoveryPct,
      powerDrawKw,
      throughputKgPerMin,
      qualityGrade,
      pricePerKgInr,
    },
    faults,
  };
}

export class RiceMillSimulation implements InteractiveEnvironment<RiceMillProcessState> {
  public readonly id = 'rice_mill_process';
  private context: EnvironmentContext | null = null;
  private state: RiceMillProcessState;
  private injectedBatch2Drift = false;

  constructor() {
    const scenario = buildRiceMillScenarioForGrade(8);
    this.state = this.createInitialState(scenario);
  }

  private createInitialState(scenario: GradeScenarioConfig): RiceMillProcessState {
    // Intentionally starts with Dryer temp too low (42°C) so student sees 19% -> ~17.6% warning & acts!
    const controls: RiceMillControls = {
      conveyorRunning: true,
      dryerTempC: 42,
      dryerDurationMin: 20,
      huskerRollerGapMm: 2.1,
      huskerSpeedRpm: 860,
      polisherPressureBar: 2.5,
    };

    const batches: PaddyBatch[] = [
      {
        id: 1,
        label: 'Batch #1 (Morning Harvest)',
        massKg: scenario.batchMassKg,
        initialMoisturePct: 19.0,
        currentMoisturePct: 19.0,
        stage: 'drying',
        progress: 0.08,
        headRiceKg: 0,
        brokenRiceKg: 0,
        huskKg: 0,
        branKg: 0,
      },
      {
        id: 2,
        label: 'Batch #2 (Damp Field Lot)',
        massKg: scenario.batchMassKg,
        initialMoisturePct: 21.0,
        currentMoisturePct: 21.0,
        stage: 'intake',
        progress: -0.28,
        headRiceKg: 0,
        brokenRiceKg: 0,
        huskKg: 0,
        branKg: 0,
      },
      {
        id: 3,
        label: 'Batch #3 (Cooperative Lot)',
        massKg: scenario.batchMassKg,
        initialMoisturePct: 18.5,
        currentMoisturePct: 18.5,
        stage: 'intake',
        progress: -0.62,
        headRiceKg: 0,
        brokenRiceKg: 0,
        huskKg: 0,
        branKg: 0,
      },
    ];

    const { telemetry, faults } = evaluateRiceMillStep(controls, 19.0, scenario);

    return {
      status: 'running',
      elapsedSec: 0,
      scenario,
      controls,
      telemetry,
      faults,
      batches,
      totals: {
        paddyProcessedKg: 0,
        headRiceKg: 0,
        brokenRiceKg: 0,
        huskKg: 0,
        branKg: 0,
        energyUsedKwh: 0,
        estimatedRevenueInr: 0,
        operatingCostInr: 0,
        netProfitInr: 0,
      },
      eventLog: [
        `Batch #1 (${scenario.batchMassKg} kg, 19% moisture) entered Dryer. Temperature is below target!`,
      ],
    };
  }

  public initialize(context: EnvironmentContext): void {
    this.context = context;
    this.injectedBatch2Drift = false;
    const scenario = buildRiceMillScenarioForGrade(context.grade);
    this.state = this.createInitialState(scenario);
  }

  public pause(): void {
    if (this.state.status === 'running') {
      this.state = { ...this.state, status: 'paused' };
    }
  }

  public resume(): void {
    if (this.state.status === 'paused') {
      this.state = { ...this.state, status: 'running' };
    }
  }

  public dispose(): void {
    this.context = null;
  }

  public updateControls(patch: Partial<RiceMillControls>): RiceMillProcessState {
    const nextControls: RiceMillControls = {
      ...this.state.controls,
      ...patch,
    };
    const activeBatch =
      this.state.batches.find((b) => b.stage !== 'completed' && b.progress >= 0) ||
      this.state.batches[0];
    const inMoisture = activeBatch ? activeBatch.initialMoisturePct : 19.0;
    const { telemetry, faults } = evaluateRiceMillStep(
      nextControls,
      inMoisture,
      this.state.scenario
    );
    this.state = {
      ...this.state,
      controls: nextControls,
      telemetry,
      faults,
    };
    return this.state;
  }

  public step(dtSeconds: number): RiceMillProcessState {
    if (this.state.status !== 'running' || dtSeconds <= 0) {
      return this.state;
    }

    const dt = Math.min(dtSeconds, 0.5);
    const controls = this.state.controls;
    const scenario = this.state.scenario;
    const activeBatch =
      this.state.batches.find((b) => b.stage !== 'completed' && b.progress >= 0) ||
      this.state.batches[0];
    const activeMoisture = activeBatch ? activeBatch.initialMoisturePct : 19.0;

    let currentControls = controls;
    const eventLog = [...this.state.eventLog];

    // Live factory operational event: Batch #2 triggers roller gap drift when it hits husking
    const batch2 = this.state.batches.find((b) => b.id === 2);
    if (batch2 && !this.injectedBatch2Drift && batch2.progress >= 0.34) {
      this.injectedBatch2Drift = true;
      currentControls = {
        ...currentControls,
        huskerRollerGapMm: 1.62,
      };
      eventLog.unshift(
        '⚠️ Alert: Damp Batch #2 caused Husker roller gap to drift to 1.62 mm — broken rice spiking!'
      );
    }

    const { telemetry, faults } = evaluateRiceMillStep(currentControls, activeMoisture, scenario);

    const kwhStep = (telemetry.powerDrawKw * dt) / 3600;
    // Conveyor progresses at ~0.045 / sec when unblocked (~22 sec per batch; slowed if clogged)
    const speedPerSec = currentControls.conveyorRunning
      ? telemetry.outMoisturePct > scenario.targetMoistureMax
        ? 0.022
        : 0.052
      : 0;

    let newlyCompletedBatch: PaddyBatch | null = null;
    const nextBatches: PaddyBatch[] = this.state.batches.map((b) => {
      if (b.stage === 'completed') return b;

      const nextProg = Math.min(1, b.progress + speedPerSec * dt);
      let nextStage: PaddyBatch['stage'] = 'intake';
      if (nextProg >= 1) nextStage = 'completed';
      else if (nextProg >= 0.66) nextStage = 'polishing';
      else if (nextProg >= 0.33) nextStage = 'husking';
      else if (nextProg >= 0) nextStage = 'drying';

      const batchEval = evaluateRiceMillStep(currentControls, b.initialMoisturePct, scenario);

      if (nextStage === 'completed') {
        const headRiceKg = Math.round((b.massKg * batchEval.telemetry.headRiceRecoveryPct) / 100);
        const ediblePct = Math.max(
          25,
          100 - 20 - 7 - batchEval.telemetry.unhulledLossPct
        );
        const brokenRiceKg = Math.max(
          0,
          Math.round((b.massKg * ediblePct) / 100) - headRiceKg
        );
        const huskKg = Math.round(b.massKg * 0.2);
        const branKg = Math.round(b.massKg * 0.07);

        const completed: PaddyBatch = {
          ...b,
          progress: 1,
          stage: 'completed',
          currentMoisturePct: batchEval.telemetry.outMoisturePct,
          headRiceKg,
          brokenRiceKg,
          huskKg,
          branKg,
        };
        newlyCompletedBatch = completed;
        eventLog.unshift(
          `✅ ${b.label} finished (${batchEval.telemetry.qualityGrade}): ${headRiceKg} kg head rice, ${brokenRiceKg} kg broken.`
        );
        return completed;
      }

      return {
        ...b,
        progress: nextProg,
        stage: nextStage,
        currentMoisturePct:
          nextProg >= 0.33 ? batchEval.telemetry.outMoisturePct : b.initialMoisturePct,
      };
    });

    const totals = { ...this.state.totals };
    totals.energyUsedKwh = Math.round((totals.energyUsedKwh + kwhStep * 120) * 100) / 100; // Scaled shift kWh

    if (newlyCompletedBatch) {
      const done = newlyCompletedBatch as PaddyBatch;
      totals.paddyProcessedKg += done.massKg;
      totals.headRiceKg += done.headRiceKg;
      totals.brokenRiceKg += done.brokenRiceKg;
      totals.huskKg += done.huskKg;
      totals.branKg += done.branKg;
      const batchRev =
        done.headRiceKg * telemetry.pricePerKgInr + done.brokenRiceKg * 24 + done.branKg * 12;
      const energyCost = Math.round(totals.energyUsedKwh * 7);
      totals.estimatedRevenueInr += batchRev;
      totals.operatingCostInr = Math.round(totals.paddyProcessedKg * 22 + energyCost + 250);
      totals.netProfitInr = totals.estimatedRevenueInr - totals.operatingCostInr;
    }

    const allCompleted = nextBatches.every((b) => b.stage === 'completed');

    this.state = {
      ...this.state,
      status: allCompleted ? 'completed' : this.state.status,
      elapsedSec: this.state.elapsedSec + dt,
      controls: currentControls,
      telemetry,
      faults,
      batches: nextBatches,
      totals,
      eventLog: eventLog.slice(0, 8),
    };

    return this.state;
  }

  public getState(): RiceMillProcessState {
    return this.state;
  }

  public getOutcome(): EnvironmentOutcome {
    const completed = this.state.status === 'completed' || this.state.totals.paddyProcessedKg > 0;
    const totalEdible = this.state.totals.headRiceKg + this.state.totals.brokenRiceKg;
    const wholeRatio = totalEdible > 0 ? this.state.totals.headRiceKg / totalEdible : 0;
    const score = completed ? Math.min(100, Math.max(40, Math.round(wholeRatio * 105))) : 0;

    return {
      environmentId: this.id,
      completed,
      score,
      summary: `Milled ${this.state.totals.paddyProcessedKg} kg paddy into ${this.state.totals.headRiceKg} kg Grade head rice and ${this.state.totals.brokenRiceKg} kg broken rice.`,
      conceptsPracticed: [...this.state.scenario.concepts],
      worldEffects: {
        riceProducedKg: this.state.totals.headRiceKg,
        brokenRiceKg: this.state.totals.brokenRiceKg,
        revenueInr: Math.max(0, this.state.totals.estimatedRevenueInr),
        energyUsedKwh: this.state.totals.energyUsedKwh,
      },
    };
  }

  public getActiveBoardLabel(): string {
    return this.context?.framework === 'ktbs' ? 'KTBS' : 'NCERT';
  }
}
