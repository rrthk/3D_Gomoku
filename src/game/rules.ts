/**
 * 3D Gomoku Game Rules, 13-directional spatial math, and win/threat checkers.
 */

import { Coord3D, Player, WinResult } from '../types/game';

// 13 spatial unit directions in 3D grid
export interface DirectionDef {
  dx: number;
  dy: number;
  dz: number;
  name: string;
  category: 'axis' | 'plane' | 'space';
}

export const DIRECTIONS_13: DirectionDef[] = [
  // 3 Primary Axes
  { dx: 1, dy: 0, dz: 0, name: '가로 (X축)', category: 'axis' },
  { dx: 0, dy: 1, dz: 0, name: '수직 높이 (Y축)', category: 'axis' },
  { dx: 0, dy: 0, dz: 1, name: '깊이 (Z축)', category: 'axis' },

  // 6 2D Plane Diagonals
  { dx: 1, dy: 1, dz: 0, name: 'XY 정면 대각선 (↗)', category: 'plane' },
  { dx: 1, dy: -1, dz: 0, name: 'XY 정면 대각선 (↘)', category: 'plane' },
  { dx: 1, dy: 0, dz: 1, name: 'XZ 바닥 대각선 (↗)', category: 'plane' },
  { dx: 1, dy: 0, dz: -1, name: 'XZ 바닥 대각선 (↘)', category: 'plane' },
  { dx: 0, dy: 1, dz: 1, name: 'YZ 측면 대각선 (↗)', category: 'plane' },
  { dx: 0, dy: 1, dz: -1, name: 'YZ 측면 대각선 (↘)', category: 'plane' },

  // 4 3D Space Diagonals (Corner-to-Corner)
  { dx: 1, dy: 1, dz: 1, name: '3D 입체 대각선 [+++]', category: 'space' },
  { dx: 1, dy: 1, dz: -1, name: '3D 입체 대각선 [++-]', category: 'space' },
  { dx: 1, dy: -1, dz: 1, name: '3D 입체 대각선 [+-+]', category: 'space' },
  { dx: 1, dy: -1, dz: -1, name: '3D 입체 대각선 [+--]', category: 'space' },
];

export function createEmptyBoard(size: number): (Player | null)[][][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => Array(size).fill(null))
  );
}

export function cloneBoard(board: (Player | null)[][][]): (Player | null)[][][] {
  return board.map(plane => plane.map(row => [...row]));
}

export function isValidCoord(x: number, y: number, z: number, size: number): boolean {
  return x >= 0 && x < size && y >= 0 && y < size && z >= 0 && z < size;
}

/**
 * Checks if placing a stone at (x, y, z) produces a win (>= winCount in a row).
 * Returns the winning sequence of coordinates and the direction name if won.
 */
export function checkWinAt(
  board: (Player | null)[][][],
  x: number,
  y: number,
  z: number,
  player: Player,
  boardSize: number,
  winCount: number = 5
): WinResult | null {
  for (const dir of DIRECTIONS_13) {
    const line: Coord3D[] = [{ x, y, z }];

    // Forward direction
    let nx = x + dir.dx;
    let ny = y + dir.dy;
    let nz = z + dir.dz;
    while (isValidCoord(nx, ny, nz, boardSize) && board[nx][ny][nz] === player) {
      line.push({ x: nx, y: ny, z: nz });
      nx += dir.dx;
      ny += dir.dy;
      nz += dir.dz;
    }

    // Backward direction
    nx = x - dir.dx;
    ny = y - dir.dy;
    nz = z - dir.dz;
    while (isValidCoord(nx, ny, nz, boardSize) && board[nx][ny][nz] === player) {
      line.unshift({ x: nx, y: ny, z: nz });
      nx -= dir.dx;
      ny -= dir.dy;
      nz -= dir.dz;
    }

    if (line.length >= winCount) {
      return {
        winner: player,
        line,
        directionName: dir.name,
      };
    }
  }

  return null;
}

/**
 * Formats a 3D coordinate into readable notation:
 * e.g. X: A-F, Y: 1-6 (Floor), Z: 1-6 (Depth) -> "[B 3층 D4]"
 */
export function formatCoord(coord: Coord3D): string {
  const xChar = String.fromCharCode(65 + coord.x); // A, B, C, ...
  const yFloor = coord.y + 1; // 1-based floor
  const zDepth = coord.z + 1; // 1-based depth
  return `${xChar}${yFloor}-${zDepth}`;
}

export function formatCoordDetailed(coord: Coord3D): string {
  const xChar = String.fromCharCode(65 + coord.x);
  return `X: ${xChar} (${coord.x}), Y: ${coord.y + 1}층, Z: ${coord.z + 1}`;
}
