/**
 * Victory Modal with Confetti Celebration and Match Recap.
 */

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Eye, Sparkles, Scale, Home, Users } from 'lucide-react';
import { WinResult } from '../types/game';

interface WinModalProps {
  winResult: WinResult | null;
  moveCount: number;
  isOpen: boolean;
  isOnline?: boolean;
  onClose: () => void;
  onRestart: () => void;
  onReturnToMenu?: () => void;
  onReturnToRoom?: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  winResult,
  moveCount,
  isOpen,
  isOnline = false,
  onClose,
  onRestart,
  onReturnToMenu,
  onReturnToRoom,
}) => {
  useEffect(() => {
    if (isOpen && winResult && !winResult.isDraw) {
      // Confetti burst on win
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: winResult.winner === 'black' ? ['#f59e0b', '#fbbf24', '#d97706', '#ffffff'] : ['#38bdf8', '#60a5fa', '#3b82f6', '#ffffff'],
        });
      } catch {
        // Fallback
      }
    }
  }, [isOpen, winResult]);

  if (!isOpen || !winResult) return null;

  const isDraw = Boolean(winResult.isDraw);
  const isBlack = winResult.winner === 'black';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl text-center">
        {/* Header Icon */}
        <div
          className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg ${
            isDraw
              ? 'bg-slate-700/30 border border-slate-600/50 text-slate-300'
              : 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
          }`}
        >
          {isDraw ? (
            <Scale className="w-8 h-8 text-sky-400" />
          ) : (
            <Trophy className="w-8 h-8 animate-bounce" />
          )}
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-xs text-slate-300 font-medium mb-2 border border-slate-700">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>{isDraw ? '대국 종료' : '승리 선언'}</span>
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
          {isDraw ? (
            <span className="text-slate-200">무승부 (Draw)!</span>
          ) : isBlack ? (
            <span className="text-amber-400">흑돌(Black) 승리!</span>
          ) : (
            <span className="text-sky-400">백돌(White) 승리!</span>
          )}
        </h2>

        {/* Description */}
        <p className="text-sm text-slate-300 mb-6">
          {isDraw ? (
            <span>모든 판의 칸이 가득 채워졌으나 5목이 완성되지 않았습니다.</span>
          ) : (
            <>
              <span className="font-semibold text-emerald-400">{winResult.directionName}</span>으로 멋진 오목을 완성했습니다!
            </>
          )}
        </p>

        {/* Match Statistics */}
        <div className="grid grid-cols-2 gap-3 mb-6 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-left">
          <div>
            <span className="text-xs text-slate-400 block mb-0.5">총 수순</span>
            <span className="text-lg font-bold font-mono text-white">{moveCount}수</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block mb-0.5">
              {isDraw ? '대국 결과' : '완성 라인'}
            </span>
            <span className="text-lg font-bold font-mono text-emerald-400">
              {isDraw ? '판 전체 완료' : `${winResult.line?.length ?? 5}목 완성`}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <button
              onClick={onRestart}
              className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isOnline ? '재대국 신청' : '새 게임 시작'}</span>
            </button>

            {isOnline && onReturnToRoom && (
              <button
                onClick={onReturnToRoom}
                className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm shadow-lg shadow-cyan-950 flex items-center justify-center gap-2 transition"
              >
                <Users className="w-4 h-4" />
                <span>대국실(방)로 복귀</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            {onReturnToMenu && (
              <button
                onClick={onReturnToMenu}
                className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center justify-center gap-2 transition"
              >
                <Home className="w-4 h-4 text-sky-400" />
                <span>시작화면으로</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-medium text-xs border border-slate-800 flex items-center justify-center gap-2 transition"
            >
              <Eye className="w-4 h-4" />
              <span>판 검토하기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
