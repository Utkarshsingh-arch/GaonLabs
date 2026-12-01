/**
 * Deterministic depth calculation in isometric space.
 * Painter's algorithm sorts along (gridX + gridY) so entities moving south-east
 * naturally render in front of objects further north-west, while moving north-west
 * walks cleanly behind machinery & partition walls.
 */
export function computeIsoDepth(
  gridX: number,
  gridY: number,
  layerBias = 0
): number {
  return Math.round((gridX + gridY) * 100 + layerBias);
}
