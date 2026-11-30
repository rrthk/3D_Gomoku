/**
 * Minimal, clean top header bar with turn badge, coordinate inspector, and quick actions.
 */

import React from 'react';
import {
  Settings,
  History,
  Bot,
  User,
  RotateCcw,
  Users,
  Home,
  MessageSquare,
} from 'lucide-react';
import { Coord3D, GameMode, GameSettings, Player, TurnRule, WinResult } from '../types/game';
import { ChatMessage, PlayerClock } from '../types/multiplayer';
import { formatCoordDetailed } from '../game/rules';
import { ClockDisplay } from './ClockDisplay';

interface HeaderBarProps {
  currentPlayer: Player;
  stonesLeft: number;
  turnRule: TurnRule;
  gameMode: GameMode;
  settings: GameSettings;
  moveCount: number;
  hoveredCoord: Coord3D | null;
  isAiThinking: boolean;
  isGameOver: boolean;
  winResult: WinResult | null;
  isOnline: boolean;
  onlineRoomCode: string | null;
  clocks: { black: PlayerClock; white: PlayerClock };
  blackPlayerName?: string;
  whitePlayerName?: string;
  isChatOpen?: boolean;
  unreadChatCount?: number;
  latestChatToast?: ChatMessage | null;
  onToggleChat?: () => void;
  onReturnToMenu?: () => void;
  onReset: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onOpenOnlineLobby: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  currentPlayer,
  gameMode,
  settings,
  hoveredCoord,
  isGameOver,
  isOnline,
  onlineRoomCode,
  clocks,
  blackPlayerName,
  whitePlayerName,
  isChatOpen = false,
  unreadChatCount = 0,
  latestChatToast = null,
  onToggleChat,
  onReturnToMenu,
  onReset,
  onOpenSettings,
  onOpenHistory,
  onOpenOnlineLobby,
}) => {
  return (
    <header className="absolute top-0 left-0 right-0 z-30 pointer-events-none p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
      {/* Left: App Title & Game Mode Pill */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <div className="bg-slate-900/85 border border-slate-700/60 shadow-lg px-3.5 py-1.5 rounded-xl flex items-center gap-2.5">
          <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-cyan-400' : 'bg-emerald-400'}`} />
          <span className="font-bold text-sm tracking-wide text-white">
            3D 오목 <span className="text-xs text-slate-400 font-normal">({settings.boardSize}×{settings.boardSize}×{settings.boardSize})</span>
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            {isOnline ? (
              <span className="text-cyan-300 font-mono font-bold flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>방: {onlineRoomCode}</span>
              </span>
            ) : gameMode === 'pve' ? (
              <>
                <Bot className="w-3.5 h-3.5 text-cyan-400" />
                <span>AI 대전 ({settings.aiDifficulty === 'easy' ? '초급' : settings.aiDifficulty === 'medium' ? '중급' : '고급'})</span>
              </>
            ) : (
              <>
                <User className="w-3.5 h-3.5 text-amber-400" />
                <span>2인 대전</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Center: ClockDisplay (Byo-yomi 30s + 2m main bank) */}
      <div className="pointer-events-auto flex items-center gap-2">
        <ClockDisplay
          clocks={clocks}
          currentPlayer={currentPlayer}
          isGameOver={isGameOver}
          blackName={blackPlayerName || '흑돌'}
          whiteName={whitePlayerName || '백돌'}
        />

        {/* Hovered Coordinate Live Inspector */}
        {hoveredCoord && (
          <div className="hidden lg:flex items-center gap-1.5 bg-slate-900/90 border border-slate-700/70 px-3 py-2 rounded-xl text-xs font-mono text-cyan-300 shadow-lg">
            <span>{formatCoordDetailed(hoveredCoord)}</span>
          </div>
        )}
      </div>

      {/* Right: Quick Action Controls */}
      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5 pointer-events-auto max-w-full">
        {/* Online Multiplayer Chat Toggle Button */}
        {isOnline && onToggleChat && (
          <button
            onClick={onToggleChat}
            title={isChatOpen ? '채팅창 닫기' : '채팅창 열기'}
            aria-label="대국 채팅창 열기/닫기"
            className={`relative p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition shadow-lg cursor-pointer ${
              isChatOpen
                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/60 text-slate-300 hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">채팅</span>
            {!isChatOpen && unreadChatCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </button>
        )}

        {/* Online Multiplayer Lobby Button */}
        <button
          onClick={onOpenOnlineLobby}
          title={isOnline ? '대국실 로비 / 방 정보' : '실시간 온라인 대전'}
          className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition shadow-lg cursor-pointer ${
            isOnline
              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
              : 'bg-cyan-950/80 hover:bg-cyan-900/80 border-cyan-700/60 text-cyan-300 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4 text-cyan-400" />
          <span>{isOnline ? '대국실' : '온라인'}</span>
        </button>

        <button
          onClick={onOpenHistory}
          title="기보 수순 보기"
          className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white transition shadow-lg flex items-center gap-1.5 text-xs font-medium cursor-pointer"
        >
          <History className="w-4 h-4 text-amber-400" />
          <span className="hidden sm:inline">기보</span>
        </button>

        {onReturnToMenu && (
          <button
            onClick={onReturnToMenu}
            title="시작 화면(메인 메뉴)으로 돌아가기"
            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white transition shadow-lg flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <Home className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">메뉴</span>
          </button>
        )}

        <button
          onClick={onReset}
          title="게임 재시작"
          className="p-2 rounded-xl bg-rose-950/80 hover:bg-rose-900/80 border border-rose-700/60 text-rose-300 hover:text-rose-100 transition shadow-lg flex items-center gap-1 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>재시작</span>
        </button>

        {/* Compact Top-Right Gear Button (Unified Settings & Rules/Controls) */}
        <button
          onClick={onOpenSettings}
          title="환경 설정 · 규칙 및 조작법"
          aria-label="환경 설정 및 규칙/조작법"
          className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white transition shadow-lg cursor-pointer"
        >
          <Settings className="w-4 h-4 text-slate-300" />
        </button>
      </div>

      {/* Mobile-only inline chat toast directly below HeaderBar (never overlaps clocks or buttons) */}
      {isOnline && !isChatOpen && latestChatToast && onToggleChat && (
        <button
          type="button"
          onClick={onToggleChat}
          className="sm:hidden pointer-events-auto max-w-[90vw] bg-slate-950/95 border border-cyan-500/50 rounded-full px-3 py-1.5 shadow-xl flex items-center gap-1.5 text-left animate-fade-in cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="text-xs truncate">
            {latestChatToast.sender !== '시스템' && (
              <strong
                className={`mr-1 ${
                  latestChatToast.slot === 'black'
                    ? 'text-amber-400'
                    : latestChatToast.slot === 'white'
                    ? 'text-sky-400'
                    : 'text-emerald-400'
                }`}
              >
                {latestChatToast.sender}:
              </strong>
            )}
            <span className="text-slate-200">{latestChatToast.text}</span>
          </span>
        </button>
      )}
    </header>
  );
};
