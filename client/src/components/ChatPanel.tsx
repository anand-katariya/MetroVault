import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { ChatMessageDTO } from '@metrovault/shared';

interface ChatPanelProps {
  messages: ChatMessageDTO[];
  onSendMessage: (content: string) => void;
  disabled?: boolean;
  className?: string;
}

export function ChatPanel({ messages, onSendMessage, disabled, className = '' }: ChatPanelProps) {
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSendMessage(trimmed);
    setText('');
  };

  return (
    <div className={`mv-panel flex flex-col rounded-2xl overflow-hidden ${className}`}>
      <div className="flex items-center justify-between border-b border-[#8B70E8]/20 px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#8B70E8]" />
          <span className="font-display text-sm font-bold text-white">Room Chat</span>
        </div>
        <span className="text-[11px] text-[#AAA0BB]">{messages.length} msgs</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 mv-scrollbar min-h-[200px]">
        {messages.length === 0 ? (
          <div className="text-center text-xs text-[#AAA0BB] py-8">
            No messages yet. Say hello to the table!
          </div>
        ) : (
          messages.map((m) => {
            const isSystem = m.type !== 'PLAYER';
            return (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 text-xs ${
                  m.type === 'TRADE'
                    ? 'bg-sky-500/10 border border-sky-400/25 text-sky-200'
                    : m.type === 'GAME'
                    ? 'bg-[#6542C7]/15 border border-[#8B70E8]/25 text-[#E4DBFF]'
                    : isSystem
                    ? 'bg-[#130F1D]/60 text-[#AAA0BB]'
                    : 'bg-[#130F1D]/90 border border-white/5 text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <span>{m.senderAvatar}</span>
                    <span className={isSystem ? 'text-[#8B70E8]' : 'text-white'}>
                      {m.senderName}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#AAA0BB]">
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="leading-relaxed break-words">{m.content}</div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#8B70E8]/20 p-2.5 bg-[#130F1D]/70"
      >
        <input
          type="text"
          maxLength={300}
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={disabled ? 'Join room to chat...' : 'Message players...'}
          className="input input-sm flex-1 bg-[#211A32] border-[#8B70E8]/25 text-white text-xs"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="btn btn-sm bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
