/**
 * Main Menu / Start Screen for 3D Gomoku.
 * Features Singleplayer (PvP / PvE), Online Multiplayer,
 * and a compact top-right gear button for unified Settings & Rules/Guide.
 */

import React from 'react';
import {
  Users,
  Settings,
  Sparkles,
  ChevronRight,
  Swords,
} from 'lucide-react';
import { GameSettings } from '../types/game';

interface StartScreenProps {
  settings: GameSettings;
  onOpenSingleplayModal: () => void;
  onOpenOnlineLobby: () => void;
  onOpenSettings: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  settings,
  onOpenSingleplayModal,
  onOpenOnlineLobby,
  onOpenSettings,
}) => {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-between p-4 sm:p-8 bg-slate-950/60 backdrop-blur-sm select-none animate-fade-in pointer-events-auto overflow-y-auto">
      {/* Top Bar inside Start Screen */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
          <span className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
            3D SPATIAL GOMOKU • {settings.boardSize}×{settings.boardSize}×{settings.boardSize}
          </span>
        </div>

        {/* Compact Top-Right Gear Button (Unified Settings & Rules/Controls) */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="환경 설정 · 규칙 및 조작법"
          aria-label="환경 설정 및 규칙/조작법"
          className="p-2.5 rounded-xl bg-slate-900/85 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/70 shadow-lg transition cursor-pointer group"
        >
          <Settings className="w-5 h-5 group-hover:rotate-45 transition-transform duration-300" />
        </button>
      </div>

      {/* Center Hero Title & Mode Selection */}
      <div className="max-w-2xl mx-auto w-full my-auto py-6 text-center">
        {/* Title Badges */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-xs text-slate-300 font-medium mb-3 shadow-xl">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>13방향 3차원 입체 바둑판</span>
          <span className="text-slate-600">|</span>
          <span className="text-cyan-300 font-mono">Byo-yomi Clock</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 tracking-tight mb-2 drop-shadow-md">
          3D 오목 (GOMOKU)
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-md mx-auto mb-8 font-normal leading-relaxed">
          6×6×6 공간 속에서 펼쳐지는 입체 두뇌 대국. 실시간 층별 투시와 정밀한 물리 렌더링을 경험하세요.
        </p>

        {/* 2 Primary Menu Action Cards (Singleplayer & Multiplayer) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 items-stretch gap-3 sm:gap-4 text-left mb-5">
          {/* 1. 싱글플레이 (Singleplayer) */}
          <button
            type="button"
            onClick={onOpenSingleplayModal}
            className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 hover:from-slate-800 hover:to-slate-900 border border-slate-800 hover:border-cyan-500/50 shadow-xl transition-all duration-200 text-left flex items-start justify-between cursor-pointer group"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
                <Swords className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm sm:text-base text-white">싱글플레이</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-semibold">
                    AI / 2인
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-snug">
                  인공지능 컴퓨터와의 맞대결 또는 한 화면에서 번갈아 두는 2인 대전
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 2. 멀티플레이 (Online Multiplayer) */}
          <button
            type="button"
            onClick={onOpenOnlineLobby}
            className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 hover:from-slate-800 hover:to-slate-900 border border-slate-800 hover:border-indigo-500/50 shadow-xl transition-all duration-200 text-left flex items-start justify-between cursor-pointer group"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm sm:text-base text-white">멀티플레이</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                    온라인 대전
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-snug">
                  방 개설 및 코드로 입장, 30초 턴 + 2분 메인 타이머 시간제한 실시간 대전
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition shrink-0" />
          </button>
        </div>
      </div>

      {/* Bottom Footer Info */}
      <div className="text-center text-[11px] text-slate-400">
        Made with AI · AI로 제작되었습니다
      </div>
    </div>
  );
};
