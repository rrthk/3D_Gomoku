/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  AIDifficulty,
  BoardSize,
  CameraPreset,
  Coord3D,
  GameMode,
  GameSettings,
  Move,
  Player,
  SliceFilter,
  StoneCostume,
  TurnRule,
  WinResult,
} from './types/game';
import {
  ChatMessage,
  ClientMessage,
  OnlineRoomState,
  PlayerClock,
  PlayerSlot,
  ServerMessage,
} from './types/multiplayer';
import { checkWinAt, createEmptyBoard, cloneBoard } from './game/rules';
import { getAIMove, getHintMove } from './game/ai';
import { soundManager } from './audio/sound';
import { P2PMultiplayerClient } from './network/p2pRoomEngine';
import { ThreeCanvas } from './components/ThreeCanvas';
import { HeaderBar } from './components/HeaderBar';
import { ControlDock } from './components/ControlDock';
import { WinModal } from './components/WinModal';
import { SettingsModal } from './components/SettingsModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { SingleplayLobbyModal } from './components/SingleplayLobbyModal';
import { OnlineChatPanel } from './components/OnlineChatPanel';
import { StartScreen } from './components/StartScreen';
import { PlaceStoneBar } from './components/PlaceStoneBar';

const INITIAL_CLOCK: { black: PlayerClock; white: PlayerClock } = {
  black: { turnTime: 30, mainTime: 120 },
  white: { turnTime: 30, mainTime: 120 },
};

const VALID_COSTUMES: StoneCostume[] = [
  'sphere',
  'star',
  'cube',
  'tetrahedron',
  'hamburger',
  'sushi',
  'dumpling',
  'heart',
  'flower',
];

