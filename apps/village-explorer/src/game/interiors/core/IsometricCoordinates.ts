import { GridPoint } from './InteriorDefinition';

export interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * Pure diamond 2.5D isometric coordinate helpers.
 * Keeps logical tile-grid coordinates cleanly decoupled from screen pixel space.
 */
export function gridToScreen(
  gridX: number,
  gridY: number,
  originX: number,
  originY: number,
  tileWidth: number,
  tileHeight: number
): ScreenPoint {
  return {
    x: originX + ((gridX - gridY) * tileWidth) / 2,
    y: originY + ((gridX + gridY) * tileHeight) / 2,
  };
}

/**
 * Exact inverse projection from screen/world pixels back into logical grid coordinates.
 * Used for click/tap pointer inspection inside the isometric floor plane.
 */
export function screenToGrid(
  screenX: number,
  screenY: number,
  originX: number,
  originY: number,
  tileWidth: number,
  tileHeight: number
): GridPoint {
  const dx = screenX - originX;
  const dy = screenY - originY;
  const halfW = tileWidth / 2;
  const halfH = tileHeight / 2;

  const a = dx / halfW; // gridX - gridY
  const b = dy / halfH; // gridX + gridY

  return {
    x: (a + b) / 2,
    y: (b - a) / 2,
  };
}

/**
 * Converts player-facing orthogonal input (WASD / Arrow / Joystick dx, dy)
 * into diagonal-friendly isometric floor grid deltas so "Up" visually moves
 * straight upward (-screenY => -gridX, -gridY) and "Right" moves (+gridX, -gridY).
 */
export function inputToIsoGridDelta(dx: number, dy: number): GridPoint {
  if (dx === 0 && dy === 0) return { x: 0, y: 0 };
  const isoX = dx + dy * 1.15;
  const isoY = dy * 1.15 - dx;
  const mag = Math.hypot(isoX, isoY) || 1;
  return {
    x: isoX / mag,
    y: isoY / mag,
  };
}

export function gridDistance(a: GridPoint, b: GridPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
