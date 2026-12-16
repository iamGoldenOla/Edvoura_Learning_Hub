'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Trophy, ClipboardList, Calendar } from 'lucide-react';

interface NoticeBoardCarouselProps {
  nextLessonTitle: string;
  nextLessonSubject: string;
  nextLessonTutor: string;
  nextLessonId?: string;
  pendingTaskCount: number;
  activePodName?: string | null;
  skillPoints: number;
  podLeaderboard: Array<{
    podId: string;
    podName: string;
    totalPoints: number;
    memberCount: number;
  }>;
}

export function NoticeBoardCarousel({
  nextLessonTitle,
  nextLessonSubject,
  nextLessonTutor,
  nextLessonId,
  pendingTaskCount,
  activePodName,
  skillPoints,
  podLeaderboard,
}: NoticeBoardCarouselProps) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const totalSlides = 3;

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setSlide((prev) => (prev + 1) % totalSlides);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const lessonHref = nextLessonId
    ? `/dash/student/live/classroom?lessonId=${encodeURIComponent(nextLessonId)}`
    : '/dash/student/live/classroom';

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative h-full rounded-2xl border-[3px] border-[#9A6324] bg-gradient-to-br from-[#C89356] via-[#BD8547] to-[#A66F33] p-2.5 shadow-[5px_5px_0px_#060E1C] flex flex-col justify-between min-h-[380px] overflow-hidden"
    >
      {/* Top Corkboard Pin */}
      <div className="flex items-center justify-center mb-2 relative z-10">
        <div className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF8EB] px-2.5 py-1 border border-[#7C4C17] shadow-sm">
          <span className="w-2 h-2 rounded-full bg-rose-500 border border-dark inline-block" />
          <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#3B230A]">
            NOTICE BOARD
          </span>
        </div>
      </div>

      {/* Auto-Sliding Pinned Paper Sheet */}
      <div className="relative bg-[#FFFDF7] rounded-xl border-2 border-[#E6DAC3] p-3.5 shadow-md flex-1 flex flex-col justify-between overflow-hidden">
        <div className="w-3 h-3 rounded-full bg-rose-600 shadow mx-auto -mt-5 mb-2 border border-white shrink-0" />

        <div className="flex-1 overflow-hidden relative">
          <div
            className="flex h-full transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${slide * 100}%)` }}
          >
            {/* Slide 1: Next Live Session */}
            <div className="w-full shrink-0 flex flex-col justify-between space-y-2.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-amber-700">
                    <Calendar className="w-3 h-3" /> Upcoming
                  </span>
                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white rotate-2 shadow-sm">
                    LIVE ROOM
                  </span>
                </div>

                <h3 className="font-heading text-base font-black text-navy leading-snug line-clamp-2">
                  {nextLessonTitle}
                </h3>
                <p className="text-[11px] font-bold text-slate-600 line-clamp-2">
                  {nextLessonSubject} · Tutor {nextLessonTutor}
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-3">
                  Join on time, take live notes, and answer questions during class to earn Skill Points!
                </p>
              </div>

              <div className="pt-1 space-y-1.5">
                <Link
                  href={lessonHref}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs px-3 py-2.5 shadow-sm transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Enter Classroom →
                </Link>
                <Link
                  href="/dash/student/quiz"
                  className="w-full inline-flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-navy font-bold text-[11px] px-2.5 py-2 transition-colors"
                >
                  Quick Warmup Quiz
                </Link>
              </div>
            </div>

            {/* Slide 2: Pod Standings */}
            <div className="w-full shrink-0 flex flex-col justify-between space-y-2.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-indigo-700">
                    <Trophy className="w-3 h-3" /> Class Standings
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                    {skillPoints} SP
                  </span>
                </div>

                {activePodName && (
                  <div className="rounded-lg bg-navy/5 border border-navy/10 px-2.5 py-1.5 text-[11px] font-bold text-navy truncate">
                    Circle: <span className="text-indigo-700">{activePodName}</span>
                  </div>
                )}

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {podLeaderboard.length > 0 ? (
                    podLeaderboard.map((pod, idx) => (
                      <div
                        key={pod.podId}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-black text-amber-600">#{idx + 1}</span>
                          <span className="font-bold text-navy truncate">{pod.podName}</span>
                        </div>
                        <span className="font-black text-navy shrink-0">{pod.totalPoints} pts</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-500 py-2 leading-relaxed">
                      Complete today&apos;s lesson or quiz to post your class circle&apos;s first points!
                    </p>
                  )}
                </div>
              </div>

              <Link
                href="/dash/student/leaderboard"
                className="w-full inline-flex items-center justify-center rounded-xl bg-navy text-yellow font-black text-xs px-3 py-2.5"
              >
                Open League →
              </Link>
            </div>

            {/* Slide 3: Pending Work */}
            <div className="w-full shrink-0 flex flex-col justify-between space-y-2.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-purple-700">
                    <ClipboardList className="w-3 h-3" /> Homework Queue
                  </span>
                  <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-black text-purple-900">
                    {pendingTaskCount} Pending
                  </span>
                </div>

                <h3 className="font-heading text-base font-black text-navy leading-snug">
                  {pendingTaskCount > 0
                    ? `${pendingTaskCount} task${pendingTaskCount === 1 ? '' : 's'} waiting`
                    : 'All caught up on work!'}
                </h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Turn in class homework or visit Play Zone to practise phonics, numbers, and puzzles.
                </p>
              </div>

              <div className="pt-1 space-y-1.5">
                <Link
                  href="/dash/student/assignments"
                  className="w-full inline-flex items-center justify-center rounded-xl bg-yellow hover:bg-yellow-light text-navy font-black text-xs px-3 py-2.5 border-2 border-navy"
                >
                  Open Assignments →
                </Link>
                <Link
                  href="/dash/student/games"
                  className="w-full inline-flex items-center justify-center rounded-xl bg-slate-100 text-navy font-bold text-[11px] px-2.5 py-2"
                >
                  Visit Play Zone
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Auto-slider progress dots (no < > arrows blocking text) */}
        <div className="flex items-center justify-center gap-1.5 pt-2.5">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Notice board slide ${idx + 1}`}
              onClick={() => setSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                slide === idx ? 'w-5 bg-navy' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
