/**
 * Consolidated Collapsible Bottom Dock.
 * Complies with Three.js Skill Layout Directive (Zero Viewport Occlusion & Zen Mode).
 */

import React, { useState } from 'react';
import {
  Undo2,
  Redo2,
  Lightbulb,
  Layers,
  Camera,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Grid,
  Sparkles,
} from 'lucide-react';
import { CameraPreset, SliceFilter, StoneCostume } from '../types/game';
import { STONE_COSTUME_OPTIONS } from '../game/stoneCostumes';
import { StoneCostumeIcon } from './StoneCostumeIcon';

interface ControlDockProps {
  boardSize: number;
  canUndo: boolean;
  canRedo: boolean;
  isAiThinking: boolean;
  sliceFilter: SliceFilter;
  gridLinesEnabled: boolean;
  autoRotate: boolean;
  cameraPreset: CameraPreset;
  hintReason: string | null;
  blackStoneCostume: StoneCostume;
  whiteStoneCostume: StoneCostume;
  onUndo: () => void;
  onRedo: () => void;
  onRequestHint: () => void;
  onSelectSlice: (filter: SliceFilter) => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onToggleGridLines: () => void;
  onToggleAutoRotate: () => void;
  onChangeBlackCostume: (costume: StoneCostume) => void;
  onChangeWhiteCostume: (costume: StoneCostume) => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  boardSize,
  canUndo,
  canRedo,
  isAiThinking,
  sliceFilter,
  gridLinesEnabled,
  autoRotate,
  cameraPreset,
  hintReason,
  blackStoneCostume,
  whiteStoneCostume,
  onUndo,
  onRedo,
  onRequestHint,
  onSelectSlice,
  onSelectCamera,
  onToggleGridLines,
  onToggleAutoRotate,
  onChangeBlackCostume,
  onChangeWhiteCostume,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [activeTab, setActiveTab] = useState<'slice' | 'camera' | 'costume'>('slice');

