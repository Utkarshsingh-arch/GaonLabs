import { beforeEach, describe, expect, it, vi } from 'vitest';
import villageMapData from '../game/data/village.json';
import {
  gridToScreen,
  inputToIsoGridDelta,
  screenToGrid,
} from '../game/interiors/core/IsometricCoordinates';
import {
  isGridPointBlocked,
  moveWithIsoCollision,
} from '../game/interiors/core/InteriorCollision';
import { computeIsoDepth } from '../game/interiors/core/InteriorDepthSorter';
import {
  EXTERIOR_FACILITY_BUILDINGS,
  getAllInteriorDefinitions,
  getInteriorDefinition,
} from '../game/interiors/core/InteriorRegistry';
import { ensureInteriorsRegistered } from '../game/interiors/maps';
import { interiorTransition } from '../game/interiors/core/InteriorTransition';
import { InteriorFacilityId } from '../game/interiors/core/InteriorDefinition';
import {
  gradeStationQuestion,
  runInteriorStationSimulation,
} from '../game/interiors/learning/InteriorSimulationEngine';
import {
  createDefaultInteriorProgress,
  hydrateCompatibleInteriorProgress,
  progressStore,
} from '../storage/progressStore';

describe('GaonLabs 2.5D Isometric Enterable Worlds System', () => {
  beforeEach(async () => {
    ensureInteriorsRegistered();
    interiorTransition.resetForTests();
    await progressStore.saveInteriorProgress(createDefaultInteriorProgress());
  });

  it('performs accurate bijective diamond isometric grid <-> screen transformations and directional mapping', () => {
    const originX = 640;
    const originY = 160;
    const tw = 64;
    const th = 32;

    const pt = gridToScreen(4.5, 2.25, originX, originY, tw, th);
    const roundTrip = screenToGrid(pt.x, pt.y, originX, originY, tw, th);

    expect(roundTrip.x).toBeCloseTo(4.5, 5);
    expect(roundTrip.y).toBeCloseTo(2.25, 5);

    // Moving right/up/down produces non-zero normalized isometric grid vectors
    const up = inputToIsoGridDelta(0, -1);
    const right = inputToIsoGridDelta(1, 0);
    expect(Math.hypot(up.x, up.y)).toBeCloseTo(1, 5);
    expect(up.x).toBeLessThan(0);
    expect(up.y).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
    expect(right.y).toBeLessThan(0);
  });

  it('computes dynamic isometric depth order so avatar renders behind and in front of machines', () => {
    const machineDepth = computeIsoDepth(6.0, 4.0, 10);
    const behindDepth = computeIsoDepth(5.0, 3.5, 20);
    const frontDepth = computeIsoDepth(6.8, 4.6, 20);

    expect(behindDepth).toBeLessThan(machineDepth);
    expect(frontDepth).toBeGreaterThan(machineDepth);
  });

  it('enforces isometric perimeter and machinery collision with smooth axis sliding', () => {
    const riceMill = getInteriorDefinition('rice_mill')!;

    // Outside wall perimeter must block
    expect(isGridPointBlocked(0.1, 5.0, 0.28, riceMill.mapWidth, riceMill.mapHeight, riceMill.colliders)).toBe(
      true
    );

    // Inside cleaner machinery collider box must block
    expect(
      isGridPointBlocked(6.2, 2.9, 0.28, riceMill.mapWidth, riceMill.mapHeight, riceMill.colliders)
    ).toBe(true);

    // Spawn & Exit must remain unobstructed
    expect(
      isGridPointBlocked(
        riceMill.playerSpawn.x,
        riceMill.playerSpawn.y,
        0.28,
        riceMill.mapWidth,
        riceMill.mapHeight,
        riceMill.colliders
      )
    ).toBe(false);

    // Sliding diagonally into top wall slides horizontally cleanly
    const slid = moveWithIsoCollision({ x: 5.0, y: 0.74 }, 0.3, -0.3, riceMill);
    expect(slid.x).toBeGreaterThan(5.0);
    expect(slid.y).toBeGreaterThanOrEqual(0.73);
  });

  it('registers all 7 required isometric facilities with unique layouts, valid NPCs, >=4 stations, and clear exterior village plots', () => {
    const requiredIds: InteriorFacilityId[] = [
      'rice_mill',
      'water_treatment',
      'power_station',
      'agri_research',
      'dairy_plant',
      'textile_factory',
      'construction_site',
    ];

    const allDefs = getAllInteriorDefinitions();
    expect(allDefs.length).toBe(7);

    const themes = new Set(allDefs.map((d) => d.theme));
    expect(themes.size).toBe(7);

    const obs = villageMapData.layers.find((l) => l.name === 'Obstacles')!.data!;

    requiredIds.forEach((fid) => {
      const def = getInteriorDefinition(fid);
      expect(def, `Missing facility interior: ${fid}`).toBeDefined();
      expect(def!.stations.length).toBeGreaterThanOrEqual(4);
      expect(def!.objects.length).toBeGreaterThanOrEqual(5);
      expect(def!.npcs.length).toBeGreaterThanOrEqual(1);
      expect(def!.objectives.length).toBeGreaterThanOrEqual(4);

      const ext = EXTERIOR_FACILITY_BUILDINGS.find((b) => b.id === fid);
      expect(ext, `Missing exterior building for ${fid}`).toBeDefined();
      const tx = Math.floor(ext!.tileX);
      const ty = Math.floor(ext!.tileY);
      expect(obs[ty * 64 + tx]).toBe(0);
    });
  });

  it('runs deterministic simulations and grades prediction + STEM questions across all 7 facilities', () => {
    const allDefs = getAllInteriorDefinitions();
    for (const def of allDefs) {
      for (const station of def.stations) {
        const defaultInputs: Record<string, number> = {};
        station.simulation.params.forEach((p) => {
          defaultInputs[p.key] = p.defaultValue;
        });

        const simOut = runInteriorStationSimulation(station.simulation, defaultInputs);
        expect(simOut.headline.en.length).toBeGreaterThan(8);
        expect(simOut.metrics.length).toBe(3);

        // Correct answer grading
        const q = station.question;
        const ans =
          q.format === 'numeric'
            ? q.numericAnswer!
            : q.format === 'fill_blank'
              ? q.blankAnswers![0]
              : q.format === 'open'
                ? q.keywords![0] + ' detailed scientific explanation'
                : q.correctIndex!;
        expect(gradeStationQuestion(station, ans, 'en').correct).toBe(true);

        // Wrong answer returns helpful hint without throwing
        expect(gradeStationQuestion(station, -999, 'hi').correct).toBe(false);
      }
    }

    // Specific construction bridge disclaimer validation
    const constDef = getInteriorDefinition('construction_site')!;
    const bridgeStation = constDef.stations.find((s) => s.id === 'cs_bridge')!;
    expect(bridgeStation.simulation.scientificDisclaimer?.en.toLowerCase()).toContain('not');
  });

  it('transitions from VillageScene to InteriorScene and restores exact exterior coordinates & zoom on exit', async () => {
    const camState = {
      scrollX: 412,
      scrollY: 198,
      zoom: 1.22,
      stopFollow: vi.fn(),
      startFollow: vi.fn(),
      setZoom: vi.fn(function (this: any, z: number) {
        this.zoom = z;
      }),
      fadeOut: vi.fn(),
      fadeIn: vi.fn(),
      resetFX: vi.fn(),
    };
    const mockAvatar = {
      x: 1424,
      y: 252,
      setPosition: vi.fn(function (this: any, x: number, y: number) {
        this.x = x;
        this.y = y;
      }),
      setVelocity: vi.fn(),
      getDirection: () => 'ne',
    };
    const mockSceneManager = {
      sleep: vi.fn(),
      launch: vi.fn(),
      stop: vi.fn(),
      wake: vi.fn(),
      get: vi.fn(() => mockVillageScene),
    };
    const mockVillageScene: any = {
      getAvatar: () => mockAvatar,
      setInteriorTransitionPaused: vi.fn(),
      cameras: { main: camState },
      scene: mockSceneManager,
      tweens: null, // Immediate transition fallback
    };

    const entered = await interiorTransition.enterFacility(mockVillageScene, 'rice_mill');
    expect(entered).toBe(true);
    expect(interiorTransition.getCurrentFacilityId()).toBe('rice_mill');
    expect(mockSceneManager.sleep).toHaveBeenCalledWith('VillageScene');
    expect(mockSceneManager.launch).toHaveBeenCalledWith(
      'InteriorScene',
      expect.objectContaining({ facilityId: 'rice_mill' })
    );

    // Move avatar elsewhere before exit to prove exact exterior restore works
    mockAvatar.x = 50;
    mockAvatar.y = 50;
    camState.zoom = 0.9;

    const exited = await interiorTransition.exitToVillage({
      scene: mockSceneManager,
      cameras: { main: null },
    } as any);
    expect(exited).toBe(true);
    expect(interiorTransition.isInsideInterior()).toBe(false);
    expect(mockSceneManager.stop).toHaveBeenCalledWith('InteriorScene');
    expect(mockSceneManager.wake).toHaveBeenCalledWith('VillageScene');
    expect(mockAvatar.x).toBe(1424);
    expect(mockAvatar.y).toBe(252);
    expect(camState.zoom).toBe(1.22);
    expect(camState.scrollX).toBe(412);
    expect(camState.scrollY).toBe(198);
  });

  it('persists station completion, deduplicates XP, and resumes interrupted interior sessions safely', async () => {
    const startXp = (await progressStore.getProfile())?.xp ?? 0;

    await progressStore.recordInteriorVisit('rice_mill', {
      x: 1424,
      y: 252,
      direction: 's',
      scrollX: 400,
      scrollY: 180,
      zoom: 1.22,
    });
    await progressStore.saveInteriorPosition('rice_mill', { x: 6.4, y: 4.1 });

    // Complete 1 station -> awards station XP once
    const firstRes = await progressStore.recordInteriorStationComplete({
      facilityId: 'rice_mill',
      stationId: 'rm_weighing',
      totalStationsInFacility: 4,
      xpReward: 40,
      resultSummary: '1000 kg verified',
    });
    expect(firstRes.xpAwarded).toBe(40);
    expect(firstRes.missionCompletedNow).toBe(false);

    // Re-completing same station must award 0 duplicate XP
    const dupRes = await progressStore.recordInteriorStationComplete({
      facilityId: 'rice_mill',
      stationId: 'rm_weighing',
      totalStationsInFacility: 4,
      xpReward: 40,
      resultSummary: '1000 kg rechecked',
    });
    expect(dupRes.xpAwarded).toBe(0);

    // Completing remaining stations unlocks mission completion bonus (+75 XP)
    await progressStore.recordInteriorStationComplete({
      facilityId: 'rice_mill',
      stationId: 'rm_cleaner',
      totalStationsInFacility: 4,
      xpReward: 45,
      resultSummary: 'cleaned',
    });
    await progressStore.recordInteriorStationComplete({
      facilityId: 'rice_mill',
      stationId: 'rm_milling',
      totalStationsInFacility: 4,
      xpReward: 50,
      resultSummary: '68%',
    });
    const finalRes = await progressStore.recordInteriorStationComplete({
      facilityId: 'rice_mill',
      stationId: 'rm_packaging',
      totalStationsInFacility: 4,
      xpReward: 45,
      resultSummary: '24 bags',
    });
    expect(finalRes.missionCompletedNow).toBe(true);
    expect(finalRes.xpAwarded).toBe(120); // 45 + 75 mission completion bonus

    const endXp = (await progressStore.getProfile())?.xp ?? 0;
    expect(endXp - startXp).toBe(40 + 45 + 50 + 45 + 75);

    const saved = await progressStore.getInteriorProgress();
    expect(saved.activeFacilityId).toBe('rice_mill');
    expect(saved.playerGridPos).toEqual({ x: 6.4, y: 4.1 });
    expect(saved.completedMissionIds).toContain('rice_mill');

    // Legacy / partial save safety
    const compat = hydrateCompatibleInteriorProgress({ visitedFacilityIds: ['dairy_plant'] });
    expect(compat.visitedFacilityIds).toEqual(['dairy_plant']);
    expect(compat.completedMissionIds).toEqual([]);
  });
});
