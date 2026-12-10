import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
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
    <div className={`mv-panel flex flex-col rounded-xl overflow-hidden ${className}`}>
      <div className="flex items-center justify-between border-b border-[#33294D] px-4 py-2.5 bg-[#261F38]">
        <span className="font-display text-sm font-bold text-white mx-auto">Chat</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 mv-scrollbar min-h-[160px] bg-[#211B31]">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-[#9D94B3] py-8">
            💬 No messages yet
          </div>
        ) : (
          messages.map((m) => {
            const isSystem = m.type !== 'PLAYER';
            return (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 text-xs ${
                  m.type === 'TRADE'
                    ? 'bg-[#714BE4]/20 border border-[#8E6FF7]/30 text-[#EAE4FF]'
                    : m.type === 'GAME'
                    ? 'bg-[#181326] border border-[#352B50] text-[#DDD7EA]'
                    : isSystem
                    ? 'bg-[#181326]/70 text-[#9D94B3]'
                    : 'bg-[#181326] border border-[#33294D] text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <span>{m.senderAvatar}</span>
                    <span className={isSystem ? 'text-[#8E6FF7]' : 'text-white'}>
                      {m.senderName}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#9D94B3]">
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
        className="flex items-center gap-2 border-t border-[#33294D] p-2.5 bg-[#1B1628]"
      >
        <input
          type="text"
          maxLength={300}
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={disabled ? 'Join room to chat...' : 'Say something...'}
          className="input input-sm flex-1 rounded-full bg-[#14101D] border-[#352B50] text-white text-xs px-4"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          aria-label="Send chat message"
          className="btn btn-sm btn-circle bg-[#2A223F] hover:bg-[#714BE4] border-none text-white"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
