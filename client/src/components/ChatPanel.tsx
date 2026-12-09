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
    <div className={`mv-panel flex flex-col rounded-3xl overflow-hidden ${className}`}>
      <div className="flex items-center justify-between border-b border-[#EAE4D5] px-4 py-3 bg-[#FFFFFF]">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#39BFA5]" />
          <span className="font-display text-sm font-bold text-[#202B46]">Table Chat</span>
        </div>
        <span className="rounded-full bg-[#F8F5EC] px-2 py-0.5 text-[11px] font-semibold text-[#788095]">
          {messages.length} msgs
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 mv-scrollbar min-h-[180px] bg-[#F8F5EC]/65">
        {messages.length === 0 ? (
          <div className="text-center text-xs text-[#788095] py-8">
            No messages yet. Say hello to the table!
          </div>
        ) : (
          messages.map((m) => {
            const isSystem = m.type !== 'PLAYER';
            return (
              <div
                key={m.id}
                className={`rounded-2xl px-3 py-2 text-xs ${
                  m.type === 'TRADE'
                    ? 'bg-[#A994F5]/15 border border-[#A994F5]/35 text-[#202B46]'
                    : m.type === 'GAME'
                    ? 'bg-[#39BFA5]/12 border border-[#39BFA5]/30 text-[#202B46]'
                    : isSystem
                    ? 'bg-[#EDE8DA]/70 text-[#788095]'
                    : 'bg-[#FFFFFF] border border-[#E6DFCE] text-[#273047] shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span>{m.senderAvatar}</span>
                    <span className={isSystem ? 'text-[#202B46]' : 'text-[#202B46]'}>
                      {m.senderName}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#788095]">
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
        className="flex items-center gap-2 border-t border-[#EAE4D5] p-2.5 bg-[#FFFFFF]"
      >
        <input
          type="text"
          maxLength={300}
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={disabled ? 'Join room to chat...' : 'Message players...'}
          className="input input-sm flex-1 rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46] text-xs"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          aria-label="Send chat message"
          className="btn btn-sm rounded-xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
