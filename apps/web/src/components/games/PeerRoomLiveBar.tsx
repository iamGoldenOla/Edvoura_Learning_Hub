'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Radio, Trophy, Users } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

interface LivePeerPlayer {
  participantId: string;
  name: string;
  score: number;
  updatedAt: number;
}

export default function PeerRoomLiveBar({
  score = 0,
  compact = false,
}: {
  score?: number;
  compact?: boolean;
}) {
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [keyStage, setKeyStage] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string>('guest');
  const [selfName, setSelfName] = useState<string>('Learner');
  const [players, setPlayers] = useState<LivePeerPlayer[]>([]);
  const [connected, setConnected] = useState(false);
  const [copied, setCopied] = useState(false);

  const channelRef = useRef<any>(null);
  const latestScoreRef = useRef<number>(score);
  latestScoreRef.current = score;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const challenge = (params.get('challenge') || '').trim().toUpperCase();
    const ks = (params.get('ks') || '').trim().toUpperCase();
    if (!challenge) {
      setRoomCode(null);
      return;
    }
    setRoomCode(challenge);
    setKeyStage(ks || null);
  }, []);

  useEffect(() => {
    if (!roomCode) return;

    const supabase = createClient();
    let mounted = true;
    const fallbackId = `learner-${Math.random().toString(36).slice(2, 8)}`;

    const setupRealtime = async () => {
      let pid = fallbackId;
      let pname = 'Classmate';

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          pid = user.id;
          const metaName =
            typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
              ? user.user_metadata.full_name.trim().split(' ')[0]
              : null;
          pname = metaName || user.email?.split('@')[0] || 'Student';
        }
      } catch {
        // Keep anonymous fallback handle if offline
      }

      if (!mounted) return;
      setSelfId(pid);
      setSelfName(pname);
      setPlayers([
        {
          participantId: pid,
          name: pname,
          score: latestScoreRef.current,
          updatedAt: Date.now(),
        },
      ]);

      const channel = supabase.channel(`edvoura-peer-room:${roomCode}`, {
        config: {
          presence: { key: pid },
        },
      });

      channel
        .on('presence', { event: 'sync' }, () => {
          if (!mounted) return;
          const state = channel.presenceState() as Record<string, Array<Record<string, any>>>;
          setPlayers((prev) => {
            const byId = new Map<string, LivePeerPlayer>();
            for (const p of prev) {
              byId.set(p.participantId, p);
            }
            for (const [key, metas] of Object.entries(state)) {
              const latestMeta = metas[metas.length - 1];
              if (!latestMeta) continue;
              const existing = byId.get(key);
              const metaScore = typeof latestMeta.score === 'number' ? latestMeta.score : 0;
              byId.set(key, {
                participantId: key,
                name: typeof latestMeta.name === 'string' ? latestMeta.name : existing?.name || 'Classmate',
                score: Math.max(existing?.score ?? 0, metaScore),
                updatedAt: Date.now(),
              });
            }
            return Array.from(byId.values()).sort((a, b) => b.score - a.score);
          });
        })
        .on('broadcast', { event: 'score_update' }, ({ payload }: { payload: any }) => {
          if (!mounted || !payload?.participantId) return;
          setPlayers((prev) => {
            const next = prev.filter((p) => p.participantId !== payload.participantId);
            next.push({
              participantId: String(payload.participantId),
              name: String(payload.name || 'Classmate'),
              score: Number(payload.score || 0),
              updatedAt: Number(payload.updatedAt || Date.now()),
            });
            return next.sort((a, b) => b.score - a.score);
          });
        })
        .subscribe(async (status: string) => {
          if (!mounted) return;
          if (status === 'SUBSCRIBED') {
            setConnected(true);
            await channel.track({
              name: pname,
              score: latestScoreRef.current,
              joinedAt: Date.now(),
            });
            await channel.send({
              type: 'broadcast',
              event: 'score_update',
              payload: {
                participantId: pid,
                name: pname,
                score: latestScoreRef.current,
                updatedAt: Date.now(),
              },
            });
          }
        });

      channelRef.current = channel;
    };

    void setupRealtime();

    return () => {
      mounted = false;
      setConnected(false);
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [roomCode]);

  useEffect(() => {
    if (!roomCode) return;
    setPlayers((prev) => {
      const others = prev.filter((p) => p.participantId !== selfId);
      const updated: LivePeerPlayer = {
        participantId: selfId,
        name: selfName,
        score,
        updatedAt: Date.now(),
      };
      return [...others, updated].sort((a, b) => b.score - a.score);
    });

    const channel = channelRef.current;
    if (channel && connected) {
      void channel.track({ name: selfName, score, updatedAt: Date.now() });
      void channel.send({
        type: 'broadcast',
        event: 'score_update',
        payload: {
          participantId: selfId,
          name: selfName,
          score,
          updatedAt: Date.now(),
        },
      });
    }
  }, [score, roomCode, selfId, selfName, connected]);

  if (!roomCode) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`${
        compact ? 'px-4 py-1.5 text-[11px]' : 'mb-4 rounded-2xl px-4 py-2.5 text-xs'
      } border-b-2 border-[#060E1C] bg-[#0A1628] text-white flex flex-wrap items-center justify-between gap-2`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] text-[#0A1628] px-2.5 py-0.5 font-black uppercase tracking-wider text-[10px]">
          <Radio className={`w-3 h-3 ${connected ? 'text-emerald-700 animate-pulse' : 'text-[#0A1628]'}`} />
          Live Room {roomCode}
        </span>
        {keyStage && (
          <span className="rounded bg-white/10 px-2 py-0.5 font-bold text-sky-200 text-[10px]">
            {keyStage} Locked
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-white/80 font-semibold text-[11px]">
          <Users className="w-3.5 h-3.5 text-[#F5C518]" />
          {players.length} {players.length === 1 ? 'player' : 'players'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {players.slice(0, 4).map((p, idx) => (
            <span
              key={p.participantId}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border ${
                p.participantId === selfId
                  ? 'bg-[#F5C518]/20 border-[#F5C518] text-[#F5C518]'
                  : 'bg-white/8 border-white/15 text-white/90'
              }`}
            >
              {idx === 0 && <Trophy className="w-3 h-3 text-[#F5C518]" />}
              <span>{p.participantId === selfId ? `${p.name} (You)` : p.name}:</span>
              <span className="font-black">{p.score}</span>
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Invite'}
        </button>
      </div>
    </div>
  );
}
