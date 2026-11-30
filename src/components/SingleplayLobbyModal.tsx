/**
 * Singleplayer Mode Selection & Setup Modal.
 * Opens as a dedicated modal window from the Start Screen, mirroring OnlineLobbyModal,
 * offering AI Match configuration (difficulty & stone color) and 2-Player Local Pass & Play.
 */

import React, { useEffect, useState } from 'react';
import { X, Swords, Bot, User, Play } from 'lucide-react';
import { AIDifficulty, GameMode, GameSettings, Player } from '../types/game';

interface SingleplayLobbyModalProps {
  isOpen: boolean;
  settings: GameSettings;
  onClose: () => void;
  onStartGame: (mode: GameMode, options?: { aiDifficulty?: AIDifficulty; aiPlayer?: Player }) => void;
}

export const SingleplayLobbyModal: React.FC<SingleplayLobbyModalProps> = ({
  isOpen,
  settings,
  onClose,
  onStartGame,
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<AIDifficulty>(settings.aiDifficulty);
  const [selectedAiColor, setSelectedAiColor] = useState<Player>(settings.aiPlayer);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedDifficulty(settings.aiDifficulty);
    setSelectedAiColor(settings.aiPlayer);
  }, [isOpen, settings.aiDifficulty, settings.aiPlayer]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ruleLabel = settings.turnRule === 'connect2' ? '연속 2수 룰' : '정통 1수 룰';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="singleplay-modal-title"
        className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl p-5 sm:p-6 max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="singleplay-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
                싱글플레이 대국 선택
              </h3>
              <p className="text-xs text-slate-400 truncate">
                {settings.boardSize}×{settings.boardSize}×{settings.boardSize} 보드 · {ruleLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-5 text-xs">
          {/* Section 1: AI Match Setup */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-400" />
                <span>AI 대전 설정</span>
              </span>
              <span className="text-[11px] text-slate-400">인공지능과 1:1 대결</span>
            </div>

            {/* Difficulty selector */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5">AI 난이도</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'easy', label: '초급', desc: '입문 추천' },
                    { id: 'medium', label: '중급', desc: '균형 잡힌 수읽기' },
                    { id: 'hard', label: '고급', desc: '심층 전략 탐색' },
                  ] as const
                ).map((lvl) => (
                  <button
                    type="button"
                    key={lvl.id}
                    onClick={() => setSelectedDifficulty(lvl.id)}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                      selectedDifficulty === lvl.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <span className="block text-xs font-bold">{lvl.label}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{lvl.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Color selector */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5">내 돌 색상 (선공 / 후공)</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAiColor('white')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    selectedAiColor === 'white'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-neutral-900 border border-neutral-500 inline-block" />
                  <span>내가 흑돌 (선공)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAiColor('black')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    selectedAiColor === 'black'
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white border border-slate-300 inline-block" />
                  <span>내가 백돌 (후공)</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onStartGame('pve', {
                  aiDifficulty: selectedDifficulty,
                  aiPlayer: selectedAiColor,
                })
              }
              className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-500 hover:to-sky-500 text-white font-bold text-sm shadow-lg shadow-cyan-950/60 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>AI 대전 시작</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-[11px] font-medium text-slate-500">또는</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          {/* Section 2: 2P Local Match */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <User className="w-4 h-4 text-amber-400" />
                <span>2인 로컬 대전 (Pass &amp; Play)</span>
              </span>
              <span className="text-[11px] text-slate-400">한 기기에서 번갈아 착수</span>
            </div>

            <button
              type="button"
              onClick={() => onStartGame('pvp')}
              className="w-full py-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-100 hover:text-white border border-slate-700/80 hover:border-amber-400/50 font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <User className="w-4 h-4 text-amber-400" />
              <span>2인 로컬 대전 시작</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
