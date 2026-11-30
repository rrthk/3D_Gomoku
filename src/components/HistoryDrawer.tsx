/**
 * Move History Drawer with 3D coordinate notation and time log.
 */

import React from 'react';
import { X, History } from 'lucide-react';
import { Move } from '../types/game';
import { formatCoordDetailed } from '../game/rules';

interface HistoryDrawerProps {
  isOpen: boolean;
  moves: Move[];
  onClose: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  moves,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-slate-900/95 border-l border-slate-800 shadow-2xl p-5 flex flex-col backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-white text-base">기보 및 수순 기록</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Stats summary */}
      <div className="py-3 flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80">
        <span>총 착수 수: <b className="text-white font-mono">{moves.length}수</b></span>
        <span>
          흑: <b className="text-amber-400 font-mono">{moves.filter(m => m.player === 'black').length}</b> / 
          백: <b className="text-sky-400 font-mono">{moves.filter(m => m.player === 'white').length}</b>
        </span>
      </div>

      {/* Move list */}
      <div className="flex-1 overflow-y-auto py-3 space-y-2 pr-1">
        {moves.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-xs text-slate-500">
            아직 착수된 기록이 없습니다.
          </div>
        ) : (
          moves.map((move, index) => {
            const isBlack = move.player === 'black';
            const isLatest = index === moves.length - 1;

            return (
              <div
                key={move.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between transition ${
                  isLatest
                    ? 'bg-slate-800/80 border-amber-500/40 text-white'
                    : 'bg-slate-950/40 border-slate-800/80 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono font-bold text-slate-500 w-6">
                    #{index + 1}
                  </span>
                  <div
                    className={`w-3.5 h-3.5 rounded-full border shadow-sm ${
                      isBlack
                        ? 'bg-neutral-900 border-neutral-600'
                        : 'bg-white border-slate-300'
                    }`}
                  />
                  <div>
                    <span className="text-xs font-mono font-semibold block text-slate-200">
                      {formatCoordDetailed(move)}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {isBlack ? '흑돌' : '백돌'} 착수
                    </span>
                  </div>
                </div>

                {isLatest && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/40">
                    최신
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-slate-800 text-center">
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
        >
          닫기
        </button>
      </div>
    </div>
  );
};
