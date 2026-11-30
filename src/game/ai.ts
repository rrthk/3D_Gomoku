/**
 * Intelligent 3D Gomoku AI Engine
 * Evaluates 3D lines across all 13 spatial directions, tactical threats (forks/open lines),
 * and supports both 1-stone and 2-stone turns.
 */

import { AIDifficulty, Coord3D, Player } from '../types/game';
import { checkWinAt, DIRECTIONS_13, isValidCoord } from './rules';

interface ScoredMove {
  coord: Coord3D;
  score: number;
}

/**
 * Evaluates the tactical value of placing a stone for `player` at (x, y, z).
 */
function evaluateSpot(
  board: (Player | null)[][][],
  x: number,
  y: number,
  z: number,
  player: Player,
  boardSize: number,
  winCount: number
): number {
  const opponent: Player = player === 'black' ? 'white' : 'black';
  let totalScore = 0;

  // Center proximity bonus (center of 6x6x6 is at 2.5, 2.5, 2.5)
  const mid = (boardSize - 1) / 2;
  const distFromCenter = Math.hypot(x - mid, y - mid, z - mid);
  totalScore += Math.max(0, 15 - distFromCenter * 2);

  // Evaluate all 13 spatial lines passing through (x, y, z)
  for (const dir of DIRECTIONS_13) {
    // 1. Offense evaluation (player's perspective)
    let pCount = 1;
    let pOpenEnds = 0;

    // Check forward
    let step = 1;
    while (
      isValidCoord(x + dir.dx * step, y + dir.dy * step, z + dir.dz * step, boardSize) &&
      board[x + dir.dx * step][y + dir.dy * step][z + dir.dz * step] === player
    ) {
      pCount++;
      step++;
    }
    if (
      isValidCoord(x + dir.dx * step, y + dir.dy * step, z + dir.dz * step, boardSize) &&
      board[x + dir.dx * step][y + dir.dy * step][z + dir.dz * step] === null
    ) {
      pOpenEnds++;
    }

    // Check backward
    step = 1;
    while (
      isValidCoord(x - dir.dx * step, y - dir.dy * step, z - dir.dz * step, boardSize) &&
      board[x - dir.dx * step][y - dir.dy * step][z - dir.dz * step] === player
    ) {
      pCount++;
      step++;
    }
    if (
      isValidCoord(x - dir.dx * step, y - dir.dy * step, z - dir.dz * step, boardSize) &&
      board[x - dir.dx * step][y - dir.dy * step][z - dir.dz * step] === null
    ) {
      pOpenEnds++;
    }

    if (pCount >= winCount) {
      totalScore += 200000; // Immediate win!
    } else if (pCount === winCount - 1) {
      totalScore += pOpenEnds >= 1 ? 15000 : 4000;
    } else if (pCount === winCount - 2) {
      totalScore += pOpenEnds === 2 ? 3500 : pOpenEnds === 1 ? 1200 : 150;
    } else if (pCount === winCount - 3) {
      totalScore += pOpenEnds === 2 ? 600 : 100;
    }

    // 2. Defense evaluation (block opponent's perspective)
    let oCount = 1;
    let oOpenEnds = 0;

    step = 1;
    while (
      isValidCoord(x + dir.dx * step, y + dir.dy * step, z + dir.dz * step, boardSize) &&
      board[x + dir.dx * step][y + dir.dy * step][z + dir.dz * step] === opponent
    ) {
      oCount++;
      step++;
    }
    if (
      isValidCoord(x + dir.dx * step, y + dir.dy * step, z + dir.dz * step, boardSize) &&
      board[x + dir.dx * step][y + dir.dy * step][z + dir.dz * step] === null
    ) {
      oOpenEnds++;
    }

    step = 1;
    while (
      isValidCoord(x - dir.dx * step, y - dir.dy * step, z - dir.dz * step, boardSize) &&
      board[x - dir.dx * step][y - dir.dy * step][z - dir.dz * step] === opponent
    ) {
      oCount++;
      step++;
    }
    if (
      isValidCoord(x - dir.dx * step, y - dir.dy * step, z - dir.dz * step, boardSize) &&
      board[x - dir.dx * step][y - dir.dy * step][z - dir.dz * step] === null
    ) {
      oOpenEnds++;
    }

    if (oCount >= winCount) {
      totalScore += 120000; // Block immediate opponent win!
    } else if (oCount === winCount - 1) {
      totalScore += oOpenEnds >= 1 ? 18000 : 3000;
    } else if (oCount === winCount - 2) {
      totalScore += oOpenEnds === 2 ? 2800 : 800;
    }
  }

  return totalScore;
}

