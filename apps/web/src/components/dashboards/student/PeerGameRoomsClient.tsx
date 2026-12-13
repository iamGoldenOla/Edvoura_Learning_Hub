'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Gamepad2,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { getKeyStage } from '@/lib/school/keyStage';
import { getClassFormatMeta, type ClassFormatPreference } from '@/lib/school/classFormat';

interface PeerGameItem {
  id: string;
  title: string;
  category: string;
  desc: string;
  accent: string;
}

const PEER_GAMES: PeerGameItem[] = [
  {
    id: 'millionaire',
    title: 'Who Wants to Be a Millionaire (3D)',
    category: 'Quiz Show',
    desc: 'Stepped academic trivia challenge with lifelines & Key-Stage scaling.',
    accent: 'bg-amber-100',
  },
  {
    id: 'current-affairs',
    title: 'Global Current Affairs',
    category: '3D Knowledge',
    desc: 'World events, civic leaders & geography mastery challenges.',
    accent: 'bg-sky-100',
  },
  {
    id: 'do-you-know',
    title: 'Do You Know? Fact Arena',
    category: 'Rapid Trivia',
    desc: 'Fast-paced STEM, history & general knowledge duels.',
    accent: 'bg-emerald-100',
  },
  {
    id: 'word-play',
    title: 'Word Play (4-in-1 Vocabulary)',
    category: 'Literacy',
    desc: 'Word Scramble, Hangman, Word Search & Wordle sprint.',
    accent: 'bg-pink-100',
  },
  {
    id: 'scrabble',
    title: 'Scrabble Word Builder',
    category: 'Board Logic',
    desc: 'Build high-scoring academic words cleanly on the board.',
    accent: 'bg-purple-100',
  },
  {
    id: 'chess',
    title: 'Grandmaster Chess Arena',
    category: 'Strategy',
    desc: 'Spatial thinking and tactical opening mastery.',
    accent: 'bg-slate-100',
  },
  {
    id: 'ayo-opon',
    title: 'Ayo Olopon Traditional Strategy',
    category: 'Mental Math',
    desc: 'Fast seed-counting mental arithmetic challenge.',
    accent: 'bg-orange-100',
  },
  {
    id: 'jenga',
    title: 'Trivia Jenga Tower',
    category: 'STEM Trivia',
    desc: 'Pull blocks cleanly by solving curriculum trivia questions.',
    accent: 'bg-lime-100',
  },
];

function createRoomCode(ks: string) {
  const token = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `EDV-${ks}-${token}`;
}

interface ActivePeerRoom {
  id: string;
  room_code: string;
  game_id: string;
  key_stage: string;
  host_name: string;
}

