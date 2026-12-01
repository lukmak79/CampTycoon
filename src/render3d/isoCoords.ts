import { GRID_COLS } from '../config/constants';

/**
 * Converts 2D campground map coordinates (0..700, 0..900) into 3D world space (X, Z)
 * where 1.0 unit = 1 tile (100px in map space), centered at (350, 450).
 */
export function mapToWorld(mx: number, my: number): { x: number; z: number } {
  return {
    x: (mx - 350) / 100,
    z: (my - 450) / 100
  };
}

export function tileRCtoWorld(r: number, c: number): { x: number; z: number } {
  return {
    x: c - 3,
    z: r - 4
  };
}

export function tileIndexToWorld(tileIndex: number): { x: number; z: number; r: number; c: number } {
  const r = Math.floor(tileIndex / GRID_COLS);
  const c = tileIndex % GRID_COLS;
  return {
    x: c - 3,
    z: r - 4,
    r,
    c
  };
}
