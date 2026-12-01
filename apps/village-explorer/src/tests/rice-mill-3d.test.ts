import { beforeEach, describe, expect, it } from 'vitest';
import villageMapData from '../game/data/village.json';
import { VILLAGE_BUILDINGS } from '../game/data/villageEntities';
import { movePlayer3DWithCollision } from '../features/rice-mill-3d/core/PlayerController';
import { InteractionRaycaster } from '../features/rice-mill-3d/core/InteractionRaycaster';
import { detectWebGL2Support } from '../features/rice-mill-3d/core/RiceMillRenderer';
import {
  EXIT_DOOR_POS,
  FACTORY_COLLIDERS,
  LAKSHMI_NPC_POS,
} from '../features/rice-mill-3d/world/FactoryLayout';
import { RICE_MILL_STATIONS } from '../features/rice-mill-3d/learning/FactoryInteractions';
import { calculateRiceMillProduction } from '../features/rice-mill-3d/learning/ProductionCalculations';
import {
  createDefaultRiceMill3DState,
  getNextMissionObjective,
} from '../features/rice-mill-3d/learning/RiceMillMission';
import {
  hydrateCompatibleRiceMill3dProgress,
  progressStore,
} from '../storage/progressStore';

describe('Isolated Real-Time 3D Rice Mill Experience (Three.js Feature)', () => {
  beforeEach(async () => {
    await progressStore.saveRiceMill3dProgress(createDefaultRiceMill3DState());
  });

  it('preserves existing 64x52 Village Explorer baseline with zero Rice Mill injection into village.json or VILLAGE_BUILDINGS', () => {
    expect(villageMapData.width).toBe(64);
    expect(villageMapData.height).toBe(52);
    expect(VILLAGE_BUILDINGS.some((b) => b.id.includes('rice_mill'))).toBe(false);
  });

  it('computes deterministic paddy-to-rice production math (500 kg @ 65% = 325 kg) & illustrative economics', () => {
    const report = calculateRiceMillProduction();
    expect(report.incomingPaddyKg).toBe(500);
    expect(report.incomingPaddyGrams).toBe(500000);
    expect(report.estimatedRiceOutputKg).toBe(325);
    expect(report.impuritiesRemovedKg).toBe(20);
    expect(report.cleanPaddyKg).toBe(480);
    expect(report.packetsProduced).toBe(13); // 325 / 25
    expect(report.remainderLooseKg).toBe(0);
    expect(report.dispatchedPackets).toBe(10);
    expect(report.remainingStockPackets).toBe(3);
    expect(report.estimatedTotalCostInr).toBeGreaterThan(0);
    expect(report.isEducationalModelNotice.toLowerCase()).toContain('illustrative');

    // Editable recovery parameter updates proportionally
    const alt = calculateRiceMillProduction({ incomingPaddyKg: 800, riceRecoveryRatePct: 60, packetSizeKg: 10 });
    expect(alt.estimatedRiceOutputKg).toBe(480);
    expect(alt.packetsProduced).toBe(48);
  });

  it('defines all 6 production areas with trilingual instructions, NCERT notes & valid station positions', () => {
    expect(RICE_MILL_STATIONS.length).toBe(6);
    const ids = RICE_MILL_STATIONS.map((s) => s.id);
    expect(ids).toEqual([
      'area_receiving',
      'area_cleaning',
      'area_dehusking',
      'area_milling',
      'area_packaging',
      'area_warehouse',
    ]);

    RICE_MILL_STATIONS.forEach((st) => {
      expect(st.title.en && st.title.hi && st.title.kn).toBeTruthy();
      expect(st.lakshmiBrief.en && st.lakshmiBrief.hi && st.lakshmiBrief.kn).toBeTruthy();
      expect(st.ncertMappingNote.length).toBeGreaterThan(10);
      expect(st.xpReward).toBeGreaterThan(0);
    });

    // Progression helper steps cleanly through Areas 1..6
    expect(getNextMissionObjective([]).id).toBe('area_receiving');
    expect(getNextMissionObjective(['area_receiving', 'area_cleaning']).id).toBe('area_dehusking');
  });

  it('enforces 3D wall and machinery AABB collision while allowing smooth floor movement', () => {
    const start = createDefaultRiceMill3DState().playerPosition;
    const moved = movePlayer3DWithCollision(start, 0.5, -0.5, FACTORY_COLLIDERS);
    expect(moved.x).toBeCloseTo(start.x + 0.5, 4);

    // Wall boundary clamp at minX = -16.2
    const blockedWall = movePlayer3DWithCollision({ x: -15.6, z: 0 }, -1.0, 0.2, FACTORY_COLLIDERS);
    expect(blockedWall.x).toBeGreaterThanOrEqual(-15.66);

    // Machine footprint block (Area 3 Dehusker at x=-1.9, z=-5.8)
    const blockedMachine = movePlayer3DWithCollision({ x: -1.9, z: -4.0 }, 0, -1.2, FACTORY_COLLIDERS);
    expect(blockedMachine.z).toBeCloseTo(-4.0, 4);
  });

  it('detects spatial proximity targets across production machines, Supervisor Lakshmi, and Exit Gate', () => {
    const ray = new InteractionRaycaster();

    const nearExit = ray.findClosestTarget(EXIT_DOOR_POS);
    expect(nearExit?.kind).toBe('exit');

    const nearLakshmi = ray.findClosestTarget(LAKSHMI_NPC_POS);
    expect(nearLakshmi?.kind).toBe('npc');

    const nearCleaner = ray.findClosestTarget(RICE_MILL_STATIONS[1].position);
    expect(nearCleaner?.kind).toBe('station');
    if (nearCleaner?.kind === 'station') {
      expect(nearCleaner.station.id).toBe('area_cleaning');
    }
  });

  it('persists isolated Rice Mill 3D mission & player resume state cleanly without disturbing village data', async () => {
    await progressStore.saveRiceMill3dProgress({
      ...createDefaultRiceMill3DState(),
      visitedCount: 2,
      completedStationIds: ['area_receiving', 'area_cleaning'],
      playerPosition: { x: -2.5, z: -3.2 },
    });

    const loaded = await progressStore.getRiceMill3dProgress();
    expect(loaded.visitedCount).toBe(2);
    expect(loaded.completedStationIds).toEqual(['area_receiving', 'area_cleaning']);
    expect(loaded.playerPosition).toEqual({ x: -2.5, z: -3.2 });

    const partial = hydrateCompatibleRiceMill3dProgress({ visitedCount: 1 });
    expect(partial.inputs.incomingPaddyKg).toBe(500);
    expect(partial.completedStationIds).toEqual([]);
  });

  it('safely handles headless / unsupported WebGL2 detection without throwing exceptions', () => {
    const check = detectWebGL2Support();
    expect(typeof check.supported).toBe('boolean');
  });
});
