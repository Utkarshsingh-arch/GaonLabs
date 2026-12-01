import villageMapData from '../../data/village.json';
import {
  VILLAGE_BUILDINGS,
  VILLAGE_PROPS,
  VILLAGE_TREES,
  VILLAGE_VEHICLES,
} from '../../data/villageEntities';
import { VILLAGE_NPCS } from '../../data/civicExpansionData';
import { ExteriorFacilityBuilding } from './InteriorDefinition';

export interface FacilityPlacementCheck {
  facilityId: string;
  tileX: number;
  tileY: number;
  isInsideMap: boolean;
  overlapsFarm: boolean;
  overlapsBuilding: boolean;
  overlapsWater: boolean;
  blocksRoad: boolean;
  overlapsObstacles: boolean;
  overlapsTreeOrProp: boolean;
  entranceAccessible: boolean;
  isValid: boolean;
  issues: string[];
}

/** Semantic GID sets from TilesetGenerator.ts & village.json (1-based Tiled IDs) */
const FARM_CROP_GIDS = new Set([13, 14, 15, 16]); // Sprouts, Golden Crop, Leafy Veg, Irrigation Canal
const ROAD_TRACK_GIDS = new Set([5, 6, 7, 8, 23, 25, 26]); // Dirt roads, bridge, railway tracks/platform
const WATER_GIDS = new Set([10, 11, 12]); // Pond water, lily pads, shallow shore

/**
 * Validates a facility's complete physical footprint, entrance apron, interaction area,
 * and entity separation against the 64x52 village tilemap and entity definitions.
 */
