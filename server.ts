/**
 * Full-Stack Express + WebSocket Server for 3D Gomoku.
 * Provides Authoritative Multiplayer Rooms and Byo-yomi/Fischer Clock Engine
 * (30s Turn Buffer + 120s Main Bank with Timeout Losses).
 */

import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  BoardSize,
  Move,
  TurnRule,
} from './src/types/game.ts';
import {
  ChatMessage,
  ClientMessage,
  OnlinePlayer,
  OnlineRoomState,
  PlayerSlot,
  ServerMessage,
} from './src/types/multiplayer.ts';
import { checkWinAt, createEmptyBoard } from './src/game/rules.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  player: OnlinePlayer;
}

class RoomInstance {
  public state: OnlineRoomState;
  public clients: Map<string, ConnectedClient> = new Map();
  private timerInterval: NodeJS.Timeout | null = null;

  constructor(
    roomId: string,
    hostId: string,
    boardSize: BoardSize = 6,
    turnRule: TurnRule = 'connect2'
  ) {
    const winCount = boardSize === 4 ? 4 : 5;
    this.state = {
      roomId,
      hostId,
      status: 'waiting',
      boardSize,
      winCount,
      turnRule,
      board: createEmptyBoard(boardSize),
      currentPlayer: 'black',
      stonesLeft: 1, // Black starts with 1 stone
      moves: [],
      players: {
        black: null,
        white: null,
        spectators: [],
      },
      clocks: {
        black: { turnTime: 30, mainTime: 120 },
        white: { turnTime: 30, mainTime: 120 },
      },
      isGameOver: false,
      winResult: null,
      chat: [],
    };
  }

