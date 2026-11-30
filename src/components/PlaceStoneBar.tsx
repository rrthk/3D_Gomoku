/**
 * Standalone Bottom Placement Bar (outside the ControlDock).
 * Allows players on both mobile and desktop to first pick a 3D grid position,
 * inspect it freely, and then press the dedicated "착수하기" button to confirm.
 */

import React from 'react';
import { Check, X, Crosshair, Clock, Bot } from 'lucide-react';
import { Coord3D, GameMode, Player, StoneCostume, TurnRule } from '../types/game';
import { formatCoordDetailed } from '../game/rules';
import { StoneCostumeIcon } from './StoneCostumeIcon';

interface PlaceStoneBarProps {
  selectedCoord: Coord3D | null;
  currentPlayer: Player;
  stoneCostume?: StoneCostume;
  stonesLeft: number;
  turnRule: TurnRule;
  gameMode: GameMode;
  isHumanTurn: boolean;
  isAiThinking: boolean;
  isOnline: boolean;
  isSpectator: boolean;
  onConfirm: () => void;
  onCancelSelection: () => void;
}

export const PlaceStoneBar: React.FC<PlaceStoneBarProps> = ({
  selectedCoord,
  currentPlayer,
  stoneCostume = 'sphere',
  stonesLeft,
  turnRule,
  gameMode,
  isHumanTurn,
  isAiThinking,
  isOnline,
  isSpectator,
  onConfirm,
  onCancelSelection,
}) => {
  const isBlack = currentPlayer === 'black';
  const canConfirm = Boolean(selectedCoord) && isHumanTurn && !isAiThinking && !isSpectator;

  let statusTitle = '위치 선택 대기';
  let statusDetail = '격자점을 탭하여 놓을 위치를 선택하세요';

  if (isSpectator) {
    statusTitle = '관전 모드';
    statusDetail = '플레이어들의 대국을 관전 중입니다';
  } else if (!isHumanTurn || isAiThinking) {
    statusTitle = gameMode === 'pve' && !isOnline ? 'AI 차례' : '상대방 차례';
    statusDetail = isAiThinking ? 'AI가 최적의 수를 계산 중입니다...' : '상대방의 착수를 기다리고 있습니다';
  } else if (selectedCoord) {
    statusTitle = '선택된 좌표';
    statusDetail = formatCoordDetailed(selectedCoord);
  }

  return (
    <div className="w-full max-w-[520px] pointer-events-auto">
      <div className="bg-slate-950/95 border border-slate-700/90 rounded-2xl shadow-2xl px-3.5 py-2 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5">
        {/* Left: Selected Coordinate / Guidance */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              selectedCoord && isHumanTurn
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {isAiThinking ? (
              <Bot className="w-4 h-4 text-cyan-400" />
            ) : !isHumanTurn ? (
              <Clock className="w-4 h-4 text-slate-400" />
            ) : (
              <Crosshair className="w-4 h-4" />
            )}
          </div>

          <div className="min-w-0 flex-1 leading-tight">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
              {statusTitle}
            </span>
            <span
              className={`text-xs sm:text-sm font-bold block truncate ${
                selectedCoord && isHumanTurn ? 'font-mono text-cyan-300' : 'text-slate-300'
              }`}
            >
              {statusDetail}
            </span>
          </div>
        </div>

        {/* Right: Cancel + Confirm Place Stone Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          {selectedCoord && isHumanTurn && !isAiThinking && (
            <button
              type="button"
              onClick={onCancelSelection}
              title="선택 취소"
              aria-label="선택 취소"
              className="w-9 h-10 sm:w-10 sm:h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm}
            className={`h-10 sm:h-11 px-4 sm:px-5 rounded-xl font-extrabold text-sm flex items-center gap-2 transition shadow-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              canConfirm
                ? isBlack
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/20'
                  : 'bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 shadow-cyan-500/20'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            <StoneCostumeIcon costume={stoneCostume} player={currentPlayer} className="w-4 h-4 shrink-0" />
            <span>착수하기</span>
            {canConfirm && turnRule === 'connect2' && (
              <span className="text-[11px] font-mono opacity-80 hidden sm:inline">
                ({stonesLeft})
              </span>
            )}
            <Check className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