/**
 * Returns candidate legal moves sorted by heuristic score.
 */
function getRankedMoves(
  board: (Player | null)[][][],
  player: Player,
  boardSize: number,
  winCount: number
): ScoredMove[] {
  const scoredMoves: ScoredMove[] = [];

  // If board is empty, place at center
  let isEmpty = true;
  for (let x = 0; x < boardSize; x++) {
    for (let y = 0; y < boardSize; y++) {
      for (let z = 0; z < boardSize; z++) {
        if (board[x][y][z] !== null) {
          isEmpty = false;
          break;
        }
      }
      if (!isEmpty) break;
    }
    if (!isEmpty) break;
  }

  if (isEmpty) {
    const center = Math.floor(boardSize / 2);
    return [{ coord: { x: center, y: center, z: center }, score: 1000 }];
  }

  for (let x = 0; x < boardSize; x++) {
    for (let y = 0; y < boardSize; y++) {
      for (let z = 0; z < boardSize; z++) {
        if (board[x][y][z] === null) {
          const score = evaluateSpot(board, x, y, z, player, boardSize, winCount);
          scoredMoves.push({ coord: { x, y, z }, score });
        }
      }
    }
  }

  // Sort descending by score
  scoredMoves.sort((a, b) => b.score - a.score);
  return scoredMoves;
}

/**
 * Selects the best move for AI based on difficulty.
 */
export function getAIMove(
  board: (Player | null)[][][],
  player: Player,
  difficulty: AIDifficulty,
  boardSize: number,
  winCount: number
): Coord3D | null {
  const ranked = getRankedMoves(board, player, boardSize, winCount);
  if (ranked.length === 0) return null;

  // Instant winning move if available
  for (const move of ranked.slice(0, 5)) {
    if (checkWinAt(board, move.coord.x, move.coord.y, move.coord.z, player, boardSize, winCount)) {
      return move.coord;
    }
  }

  if (difficulty === 'easy') {
    // 30% chance to pick any of top 8 moves, 70% chance of top 3
    const poolSize = Math.min(ranked.length, Math.random() < 0.3 ? 8 : 3);
    const chosen = ranked[Math.floor(Math.random() * poolSize)];
    return chosen.coord;
  }

  if (difficulty === 'medium') {
    // Pick among top 2 moves with slight perturbation
    const poolSize = Math.min(ranked.length, 2);
    const chosen = ranked[Math.floor(Math.random() * poolSize)];
    return chosen.coord;
  }

  // 'hard': strictly top score (or tie-break top 2)
  if (ranked.length > 1 && ranked[0].score === ranked[1].score) {
    return Math.random() < 0.5 ? ranked[0].coord : ranked[1].coord;
  }
  return ranked[0].coord;
}

/**
 * Generates an AI hint for human player.
 */
export function getHintMove(
  board: (Player | null)[][][],
  player: Player,
  boardSize: number,
  winCount: number
): { coord: Coord3D; reason: string } | null {
  const ranked = getRankedMoves(board, player, boardSize, winCount);
  if (ranked.length === 0) return null;

  const top = ranked[0];
  let reason = '중앙 요충지 및 다방향 입체 전개 위치';

  if (checkWinAt(board, top.coord.x, top.coord.y, top.coord.z, player, boardSize, winCount)) {
    reason = '즉시 승리 가능한 착수점!';
  } else if (top.score >= 100000) {
    reason = '상대의 즉각적인 승리를 방어하는 필수 방어점!';
  } else if (top.score >= 10000) {
    reason = '승리를 앞둔 강력한 공격 또는 핵심 방어 위치';
  } else if (top.score >= 2000) {
    reason = '복수 라인(3목 이상) 연결 유망 위치';
  }

  return { coord: top.coord, reason };
}