function loadSavedCostume(key: string): StoneCostume {
  try {
    const val = localStorage.getItem(key) as StoneCostume | null;
    if (val && VALID_COSTUMES.includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return 'sphere';
}

function loadSavedSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem('gomoku_sound_enabled');
    if (val === 'false') return false;
    if (val === 'true') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export default function App() {
  // Navigation View State: 'menu' (Start Screen) | 'game' (In-game Board)
  const [currentView, setCurrentView] = useState<'menu' | 'game'>('menu');
  // Game Configuration & Settings
  const [settings, setSettings] = useState<GameSettings>(() => ({
    boardSize: 6,
    winCount: 5,
    turnRule: 'connect2',
    gameMode: 'pvp',
    aiDifficulty: 'medium',
    aiPlayer: 'white',
    soundEnabled: loadSavedSoundEnabled(),
    gridLines: true,
    showCoordinates: true,
    autoRotate: false,
    blackStoneCostume: loadSavedCostume('gomoku_black_costume'),
    whiteStoneCostume: loadSavedCostume('gomoku_white_costume'),
  }));

  // Board & Match State
  const [board, setBoard] = useState<(Player | null)[][][]>(() => createEmptyBoard(6));
  const [currentPlayer, setCurrentPlayer] = useState<Player>('black');
  const [stonesLeft, setStonesLeft] = useState<number>(1); // Black starts with 1 stone in Connect6
  const [moves, setMoves] = useState<Move[]>([]);
  const [redoStack, setRedoStack] = useState<Move[]>([]);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [winResult, setWinResult] = useState<WinResult | null>(null);

  // Byo-yomi / Fischer Clocks (30s turn buffer + 120s main bank)
  const [clocks, setClocks] = useState<{ black: PlayerClock; white: PlayerClock }>(INITIAL_CLOCK);

  // 3D Viewport Controls
  const [sliceFilter, setSliceFilter] = useState<SliceFilter>({ axis: 'all', index: 0 });
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('default');
  const [hoveredCoord, setHoveredCoord] = useState<Coord3D | null>(null);
  const [selectedCoord, setSelectedCoord] = useState<Coord3D | null>(null);
  const [hintSpot, setHintSpot] = useState<Coord3D | null>(null);
  const [hintReason, setHintReason] = useState<string | null>(null);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);

  // Modals & Panels
  const [isWinModalOpen, setIsWinModalOpen] = useState<boolean>(false);
  const [isWinRevealPending, setIsWinRevealPending] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isSingleplayModalOpen, setIsSingleplayModalOpen] = useState<boolean>(false);
  const [isOnlineLobbyOpen, setIsOnlineLobbyOpen] = useState<boolean>(false);
  const winRevealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Online Multiplayer State
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [onlineRoomState, setOnlineRoomState] = useState<OnlineRoomState | null>(null);
  const [mySlot, setMySlot] = useState<PlayerSlot | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const p2pClientRef = useRef<P2PMultiplayerClient | null>(null);
  const useP2PRef = useRef<boolean>(
    typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')
  );
  const pendingMsgsRef = useRef<ClientMessage[]>([]);
  const prevRoomStatusRef = useRef<OnlineRoomState['status'] | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);
  const [latestChatToast, setLatestChatToast] = useState<ChatMessage | null>(null);
  const isChatOpenRef = useRef<boolean>(isChatOpen);
  const currentViewRef = useRef<'menu' | 'game'>(currentView);
  const chatToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) {
      setUnreadChatCount(0);
      setLatestChatToast(null);
      if (chatToastTimerRef.current) {
        clearTimeout(chatToastTimerRef.current);
        chatToastTimerRef.current = null;
      }
    }
  }, [isChatOpen]);

  useEffect(() => {
    currentViewRef.current = currentView;
  }, [currentView]);

  useEffect(() => {
    return () => {
      if (chatToastTimerRef.current) {
        clearTimeout(chatToastTimerRef.current);
      }
      if (winRevealTimerRef.current) {
        clearTimeout(winRevealTimerRef.current);
      }
      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
      }
      p2pClientRef.current?.destroy();
      p2pClientRef.current = null;
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, []);

  const clearWinRevealTimer = useCallback(() => {
    if (winRevealTimerRef.current) {
      clearTimeout(winRevealTimerRef.current);
      winRevealTimerRef.current = null;
    }
    setIsWinRevealPending(false);
  }, []);

  const triggerWinDisplay = useCallback((result: WinResult) => {
    if (winRevealTimerRef.current) {
      clearTimeout(winRevealTimerRef.current);
      winRevealTimerRef.current = null;
    }

    const hasWinningLine = !result.isDraw && Boolean(result.line && result.line.length >= 2);
    if (hasWinningLine) {
      setSliceFilter({ axis: 'all', index: 0 });
      setIsWinModalOpen(false);
      setIsWinRevealPending(true);
      winRevealTimerRef.current = setTimeout(() => {
        winRevealTimerRef.current = null;
        setIsWinRevealPending(false);
        setIsWinModalOpen(true);
      }, 2500);
    } else {
      setIsWinRevealPending(false);
      setIsWinModalOpen(true);
    }
  }, []);

  // Audio sync
  useEffect(() => {
    soundManager.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Shared Online Server/Host Message Handler (used by both WebSocket & WebRTC P2P)
  const handleServerMessage = useCallback((msg: ServerMessage) => {
    switch (msg.type) {
      case 'ROOM_STATE': {
        const { room, yourSlot } = msg.payload;
        const prevStatus = prevRoomStatusRef.current;
        prevRoomStatusRef.current = room.status;

        setOnlineRoomState(room);
        setMySlot(yourSlot);
        setIsOnline(true);
        setBoard(room.board);
        setCurrentPlayer(room.currentPlayer);
        setStonesLeft(room.stonesLeft);
        setMoves(room.moves);
        setClocks(room.clocks);
        setIsGameOver(room.isGameOver);
        setWinResult(room.winResult);
        if (room.status === 'playing') {
          setCurrentView('game');
          if (prevStatus !== 'playing') {
            setIsOnlineLobbyOpen(false);
            if (!room.isGameOver) {
              clearWinRevealTimer();
              setIsWinModalOpen(false);
            }
          }
        }
        if (room.isGameOver && room.winResult) {
          clearWinRevealTimer();
          setIsWinModalOpen(true);
        }
        break;
      }

      case 'CLOCK_TICK': {
        setClocks(msg.payload.clocks);
        setCurrentPlayer(msg.payload.currentPlayer);
        break;
      }

      case 'MOVE_MADE': {
        const { move, nextPlayer, stonesLeft: sl, clocks: newClocks } = msg.payload;
        soundManager.playStonePlace(move.player);

        setBoard((prev) => {
          const nb = cloneBoard(prev);
          nb[move.x][move.y][move.z] = move.player;
          return nb;
        });
        setMoves((prev) => [...prev, move]);
        setCurrentPlayer(nextPlayer);
        setStonesLeft(sl);
        setClocks(newClocks);
        break;
      }

      case 'GAME_OVER': {
        const { winResult: wr, clocks: finalClocks } = msg.payload;
        prevRoomStatusRef.current = 'ended';
        setIsGameOver(true);
        setWinResult(wr);
        setClocks(finalClocks);
        setOnlineRoomState((prev) =>
          prev
            ? {
                ...prev,
                status: 'ended',
                isGameOver: true,
                winResult: wr,
                clocks: finalClocks,
              }
            : prev
        );

        triggerWinDisplay(wr);

        if (wr.isDraw) {
          soundManager.playDraw();
        } else {
          soundManager.playWin();
        }
        break;
      }

      case 'CHAT_MESSAGE': {
        const { chatMessage } = msg.payload;
        setOnlineRoomState((prev) => {
          if (!prev) return prev;
          if (prev.chat.some((m) => m.id === chatMessage.id)) return prev;
          return { ...prev, chat: [...prev.chat, chatMessage].slice(-50) };
        });

        if (currentViewRef.current === 'game' && !isChatOpenRef.current) {
          setUnreadChatCount((c) => c + 1);
          setLatestChatToast(chatMessage);
          if (chatToastTimerRef.current) {
            clearTimeout(chatToastTimerRef.current);
          }
          chatToastTimerRef.current = setTimeout(() => {
            setLatestChatToast(null);
            chatToastTimerRef.current = null;
          }, 4000);
        }
        break;
      }

      case 'ERROR': {
        setErrorBanner(msg.payload.message);
        if (errorTimerRef.current) {
          clearTimeout(errorTimerRef.current);
        }
        errorTimerRef.current = setTimeout(() => {
          setErrorBanner(null);
          errorTimerRef.current = null;
        }, 4000);
        break;
      }
    }
  }, [clearWinRevealTimer, triggerWinDisplay]);

  const getOrCreateP2PClient = useCallback((): P2PMultiplayerClient => {
    if (!p2pClientRef.current) {
      p2pClientRef.current = new P2PMultiplayerClient(handleServerMessage);
    }
    return p2pClientRef.current;
  }, [handleServerMessage]);

  // WebSocket Connection Initializer (auto-falls back to WebRTC P2P when no WS backend exists)
  const connectSocket = useCallback((): WebSocket => {
    if (
      socketRef.current &&
      (socketRef.current.readyState === WebSocket.OPEN ||
        socketRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return socketRef.current;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;
    let didOpen = false;

    ws.onopen = () => {
      didOpen = true;
      const queued = pendingMsgsRef.current.splice(0);
      queued.forEach((m) => ws.send(JSON.stringify(m)));
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        handleServerMessage(msg);
      } catch (err) {
        console.error('Failed to parse WS message:', err);
      }
    };

    const fallbackToP2P = () => {
      if (didOpen || useP2PRef.current) return;
      useP2PRef.current = true;
      socketRef.current = null;
      const queued = pendingMsgsRef.current.splice(0);
      if (queued.length > 0) {
        const client = getOrCreateP2PClient();
        queued.forEach((m) => client.send(m));
      }
    };

    ws.onerror = () => {
      fallbackToP2P();
    };

    ws.onclose = () => {
      socketRef.current = null;
      prevRoomStatusRef.current = null;
      fallbackToP2P();
    };

    return ws;
  }, [getOrCreateP2PClient, handleServerMessage]);

  // Send message helper (routes to WebSocket or Serverless WebRTC P2P)
  const sendWsMessage = useCallback(
    (msg: ClientMessage) => {
      if (useP2PRef.current) {
        getOrCreateP2PClient().send(msg);
        return;
      }

      const ws = socketRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
        return;
      }

      pendingMsgsRef.current.push(msg);
      connectSocket();
    },
    [connectSocket, getOrCreateP2PClient]
  );

  // Reset match to initial state
  const resetGame = useCallback((newSize?: BoardSize) => {
    const size = newSize ?? settings.boardSize;

    clearWinRevealTimer();
    setBoard(createEmptyBoard(size));
    setCurrentPlayer('black');
    setStonesLeft(1);
    setMoves([]);
    setRedoStack([]);
    setIsGameOver(false);
    setWinResult(null);
    setIsWinModalOpen(false);
    setSelectedCoord(null);
    setHintSpot(null);
    setHintReason(null);
    setSliceFilter({ axis: 'all', index: 0 });
    setIsAiThinking(false);
    setClocks({
      black: { turnTime: 30, mainTime: 120 },
      white: { turnTime: 30, mainTime: 120 },
    });
  }, [settings.boardSize, clearWinRevealTimer]);

  // Local Clock Timer Loop (Offline / AI / Local play — only runs while actively in-game)
  useEffect(() => {
    if (currentView !== 'game' || isOnline || isGameOver || isSettingsOpen) return;

    const timer = setInterval(() => {
      setClocks((prev) => {
        const cp = currentPlayer;
        const currentClock = { ...prev[cp] };

        // 30s turn buffer first; then burns 120s main bank
        if (currentClock.turnTime > 0) {
          currentClock.turnTime -= 1;
        } else if (currentClock.mainTime > 0) {
          currentClock.mainTime -= 1;
        }

        // Check timeout
        if (currentClock.mainTime <= 0) {
          clearInterval(timer);
          const winner: Player = cp === 'black' ? 'white' : 'black';
          setIsGameOver(true);
          const timeoutResult: WinResult = {
            winner,
            directionName: '시간 초과 승리 (Timeout)',
          };
          setWinResult(timeoutResult);
          setIsWinModalOpen(true);
          soundManager.playWin();
        }

        return {
          ...prev,
          [cp]: currentClock,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentView, isOnline, isGameOver, isSettingsOpen, currentPlayer]);

  // Core stone placement action (executed by both user and AI)
  const placeStone = useCallback((x: number, y: number, z: number) => {
    if (isGameOver) return;

    // Online Multiplayer Move
    if (isOnline && onlineRoomState) {
      if (mySlot !== currentPlayer) {
        // Not this player's turn
        return;
      }
      sendWsMessage({
        type: 'PLACE_STONE',
        payload: { roomId: onlineRoomState.roomId, x, y, z },
      });
      return;
    }

    // Local / Offline Move
    if (board[x][y][z] !== null) return;

    soundManager.playStonePlace(currentPlayer);

    const nextBoard = cloneBoard(board);
    nextBoard[x][y][z] = currentPlayer;
    setBoard(nextBoard);

    const newMove: Move = {
      id: Date.now() + Math.random(),
      player: currentPlayer,
      x,
      y,
      z,
      moveNumber: moves.length + 1,
      subMoveIndex: stonesLeft,
      timestamp: Date.now(),
    };
    setMoves((prev) => [...prev, newMove]);
    setRedoStack([]); // Clear redo on new move
    setHintSpot(null);
    setHintReason(null);

    // Win check
    const win = checkWinAt(nextBoard, x, y, z, currentPlayer, settings.boardSize, settings.winCount);
    if (win) {
      setIsGameOver(true);
      setWinResult(win);
      triggerWinDisplay(win);
      soundManager.playWin();
      return;
    }

    // Draw check: if all positions on the board are occupied
    const totalSpots = Math.pow(settings.boardSize, 3);
    if (moves.length + 1 >= totalSpots) {
      setIsGameOver(true);
      setWinResult({
        isDraw: true,
        winner: 'draw',
      });
      setIsWinModalOpen(true);
      soundManager.playDraw();
      return;
    }

    // Advance turn rule
    if (settings.turnRule === 'connect2') {
      const nextStonesLeft = stonesLeft - 1;
      if (nextStonesLeft <= 0) {
        const nextP: Player = currentPlayer === 'black' ? 'white' : 'black';
        setCurrentPlayer(nextP);
        setStonesLeft(2); // subsequent turns get 2 stones
        // Reset 30s turn buffer for incoming player
        setClocks((prev) => ({
          ...prev,
          [nextP]: { ...prev[nextP], turnTime: 30 },
        }));
      } else {
        setStonesLeft(nextStonesLeft);
      }
    } else {
      // Standard 1-stone alternate
      const nextP: Player = currentPlayer === 'black' ? 'white' : 'black';
      setCurrentPlayer(nextP);
      setStonesLeft(1);
      setClocks((prev) => ({
        ...prev,
        [nextP]: { ...prev[nextP], turnTime: 30 },
      }));
    }
  }, [
    board,
    currentPlayer,
    isGameOver,
    isOnline,
    onlineRoomState,
    mySlot,
    sendWsMessage,
    moves.length,
    settings.boardSize,
    settings.turnRule,
    settings.winCount,
    stonesLeft,
    triggerWinDisplay,
  ]);

  const isSpectator = isOnline && (mySlot === 'spectator' || mySlot === null);
  const isHumanTurn =
    !isGameOver &&
    !isAiThinking &&
    !isSpectator &&
    (isOnline
      ? mySlot === currentPlayer
      : !(settings.gameMode === 'pve' && currentPlayer === settings.aiPlayer));

  // Step 1: Select a 3D intersection on tap/click before confirming placement
  const handleSelectCoord = useCallback((coord: Coord3D | null) => {
    if (!coord) {
      setSelectedCoord(null);
      return;
    }
    if (!isHumanTurn) return;
    if (board[coord.x]?.[coord.y]?.[coord.z] !== null) return;

    soundManager.playClick();
    setSelectedCoord(coord);
  }, [isHumanTurn, board]);

  // Step 2: Confirm placement via the dedicated bottom "착수하기" button (or Enter)
  const handleConfirmPlaceStone = useCallback(() => {
    if (!selectedCoord || !isHumanTurn) return;
    const { x, y, z } = selectedCoord;
    if (board[x]?.[y]?.[z] !== null) {
      setSelectedCoord(null);
      return;
    }
    setSelectedCoord(null);
    placeStone(x, y, z);
  }, [selectedCoord, isHumanTurn, board, placeStone]);

  // Clear selected coordinate if it becomes occupied, hidden by slice filter, or match ends
  useEffect(() => {
    if (!selectedCoord) return;
    if (currentView !== 'game' || isGameOver) {
      setSelectedCoord(null);
      return;
    }
    if (board[selectedCoord.x]?.[selectedCoord.y]?.[selectedCoord.z] !== null) {
      setSelectedCoord(null);
      return;
    }
    if (sliceFilter.axis !== 'all') {
      const visible =
        (sliceFilter.axis === 'y' && selectedCoord.y === sliceFilter.index) ||
        (sliceFilter.axis === 'z' && selectedCoord.z === sliceFilter.index) ||
        (sliceFilter.axis === 'x' && selectedCoord.x === sliceFilter.index);
      if (!visible) {
        setSelectedCoord(null);
      }
    }
  }, [selectedCoord, currentView, isGameOver, board, sliceFilter]);

  // Keyboard shortcuts: Enter to confirm placement, Escape to cancel selection
  useEffect(() => {
    const anyModalOpen =
      isWinModalOpen ||
      isSettingsOpen ||
      isHistoryOpen ||
      isOnlineLobbyOpen;
    if (currentView !== 'game' || anyModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Enter' && selectedCoord && isHumanTurn) {
        e.preventDefault();
        handleConfirmPlaceStone();
      } else if (e.key === 'Escape' && selectedCoord) {
        setSelectedCoord(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentView,
    isWinModalOpen,
    isSettingsOpen,
    isHistoryOpen,
    isOnlineLobbyOpen,
    selectedCoord,
    isHumanTurn,
    handleConfirmPlaceStone,
  ]);

  // Ref to always access current state in AI effect without stale closures
  const stateRef = useRef({
    board,
    currentPlayer,
    isGameOver,
    settings,
    placeStone,
    isOnline,
  });
  useEffect(() => {
    stateRef.current = {
      board,
      currentPlayer,
      isGameOver,
      settings,
      placeStone,
      isOnline,
    };
  });

  // AI Execution Loop (Offline & In-Game only)
  useEffect(() => {
    if (currentView !== 'game' || isGameOver || isOnline) return;

    const isAiTurn = settings.gameMode === 'pve' && currentPlayer === settings.aiPlayer;

    if (isAiTurn) {
      setIsAiThinking(true);
      const timer = setTimeout(() => {
        const { board: currentBoard, currentPlayer: p, settings: s, placeStone: executeMove } = stateRef.current;
        const aiMove = getAIMove(currentBoard, p, s.aiDifficulty, s.boardSize, s.winCount);

        setIsAiThinking(false);
        if (aiMove) {
          executeMove(aiMove.x, aiMove.y, aiMove.z);
        }
      }, 550);

      return () => {
        clearTimeout(timer);
        setIsAiThinking(false);
      };
    } else {
      setIsAiThinking(false);
    }
  }, [
    currentView,
    currentPlayer,
    isGameOver,
    isOnline,
    settings.gameMode,
    settings.aiPlayer,
    settings.aiDifficulty,
    stonesLeft,
    moves.length,
  ]);

  // Undo Action (Disabled during Online)
  const handleUndo = useCallback(() => {
    if (isOnline || moves.length === 0 || isAiThinking) return;

    soundManager.playUndo();

    let undoCount = 1;
    if (settings.gameMode === 'pve' && moves.length >= 2) {
      const lastMove = moves[moves.length - 1];
      if (lastMove.player === settings.aiPlayer) {
        let aiStreak = 0;
        for (let i = moves.length - 1; i >= 0; i--) {
          if (moves[i].player === settings.aiPlayer) aiStreak++;
          else break;
        }
        undoCount = aiStreak + 1;
      }
    }

    const remainingMoves = moves.slice(0, Math.max(0, moves.length - undoCount));
    const poppedMoves = moves.slice(Math.max(0, moves.length - undoCount));

    const newBoard = createEmptyBoard(settings.boardSize);
    remainingMoves.forEach((m) => {
      newBoard[m.x][m.y][m.z] = m.player;
    });

    setBoard(newBoard);
    setMoves(remainingMoves);
    setRedoStack((prev) => [...poppedMoves.reverse(), ...prev]);
    setIsGameOver(false);
    setWinResult(null);
    setIsWinModalOpen(false);
    setSelectedCoord(null);
    setHintSpot(null);
    setHintReason(null);

    // Calculate current turn player & stonesLeft
    if (remainingMoves.length === 0) {
      setCurrentPlayer('black');
      setStonesLeft(1);
    } else {
      if (settings.turnRule === 'connect2') {
        const countAfterFirst = remainingMoves.length - 1;
        const turnGroup = Math.floor(countAfterFirst / 2);
        const subIndex = countAfterFirst % 2;

        const playerForGroup = turnGroup % 2 === 0 ? 'white' : 'black';
        if (subIndex === 0) {
          setCurrentPlayer(playerForGroup);
          setStonesLeft(1);
        } else {
          setCurrentPlayer(playerForGroup === 'black' ? 'white' : 'black');
          setStonesLeft(2);
        }
      } else {
        const last = remainingMoves[remainingMoves.length - 1];
        setCurrentPlayer(last.player === 'black' ? 'white' : 'black');
        setStonesLeft(1);
      }
    }
  }, [moves, isOnline, isAiThinking, settings.gameMode, settings.aiPlayer, settings.boardSize, settings.turnRule]);

  // Redo Action
  const handleRedo = useCallback(() => {
    if (isOnline || redoStack.length === 0 || isAiThinking || isGameOver) return;

    const nextMove = redoStack[0];
    const newRedo = redoStack.slice(1);
    setRedoStack(newRedo);

    placeStone(nextMove.x, nextMove.y, nextMove.z);
  }, [isOnline, redoStack, isAiThinking, isGameOver, placeStone]);

  // AI Hint Request
  const handleRequestHint = useCallback(() => {
    if (isGameOver || isAiThinking) return;
    const hint = getHintMove(board, currentPlayer, settings.boardSize, settings.winCount);
    if (hint) {
      setHintSpot(hint.coord);
      setHintReason(hint.reason);
      soundManager.playClick();
    }
  }, [board, currentPlayer, isGameOver, isAiThinking, settings.boardSize, settings.winCount]);

  // Settings Update Handler
  const handleUpdateSettings = (newSettings: Partial<GameSettings>) => {
    try {
      if (newSettings.blackStoneCostume) {
        localStorage.setItem('gomoku_black_costume', newSettings.blackStoneCostume);
      }
      if (newSettings.whiteStoneCostume) {
        localStorage.setItem('gomoku_white_costume', newSettings.whiteStoneCostume);
      }
      if (newSettings.soundEnabled !== undefined) {
        localStorage.setItem('gomoku_sound_enabled', String(newSettings.soundEnabled));
      }
    } catch {
      // ignore storage errors
    }

    const shouldReset =
      (newSettings.boardSize !== undefined && newSettings.boardSize !== settings.boardSize) ||
      (newSettings.turnRule !== undefined && newSettings.turnRule !== settings.turnRule);

    setSettings((prev) => ({ ...prev, ...newSettings }));
    if (shouldReset) {
      resetGame(newSettings.boardSize ?? settings.boardSize);
    }
  };

  // Online Multiplayer Actions
  const handleCreateRoom = (playerName: string, bSize: BoardSize, tRule: TurnRule, role: PlayerSlot) => {
    sendWsMessage({
      type: 'CREATE_ROOM',
      payload: { playerName, boardSize: bSize, turnRule: tRule, role },
    });
  };

  const handleJoinRoom = (roomId: string, playerName: string, role?: PlayerSlot) => {
    sendWsMessage({
      type: 'JOIN_ROOM',
      payload: { roomId, playerName, role },
    });
  };

  const handleToggleReady = () => {
    if (!onlineRoomState) return;
    sendWsMessage({
      type: 'TOGGLE_READY',
      payload: { roomId: onlineRoomState.roomId },
    });
  };

  const handleSendChat = (text: string) => {
    if (!onlineRoomState) return;
    sendWsMessage({
      type: 'SEND_CHAT',
      payload: { roomId: onlineRoomState.roomId, text },
    });
  };

  const handleLeaveRoom = () => {
    if (onlineRoomState) {
      sendWsMessage({
        type: 'LEAVE_ROOM',
        payload: { roomId: onlineRoomState.roomId },
      });
    }
    setIsOnline(false);
    setOnlineRoomState(null);
    setMySlot(null);
    prevRoomStatusRef.current = null;
    setUnreadChatCount(0);
    setLatestChatToast(null);
    resetGame();
    setCurrentView('menu');
  };

  const handleStartGameFromMenu = (
    mode: GameMode,
    options?: { aiDifficulty?: AIDifficulty; aiPlayer?: Player }
  ) => {
    setSettings((prev) => ({
      ...prev,
      gameMode: mode,
      ...(options?.aiDifficulty ? { aiDifficulty: options.aiDifficulty } : {}),
      ...(options?.aiPlayer ? { aiPlayer: options.aiPlayer } : {}),
    }));
    resetGame();
    setCurrentView('game');
  };

  const handleRestart = () => {
    if (isOnline && onlineRoomState) {
      sendWsMessage({
        type: 'REQUEST_REMATCH',
        payload: { roomId: onlineRoomState.roomId },
      });
    } else {
      resetGame();
    }
  };

  const showPlaceBar = currentView === 'game' && !isGameOver;

  const handleReturnToMenu = () => {
    if (isOnline) {
      handleLeaveRoom();
    } else {
      resetGame();
      setCurrentView('menu');
    }
  };

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-[#080c14] select-none">
      {/* 3D WebGL Canvas (Always mounted in background, auto-rotates smoothly when on menu) */}
      <main className="absolute inset-0 z-0">
        <ThreeCanvas
          boardSize={settings.boardSize}
          board={board}
          moves={moves}
          currentPlayer={currentPlayer}
          isGameOver={isGameOver}
          winResult={winResult}
          sliceFilter={sliceFilter}
          gridLinesEnabled={settings.gridLines}
          showCoordinates={settings.showCoordinates}
          autoRotate={currentView === 'menu' ? true : settings.autoRotate}
          cameraPreset={cameraPreset}
          hintSpot={hintSpot}
          selectedCoord={selectedCoord}
          blackStoneCostume={settings.blackStoneCostume}
          whiteStoneCostume={settings.whiteStoneCostume}
          onSelectCoord={handleSelectCoord}
          onHoverCoordChange={setHoveredCoord}
        />
      </main>

      {/* View 1: Main Menu / Start Screen */}
      {currentView === 'menu' && (
        <StartScreen
          settings={settings}
          onOpenSingleplayModal={() => setIsSingleplayModalOpen(true)}
          onOpenOnlineLobby={() => setIsOnlineLobbyOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      )}

      {/* View 2: In-Game HUD (Header, Control Dock, & Standalone Bottom Place Bar) */}
      {currentView === 'game' && (
        <>
          <HeaderBar
            currentPlayer={currentPlayer}
            stonesLeft={stonesLeft}
            turnRule={settings.turnRule}
            gameMode={settings.gameMode}
            settings={settings}
            moveCount={moves.length}
            hoveredCoord={hoveredCoord ?? selectedCoord}
            isAiThinking={isAiThinking}
            isGameOver={isGameOver}
            winResult={winResult}
            isOnline={isOnline}
            onlineRoomCode={onlineRoomState?.roomId || null}
            clocks={clocks}
            blackPlayerName={onlineRoomState?.players.black?.name}
            whitePlayerName={onlineRoomState?.players.white?.name}
            isChatOpen={isChatOpen}
            unreadChatCount={unreadChatCount}
            latestChatToast={latestChatToast}
            onToggleChat={() => setIsChatOpen((prev) => !prev)}
            onReturnToMenu={handleReturnToMenu}
            onReset={() => handleRestart()}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenHistory={() => setIsHistoryOpen(true)}
            onOpenOnlineLobby={() => setIsOnlineLobbyOpen(true)}
          />

          {isOnline && onlineRoomState && (
            <OnlineChatPanel
              isOpen={isChatOpen}
              roomState={onlineRoomState}
              mySlot={mySlot}
              latestToast={latestChatToast}
              onOpen={() => setIsChatOpen(true)}
              onClose={() => setIsChatOpen(false)}
              onSendChat={handleSendChat}
            />
          )}

          {/* Bottom HUD Stack: PlaceStoneBar / Reveal Banner on top, ControlDock at bottom */}
          <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-[880px] pointer-events-none flex flex-col items-center gap-2">
            {showPlaceBar && (
              <PlaceStoneBar
                selectedCoord={selectedCoord}
                currentPlayer={currentPlayer}
                stoneCostume={
                  currentPlayer === 'black'
                    ? settings.blackStoneCostume
                    : settings.whiteStoneCostume
                }
                stonesLeft={stonesLeft}
                turnRule={settings.turnRule}
                gameMode={settings.gameMode}
                isHumanTurn={isHumanTurn}
                isAiThinking={isAiThinking}
                isOnline={isOnline}
                isSpectator={isSpectator}
                onConfirm={handleConfirmPlaceStone}
                onCancelSelection={() => setSelectedCoord(null)}
              />
            )}

            {/* Winning Line Reveal Banner (shown for 2.5s before WinModal opens) */}
            {isWinRevealPending && winResult && !winResult.isDraw && (
              <div className="w-full max-w-[460px] pointer-events-auto animate-fade-in">
                <div className="bg-slate-950/95 border border-blue-500/70 rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-3 h-3 rounded-full bg-blue-400 shadow-[0_0_12px_#3b82f6] animate-pulse shrink-0" />
                    <div className="min-w-0 leading-tight">
                      <span className="text-xs sm:text-sm font-extrabold text-blue-300 block truncate">
                        {winResult.winner === 'black' ? '흑돌' : '백돌'} {winResult.line?.length ?? settings.winCount}목 완성!
                      </span>
                      <span className="text-[11px] text-slate-300 block truncate">
                        파란 선으로 강조된 승리 줄 확인 중 ({winResult.directionName})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearWinRevealTimer();
                      setIsWinModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0"
                  >
                    결과 보기
                  </button>
                </div>
              </div>
            )}

            <ControlDock
              boardSize={settings.boardSize}
              canUndo={!isOnline && moves.length > 0}
              canRedo={!isOnline && redoStack.length > 0}
              isAiThinking={isAiThinking}
              sliceFilter={sliceFilter}
              gridLinesEnabled={settings.gridLines}
              autoRotate={settings.autoRotate}
              cameraPreset={cameraPreset}
              hintReason={hintReason}
              blackStoneCostume={settings.blackStoneCostume}
              whiteStoneCostume={settings.whiteStoneCostume}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onRequestHint={handleRequestHint}
              onSelectSlice={setSliceFilter}
              onSelectCamera={setCameraPreset}
              onToggleGridLines={() => handleUpdateSettings({ gridLines: !settings.gridLines })}
              onToggleAutoRotate={() => handleUpdateSettings({ autoRotate: !settings.autoRotate })}
              onChangeBlackCostume={(c) => handleUpdateSettings({ blackStoneCostume: c })}
              onChangeWhiteCostume={(c) => handleUpdateSettings({ whiteStoneCostume: c })}
            />
          </div>
        </>
      )}

      {/* Modals & Overlays */}
      <WinModal
        winResult={winResult}
        moveCount={moves.length}
        isOpen={isWinModalOpen}
        isOnline={isOnline}
        onClose={() => setIsWinModalOpen(false)}
        onRestart={handleRestart}
        onReturnToMenu={handleReturnToMenu}
        onReturnToRoom={
          isOnline
            ? () => {
                setIsWinModalOpen(false);
                setIsOnlineLobbyOpen(true);
              }
            : undefined
        }
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        moves={moves}
        onClose={() => setIsHistoryOpen(false)}
      />

      <SingleplayLobbyModal
        isOpen={isSingleplayModalOpen}
        settings={settings}
        onClose={() => setIsSingleplayModalOpen(false)}
        onStartGame={(mode, options) => {
          setIsSingleplayModalOpen(false);
          handleStartGameFromMenu(mode, options);
        }}
      />

      <OnlineLobbyModal
        isOpen={isOnlineLobbyOpen}
        roomState={onlineRoomState}
        mySlot={mySlot}
        onClose={() => setIsOnlineLobbyOpen(false)}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onToggleReady={handleToggleReady}
        onSendChat={handleSendChat}
        onLeaveRoom={handleLeaveRoom}
      />

      {errorBanner && (
        <div
          role="alert"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] bg-rose-950/95 border border-rose-500/70 text-rose-100 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-3 text-xs font-semibold animate-fade-in"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-300 hover:text-white font-bold cursor-pointer"
          >
            닫기
          </button>
        </div>
      )}
    </div>
  );
}