  return (
    <div className="w-full pointer-events-none flex flex-col items-center">
      {/* Collapse / Expand Tab Toggle */}
      <div className="w-full flex justify-center pointer-events-none">
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`pointer-events-auto w-[92%] max-w-[760px] bg-slate-900/95 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-1.5 shadow-lg cursor-pointer transition-colors ${
            isCollapsed
              ? 'rounded-xl'
              : 'rounded-t-xl border-b-0 -mb-px relative z-10'
          }`}
          title={isCollapsed ? '컨트롤 펼치기' : '화면 집중 모드 (컨트롤 숨기기)'}
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>컨트롤 펼치기</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              <span>컨트롤 접기</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Container */}
      {!isCollapsed && (
        <div className="w-full bg-slate-950/95 border border-slate-800/90 rounded-2xl shadow-2xl p-3 sm:p-4 text-slate-200 pointer-events-auto">
          {/* Top bar inside dock: Category Selector & Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('slice')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'slice'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>층별 슬라이스</span>
            </button>
            <button
              onClick={() => setActiveTab('camera')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'camera'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>카메라</span>
            </button>
            <button
              onClick={() => setActiveTab('costume')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'costume'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>돌 코스튬</span>
            </button>
          </div>

          {/* Quick Match Actions: Undo, Redo, Hint */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={onRequestHint}
              disabled={isAiThinking}
              title="AI 추천 착수점 및 형세 분석"
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 hover:text-amber-200 text-xs font-medium flex items-center gap-1 transition disabled:opacity-40"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              <span>AI 힌트</span>
            </button>

            <button
              onClick={onUndo}
              disabled={!canUndo || isAiThinking}
              title="한 수 무르기"
              className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>무르기</span>
            </button>

            <button
              onClick={onRedo}
              disabled={!canRedo || isAiThinking}
              title="다시 실행"
              className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>다시하기</span>
            </button>
          </div>
        </div>

        {/* Tab Content 1: Slice / Layer Filter (Crucial for 3D Gomoku!) */}
        {activeTab === 'slice' && (
          <div className="pt-2.5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                원하는 높이(층)를 선택하면 내부를 투시하여 편하게 착수할 수 있습니다:
              </span>

              {/* Axis selector */}
              <div className="flex items-center gap-1 text-[11px] text-slate-400">
                <span>단면 축:</span>
                {(['y', 'z', 'x'] as const).map(axis => (
                  <button
                    key={axis}
                    onClick={() => onSelectSlice({ axis, index: sliceFilter.index })}
                    className={`px-2 py-0.5 rounded border transition ${
                      sliceFilter.axis === axis
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {axis === 'y' ? 'Y(높이/층)' : axis === 'z' ? 'Z(깊이)' : 'X(가로)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Layer Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => onSelectSlice({ axis: 'all', index: 0 })}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                  sliceFilter.axis === 'all'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold shadow-sm'
                    : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-slate-800'
                }`}
              >
                전체 층 (All)
              </button>

              {Array.from({ length: boardSize }, (_, i) => {
                const isSelected = sliceFilter.axis !== 'all' && sliceFilter.index === i;
                const axisLabel = sliceFilter.axis === 'y' ? `${i + 1}층` : sliceFilter.axis === 'z' ? `깊이 ${i + 1}` : `가로 ${String.fromCharCode(65 + i)}`;

                return (
                  <button
                    key={i}
                    onClick={() => onSelectSlice({ axis: sliceFilter.axis === 'all' ? 'y' : sliceFilter.axis, index: i })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                      isSelected
                        ? 'bg-sky-500 text-white border-sky-400 font-bold shadow-sm'
                        : 'bg-slate-900/80 text-slate-300 border-slate-700/60 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {axisLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Content 2: Camera Presets & Toggles */}
        {activeTab === 'camera' && (
          <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* Camera angle presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-xs text-slate-400 mr-1 hidden sm:inline">시점:</span>
              {(
                [
                  { id: 'default', label: '3D 입체' },
                  { id: 'top', label: '평면 (탑뷰)' },
                  { id: 'front', label: '정면 뷰' },
                  { id: 'side', label: '측면 뷰' },
                ] as const
              ).map(cam => (
                <button
                  key={cam.id}
                  onClick={() => onSelectCamera(cam.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition border ${
                    cameraPreset === cam.id
                      ? 'bg-sky-600 text-white border-sky-400'
                      : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {/* Toggle Switches */}
            <div className="flex items-center gap-2">
              <button
                onClick={onToggleAutoRotate}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition ${
                  autoRotate
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${autoRotate ? 'text-emerald-400' : ''}`} />
                <span>자동 회전</span>
              </button>

              <button
                onClick={onToggleGridLines}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition ${
                  gridLinesEnabled
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>격자선</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab Content 3: Stone Costume Customization (Black & White shapes) */}
        {activeTab === 'costume' && (
          <div className="pt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[210px] sm:max-h-none overflow-y-auto pr-0.5">
            {/* Black Stone Costume */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-2">
              <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-bold text-amber-300">
                <span className="w-2.5 h-2.5 rounded-full bg-neutral-950 border border-slate-500 inline-block" />
                <span>흑돌 코스튬 (검은색 유지)</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {STONE_COSTUME_OPTIONS.map((opt) => (
                  <button
                    key={`black-${opt.id}`}
                    type="button"
                    onClick={() => onChangeBlackCostume(opt.id)}
                    className={`py-1.5 px-1 rounded-lg border text-[11px] font-semibold flex flex-col items-center gap-1 transition cursor-pointer ${
                      blackStoneCostume === opt.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <StoneCostumeIcon costume={opt.id} player="black" className="w-4 h-4" />
                    <span className="truncate max-w-full">{opt.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* White Stone Costume */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-2">
              <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-bold text-sky-300">
                <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-300 inline-block" />
                <span>백돌 코스튬 (하얀색 유지)</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {STONE_COSTUME_OPTIONS.map((opt) => (
                  <button
                    key={`white-${opt.id}`}
                    type="button"
                    onClick={() => onChangeWhiteCostume(opt.id)}
                    className={`py-1.5 px-1 rounded-lg border text-[11px] font-semibold flex flex-col items-center gap-1 transition cursor-pointer ${
                      whiteStoneCostume === opt.id
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <StoneCostumeIcon costume={opt.id} player="white" className="w-4 h-4" />
                    <span className="truncate max-w-full">{opt.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AI Hint message if active */}
        {hintReason && (
          <div className="mt-2 text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-xl flex items-center gap-2">
            <Lightbulb className="w-4 h-4 shrink-0 text-amber-400" />
            <span>AI 추천: {hintReason} (초록색 다이아몬드 마커를 확인하세요)</span>
          </div>
        )}
        </div>
      )}
    </div>
  );
};
