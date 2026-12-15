'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';

type ChatChannel = {
  id: string;
  label: string;
  description: string;
};

type ChatMessage = {
  id: string;
  channelId: string;
  senderRole: 'tutor' | 'parent' | 'student' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
};

export default function RoleChatBox({
  channels,
  senderRole,
  senderName,
  title,
}: {
  channels: ChatChannel[];
  senderRole: 'tutor' | 'parent' | 'student' | 'admin';
  senderName: string;
  title: string;
}) {
  const [liveChannels, setLiveChannels] = useState<ChatChannel[]>(channels);
  const [activeChannelId, setActiveChannelId] = useState<string>(channels[0]?.id ?? '');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottomRef = useRef(true);

  const displayedChannels = liveChannels.length > 0 ? liveChannels : channels;
  const activeChannel =
    displayedChannels.find((channel) => channel.id === activeChannelId) ?? displayedChannels[0];

  const channelMessages = useMemo(
    () => messages.filter((message) => message.channelId === activeChannel?.id),
    [messages, activeChannel?.id],
  );

  useEffect(() => {
    shouldStickToBottomRef.current = true;

    const fetchMessages = async () => {
      try {
        const container = messagesContainerRef.current;
        if (container) {
          const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
          shouldStickToBottomRef.current = distanceFromBottom < 48;
        }

        const qs = new URLSearchParams({ role: senderRole });
        if (activeChannel?.id) {
          qs.set('channelId', activeChannel.id);
        }
        const res = await fetch(`/api/messages?${qs.toString()}`, { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Unable to load messages.');
        }

        if (Array.isArray(json.channels) && json.channels.length > 0) {
          setLiveChannels(json.channels);
          if (!activeChannel?.id && json.channels[0]?.id) {
            setActiveChannelId(json.channels[0].id);
          }
        }

        const mapped: ChatMessage[] = Array.isArray(json.messages) ? json.messages : [];
        setMessages((current) => {
          const unchanged =
            current.length === mapped.length &&
            current.every(
              (message, index) =>
                message.id === mapped[index]?.id &&
                message.text === mapped[index]?.text &&
                message.createdAt === mapped[index]?.createdAt,
            );

          return unchanged ? current : mapped;
        });
        setErrorMessage('');
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Unable to load messages.');
      }
    };

    void fetchMessages();
    const timer = setInterval(() => {
      void fetchMessages();
    }, 3000);

    return () => clearInterval(timer);
  }, [activeChannel?.id, senderRole]);

  useEffect(() => {
    if (!shouldStickToBottomRef.current) {
      return;
    }

    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
      return;
    }

    endOfMessagesRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [channelMessages, activeChannel?.id]);

  const sendMessage = async () => {
    const text = draft.trim();
    if (!text || !activeChannel?.id) return;

    setIsSending(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: activeChannel.id,
          senderRole,
          senderName,
          text,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to send message.');
      }

      if (json.message) {
        shouldStickToBottomRef.current = true;
        setMessages((current) => [...current, json.message]);
      }
      setDraft('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="grid gap-3 bg-off-white p-3 sm:gap-4 sm:p-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="rounded-2xl border-[3px] border-dark bg-white shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C]">
        <div className="border-b-[3px] border-dark bg-yellow/20 px-4 py-4">
          <h2 className="flex items-center gap-2 text-base font-black text-dark">
            <MessageCircle className="h-4 w-4" />
            {title}
          </h2>
          <p className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-dark/50">
            Active Channels
          </p>
        </div>

        <div className="space-y-3 p-3 sm:p-4">
          {displayedChannels.length > 0 ? (
            displayedChannels.map((channel) => {
              const isActive = channel.id === activeChannel?.id;
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => setActiveChannelId(channel.id)}
                  className={`w-full rounded-xl border-[3px] p-3 text-left shadow-[3px_3px_0px_#060E1C] transition-all ${
                    isActive
                      ? 'border-dark bg-yellow text-dark'
                      : 'border-dark bg-off-white text-dark hover:bg-white'
                  }`}
                >
                  <p className="text-sm font-black leading-tight">{channel.label}</p>
                  <p className="mt-1 text-[11px] font-bold text-dark/60">{channel.description}</p>
                </button>
              );
            })
          ) : (
            <div className="rounded-xl border-[2px] border-dashed border-dark/25 p-4 text-center text-xs font-bold text-dark/55">
              No active conversations yet. Conversations appear automatically once classes or guardian links exist.
            </div>
          )}
        </div>
      </aside>

      <section className="flex min-h-[520px] flex-col rounded-2xl border-[3px] border-dark bg-white shadow-[4px_4px_0px_#060E1C] sm:min-h-[560px] sm:shadow-[6px_6px_0px_#060E1C]">
        <div className="flex flex-col gap-3 border-b-[3px] border-dark bg-navy px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-black tracking-tight">{activeChannel?.label ?? 'Channel'}</p>
            <p className="text-[11px] font-bold text-white/75">{activeChannel?.description}</p>
          </div>
          <div className="inline-flex self-start items-center gap-1 rounded-lg border-[2px] border-white/20 bg-white/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em] sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5" />
            Monitored
          </div>
        </div>

        <div
          ref={messagesContainerRef}
          onScroll={(event) => {
            const element = event.currentTarget;
            const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
            shouldStickToBottomRef.current = distanceFromBottom < 48;
          }}
          className="custom-scrollbar flex-1 space-y-3 overflow-y-auto bg-[#e9edf4] p-3 sm:p-4"
        >
          {channelMessages.length > 0 ? (
            channelMessages.map((message) => {
              const mine = message.senderRole === senderRole && message.senderName === senderName;
              return (
                <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[92%] rounded-2xl border-[2px] px-3 py-2 shadow-[2px_2px_0px_#060E1C] sm:max-w-[88%] ${
                      mine
                        ? 'border-dark bg-yellow text-dark'
                        : 'border-dark bg-white text-dark'
                    }`}
                  >
                    <p className={`text-[10px] font-black uppercase tracking-[0.1em] ${mine ? 'text-dark/70' : 'text-dark/60'}`}>
                      {message.senderName} ({message.senderRole})
                    </p>
                    <p className="mt-1 text-sm font-semibold leading-relaxed">{message.text}</p>
                    <p className={`mt-2 text-[10px] font-bold ${mine ? 'text-dark/70' : 'text-dark/50'}`}>
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border-[3px] border-dashed border-dark/20 bg-white p-6 text-center text-sm font-semibold text-dark/60">
              No messages in this channel yet.
            </div>
          )}
          <div ref={endOfMessagesRef} />
        </div>

        <div className="space-y-3 border-t-[3px] border-dark bg-white p-3 sm:p-4">
          {errorMessage ? (
            <div className="rounded-xl border-[2px] border-rose-400 bg-rose-100 px-3 py-2 text-xs font-black text-rose-900">
              {errorMessage}
            </div>
          ) : null}
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Type a message..."
            rows={2}
            className="w-full resize-none rounded-xl border-[3px] border-dark bg-off-white px-3 py-2 text-sm font-semibold text-dark outline-none focus:border-yellow"
          />
          <div className="flex justify-end">
            <Button
              variant="primary"
              className="inline-flex w-full items-center justify-center gap-2 border-[3px] border-dark bg-dark px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-white shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none sm:w-auto"
              onClick={() => void sendMessage()}
              disabled={isSending || !draft.trim()}
            >
              <Send className="h-3.5 w-3.5" />
              {isSending ? 'Sending...' : 'Send Message'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
