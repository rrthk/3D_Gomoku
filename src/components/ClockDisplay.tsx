/**
 * Visual Fischer/Byo-yomi Clock Display.
 * Displays 30-second per-turn buffer and 2-minute main bank for each player.
 */

import React from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { Player } from '../types/game';
import { PlayerClock } from '../types/multiplayer';

interface ClockDisplayProps {
  clocks: {
    black: PlayerClock;
    white: PlayerClock;
  };
  currentPlayer: Player;
  isGameOver: boolean;
  blackName?: string;
  whiteName?: string;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const ClockDisplay: React.FC<ClockDisplayProps> = ({
  clocks,
  currentPlayer,
  isGameOver,
  blackName = '흑돌',
  whiteName = '백돌',
}) => {
  const renderPlayerClock = (player: Player, name: string) => {
    const isCurrent = currentPlayer === player && !isGameOver;
    const clock = clocks[player];
    const isOvertime = isCurrent && clock.turnTime <= 0;
    const turnPct = Math.max(0, Math.min(100, (clock.turnTime / 30) * 100));
    const mainPct = Math.max(0, Math.min(100, (clock.mainTime / 120) * 100));

    return (
      <div
        className={`relative p-2.5 sm:p-3 rounded-2xl border transition-all duration-300 w-36 sm:w-44 ${
          isCurrent
            ? player === 'black'
              ? 'bg-slate-950/90 border-amber-500 shadow-lg shadow-amber-500/10'
              : 'bg-slate-900/90 border-sky-400 shadow-lg shadow-sky-400/10'
            : 'bg-slate-950/60 border-slate-800/80 opacity-75'
        }`}
      >
        {/* Player Header */}
        <div className="flex items-center justify-between gap-1 mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`w-3 h-3 rounded-full border shrink-0 ${
                player === 'black'
                  ? 'bg-neutral-900 border-neutral-600'
                  : 'bg-white border-slate-300 shadow-sm'
              }`}
            />
            <span className="text-xs font-bold truncate text-slate-200">
              {name}
            </span>
          </div>

          {isCurrent && (
            <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-emerald-500/20 text-emerald-400 shrink-0">
              생각 중
            </span>
          )}
        </div>

        {/* 1. Main Bank Time (2분 메인 시간) */}
        <div className="flex items-baseline justify-between mb-1">
          <span className="text-[10px] text-slate-400 font-medium">메인 시간</span>
          <span
            className={`font-mono text-sm sm:text-base font-extrabold ${
              clock.mainTime <= 20
                ? 'text-rose-400 animate-pulse'
                : isOvertime
                ? 'text-amber-400'
                : 'text-white'
            }`}
          >
            {formatTime(clock.mainTime)}
          </span>
        </div>

        {/* Main Bank Progress bar */}
        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              clock.mainTime <= 20
                ? 'bg-rose-500'
                : clock.mainTime <= 60
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${mainPct}%` }}
          />
        </div>

        {/* 2. Turn Buffer (30초 턴 시간) */}
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-slate-400 text-[10px] flex items-center gap-1">
            <Clock className="w-2.5 h-2.5 text-sky-400" />
            <span>턴 시간</span>
          </span>
          <span
            className={`font-mono font-bold ${
              clock.turnTime > 0
                ? isCurrent
                  ? 'text-cyan-300'
                  : 'text-slate-400'
                : 'text-rose-400'
            }`}
          >
            {clock.turnTime > 0 ? `${clock.turnTime}초` : '소진됨'}
          </span>
        </div>

        {/* Turn buffer bar */}
        <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              clock.turnTime > 10
                ? 'bg-cyan-400'
                : clock.turnTime > 0
                ? 'bg-amber-400'
                : 'bg-slate-700'
            }`}
            style={{ width: `${turnPct}%` }}
          />
        </div>

        {/* Overtime Alert Badge */}
        {isOvertime && (
          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-rose-300 bg-rose-950/60 border border-rose-800/80 px-1.5 py-0.5 rounded-md leading-none">
            <AlertTriangle className="w-3 h-3 shrink-0 text-rose-400" />
            <span className="truncate">초과 시간(메인) 차감 중!</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex items-center gap-2 pointer-events-auto">
      {renderPlayerClock('black', blackName)}
      <div className="text-slate-600 font-bold text-xs">VS</div>
      {renderPlayerClock('white', whiteName)}
    </div>
  );
};
