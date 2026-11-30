/**
 * 3D Gomoku Types & Data Structures
 */

export type Player = 'black' | 'white';

export interface Coord3D {
  x: number;
  y: number;
  z: number;
}

export interface Move extends Coord3D {
  id: number;
  player: Player;
  moveNumber: number;
  subMoveIndex: number; // 1 or 2 in 2-stone rule
  timestamp: number;
}

export type GameMode = 'pvp' | 'pve';

export type TurnRule = 'connect2' | 'standard1';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type BoardSize = 4 | 5 | 6;

export interface SliceFilter {
  axis: 'all' | 'y' | 'z' | 'x';
  index: number; // 0 to boardSize-1
}

export type CameraPreset = 'default' | 'top' | 'front' | 'side' | 'iso';

export interface WinResult {
  isDraw?: boolean;
  winner?: Player | 'draw';
  line?: Coord3D[];
  directionName?: string;
}

export type StoneCostume =
  | 'sphere'
  | 'star'
  | 'cube'
  | 'tetrahedron'
  | 'hamburger'
  | 'sushi'
  | 'dumpling'
  | 'heart'
  | 'flower';

export interface GameSettings {
  boardSize: BoardSize;
  winCount: number;
  turnRule: TurnRule;
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  aiPlayer: Player; // which color AI plays in pve
  soundEnabled: boolean;
  gridLines: boolean;
  showCoordinates: boolean;
  autoRotate: boolean;
  blackStoneCostume: StoneCostume;
  whiteStoneCostume: StoneCostume;
}
