import { AABB2D } from '../core/PlayerController';

/**
 * Solid AABB footprints in world (X, Z) coordinates matching visual machines,
 * raw paddy stacks, packaging line, and storage racks inside the 3D Rice Mill.
 */
export const FACTORY_COLLIDERS: AABB2D[] = [
  // Area 1: Raw Paddy Stacks & Platform Scale
  { id: 'col_paddy_sacks', minX: -15.4, maxX: -12.6, minZ: 1.5, maxZ: 4.5 },
  { id: 'col_weigh_scale', minX: -12.2, maxX: -9.8, minZ: 3.4, maxZ: 5.2 },

  // Area 2: Grain Cleaner & Cyclone
  { id: 'col_cleaner', minX: -12.2, maxX: -8.6, minZ: -6.8, maxZ: -4.2 },

  // Area 3: Dehusking Machine & Husk Bin
  { id: 'col_dehusker', minX: -3.6, maxX: -0.2, minZ: -7.2, maxZ: -4.6 },

  // Area 4: Milling Polisher & Inspection Table
  { id: 'col_milling', minX: 4.8, maxX: 8.4, minZ: -7.0, maxZ: -4.5 },

  // Area 5: Packaging Conveyor & Bagging Unit
  { id: 'col_packaging', minX: 9.2, maxX: 13.8, minZ: -1.2, maxZ: 2.0 },

  // Area 6: Finished Rice Racks & Warehouse Stacks
  { id: 'col_warehouse_rack', minX: 4.5, maxX: 9.5, minZ: 6.0, maxZ: 8.8 },
  { id: 'col_dispatch_pallet', minX: -0.5, maxX: 2.2, minZ: 5.8, maxZ: 8.2 },
];

export const EXIT_DOOR_POS = { x: -14.8, z: 9.0 };
export const LAKSHMI_NPC_POS = { x: -8.2, z: 6.2 };
