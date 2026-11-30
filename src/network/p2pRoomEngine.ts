/**
 * Serverless WebRTC Peer-to-Peer Multiplayer Engine (using PeerJS).
 * Enables real-time online multiplayer directly on static hosts like GitHub Pages
 * without requiring a dedicated Node/WebSocket backend server.
 *
 * The room creator acts as the authoritative room host, enforcing the exact same
 * rules, Byo-yomi clocks (30s turn + 120s main), chat, and rematch flow as server.ts.
 */

import Peer, { DataConnection } from 'peerjs';
import { BoardSize, Move, TurnRule } from '../types/game';
import {
  ChatMessage,
  ClientMessage,
  OnlinePlayer,
  OnlineRoomState,
  PlayerSlot,
  ServerMessage,
} from '../types/multiplayer';
import { checkWinAt, createEmptyBoard } from '../game/rules';

const PEER_PREFIX = 'gomoku3d-room-';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function cloneSnapshot<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

interface HostPeerClient {
  id: string;
  conn: DataConnection | null; // null = local host player
  player: OnlinePlayer;
}

class P2PRoomHost {
  public state: OnlineRoomState;
  private clients: Map<string, HostPeerClient> = new Map();
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private onLocalMessage: (msg: ServerMessage) => void;

  constructor(
    roomId: string,
    hostId: string,
    boardSize: BoardSize,
    turnRule: TurnRule,
    onLocalMessage: (msg: ServerMessage) => void
  ) {
    this.onLocalMessage = onLocalMessage;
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
      stonesLeft: 1,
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

  private sendTo(clientId: string, msg: ServerMessage) {
    const client = this.clients.get(clientId);
    if (!client) return;
    if (client.conn === null) {
      this.onLocalMessage(cloneSnapshot(msg));
    } else if (client.conn.open) {
      client.conn.send(msg);
    } else {
      const conn = client.conn;
      conn.once('open', () => {
        if (conn.open) conn.send(msg);
      });
    }
  }

  public broadcast(msg: ServerMessage) {
    this.clients.forEach((client) => {
      this.sendTo(client.id, msg);
    });
  }

  public broadcastRoomState() {
    this.clients.forEach((client) => {
      this.sendTo(client.id, {
        type: 'ROOM_STATE',
        payload: {
          room: this.state,
          yourPlayerId: client.id,
          yourSlot: client.player.slot,
        },
      });
    });
  }

  public addClient(
    clientId: string,
    playerName: string,
    conn: DataConnection | null,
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
    }

    const player: OnlinePlayer = {
      id: clientId,
      name: playerName.trim() || `플레이어-${clientId.slice(0, 4)}`,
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

    this.clients.set(clientId, { id: clientId, conn, player });

    const roleLabel =
      assignedSlot === 'black' ? '흑돌' : assignedSlot === 'white' ? '백돌' : '관전자';
    this.addSystemChat(`${player.name}님이 ${roleLabel}로 입장했습니다.`);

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
      this.state.players.spectators = this.state.players.spectators.filter((s) => s.id !== clientId);
    }

    this.clients.delete(clientId);
    this.addSystemChat(`${p.name}님이 퇴장했습니다.`);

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

      if (clock.turnTime > 0) {
        clock.turnTime -= 1;
      } else {
        clock.mainTime -= 1;
      }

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

      this.broadcast({
        type: 'CLOCK_TICK',
        payload: {
          clocks: this.state.clocks,
          currentPlayer: this.state.currentPlayer,
        },
      });
    }, 1000);
  }

  public stopTimer() {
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
      x < 0 ||
      x >= this.state.boardSize ||
      y < 0 ||
      y >= this.state.boardSize ||
      z < 0 ||
      z >= this.state.boardSize ||
      this.state.board[x][y][z] !== null
    ) {
      return;
    }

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

    if (this.state.turnRule === 'connect2') {
      const remainingStones = this.state.stonesLeft - 1;
      if (remainingStones <= 0) {
        this.state.currentPlayer = this.state.currentPlayer === 'black' ? 'white' : 'black';
        this.state.stonesLeft = 2;
        this.state.clocks[this.state.currentPlayer].turnTime = 30;
      } else {
        this.state.stonesLeft = remainingStones;
      }
    } else {
      this.state.currentPlayer = this.state.currentPlayer === 'black' ? 'white' : 'black';
      this.state.stonesLeft = 1;
      this.state.clocks[this.state.currentPlayer].turnTime = 30;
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

  public destroy() {
    this.stopTimer();
    this.clients.forEach((client) => {
      if (client.conn && client.conn.open) {
        client.conn.send({
          type: 'ERROR',
          payload: { message: '방장이 방을 나갔습니다.' },
        } satisfies ServerMessage);
        client.conn.close();
      }
    });
    this.clients.clear();
  }
}

