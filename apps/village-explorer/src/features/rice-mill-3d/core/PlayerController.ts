export interface AABB2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const FACTORY_BOUNDS = {
  minX: -16.2,
  maxX: 16.2,
  minZ: -11.0,
  maxZ: 11.0,
};

/**
 * Pure 3D floor-plane axis-separated sliding collision against factory walls
 * and industrial machinery footprints. Easily unit-tested without DOM/WebGL.
 */
export function movePlayer3DWithCollision(
  current: { x: number; z: number },
  deltaX: number,
  deltaZ: number,
  colliders: AABB2D[],
  radius = 0.55
): { x: number; z: number } {
  const isBlocked = (px: number, pz: number): boolean => {
    if (
      px - radius < FACTORY_BOUNDS.minX ||
      px + radius > FACTORY_BOUNDS.maxX ||
      pz - radius < FACTORY_BOUNDS.minZ ||
      pz + radius > FACTORY_BOUNDS.maxZ
    ) {
      return true;
    }
    for (const box of colliders) {
      const cx = Math.max(box.minX, Math.min(px, box.maxX));
      const cz = Math.max(box.minZ, Math.min(pz, box.maxZ));
      const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
      if (dSq < radius * radius) return true;
    }
    return false;
  };

  let nextX = current.x + deltaX;
  if (isBlocked(nextX, current.z)) {
    nextX = current.x;
  }

  let nextZ = current.z + deltaZ;
  if (isBlocked(nextX, nextZ)) {
    nextZ = current.z;
  }

  return { x: nextX, z: nextZ };
}
