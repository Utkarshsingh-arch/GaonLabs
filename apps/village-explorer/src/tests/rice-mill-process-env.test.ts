import { describe, expect, it, beforeEach } from 'vitest';
import {
  buildRiceMillScenarioForGrade,
  RiceMillSimulation,
} from '../environments/rice-mill/RiceMillSimulation';
import { createInitialWorldState, worldStateEngine } from '../learning/worldStateEngine';

describe('RiceMillSimulation InteractiveEnvironment & Village Economy', () => {
  beforeEach(async () => {
    await worldStateEngine.saveState(createInitialWorldState());
  });

  it('scales scenario complexity across grades 6-7, 8, and 9-12', () => {
    const g6 = buildRiceMillScenarioForGrade(6);
    const g8 = buildRiceMillScenarioForGrade(8);
    const g10 = buildRiceMillScenarioForGrade(10);

    expect(g6.gradeBand).toBe('6-7');
    expect(g6.batchMassKg).toBe(100);
    expect(g8.gradeBand).toBe('8');
    expect(g8.batchMassKg).toBe(120);
    expect(g10.gradeBand).toBe('9-12');
    expect(g10.batchMassKg).toBe(150);
    expect(g10.maxBrokenPct).toBeLessThan(g6.maxBrokenPct);
  });

  it('starts live with a drying clog, clears on calibration, injects Batch #2 roller drift, and completes shift', () => {
    const sim = new RiceMillSimulation();
    sim.initialize({
      framework: 'ncert',
      grade: 8,
      language: 'en',
      worldState: createInitialWorldState(),
    });

    const initial = sim.getState();
    expect(initial.status).toBe('running');
    expect(initial.faults.some((f) => f.code === 'HIGH_MOISTURE_CLOG')).toBe(true);

    // Pause / resume lifecycle check
    sim.pause();
    expect(sim.getState().status).toBe('paused');
    sim.step(0.5);
    expect(sim.getState().elapsedSec).toBe(0);
    sim.resume();
    expect(sim.getState().status).toBe('running');

    // Calibrate dryer to resolve high-moisture clog
    sim.updateControls({ dryerTempC: 62, dryerDurationMin: 30, polisherPressureBar: 2.5 });
    expect(sim.getState().faults.some((f) => f.code === 'HIGH_MOISTURE_CLOG')).toBe(false);

    // Step simulation until Batch #2 reaches husking and triggers roller drift
    let sawDriftFault = false;
    for (let i = 0; i < 60; i++) {
      const next = sim.step(0.5);
      if (next.faults.some((f) => f.code === 'EXCESSIVE_BROKEN_RICE')) {
        sawDriftFault = true;
        // Operator widens roller gap back to optimal range
        sim.updateControls({ huskerRollerGapMm: 2.15 });
        break;
      }
    }
    expect(sawDriftFault).toBe(true);
    expect(sim.getState().faults.some((f) => f.code === 'EXCESSIVE_BROKEN_RICE')).toBe(false);

    // Finish remaining conveyor shift
    for (let i = 0; i < 120; i++) {
      if (sim.getState().status === 'completed') break;
      sim.step(0.5);
    }

    const done = sim.getState();
    expect(done.status).toBe('completed');
    expect(done.totals.paddyProcessedKg).toBe(360); // 3 x 120 kg for Grade 8
    expect(done.totals.headRiceKg).toBeGreaterThan(200);

    const outcome = sim.getOutcome();
    expect(outcome.completed).toBe(true);
    expect(outcome.score).toBeGreaterThanOrEqual(70);
    expect(outcome.worldEffects.riceProducedKg).toBe(done.totals.headRiceKg);

    sim.dispose();
  });

  it('connects milled rice delivery into Village Market sales and Cooperative Bank revenue', async () => {
    const afterDelivery = await worldStateEngine.applyRiceMillDelivery({
      riceProducedKg: 180,
      brokenRiceKg: 20,
    });
    expect(afterDelivery.riceInventoryKg).toBe(190); // 180 + round(20 * 0.5)
    expect(afterDelivery.flags['rice_mill.delivered']).toBe(true);

    const sale = await worldStateEngine.sellVillageRiceInventory(100, 50);
    expect(sale.soldKg).toBe(100);
    expect(sale.revenueInr).toBe(5000);
    expect(sale.state.riceInventoryKg).toBe(90);
    expect(sale.state.coins).toBe(5100); // 100 starting coins + 5000 revenue
    expect(sale.state.millRevenueInr).toBe(5000);

    const persisted = await worldStateEngine.getState();
    expect(persisted.riceInventoryKg).toBe(90);
    expect(persisted.coins).toBe(5100);
    expect(persisted.millRevenueInr).toBe(5000);
  });
});
