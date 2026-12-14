'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Hand,
  NotebookPen,
  Maximize2,
  Minimize2,
  LogOut,
  CheckCircle2,
  Sparkles,
  Captions,
} from 'lucide-react';
import { speakGuidanceText } from '@/lib/voice/speak';

interface ClassroomCinemaFrameProps {
  lessonTitle: string;
  userName: string;
  skillPoints: number;
  dailyStreak: number;
  children: React.ReactNode;
}

export function ClassroomCinemaFrame({
  lessonTitle,
  userName,
  skillPoints,
  dailyStreak,
  children,
}: ClassroomCinemaFrameProps) {
  const [phase, setPhase] = useState<'lesson' | 'quiz'>('lesson');
  const [handRaised, setHandRaised] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesText, setNotesText] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [sp, setSp] = useState(skillPoints);
  const [reaction, setReaction] = useState<string | null>(null);
  const [captionLine, setCaptionLine] = useState(
    `Live Session Active — ${userName}, follow along carefully and earn up to +100 SP.`
  );

  const level = Math.max(1, Math.floor(sp / 250) + 1);

  return (
    <div
      className={`rounded-3xl border-[3px] border-dark bg-[#070E1A] text-white overflow-hidden shadow-2xl ${
        fullscreen ? 'fixed inset-2 z-50 flex flex-col' : ''
      }`}
    >
      {/* Top Focus Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#0A1529] border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600/20 border border-rose-500/40 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
            LIVE SESSION
          </span>
          <h2 className="font-heading text-sm sm:text-base font-extrabold truncate text-white">
            {lessonTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCaptionsOn((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
              captionsOn
                ? 'bg-yellow text-navy border-yellow'
                : 'bg-white/10 text-white border-white/15'
            }`}
          >
            <Captions className="w-3.5 h-3.5" /> CC
          </button>
          <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-[11px] font-bold text-slate-200">
            SP {sp.toLocaleString()} · Lv.{level} · 🔥 {dailyStreak}d
          </span>
        </div>
      </div>

      {/* Main Split Focus Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 p-4 flex-1">
        {/* Left Cinema Workspace Frame (Existing WebRTC / Whiteboard / VR Lab) */}
        <div className="xl:col-span-9 min-w-0 flex flex-col gap-3">
          <div className="relative rounded-2xl border-2 border-dashed border-sky-400/35 bg-white text-dark p-3 overflow-hidden">
            {children}

            {captionsOn && (
              <div className="mt-3 rounded-xl bg-black/85 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white flex items-center justify-between gap-3">
                <span>{captionLine}</span>
                {reaction && <span className="text-lg shrink-0">{reaction}</span>}
              </div>
            )}
          </div>
        </div>

        {/* Right Lesson Flow Rail (Webbo3 Focus Match) */}
        <div className="xl:col-span-3 flex flex-col gap-3">
          <div className="rounded-2xl border border-white/10 bg-[#0D1B33] p-4 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-yellow">
              SESSION FLOW
            </p>
            <button
              type="button"
              onClick={() => {
                setPhase('lesson');
                setCaptionLine('01 Live Classroom Stage active — listen, ask questions, or collaborate on screen.');
              }}
              className={`w-full text-left rounded-xl px-3.5 py-2.5 border text-xs font-extrabold flex items-center justify-between transition-all ${
                phase === 'lesson'
                  ? 'bg-blue-600/25 border-sky-400 text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <span>01 · Interactive Lesson</span>
              {phase === 'lesson' && <span className="w-2 h-2 rounded-full bg-sky-400" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setPhase('quiz');
                setCaptionLine('02 Mastery Check — complete a quick check-in below to claim Skill Points.');
              }}
              className={`w-full text-left rounded-xl px-3.5 py-2.5 border text-xs font-extrabold flex items-center justify-between transition-all ${
                phase === 'quiz'
                  ? 'bg-emerald-600/25 border-emerald-400 text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <span>02 · Comprehension Check</span>
              {phase === 'quiz' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
          </div>

          {phase === 'quiz' && (
            <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/50 p-4 space-y-3">
              <p className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Claim Session Mastery SP
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">
                Tap confirm once you finish following this lesson segment to record progress and unlock +25 SP.
              </p>
              <button
                type="button"
                onClick={async () => {
                  setSp((s) => s + 25);
                  setCaptionLine('Awesome! +25 Skill Points saved to your student dashboard.');
                  speakGuidanceText('Great focus today! Twenty five skill points added.');
                  await fetch('/api/student/pods', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ deltaSp: 25 }),
                  }).catch(() => {});
                }}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs px-3 py-2.5 transition-colors"
              >
                Complete Check (+25 SP)
              </button>
            </div>
          )}

          {notesOpen && (
            <div className="rounded-2xl border border-white/15 bg-[#0D1B33] p-4 space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-sky-300 block">
                Personal Scratchpad Notes
              </label>
              <textarea
                rows={4}
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Write key formulas or ideas from class..."
                className="w-full rounded-xl bg-[#070E1A] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-yellow resize-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Focus Controls Dock */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#0A1529] border-t border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setHandRaised((h) => !h);
              setCaptionLine(
                !handRaised ? `${userName} raised a hand to ask a question.` : `${userName} lowered hand.`
              );
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors ${
              handRaised ? 'bg-yellow text-navy' : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            <Hand className="w-4 h-4" /> {handRaised ? 'Hand Raised' : 'Raise Hand'}
          </button>

          {(['👏', '💡', '🔥'] as const).map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setReaction(emoji);
                setTimeout(() => setReaction(null), 2500);
              }}
              className="rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-bold"
            >
              {emoji} React
            </button>
          ))}

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
              notesOpen ? 'bg-sky-500 text-white' : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            <NotebookPen className="w-4 h-4" /> Notes
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-bold text-white"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            Fullscreen
          </button>

          <Link
            href="/dash/student"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/40 px-3.5 py-2 text-xs font-extrabold text-rose-200"
          >
            <LogOut className="w-4 h-4" /> Leave
          </Link>
        </div>
      </div>
    </div>
  );
}