export function validateFacilityPlacement(
  facility: Pick<ExteriorFacilityBuilding, 'id' | 'tileX' | 'tileY'>,
  allFacilities: Array<Pick<ExteriorFacilityBuilding, 'id' | 'tileX' | 'tileY'>> = []
): FacilityPlacementCheck {
  const issues: string[] = [];
  const mapW = villageMapData.width; // 64
  const mapH = villageMapData.height; // 52
  const ground = villageMapData.layers.find((l) => l.name === 'Ground')?.data ?? [];
  const obstacles = villageMapData.layers.find((l) => l.name === 'Obstacles')?.data ?? [];

  // Full visual sprite box: 164x132 px (5.125 x 4.125 tiles) anchored near base (origin 0.5, 0.9)
  // Upper 1 tile is elevated roof overhang; ground building footprint spans [tileY - 2.6 .. tileY + 0.4]
  const minTileX = Math.floor(facility.tileX - 2.5);
  const maxTileX = Math.floor(facility.tileX + 2.5);
  const minVisualY = Math.floor(facility.tileY - 3.6);
  const minGroundY = Math.floor(facility.tileY - 2.6);
  const maxTileY = Math.floor(facility.tileY + 0.4);

  const isInsideMap =
    minTileX >= 1 && maxTileX <= mapW - 2 && minVisualY >= 1 && maxTileY <= mapH - 2;
  if (!isInsideMap) {
    issues.push('Facility footprint extends outside walkable village bounds.');
  }

  let overlapsFarm = false;
  let overlapsWater = false;
  let blocksRoad = false;
  let overlapsObstacles = false;

  for (let ty = Math.max(0, minVisualY); ty <= Math.min(mapH - 1, maxTileY); ty++) {
    for (let tx = Math.max(0, minTileX); tx <= Math.min(mapW - 1, maxTileX); tx++) {
      const idx = ty * mapW + tx;
      const gid = ground[idx] ?? 0;
      const obs = obstacles[idx] ?? 0;

      // Never visually cover farmland/crops or water anywhere under sprite or roof
      if (FARM_CROP_GIDS.has(gid)) overlapsFarm = true;
      if (WATER_GIDS.has(gid)) overlapsWater = true;

      // Solid physical base must not block roads, tracks, or existing obstacles
      if (ty >= minGroundY) {
        if (obs > 0) overlapsObstacles = true;
        if (ROAD_TRACK_GIDS.has(gid)) blocksRoad = true;
      }
    }
  }

  // Also ensure entrance interaction zone (1 tile in front of door) has zero crops/water
  const doorTileY = Math.min(mapH - 2, Math.floor(facility.tileY + 1.0));
  let walkableDoorTiles = 0;
  for (let tx = Math.max(1, Math.floor(facility.tileX - 1.5)); tx <= Math.min(mapW - 2, Math.floor(facility.tileX + 1.5)); tx++) {
    const idx = doorTileY * mapW + tx;
    const gid = ground[idx] ?? 0;
    const obs = obstacles[idx] ?? 0;
    if (FARM_CROP_GIDS.has(gid)) overlapsFarm = true;
    if (obs === 0 && !WATER_GIDS.has(gid) && gid !== 25) {
      walkableDoorTiles++;
    }
  }
  const entranceAccessible = walkableDoorTiles >= 2;
  if (!entranceAccessible) {
    issues.push('Entrance apron lacks sufficient walkable tiles for avatar interaction.');
  }

  if (overlapsFarm) issues.push('Facility overlaps cultivated farm or irrigation tiles.');
  if (overlapsWater) issues.push('Facility overlaps water/pond tiles.');
  if (blocksRoad) issues.push('Facility blocks an existing road, bridge, or railway tile.');
  if (overlapsObstacles) issues.push('Facility overlaps map obstacle/perimeter tiles.');

  // Check overlap against existing village buildings & sibling facilities
  let overlapsBuilding = false;
  for (const b of VILLAGE_BUILDINGS) {
    if (Math.abs(b.tileX - facility.tileX) < 5.1 && Math.abs(b.tileY - facility.tileY) < 4.2) {
      overlapsBuilding = true;
      issues.push(`Overlaps existing building '${b.id}' footprint.`);
    }
  }
  for (const other of allFacilities) {
    if (other.id === facility.id) continue;
    if (Math.abs(other.tileX - facility.tileX) < 5.0 && Math.abs(other.tileY - facility.tileY) < 4.3) {
      overlapsBuilding = true;
      issues.push(`Overlaps sibling facility '${other.id}' footprint.`);
    }
  }

  // Check trees, props, NPCs & moving vehicle waypoints
  let overlapsTreeOrProp = false;
  for (const t of VILLAGE_TREES) {
    if (Math.abs(t.tileX - facility.tileX) < 2.8 && Math.abs(t.tileY - facility.tileY) < 2.8) {
      overlapsTreeOrProp = true;
      issues.push(`Overlaps tree '${t.id}'.`);
    }
  }
  for (const p of VILLAGE_PROPS) {
    if (Math.abs(p.tileX - facility.tileX) < 2.4 && Math.abs(p.tileY - facility.tileY) < 2.4) {
      overlapsTreeOrProp = true;
      issues.push(`Overlaps prop '${p.textureKey}'.`);
    }
  }
  for (const npc of VILLAGE_NPCS) {
    if (Math.abs(npc.tileX - facility.tileX) < 2.4 && Math.abs(npc.tileY - facility.tileY) < 2.4) {
      overlapsTreeOrProp = true;
      issues.push(`Overlaps NPC '${npc.id}'.`);
    }
  }
  for (const veh of VILLAGE_VEHICLES) {
    if (Math.abs(veh.tileX - facility.tileX) < 2.6 && Math.abs(veh.tileY - facility.tileY) < 2.4) {
      blocksRoad = true;
      issues.push(`Overlaps vehicle '${veh.id}'.`);
    }
  }

  const isValid =
    isInsideMap &&
    !overlapsFarm &&
    !overlapsBuilding &&
    !overlapsWater &&
    !blocksRoad &&
    !overlapsObstacles &&
    !overlapsTreeOrProp &&
    entranceAccessible;

  return {
    facilityId: facility.id,
    tileX: facility.tileX,
    tileY: facility.tileY,
    isInsideMap,
    overlapsFarm,
    overlapsBuilding,
    overlapsWater,
    blocksRoad,
    overlapsObstacles,
    overlapsTreeOrProp,
    entranceAccessible,
    isValid,
    issues,
  };
}