  public broadcast(message: ServerMessage) {
    const data = JSON.stringify(message);
    this.clients.forEach(client => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(data);
      }
    });
  }

  public sendTo(clientId: string, message: ServerMessage) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(message));
    }
  }

  public addClient(
    clientId: string,
    playerName: string,
    ws: WebSocket,
    preferredSlot?: PlayerSlot
  ): PlayerSlot {
    let assignedSlot: PlayerSlot = 'spectator';

    if (preferredSlot === 'black' && !this.state.players.black) {
      assignedSlot = 'black';
    } else if (preferredSlot === 'white' && !this.state.players.white) {
      assignedSlot = 'white';
    } else if (!this.state.players.black) {
      assignedSlot = 'black';
    } else if (!this.state.players.white) {
      assignedSlot = 'white';
    } else {
      assignedSlot = 'spectator';
    }

    const player: OnlinePlayer = {
      id: clientId,
      name: playerName || `플레이어-${clientId.slice(0, 4)}`,
      slot: assignedSlot,
      ready: false,
      connected: true,
    };

    if (assignedSlot === 'black') {
      this.state.players.black = player;
    } else if (assignedSlot === 'white') {
      this.state.players.white = player;
    } else {
      this.state.players.spectators.push(player);
    }

    this.clients.set(clientId, { id: clientId, ws, player });

    // Welcome chat
    this.addSystemChat(`${player.name}님이 ${assignedSlot === 'black' ? '흑돌' : assignedSlot === 'white' ? '백돌' : '관전자'}로 입장했습니다.`);

    return assignedSlot;
  }

  public removeClient(clientId: string) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const p = client.player;
    if (p.slot === 'black') {
      this.state.players.black = null;
    } else if (p.slot === 'white') {
      this.state.players.white = null;
    } else {
      this.state.players.spectators = this.state.players.spectators.filter(s => s.id !== clientId);
    }

    this.clients.delete(clientId);
    this.addSystemChat(`${p.name}님이 퇴장했습니다.`);

    // If a playing player leaves mid-game, pause or declare disconnect win
    if (this.state.status === 'playing' && (p.slot === 'black' || p.slot === 'white')) {
      const remainingWinner = p.slot === 'black' ? 'white' : 'black';
      this.state.isGameOver = true;
      this.state.status = 'ended';
      this.state.winResult = {
        winner: remainingWinner,
        directionName: '상대방 연결 끊김 승리 (Disconnection)',
      };
      this.stopTimer();
      this.broadcast({
        type: 'GAME_OVER',
        payload: {
          winResult: this.state.winResult,
          clocks: this.state.clocks,
        },
      });
    }

    this.broadcastRoomState();
  }

  public toggleReady(clientId: string) {
    const client = this.clients.get(clientId);
    if (!client || client.player.slot === 'spectator') return;

    client.player.ready = !client.player.ready;

    // Check if both black and white are ready
    const bReady = this.state.players.black?.ready;
    const wReady = this.state.players.white?.ready;

    if (bReady && wReady && this.state.status === 'waiting') {
      this.startGame();
    } else {
      this.broadcastRoomState();
    }
  }

  public startGame() {
    this.state.status = 'playing';
    this.state.isGameOver = false;
    this.state.winResult = null;
    this.state.board = createEmptyBoard(this.state.boardSize);
    this.state.currentPlayer = 'black';
    this.state.stonesLeft = 1;
    this.state.moves = [];
    this.state.clocks = {
      black: { turnTime: 30, mainTime: 120 },
      white: { turnTime: 30, mainTime: 120 },
    };

    this.addSystemChat('대국이 시작되었습니다! (매 턴 30초 + 총 2분 제한)');
    this.startTimer();
    this.broadcastRoomState();
  }

  private startTimer() {
    this.stopTimer();

    this.timerInterval = setInterval(() => {
      if (this.state.status !== 'playing' || this.state.isGameOver) {
        this.stopTimer();
        return;
      }

      const cp = this.state.currentPlayer;
      const clock = this.state.clocks[cp];

      // Clock logic:
      // First 30s of each turn comes from turnTime.
      // Once turnTime hits 0, additional thinking time burns mainTime!
      if (clock.turnTime > 0) {
        clock.turnTime -= 1;
      } else {
        clock.mainTime -= 1;
      }

      // Check timeout loss
      if (clock.mainTime <= 0) {
        clock.mainTime = 0;
        this.state.isGameOver = true;
        this.state.status = 'ended';
        const winner = cp === 'black' ? 'white' : 'black';
        this.state.winResult = {
          winner,
          directionName: '시간 초과 승리 (Timeout Win)',
        };
        this.stopTimer();

        this.addSystemChat(`시간 초과! ${winner === 'black' ? '흑돌' : '백돌'} 승리!`);
        this.broadcast({
          type: 'GAME_OVER',
          payload: {
            winResult: this.state.winResult,
            clocks: this.state.clocks,
          },
        });
        return;
      }

      // Broadcast tick every second
      this.broadcast({
        type: 'CLOCK_TICK',
        payload: {
          clocks: this.state.clocks,
          currentPlayer: this.state.currentPlayer,
        },
      });
    }, 1000);
  }

  private stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  public placeStone(clientId: string, x: number, y: number, z: number) {
    if (this.state.status !== 'playing' || this.state.isGameOver) return;

    const client = this.clients.get(clientId);
    if (!client) return;

    const playerSlot = client.player.slot;
    if (playerSlot !== this.state.currentPlayer) return;

    if (
      x < 0 || x >= this.state.boardSize ||
      y < 0 || y >= this.state.boardSize ||
      z < 0 || z >= this.state.boardSize ||
      this.state.board[x][y][z] !== null
    ) {
      return;
    }

    // Place stone
    this.state.board[x][y][z] = playerSlot;
    const move: Move = {
      id: Date.now() + Math.random(),
      player: playerSlot,
      x,
      y,
      z,
      moveNumber: this.state.moves.length + 1,
      subMoveIndex: this.state.stonesLeft,
      timestamp: Date.now(),
    };
    this.state.moves.push(move);

    // Check Win
    const win = checkWinAt(
      this.state.board,
      x,
      y,
      z,
      playerSlot,
      this.state.boardSize,
      this.state.winCount
    );

    if (win) {
      this.state.isGameOver = true;
      this.state.status = 'ended';
      this.state.winResult = win;
      this.stopTimer();

      this.broadcast({
        type: 'MOVE_MADE',
        payload: {
          move,
          nextPlayer: this.state.currentPlayer,
          stonesLeft: 0,
          clocks: this.state.clocks,
        },
      });

      this.broadcast({
        type: 'GAME_OVER',
        payload: {
          winResult: win,
          clocks: this.state.clocks,
        },
      });
      return;
    }

    // Check Draw (all positions filled)
    const totalSpots = Math.pow(this.state.boardSize, 3);
    if (this.state.moves.length >= totalSpots) {
      this.state.isGameOver = true;
      this.state.status = 'ended';
      this.state.winResult = {
        isDraw: true,
        winner: 'draw',
      };
      this.stopTimer();

      this.broadcast({
        type: 'MOVE_MADE',
        payload: {
          move,
          nextPlayer: this.state.currentPlayer,
          stonesLeft: 0,
          clocks: this.state.clocks,
        },
      });

      this.broadcast({
        type: 'GAME_OVER',
        payload: {
          winResult: this.state.winResult,
          clocks: this.state.clocks,
        },
      });
      return;
    }

    // Turn advancement
    if (this.state.turnRule === 'connect2') {
      const remainingStones = this.state.stonesLeft - 1;
      if (remainingStones <= 0) {
        // Turn switches to next player
        this.state.currentPlayer = this.state.currentPlayer === 'black' ? 'white' : 'black';
        this.state.stonesLeft = 2; // subsequent turns place 2 stones
        this.state.clocks[this.state.currentPlayer].turnTime = 30; // reset 30s turn buffer!
      } else {
        // Player still has 1 more stone in this turn
        this.state.stonesLeft = remainingStones;
      }
    } else {
      // 1-stone alternate
      this.state.currentPlayer = this.state.currentPlayer === 'black' ? 'white' : 'black';
      this.state.stonesLeft = 1;
      this.state.clocks[this.state.currentPlayer].turnTime = 30; // reset 30s turn buffer!
    }

    this.broadcast({
      type: 'MOVE_MADE',
      payload: {
        move,
        nextPlayer: this.state.currentPlayer,
        stonesLeft: this.state.stonesLeft,
        clocks: this.state.clocks,
      },
    });
  }

  public requestRematch(clientId: string) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Restart game with swapped roles for fairness
    const prevBlack = this.state.players.black;
    const prevWhite = this.state.players.white;

    if (prevBlack && prevWhite) {
      prevBlack.slot = 'white';
      prevWhite.slot = 'black';
      this.state.players.black = prevWhite;
      this.state.players.white = prevBlack;
    }

    this.startGame();
  }

  public addChat(clientId: string, text: string) {
    const client = this.clients.get(clientId);
    if (!client || !text.trim()) return;

    const chatMsg: ChatMessage = {
      id: Math.random().toString(36).slice(2, 9),
      sender: client.player.name,
      slot: client.player.slot,
      text: text.slice(0, 100),
      timestamp: Date.now(),
    };

    this.state.chat.push(chatMsg);
    if (this.state.chat.length > 50) this.state.chat.shift();

    this.broadcast({
      type: 'CHAT_MESSAGE',
      payload: { chatMessage: chatMsg },
    });
  }

  private addSystemChat(text: string) {
    const chatMsg: ChatMessage = {
      id: Math.random().toString(36).slice(2, 9),
      sender: '시스템',
      slot: 'spectator',
      text,
      timestamp: Date.now(),
    };
    this.state.chat.push(chatMsg);
    if (this.state.chat.length > 50) this.state.chat.shift();

    this.broadcast({
      type: 'CHAT_MESSAGE',
      payload: { chatMessage: chatMsg },
    });
  }

  public broadcastRoomState() {
    this.clients.forEach(c => {
      this.sendTo(c.id, {
        type: 'ROOM_STATE',
        payload: {
          room: this.state,
          yourPlayerId: c.id,
          yourSlot: c.player.slot,
        },
      });
    });
  }
}