export function PeerGameRoomsClient({
  studentName,
  gradeDisplayName,
  gradeCode,
  classFormat,
}: {
  studentName: string;
  gradeDisplayName: string;
  gradeCode: string;
  classFormat: ClassFormatPreference;
}) {
  const router = useRouter();
  const ksInfo = getKeyStage(gradeCode);
  const formatMeta = getClassFormatMeta(classFormat);

  const [selectedGameId, setSelectedGameId] = useState<string>('millionaire');
  const [roomCode, setRoomCode] = useState<string>(() => createRoomCode(ksInfo.keyStage));
  const [copied, setCopied] = useState(false);
  const [publishingRoom, setPublishingRoom] = useState(false);
  const [publishedNote, setPublishedNote] = useState<string | null>(null);
  const [activeRooms, setActiveRooms] = useState<ActivePeerRoom[]>([]);

  const [joinInput, setJoinInput] = useState('');
  const [joinGameId, setJoinGameId] = useState<string>('millionaire');
  const [joinError, setJoinError] = useState<string | null>(null);

  const loadOpenRooms = async () => {
    try {
      const res = await fetch('/api/student/games/rooms');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.rooms)) {
        setActiveRooms(data.rooms);
      }
    } catch {
      // Ignore offline/fallback
    }
  };

  useEffect(() => {
    void loadOpenRooms();
  }, []);

  const selectedGame = PEER_GAMES.find((g) => g.id === selectedGameId) ?? PEER_GAMES[0];

  const handlePublishRoom = async () => {
    setPublishingRoom(true);
    setPublishedNote(null);
    try {
      const res = await fetch('/api/student/games/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: selectedGame.id, roomCode }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.room) {
        setPublishedNote(`Published live to ${ksInfo.keyStage} lobby!`);
        await loadOpenRooms();
      } else {
        setPublishedNote('Share your challenge link directly with classmates.');
      }
    } catch {
      setPublishedNote('Share your challenge link directly with classmates.');
    } finally {
      setPublishingRoom(false);
    }
  };

  const handleCloseRoom = async (e: React.MouseEvent, roomId: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch('/api/student/games/rooms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId }),
      });
      if (res.ok) {
        setActiveRooms((prev) => prev.filter((r) => r.id !== roomId));
      }
    } catch {
      // Ignore network errors
    }
  };

  const buildInviteUrl = () => {
    const path = `/dash/student/games/${selectedGame.id}?challenge=${encodeURIComponent(roomCode)}&ks=${ksInfo.keyStage}`;
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${path}`;
    }
    return path;
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleRegenerateCode = () => {
    setRoomCode(createRoomCode(ksInfo.keyStage));
    setCopied(false);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    const trimmed = joinInput.trim();
    if (!trimmed) {
      setJoinError('Paste a Room Code (e.g. EDV-KS2-4A9F) or full Peer Challenge link first.');
      return;
    }

    let extractedCode = trimmed.toUpperCase();
    let extractedKs: string | null = null;
    let targetGame = joinGameId;

    // Support pasting full URL or plain room code
    if (trimmed.includes('/dash/student/games/')) {
      try {
        const parsedUrl = new URL(trimmed.startsWith('http') ? trimmed : `https://edvoura.local${trimmed}`);
        const segments = parsedUrl.pathname.split('/').filter(Boolean);
        const maybeGame = segments[segments.length - 1];
        if (maybeGame && PEER_GAMES.some((g) => g.id === maybeGame)) {
          targetGame = maybeGame;
        }
        extractedCode = (parsedUrl.searchParams.get('challenge') || extractedCode).toUpperCase();
        extractedKs = (parsedUrl.searchParams.get('ks') || '').toUpperCase() || null;
      } catch {
        // Fallback to code regex below
      }
    }

    if (!extractedKs) {
      const ksMatch = extractedCode.match(/\b(KS[1-4])\b/);
      if (ksMatch) {
        extractedKs = ksMatch[1];
      }
    }

    if (extractedKs && extractedKs !== ksInfo.keyStage) {
      setJoinError(
        `Safety Lock: That invite is locked to ${extractedKs}. You are in ${ksInfo.keyStage} (${ksInfo.allowedGrades}), so cross-age rooms are blocked.`,
      );
      return;
    }

    router.push(
      `/dash/student/games/${targetGame}?challenge=${encodeURIComponent(extractedCode)}&ks=${ksInfo.keyStage}`,
    );
  };

  return (
    <div className="space-y-8 pb-12 w-full min-w-0">
      {/* Header */}
      <section className="rounded-[28px] border-[4px] border-dark bg-[#0A1628] text-white p-6 sm:p-9 shadow-[8px_8px_0px_#38BDF8]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dash/student/games"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-black text-white hover:bg-white/20"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Play Zone
              </Link>
              <Link
                href="/dash/student/assembly"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C518]/50 bg-[#F5C518]/15 px-3 py-1 text-[11px] font-black text-[#F5C518] hover:bg-[#F5C518]/25"
              >
                <Users className="w-3.5 h-3.5" /> School Assembly
              </Link>
            </div>

            <h1 className="text-3xl sm:text-4xl font-heading font-black tracking-tight">
              Peer Game Rooms ({ksInfo.keyStage})
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Signed in as <strong>{studentName}</strong> ({gradeDisplayName} · {formatMeta.label}). Create a
              Key-Stage challenge link to play side-by-side with friends in <strong>{ksInfo.allowedGrades}</strong>, or
              join a classmate&apos;s room code below.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-sky-400/40 bg-sky-500/15 p-4 max-w-xs space-y-1">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-sky-300">
              <ShieldCheck className="w-4 h-4" /> Child-Safe Matchmaking
            </div>
            <p className="text-[11px] font-medium text-slate-200 leading-snug">
              All peer rooms enforce strict <strong>{ksInfo.label}</strong> age boundaries. Open cross-grade chatting
              or unverified external rooms are disabled.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Host a Peer Room */}
        <section className="lg:col-span-7 rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-heading font-black text-dark uppercase tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                1. Create a Peer Game Room
              </h2>
              <p className="text-xs font-bold text-dark/60 mt-0.5">
                Pick a game below to generate an invite link locked to {ksInfo.allowedGrades}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRegenerateCode}
              className="rounded-xl border-2 border-dark bg-off-white px-3 py-1.5 text-[11px] font-black uppercase text-dark hover:bg-yellow cursor-pointer"
            >
              New Code
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PEER_GAMES.map((game) => {
              const active = game.id === selectedGameId;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => setSelectedGameId(game.id)}
                  className={`rounded-2xl border-[2.5px] p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-dark bg-yellow/35 shadow-[4px_4px_0px_#060E1C]'
                      : `border-dark/20 ${game.accent} hover:border-dark`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-dark/60">
                      {game.category}
                    </span>
                    {active && <CheckCircle2 className="w-4 h-4 text-dark shrink-0" />}
                  </div>
                  <p className="text-sm font-black text-dark leading-snug">{game.title}</p>
                  <p className="text-[11px] font-semibold text-dark/70 mt-1 line-clamp-2">{game.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border-[2.5px] border-dark bg-off-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-dark/65">
                Your Room Code ({ksInfo.keyStage})
              </span>
              <code className="rounded-lg border-2 border-dark bg-white px-2.5 py-1 text-xs font-black text-dark">
                {roomCode}
              </code>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handlePublishRoom}
                disabled={publishingRoom}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-[2.5px] border-dark bg-emerald-300 px-4 py-3 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:bg-emerald-400 cursor-pointer disabled:opacity-60"
              >
                <Users className="w-4 h-4" />
                {publishingRoom ? 'Listing...' : `Post to ${ksInfo.keyStage} Lobby`}
              </button>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-[2.5px] border-dark bg-white px-4 py-3 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:bg-slate-50 cursor-pointer"
              >
                {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Invite Link'}
              </button>
              <Link
                href={`/dash/student/games/${selectedGame.id}?challenge=${encodeURIComponent(roomCode)}&ks=${ksInfo.keyStage}`}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-[2.5px] border-dark bg-[#F5C518] px-4 py-3 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:bg-yellow-300"
              >
                <Gamepad2 className="w-4 h-4" /> Enter Room
              </Link>
            </div>
            {publishedNote && (
              <p className="text-[11px] font-bold text-emerald-900">{publishedNote}</p>
            )}
          </div>

          {activeRooms.length > 0 && (
            <div className="rounded-2xl border-[2.5px] border-dark bg-sky-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-dark">
                  Open {ksInfo.keyStage} Classmate Rooms ({activeRooms.length})
                </span>
                <button
                  type="button"
                  onClick={() => void loadOpenRooms()}
                  className="text-[10px] font-black uppercase text-indigo-700 underline cursor-pointer"
                >
                  Refresh
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeRooms.map((room) => (
                  <div
                    key={room.id}
                    className="rounded-xl border-2 border-dark bg-white hover:bg-yellow/25 transition-colors flex items-center justify-between gap-2 pr-2"
                  >
                    <Link
                      href={`/dash/student/games/${room.game_id}?challenge=${encodeURIComponent(room.room_code)}&ks=${room.key_stage}`}
                      className="min-w-0 flex-1 p-3"
                    >
                      <p className="text-xs font-black text-dark truncate">{room.room_code}</p>
                      <p className="text-[10px] font-bold text-dark/65 truncate">
                        Host: {room.host_name} · {room.game_id}
                      </p>
                    </Link>
                    <Link
                      href={`/dash/student/games/${room.game_id}?challenge=${encodeURIComponent(room.room_code)}&ks=${room.key_stage}`}
                      aria-label={`Enter room ${room.room_code}`}
                      className="p-1.5 text-dark hover:text-indigo-700"
                    >
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => void handleCloseRoom(e, room.id)}
                      title="Close room (if you are the host)"
                      aria-label={`Close room ${room.room_code}`}
                      className="p-1.5 rounded-lg border border-dark/20 text-dark/60 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Join a Friend's Room */}
        <section className="lg:col-span-5 rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] flex flex-col justify-between gap-6">
          <form onSubmit={handleJoinRoom} className="space-y-4">
            <div>
              <h2 className="text-xl font-heading font-black text-dark uppercase tracking-tight flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-700" />
                2. Join a Friend&apos;s Room
              </h2>
              <p className="text-xs font-bold text-dark/60 mt-0.5">
                Paste a peer challenge link or room code from a classmate in {ksInfo.allowedGrades}.
              </p>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-dark mb-1.5">
                Select Game (if pasting a short code)
              </label>
              <select
                value={joinGameId}
                onChange={(e) => setJoinGameId(e.target.value)}
                className="w-full rounded-xl border-[2.5px] border-dark bg-off-white px-3.5 py-2.5 text-xs font-bold text-dark outline-none"
              >
                {PEER_GAMES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-dark mb-1.5">
                Room Code or Challenge Link
              </label>
              <input
                type="text"
                value={joinInput}
                onChange={(e) => {
                  setJoinInput(e.target.value);
                  setJoinError(null);
                }}
                placeholder={`e.g. EDV-${ksInfo.keyStage}-7F2A or full URL`}
                className="w-full rounded-xl border-[2.5px] border-dark bg-off-white px-3.5 py-3 text-xs font-mono font-bold text-dark outline-none focus:bg-white"
              />
            </div>

            {joinError && (
              <div className="rounded-xl border-2 border-red-600 bg-red-50 p-3 flex items-start gap-2 text-xs font-bold text-red-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{joinError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-[3px] border-dark bg-[#0A1628] px-5 py-3.5 text-xs font-black uppercase tracking-wider text-[#F5C518] shadow-[4px_4px_0px_#060E1C] hover:bg-[#1B3461] cursor-pointer"
            >
              Validate Key Stage &amp; Join Room <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="rounded-2xl border-2 border-dark/20 bg-emerald-50 p-4 text-xs font-bold text-dark/80 space-y-1.5">
            <strong className="block uppercase text-[10px] tracking-wider text-emerald-900">
              How Key-Stage Group Play Works
            </strong>
            <p className="text-[11px] font-semibold leading-relaxed">
              Sharing a Room Code lets learners in the same Key Stage open identical challenge seeds and compare scores
              safely alongside School Assembly weekly tournaments.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
