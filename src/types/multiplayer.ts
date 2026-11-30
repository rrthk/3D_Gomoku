/**
 * Real-time Multiplayer Types & WebSocket Protocol
 */

import { BoardSize, Move, Player, TurnRule, WinResult } from './game';

export type PlayerSlot = 'black' | 'white' | 'spectator';

export interface OnlinePlayer {
  id: string;
  name: string;
  slot: PlayerSlot;
  ready: boolean;
  connected: boolean;
}

export interface PlayerClock {
  turnTime: number; // 30s turn buffer
  mainTime: number; // 120s main bank
}

export interface ChatMessage {
  id: string;
  sender: string;
  slot: PlayerSlot;
  text: string;
  timestamp: number;
}

export interface OnlineRoomState {
  roomId: string;
  hostId: string;
  status: 'waiting' | 'playing' | 'ended';
  boardSize: BoardSize;
  winCount: number;
  turnRule: TurnRule;
  board: (Player | null)[][][];
  currentPlayer: Player;
  stonesLeft: number;
  moves: Move[];
  players: {
    black: OnlinePlayer | null;
    white: OnlinePlayer | null;
    spectators: OnlinePlayer[];
  };
  clocks: {
    black: PlayerClock;
    white: PlayerClock;
  };
  isGameOver: boolean;
  winResult: WinResult | null;
  chat: ChatMessage[];
}

export type ClientMessage =
  | { type: 'CREATE_ROOM'; payload: { playerName: string; boardSize: BoardSize; turnRule: TurnRule; role?: PlayerSlot } }
  | { type: 'JOIN_ROOM'; payload: { roomId: string; playerName: string; role?: PlayerSlot } }
  | { type: 'TOGGLE_READY'; payload: { roomId: string } }
  | { type: 'PLACE_STONE'; payload: { roomId: string; x: number; y: number; z: number } }
  | { type: 'REQUEST_REMATCH'; payload: { roomId: string } }
  | { type: 'SEND_CHAT'; payload: { roomId: string; text: string } }
  | { type: 'LEAVE_ROOM'; payload: { roomId: string } };

export type ServerMessage =
  | { type: 'ROOM_STATE'; payload: { room: OnlineRoomState; yourPlayerId: string; yourSlot: PlayerSlot } }
  | { type: 'CLOCK_TICK'; payload: { clocks: { black: PlayerClock; white: PlayerClock }; currentPlayer: Player } }
  | { type: 'MOVE_MADE'; payload: { move: Move; nextPlayer: Player; stonesLeft: number; clocks: { black: PlayerClock; white: PlayerClock } } }
  | { type: 'GAME_OVER'; payload: { winResult: WinResult; clocks: { black: PlayerClock; white: PlayerClock } } }
  | { type: 'CHAT_MESSAGE'; payload: { chatMessage: ChatMessage } }
  | { type: 'ERROR'; payload: { message: string } };
