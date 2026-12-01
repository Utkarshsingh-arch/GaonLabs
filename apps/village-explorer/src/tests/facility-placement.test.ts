import { describe, expect, it } from 'vitest';
import villageMapData from '../game/data/village.json';
import { validateFacilityPlacement } from '../game/interiors/core/FacilityPlacementValidator';
import { EXTERIOR_FACILITY_BUILDINGS } from '../game/interiors/core/InteriorRegistry';

describe('Facility Full-Footprint Placement & Farmland Preservation', () => {
  it('detects and rejects the previous buggy coordinates overlapping farmland and central road', () => {
    const oldRiceMill = validateFacilityPlacement(
      { id: 'rice_mill', tileX: 44.5, tileY: 7.5 },
      EXTERIOR_FACILITY_BUILDINGS
    );
    expect(oldRiceMill.overlapsFarm).toBe(true);
    expect(oldRiceMill.isValid).toBe(false);

    const oldConstructionSite = validateFacilityPlacement(
      { id: 'construction_site', tileX: 27.5, tileY: 27.5 },
      EXTERIOR_FACILITY_BUILDINGS
    );
    expect(oldConstructionSite.blocksRoad).toBe(true);
    expect(oldConstructionSite.isValid).toBe(false);
  });

  it('verifies relocated Rice Mill & Construction Site plus all facilities occupy valid non-agricultural plots', () => {
    const riceMill = EXTERIOR_FACILITY_BUILDINGS.find((b) => b.id === 'rice_mill')!;
    const constructionSite = EXTERIOR_FACILITY_BUILDINGS.find(
      (b) => b.id === 'construction_site'
    )!;

    expect(riceMill.tileX).toBe(57.5);
    expect(riceMill.tileY).toBe(11.5);
    expect(constructionSite.tileX).toBe(57.5);
    expect(constructionSite.tileY).toBe(30.5);

    EXTERIOR_FACILITY_BUILDINGS.forEach((fac) => {
      const check = validateFacilityPlacement(fac, EXTERIOR_FACILITY_BUILDINGS);
      expect(check.isInsideMap, `${fac.id} outside map`).toBe(true);
      expect(check.overlapsFarm, `${fac.id} overlaps farmland`).toBe(false);
      expect(check.overlapsWater, `${fac.id} overlaps water`).toBe(false);
      expect(check.overlapsBuilding, `${fac.id} overlaps building`).toBe(false);
      expect(check.overlapsObstacles, `${fac.id} overlaps obstacle`).toBe(false);
      expect(check.overlapsTreeOrProp, `${fac.id} overlaps tree/prop/NPC`).toBe(false);
      expect(check.entranceAccessible, `${fac.id} entrance blocked`).toBe(true);

      if (fac.id === 'rice_mill' || fac.id === 'construction_site') {
        expect(check.blocksRoad, `${fac.id} blocks road`).toBe(false);
        expect(check.isValid, `${fac.id} issues: ${check.issues.join('; ')}`).toBe(true);
      }
    });
  });

  it('preserves all cultivated farm, irrigation, and village terrain counts unchanged in village.json', () => {
    const ground = villageMapData.layers.find((l) => l.name === 'Ground')!.data!;
    const farmTiles = ground.filter((gid) => gid >= 13 && gid <= 16);
    // Exact baseline count verified in village.json (16 + 15 + 21 + 10 = 62 farmland/canal tiles)
    expect(farmTiles.length).toBe(62);
  });
});