// Global Rooms Registry
const rooms = new Map<string, RoomInstance>();

function getOrCreateRoom(
  roomId: string,
  hostId: string,
  boardSize: BoardSize = 6,
  turnRule: TurnRule = 'connect2'
): RoomInstance {
  let room = rooms.get(roomId);
  if (!room) {
    room = new RoomInstance(roomId, hostId, boardSize, turnRule);
    rooms.set(roomId, room);
  }
  return room;
}

// Server Startup
async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json());

  // WebSocket connection handler
  wss.on('connection', ws => {
    let currentRoomId: string | null = null;
    let currentClientId = Math.random().toString(36).slice(2, 10);

    ws.on('message', raw => {
      try {
        const msg: ClientMessage = JSON.parse(raw.toString());

        switch (msg.type) {
          case 'CREATE_ROOM': {
            const { playerName, boardSize, turnRule, role } = msg.payload;
            const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
            currentRoomId = newRoomId;

            const room = getOrCreateRoom(newRoomId, currentClientId, boardSize, turnRule);
            room.addClient(currentClientId, playerName, ws, role);
            room.broadcastRoomState();
            break;
          }

          case 'JOIN_ROOM': {
            const { roomId, playerName, role } = msg.payload;
            const cleanId = roomId.trim().toUpperCase();
            const room = rooms.get(cleanId);

            if (!room) {
              ws.send(JSON.stringify({ type: 'ERROR', payload: { message: '존재하지 않는 방 번호입니다.' } }));
              return;
            }

            currentRoomId = cleanId;
            room.addClient(currentClientId, playerName, ws, role);
            room.broadcastRoomState();
            break;
          }

          case 'TOGGLE_READY': {
            if (!currentRoomId) return;
            const room = rooms.get(currentRoomId);
            room?.toggleReady(currentClientId);
            break;
          }

          case 'PLACE_STONE': {
            if (!currentRoomId) return;
            const room = rooms.get(currentRoomId);
            room?.placeStone(currentClientId, msg.payload.x, msg.payload.y, msg.payload.z);
            break;
          }

          case 'REQUEST_REMATCH': {
            if (!currentRoomId) return;
            const room = rooms.get(currentRoomId);
            room?.requestRematch(currentClientId);
            break;
          }

          case 'SEND_CHAT': {
            if (!currentRoomId) return;
            const room = rooms.get(currentRoomId);
            room?.addChat(currentClientId, msg.payload.text);
            break;
          }

          case 'LEAVE_ROOM': {
            if (!currentRoomId) return;
            const room = rooms.get(currentRoomId);
            room?.removeClient(currentClientId);
            currentRoomId = null;
            break;
          }
        }
      } catch (err) {
        console.error('WS Error:', err);
      }
    });

    ws.on('close', () => {
      if (currentRoomId) {
        const room = rooms.get(currentRoomId);
        room?.removeClient(currentClientId);
        if (room && room.clients.size === 0) {
          rooms.delete(currentRoomId);
        }
      }
    });
  });

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== 'production') {
    app.use((req, res, next) => {
      if (req.path === '/' || req.path.endsWith('.html') || req.path.startsWith('/src/')) {
        res.setHeader('Cache-Control', 'no-store');
      }
      next();
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(path.join(__dirname, 'dist'), {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
