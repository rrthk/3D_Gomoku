/**
 * Online Multiplayer Lobby Modal.
 * Room creation, Room code invite, Player slot selection, Ready state, and in-room chat.
 */

import React, { useState } from 'react';
import {
  X,
  Users,
  Copy,
  Check,
  Play,
  Send,
  MessageSquare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { BoardSize, TurnRule } from '../types/game';
import { OnlineRoomState, PlayerSlot } from '../types/multiplayer';

interface OnlineLobbyModalProps {
  isOpen: boolean;
  roomState: OnlineRoomState | null;
  mySlot: PlayerSlot | null;
  onClose: () => void;
  onCreateRoom: (playerName: string, boardSize: BoardSize, turnRule: TurnRule, role: PlayerSlot) => void;
  onJoinRoom: (roomId: string, playerName: string, role?: PlayerSlot) => void;
  onToggleReady: () => void;
  onSendChat: (text: string) => void;
  onLeaveRoom: () => void;
}

export const OnlineLobbyModal: React.FC<OnlineLobbyModalProps> = ({
  isOpen,
  roomState,
  mySlot,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onSendChat,
  onLeaveRoom,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [playerName, setPlayerName] = useState('플레이어');
  const [roomIdInput, setRoomIdInput] = useState('');
  const [boardSize, setBoardSize] = useState<BoardSize>(6);
  const [turnRule, setTurnRule] = useState<TurnRule>('connect2');
  const [preferredRole, setPreferredRole] = useState<PlayerSlot>('black');
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    if (!roomState) return;
    navigator.clipboard.writeText(roomState.roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  const isSpectator = mySlot === 'spectator';
  const myPlayer =
    mySlot === 'black'
      ? roomState?.players.black
      : mySlot === 'white'
      ? roomState?.players.white
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl p-5 sm:p-6 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>실시간 온라인 멀티플레이</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  Byo-yomi 타이머
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                매 턴 30초 + 총 2분 제한시간 룰 적용 (시간초과 패배 지원)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* If in room: In-Room Lobby */}
        {roomState ? (
          <div className="flex-1 overflow-y-auto py-4 space-y-4 text-xs">
            {/* Room Code Badge */}
            <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block mb-0.5">대국 방 코드</span>
                <span className="text-lg font-extrabold font-mono tracking-wider text-cyan-300">
                  {roomState.roomId}
                </span>
              </div>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center gap-1.5 transition text-xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '복사 완료!' : '코드 복사'}</span>
              </button>
            </div>

            {/* Players Status Box */}
            <div className="grid grid-cols-2 gap-3">
              {/* Black player */}
              <div
                className={`p-3 rounded-2xl border ${
                  roomState.players.black
                    ? 'bg-slate-950/80 border-amber-500/40'
                    : 'bg-slate-950/40 border-slate-800 border-dashed text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-neutral-900 border border-neutral-600 inline-block" />
                    <span className="font-bold text-amber-300">흑돌 (선공)</span>
                  </div>
                  {roomState.players.black?.ready && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold text-[10px]">
                      준비 완료
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {roomState.players.black ? roomState.players.black.name : '대기 중...'}
                </div>
              </div>

              {/* White player */}
              <div
                className={`p-3 rounded-2xl border ${
                  roomState.players.white
                    ? 'bg-slate-900/80 border-sky-400/40'
                    : 'bg-slate-950/40 border-slate-800 border-dashed text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-white border border-slate-300 inline-block" />
                    <span className="font-bold text-sky-300">백돌 (후공)</span>
                  </div>
                  {roomState.players.white?.ready && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold text-[10px]">
                      준비 완료
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {roomState.players.white ? roomState.players.white.name : '대기 중...'}
                </div>
              </div>
            </div>

            {/* Spectators if any */}
            {roomState.players.spectators.length > 0 && (
              <div className="text-slate-400 text-[11px] px-1">
                관전자 ({roomState.players.spectators.length}명):{' '}
                {roomState.players.spectators.map(s => s.name).join(', ')}
              </div>
            )}

            {/* In-room Chat */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-col h-36">
              <div className="text-[10px] text-slate-400 font-semibold mb-1 flex items-center gap-1">
                <MessageSquare className="w-3 h-3 text-cyan-400" />
                <span>대국 채팅</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1 pr-1 mb-2 text-[11px]">
                {roomState.chat.map(msg => (
                  <div key={msg.id} className="leading-snug">
                    <span
                      className={`font-semibold ${
                        msg.slot === 'black'
                          ? 'text-amber-400'
                          : msg.slot === 'white'
                          ? 'text-sky-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {msg.sender}:
                    </span>{' '}
                    <span className="text-slate-200">{msg.text}</span>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="메시지 입력 (예: 안녕하세요!)..."
                  maxLength={100}
                  enterKeyHint="send"
                  className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 sm:py-1 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-base sm:text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center gap-1 transition"
                >
                  <Send className="w-3 h-3" />
                </button>
              </form>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <button
                onClick={onLeaveRoom}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition"
              >
                방 나가기
              </button>

              {!isSpectator && roomState.status === 'waiting' && (
                <button
                  onClick={onToggleReady}
                  className={`px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg transition flex items-center gap-2 ${
                    myPlayer?.ready
                      ? 'bg-amber-600 hover:bg-amber-500 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{myPlayer?.ready ? '준비 취소' : '대국 준비 완료'}</span>
                </button>
              )}

              {(roomState.status === 'playing' || roomState.status === 'ended') && (
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm transition shadow-lg"
                >
                  보드로 돌아가기
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Room Creation & Join Forms */
          <div className="flex-1 overflow-y-auto py-4 space-y-4 text-xs">
            {/* Nickname input */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5">내 닉네임</label>
              <input
                type="text"
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                maxLength={15}
                className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-sm font-medium"
              />
            </div>

            {/* Tab switch */}
            <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setTab('create')}
                className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition ${
                  tab === 'create'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                방 만들기
              </button>
              <button
                onClick={() => setTab('join')}
                className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition ${
                  tab === 'join'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                방 참여하기
              </button>
            </div>

            {tab === 'create' ? (
              <div className="space-y-3.5">
                {/* Board size */}
                <div>
                  <label className="text-slate-300 font-semibold block mb-1.5">보드 크기</label>
                  <div className="grid grid-cols-3 gap-2">
                    {([6, 5, 4] as const).map(size => (
                      <button
                        key={size}
                        onClick={() => setBoardSize(size)}
                        className={`p-2.5 rounded-xl border text-center transition ${
                          boardSize === size
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                            : 'bg-slate-950/40 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="block font-bold">{size}×{size}×{size}</span>
                        <span className="text-[10px] text-slate-500">{size === 4 ? '4목' : '5목'}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Turn Rule */}
                <div>
                  <label className="text-slate-300 font-semibold block mb-1.5">착수 턴 규칙</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setTurnRule('connect2')}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        turnRule === 'connect2'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="block text-xs text-white">연속 2수 룰 (추천)</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">흑 1수 후 2수씩 착수</span>
                    </button>

                    <button
                      onClick={() => setTurnRule('standard1')}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        turnRule === 'standard1'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="block text-xs text-white">정통 1수 교대 룰</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">1수씩 번갈아 착수</span>
                    </button>
                  </div>
                </div>

                {/* Preferred Side */}
                <div>
                  <label className="text-slate-300 font-semibold block mb-1.5">선호 돌 색상</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setPreferredRole('black')}
                      className={`p-2 rounded-xl border text-center transition ${
                        preferredRole === 'black'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      흑돌 (선공)
                    </button>
                    <button
                      onClick={() => setPreferredRole('white')}
                      className={`p-2 rounded-xl border text-center transition ${
                        preferredRole === 'white'
                          ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      백돌 (후공)
                    </button>
                  </div>
                </div>

                {/* Clock Reminder */}
                <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                  ⏱️ <b>시간제한 룰:</b> 매 턴마다 기본 <b>30초</b>의 착수 시간이 제공됩니다. 30초 내에 돌을 두면 메인 시간(2분)은 전혀 깎이지 않으며, 30초를 넘길 때마다 <b>2분의 메인 시간</b>이 차감됩니다. 메인 시간이 0이 되면 <b>시간 초과 패배</b>합니다.
                </div>

                <button
                  onClick={() => onCreateRoom(playerName, boardSize, turnRule, preferredRole)}
                  className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm shadow-lg shadow-cyan-950 flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>방 개설하고 대기실 입장</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1.5">참여할 방 코드 (6자리)</label>
                  <input
                    type="text"
                    value={roomIdInput}
                    onChange={e => setRoomIdInput(e.target.value.toUpperCase())}
                    placeholder="예: 7B3D2F"
                    maxLength={10}
                    className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl px-3 py-2.5 text-white font-mono text-center tracking-widest text-lg font-bold focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <button
                  onClick={() => onJoinRoom(roomIdInput, playerName)}
                  disabled={!roomIdInput.trim()}
                  className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-bold text-sm shadow-lg shadow-cyan-950 flex items-center justify-center gap-2 transition"
                >
                  <span>방 입장하기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
