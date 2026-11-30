/**
 * Unified Settings & Guide Modal for Game Rules, AI Difficulty,
 * Board Dimensions, Stone Costumes, Display, and How to Play.
 */

import React, { useState } from 'react';
import {
  X,
  Check,
  Settings,
  Bot,
  User,
  Volume2,
  VolumeX,
  Grid,
  Sparkles,
  HelpCircle,
  Compass,
  MousePointer,
  ShieldCheck,
} from 'lucide-react';
import { AIDifficulty, BoardSize, GameMode, GameSettings, StoneCostume } from '../types/game';
import { STONE_COSTUME_OPTIONS } from '../game/stoneCostumes';
import { StoneCostumeIcon } from './StoneCostumeIcon';

interface SettingsModalProps {
  isOpen: boolean;
  settings: GameSettings;
  onClose: () => void;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'guide'>('settings');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
              {activeTab === 'settings' ? (
                <Settings className="w-5 h-5" />
              ) : (
                <HelpCircle className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {activeTab === 'settings' ? '환경 설정' : '규칙 및 조작법'}
              </h3>
              <p className="text-xs text-slate-400">
                {activeTab === 'settings'
                  ? '대전 룰, 돌 코스튬 및 비주얼 환경 설정'
                  : '13가지 승리 방향, 2수 룰 및 조작 안내'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unified Modal Tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 mt-3.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>환경 설정 & 코스튬</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>규칙 및 조작법</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="py-4 overflow-y-auto flex-1 pr-0.5">
          {activeTab === 'settings' ? (
            <div className="space-y-5 text-sm">
              {/* 1. Game Mode (2P / AI) */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">대전 모드</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'pvp', label: '2인 대전', icon: User, desc: '로컬 번갈아 두기' },
                      { id: 'pve', label: 'AI 대전', icon: Bot, desc: '컴퓨터와 승부' },
                    ] as const
                  ).map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdateSettings({ gameMode: item.id as GameMode })}
                      className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                        settings.gameMode === item.id
                          ? 'bg-sky-500/15 border-sky-500 text-sky-300 shadow-md'
                          : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <item.icon className="w-4 h-4" />
                        {settings.gameMode === item.id && <Check className="w-3.5 h-3.5 text-sky-400" />}
                      </div>
                      <div>
                        <span className="font-bold text-xs block text-white">{item.label}</span>
                        <span className="text-[10px] text-slate-400 leading-tight">{item.desc}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. AI Options (if PvE) */}
              {settings.gameMode === 'pve' && (
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">AI 난이도</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'easy', label: '초급 (Easy)' },
                          { id: 'medium', label: '중급 (Normal)' },
                          { id: 'hard', label: '고급 (Master)' },
                        ] as const
                      ).map(lvl => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => onUpdateSettings({ aiDifficulty: lvl.id as AIDifficulty })}
                          className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            settings.aiDifficulty === lvl.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">내 돌 선택 (플레이어 색상)</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ aiPlayer: 'white' })}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition cursor-pointer ${
                          settings.aiPlayer === 'white'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-neutral-900 border border-neutral-600 inline-block" />
                        <span>내가 흑돌 (선공)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ aiPlayer: 'black' })}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition cursor-pointer ${
                          settings.aiPlayer === 'black'
                            ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-white border border-slate-300 inline-block" />
                        <span>내가 백돌 (후공)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Turn Rule */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">착수 턴 규칙</label>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ turnRule: 'connect2' })}
                    className={`w-full p-3 rounded-2xl border text-left transition flex items-start justify-between cursor-pointer ${
                      settings.turnRule === 'connect2'
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300 shadow-sm'
                        : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs text-white flex items-center gap-1.5">
                        <span>연속 2수 룰 (Connect6 스타일)</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-semibold">
                          추천
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        흑이 맨 처음 1수를 둔 뒤, 이후부터는 백과 흑이 2수씩 번갈아 착수합니다. 3D 공간에서의 선공 유리함을 완벽히 보정합니다.
                      </p>
                    </div>
                    {settings.turnRule === 'connect2' && <Check className="w-4 h-4 text-amber-400 shrink-0 ml-2" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ turnRule: 'standard1' })}
                    className={`w-full p-3 rounded-2xl border text-left transition flex items-start justify-between cursor-pointer ${
                      settings.turnRule === 'standard1'
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300 shadow-sm'
                        : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs text-white">정통 1수 교대 룰</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        매 턴마다 흑과 백이 1수씩 번갈아 착수합니다.
                      </p>
                    </div>
                    {settings.turnRule === 'standard1' && <Check className="w-4 h-4 text-amber-400 shrink-0 ml-2" />}
                  </button>
                </div>
              </div>

              {/* 4. Board Size */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">보드 크기 (가로 × 세로 × 높이)</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { size: 6, label: '6 × 6 × 6', win: 5, note: '표준 216칸 (5목)' },
                      { size: 5, label: '5 × 5 × 5', win: 5, note: '빠른 템포 125칸 (5목)' },
                      { size: 4, label: '4 × 4 × 4', win: 4, note: '스피디 64칸 (4목)' },
                    ] as const
                  ).map(item => (
                    <button
                      key={item.size}
                      type="button"
                      onClick={() => onUpdateSettings({ boardSize: item.size as BoardSize, winCount: item.win })}
                      className={`p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                        settings.boardSize === item.size
                          ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                          : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs block text-white">{item.label}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{item.note}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Stone Costume Customization */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>돌 코스튬 꾸미기 (흑·백 색상 유지)</span>
                  </label>
                  <span className="text-[10px] text-slate-500">대국 중에도 변경 가능</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3">
                  {/* Black Stone Shape */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-neutral-950 border border-neutral-600 inline-block" />
                        <span>흑돌 모양 (검은색)</span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {STONE_COSTUME_OPTIONS.find((o) => o.id === settings.blackStoneCostume)?.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {STONE_COSTUME_OPTIONS.map((opt) => (
                        <button
                          key={`modal-black-${opt.id}`}
                          type="button"
                          onClick={() => onUpdateSettings({ blackStoneCostume: opt.id as StoneCostume })}
                          className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1.5 transition cursor-pointer ${
                            settings.blackStoneCostume === opt.id
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <StoneCostumeIcon costume={opt.id} player="black" className="w-5 h-5" />
                          <span>{opt.shortLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* White Stone Shape */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-300 inline-block" />
                        <span>백돌 모양 (하얀색)</span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {STONE_COSTUME_OPTIONS.find((o) => o.id === settings.whiteStoneCostume)?.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {STONE_COSTUME_OPTIONS.map((opt) => (
                        <button
                          key={`modal-white-${opt.id}`}
                          type="button"
                          onClick={() => onUpdateSettings({ whiteStoneCostume: opt.id as StoneCostume })}
                          className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1.5 transition cursor-pointer ${
                            settings.whiteStoneCostume === opt.id
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-sm'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <StoneCostumeIcon costume={opt.id} player="white" className="w-5 h-5" />
                          <span>{opt.shortLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 6. Sound & Visual Options */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">사운드 및 디스플레이</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                    className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                      settings.soundEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {settings.soundEnabled ? (
                        <Volume2 className="w-4 h-4" />
                      ) : (
                        <VolumeX className="w-4 h-4" />
                      )}
                      <span>{settings.soundEnabled ? '효과음 켜짐' : '음소거 중'}</span>
                    </div>
                    <span className="font-semibold">
                      {settings.soundEnabled ? '음소거' : '해제'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ gridLines: !settings.gridLines })}
                    className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                      settings.gridLines
                        ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Grid className="w-4 h-4" />
                      <span>3D 격자선</span>
                    </div>
                    <span>{settings.gridLines ? '표시' : '숨김'}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Guide & How to Play Tab */
            <div className="space-y-5 text-xs text-slate-300">
              {/* Section 1: Core Goal */}
              <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                <div className="flex items-center gap-2 text-sky-400 font-bold mb-1.5 text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>게임 승리 조건 & 무승부</span>
                </div>
                <p className="leading-relaxed text-slate-300">
                  3차원 정육면체 공간 안에서 자신의 돌을 일직선으로 <b>5개</b>(4×4×4는 4목) 연속 놓으면 승리합니다! 만약 아무도 5목을 완성하지 못한 채 <b>모든 판의 칸이 가득 채워지면 무승부(Draw)</b>가 선언됩니다.
                </p>
              </div>

              {/* Section 2: 13 Directions Explained */}
              <div>
                <div className="flex items-center gap-2 text-amber-400 font-bold mb-2 text-sm">
                  <Compass className="w-4 h-4" />
                  <span>3D 공간의 13개 승리 방향</span>
                </div>
                <p className="text-slate-400 mb-2 leading-relaxed">
                  평면 오목(4개 방향)과 달리, 3차원 공간에서는 한 점에서 총 <b>13가지 방향</b>으로 오목이 연결될 수 있습니다.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="font-bold text-sky-300 block mb-1">① 기본 축 (3개)</span>
                    <span className="text-[11px] text-slate-400 leading-normal block">
                      • 가로 (X축)<br />
                      • 수직 높이 (Y축)<br />
                      • 깊이 (Z축)
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="font-bold text-emerald-300 block mb-1">② 평면 대각선 (6개)</span>
                    <span className="text-[11px] text-slate-400 leading-normal block">
                      • 정면 XY 대각선 (2개)<br />
                      • 바닥 XZ 대각선 (2개)<br />
                      • 측면 YZ 대각선 (2개)
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="font-bold text-amber-300 block mb-1">③ 입체 대각선 (4개)</span>
                    <span className="text-[11px] text-slate-400 leading-normal block">
                      • 정육면체의 대각 모서리를 관통하는 3D 공간 대각선!
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 3: 2-Stone Rule */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25">
                <div className="flex items-center gap-2 text-amber-300 font-bold mb-1.5 text-sm">
                  <ShieldCheck className="w-4 h-4" />
                  <span>연속 2수 룰 (Connect6 스타일 밸런스)</span>
                </div>
                <p className="leading-relaxed text-amber-100/90 text-[11px]">
                  3D 오목은 선공(흑)의 유리함이 매우 큽니다. 이를 공정하게 맞추기 위해 <b>흑이 첫 수로 1개</b>를 둔 이후부터는, <b>백과 흑이 번갈아 2수씩</b> 착수합니다. (환경 설정 탭에서 1수 교대 룰로 변경 가능)
                </p>
              </div>

              {/* Section 4: Controls */}
              <div>
                <div className="flex items-center gap-2 text-cyan-400 font-bold mb-2 text-sm">
                  <MousePointer className="w-4 h-4" />
                  <span>조작 방법 & 편의 팁</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">🎮 시점 회전</span>
                    <span className="text-slate-400">좌클릭 드래그 / 한 손가락 드래그</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">✋ 이동 & 줌</span>
                    <span className="text-slate-400">우클릭·휠 / 두 손가락 핀치·이동</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">📍 1차 위치 선택</span>
                    <span className="text-slate-400">원하는 격자점을 클릭 또는 탭</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">⚫ 2차 착수 확정</span>
                    <span className="text-slate-400">화면 하단 [착수하기] 버튼 또는 Enter</span>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-cyan-300/90 bg-cyan-950/40 p-2.5 rounded-xl border border-cyan-800/50">
                  💡 <b>내부 투시 팁:</b> 하단 컨트롤 패널의 <b>[층별 슬라이스]</b>에서 특정 층(예: 3층)을 누르면 바깥 돌들이 투명해져 큐브 내부 중심부에도 정확하고 쉽게 돌을 놓을 수 있습니다!
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition shadow-lg shadow-sky-950 cursor-pointer"
          >
            확인 및 닫기
          </button>
        </div>
      </div>
    </div>
  );
};