export class P2PMultiplayerClient {
  private peer: Peer | null = null;
  private hostRoom: P2PRoomHost | null = null;
  private guestConn: DataConnection | null = null;
  private connectTimeout: ReturnType<typeof setTimeout> | null = null;
  private onMessage: (msg: ServerMessage) => void;
  private hostClientId = 'host';
  private intentionalClose = false;

  constructor(onMessage: (msg: ServerMessage) => void) {
    this.onMessage = onMessage;
  }

  private emitError(message: string) {
    this.onMessage({
      type: 'ERROR',
      payload: { message },
    });
  }

  private clearTimeoutRef() {
    if (this.connectTimeout) {
      clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  public send(msg: ClientMessage) {
    switch (msg.type) {
      case 'CREATE_ROOM': {
        this.createRoom(msg.payload, 0);
        break;
      }
      case 'JOIN_ROOM': {
        this.joinRoom(msg.payload);
        break;
      }
      case 'TOGGLE_READY': {
        if (this.hostRoom) {
          this.hostRoom.toggleReady(this.hostClientId);
        } else if (this.guestConn?.open) {
          this.guestConn.send(msg);
        }
        break;
      }
      case 'PLACE_STONE': {
        if (this.hostRoom) {
          this.hostRoom.placeStone(
            this.hostClientId,
            msg.payload.x,
            msg.payload.y,
            msg.payload.z
          );
        } else if (this.guestConn?.open) {
          this.guestConn.send(msg);
        }
        break;
      }
      case 'REQUEST_REMATCH': {
        if (this.hostRoom) {
          this.hostRoom.requestRematch(this.hostClientId);
        } else if (this.guestConn?.open) {
          this.guestConn.send(msg);
        }
        break;
      }
      case 'SEND_CHAT': {
        if (this.hostRoom) {
          this.hostRoom.addChat(this.hostClientId, msg.payload.text);
        } else if (this.guestConn?.open) {
          this.guestConn.send(msg);
        }
        break;
      }
      case 'LEAVE_ROOM': {
        this.intentionalClose = true;
        if (this.guestConn?.open) {
          this.guestConn.send(msg);
          setTimeout(() => this.destroy(), 120);
        } else {
          this.destroy();
        }
        break;
      }
    }
  }

  private createRoom(
    payload: {
      playerName: string;
      boardSize: BoardSize;
      turnRule: TurnRule;
      role?: PlayerSlot;
    },
    attempt: number
  ) {
    this.destroy();
    this.intentionalClose = false;

    const roomId = generateRoomCode();
    const peer = new Peer(`${PEER_PREFIX}${roomId}`, {
      config: { iceServers: ICE_SERVERS },
    });
    this.peer = peer;

    this.connectTimeout = setTimeout(() => {
      if (this.peer === peer && !this.hostRoom) {
        this.destroy();
        this.emitError('방 개설 연결 시간이 초과되었습니다. 네트워크 상태를 확인 후 다시 시도해 주세요.');
      }
    }, 12000);

    peer.on('open', () => {
      this.clearTimeoutRef();
      const room = new P2PRoomHost(
        roomId,
        this.hostClientId,
        payload.boardSize,
        payload.turnRule,
        this.onMessage
      );
      this.hostRoom = room;
      room.addClient(this.hostClientId, payload.playerName, null, payload.role);
      room.broadcastRoomState();
    });

    peer.on('connection', (conn) => {
      const clientId = `guest-${Math.random().toString(36).slice(2, 8)}`;
      let joined = false;

      conn.on('data', (raw) => {
        if (!this.hostRoom) return;
        const msg = raw as ClientMessage;
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'JOIN_ROOM') {
          if (!joined) {
            joined = true;
            this.hostRoom.addClient(
              clientId,
              msg.payload.playerName,
              conn,
              msg.payload.role
            );
            this.hostRoom.broadcastRoomState();
          }
          return;
        }

        if (!joined) return;

        switch (msg.type) {
          case 'TOGGLE_READY':
            this.hostRoom.toggleReady(clientId);
            break;
          case 'PLACE_STONE':
            this.hostRoom.placeStone(clientId, msg.payload.x, msg.payload.y, msg.payload.z);
            break;
          case 'REQUEST_REMATCH':
            this.hostRoom.requestRematch(clientId);
            break;
          case 'SEND_CHAT':
            this.hostRoom.addChat(clientId, msg.payload.text);
            break;
          case 'LEAVE_ROOM':
            joined = false;
            this.hostRoom.removeClient(clientId);
            conn.close();
            break;
        }
      });

      conn.on('close', () => {
        if (joined && this.hostRoom) {
          joined = false;
          this.hostRoom.removeClient(clientId);
        }
      });
    });

    peer.on('error', (err) => {
      this.clearTimeoutRef();
      if (err.type === 'unavailable-id' && attempt < 3) {
        this.createRoom(payload, attempt + 1);
        return;
      }
      if (!this.hostRoom) {
        this.destroy();
      }
      this.emitError('온라인 방 개설 중 연결 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    });
  }

  private joinRoom(payload: { roomId: string; playerName: string; role?: PlayerSlot }) {
    this.destroy();
    this.intentionalClose = false;

    const cleanId = payload.roomId.trim().toUpperCase();
    if (!cleanId) {
      this.emitError('올바른 방 코드를 입력해 주세요.');
      return;
    }

    const peer = new Peer({
      config: { iceServers: ICE_SERVERS },
    });
    this.peer = peer;

    this.connectTimeout = setTimeout(() => {
      if (this.peer === peer && !this.guestConn?.open) {
        this.destroy();
        this.emitError('방에 연결하지 못했습니다. 방 코드를 확인하거나 방장이 대기 중인지 확인해 주세요.');
      }
    }, 12000);

    peer.on('open', () => {
      const conn = peer.connect(`${PEER_PREFIX}${cleanId}`, {
        reliable: true,
      });
      this.guestConn = conn;

      conn.on('open', () => {
        this.clearTimeoutRef();
        conn.send({
          type: 'JOIN_ROOM',
          payload: {
            roomId: cleanId,
            playerName: payload.playerName,
            role: payload.role,
          },
        } satisfies ClientMessage);
      });

      conn.on('data', (raw) => {
        const msg = raw as ServerMessage;
        if (msg && typeof msg === 'object' && 'type' in msg) {
          this.onMessage(msg);
        }
      });

      conn.on('close', () => {
        this.clearTimeoutRef();
        if (!this.intentionalClose) {
          this.emitError('방장과의 연결이 종료되었습니다.');
        }
        this.guestConn = null;
      });

      conn.on('error', () => {
        this.clearTimeoutRef();
        this.emitError('방장과의 통신 중 오류가 발생했습니다.');
      });
    });

    peer.on('error', (err) => {
      this.clearTimeoutRef();
      this.destroy();
      if (err.type === 'peer-unavailable') {
        this.emitError('존재하지 않는 방 번호입니다. 방장이 개설한 코드를 다시 확인해 주세요.');
      } else {
        this.emitError('온라인 멀티플레이 연결 중 오류가 발생했습니다.');
      }
    });
  }

  public destroy() {
    this.intentionalClose = true;
    this.clearTimeoutRef();

    if (this.hostRoom) {
      this.hostRoom.destroy();
      this.hostRoom = null;
    }
    if (this.guestConn) {
      if (this.guestConn.open) {
        this.guestConn.close();
      }
      this.guestConn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
