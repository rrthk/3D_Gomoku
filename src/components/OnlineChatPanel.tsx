/**
 * In-Game Real-Time Multiplayer Chat Panel.
 * Mobile: Bottom-anchored thumb-friendly sheet (prevents HeaderBar/ClockDisplay overlap & iOS zoom).
 * Desktop/Tablet: Top-right floating card clear of HeaderBar & ClockDisplay.
 * Uses solid surfaces (no backdrop-blur over WebGL).
 */

import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ChevronUp, ChevronDown } from 'lucide-react';
import { ChatMessage, OnlineRoomState, PlayerSlot } from '../types/multiplayer';

interface OnlineChatPanelProps {
  isOpen: boolean;
  roomState: OnlineRoomState;
  mySlot: PlayerSlot | null;
  latestToast: ChatMessage | null;
  onOpen: () => void;
  onClose: () => void;
  onSendChat: (text: string) => void;
}

const QUICK_PHRASES = ['안녕하세요!', '좋은 수네요!', '잠시만요!', '수고하셨습니다!'];

function formatChatTime(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export const OnlineChatPanel: React.FC<OnlineChatPanelProps> = ({
  isOpen,
  roomState,
  mySlot,
  latestToast,
  onOpen,
  onClose,
  onSendChat,
}) => {
  const [chatInput, setChatInput] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  };

  // Auto-scroll to the latest message whenever messages arrive or panel opens
  useEffect(() => {
    if (!isOpen) return;
    scrollToBottom();
  }, [isOpen, roomState.chat.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  if (!isOpen) {
    if (!latestToast) return null;
    const isSystem = latestToast.sender === '시스템';

    // Desktop / tablet toast below HeaderBar (mobile toast renders inline inside HeaderBar to avoid any overlap)
    return (
      <button
        type="button"
        onClick={onOpen}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="hidden sm:flex fixed top-[156px] right-4 z-30 max-w-[280px] bg-slate-950/95 hover:bg-slate-900 border border-cyan-500/50 rounded-2xl px-3 py-2 shadow-2xl items-center gap-2 text-left transition cursor-pointer animate-fade-in pointer-events-auto"
        title="클릭하여 채팅창 열기"
      >
        <MessageSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <div className="min-w-0 text-xs">
          {!isSystem && (
            <span
              className={`font-bold mr-1 ${
                latestToast.slot === 'black'
                  ? 'text-amber-400'
                  : latestToast.slot === 'white'
                  ? 'text-sky-400'
                  : 'text-emerald-400'
              }`}
            >
              {latestToast.sender}:
            </span>
          )}
          <span className="text-slate-200 truncate inline-block max-w-[190px] align-bottom">
            {latestToast.text}
          </span>
        </div>
      </button>
    );
  }

  return (
    <aside
      aria-label="멀티플레이 채팅창"
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="fixed inset-x-3 bottom-3 z-40 max-h-[46dvh] sm:inset-x-auto sm:bottom-auto sm:top-[156px] sm:right-4 sm:z-30 sm:w-[300px] sm:max-h-[calc(100dvh-250px)] bg-slate-950/95 border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/90 bg-slate-900/90 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-cyan-400 shrink-0" />
          <span className="text-xs font-bold text-white truncate">대국 채팅</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700/80">
            {roomState.roomId}
          </span>
          {mySlot && (
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                mySlot === 'black'
                  ? 'bg-amber-500/20 text-amber-300'
                  : mySlot === 'white'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {mySlot === 'black' ? '흑' : mySlot === 'white' ? '백' : '관전'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="채팅창 닫기"
          aria-label="채팅창 닫기"
          className="px-2 py-1.5 sm:p-1 rounded-lg bg-slate-800/70 sm:bg-transparent text-slate-300 sm:text-slate-400 hover:text-white hover:bg-slate-800 flex items-center gap-1 text-[11px] font-semibold transition cursor-pointer"
        >
          <span className="sm:hidden">접기</span>
          <ChevronDown className="w-4 h-4 sm:hidden" />
          <ChevronUp className="w-4 h-4 hidden sm:block" />
        </button>
      </div>

      {/* Message List */}
      <div
        ref={listRef}
        className="flex-1 min-h-[96px] sm:h-[208px] sm:flex-none overflow-y-auto overscroll-contain touch-pan-y px-3 py-2 space-y-1.5 text-xs select-text"
      >
        {roomState.chat.length === 0 ? (
          <div className="h-full min-h-[84px] flex items-center justify-center text-[11px] text-slate-500 text-center">
            상대방과 대화를 나눠보세요!
          </div>
        ) : (
          roomState.chat.map((msg) => {
            const isSystem = msg.sender === '시스템';

            if (isSystem) {
              return (
                <div
                  key={msg.id}
                  className="text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800/70 rounded-lg px-2 py-1 leading-snug"
                >
                  {msg.text}
                </div>
              );
            }

            const roleBadge =
              msg.slot === 'black' ? '흑' : msg.slot === 'white' ? '백' : '관전';
            const roleBadgeStyle =
              msg.slot === 'black'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : msg.slot === 'white'
                ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700';

            return (
              <div key={msg.id} className="leading-snug break-words">
                <div className="flex items-center justify-between gap-1.5 mb-0.5">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className={`text-[9px] font-bold px-1 py-0.2 rounded border shrink-0 ${roleBadgeStyle}`}
                    >
                      {roleBadge}
                    </span>
                    <span
                      className={`font-bold text-[11px] truncate ${
                        msg.slot === 'black'
                          ? 'text-amber-300'
                          : msg.slot === 'white'
                          ? 'text-sky-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {msg.sender}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono shrink-0">
                    {formatChatTime(msg.timestamp)}
                  </span>
                </div>
                <p className="text-slate-200 text-xs pl-0.5">{msg.text}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Phrases */}
      <div className="px-2.5 pt-1.5 pb-1 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto touch-pan-x shrink-0">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onSendChat(phrase)}
            className="px-2.5 py-1 sm:px-2 sm:py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] sm:text-[10px] font-medium text-slate-300 hover:text-cyan-300 whitespace-nowrap transition cursor-pointer shrink-0"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Input Form (16px font on mobile prevents iOS Safari auto-zoom) */}
      <form
        onSubmit={handleSubmit}
        className="p-2 pt-1 flex items-center gap-1.5 bg-slate-950 shrink-0"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onFocus={() => setTimeout(scrollToBottom, 150)}
          onKeyDown={(e) => e.stopPropagation()}
          placeholder="메시지 입력..."
          maxLength={100}
          enterKeyHint="send"
          className="flex-1 min-w-0 h-10 sm:h-8 bg-slate-900 border border-slate-700/80 rounded-xl px-3 sm:px-2.5 text-base sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          disabled={!chatInput.trim()}
          title="전송"
          aria-label="메시지 전송"
          className="h-10 w-10 sm:h-8 sm:w-auto sm:px-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold flex items-center justify-center transition cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
        </button>
      </form>
    </aside>
  );
};
