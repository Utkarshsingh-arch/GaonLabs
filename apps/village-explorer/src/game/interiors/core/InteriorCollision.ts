import { GridPoint, InteriorCollider, InteriorDefinition } from './InteriorDefinition';

/**
 * Computes axis-separated sliding collision in isometric logical grid space
 * against room walls, perimeter boundaries, and industrial machinery footprints.
 */
export function isGridPointBlocked(
  x: number,
  y: number,
  radius: number,
  mapWidth: number,
  mapHeight: number,
  colliders: InteriorCollider[]
): boolean {
  // Keep avatar comfortably inside interior walls
  if (x - radius < 0.45 || x + radius > mapWidth - 0.45) return true;
  if (y - radius < 0.45 || y + radius > mapHeight - 0.45) return true;

  for (const box of colliders) {
    const closestX = Math.max(box.minX, Math.min(x, box.maxX));
    const closestY = Math.max(box.minY, Math.min(y, box.maxY));
    const distSq = (x - closestX) * (x - closestX) + (y - closestY) * (y - closestY);
    if (distSq < radius * radius) {
      return true;
    }
  }
  return false;
}

export function moveWithIsoCollision(
  current: GridPoint,
  deltaX: number,
  deltaY: number,
  def: Pick<InteriorDefinition, 'mapWidth' | 'mapHeight' | 'colliders'>,
  avatarRadius = 0.28
): GridPoint {
  let nextX = current.x + deltaX;
  let nextY = current.y;

  if (
    isGridPointBlocked(nextX, nextY, avatarRadius, def.mapWidth, def.mapHeight, def.colliders)
  ) {
    nextX = current.x;
  }

  let candidateY = current.y + deltaY;
  if (
    isGridPointBlocked(nextX, candidateY, avatarRadius, def.mapWidth, def.mapHeight, def.colliders)
  ) {
    candidateY = current.y;
  }

  return { x: nextX, y: candidateY };
}
