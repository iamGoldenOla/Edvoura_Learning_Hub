'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Play, Trophy, ClipboardList, Calendar } from 'lucide-react';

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
  const totalSlides = 3;

  const lessonHref = nextLessonId
    ? `/dash/student/live/classroom?lessonId=${encodeURIComponent(nextLessonId)}`
    : '/dash/student/live/classroom';

  return (
    <div className="relative rounded-2xl border-[4px] border-[#9A6324] bg-gradient-to-br from-[#C89356] via-[#BD8547] to-[#A66F33] p-4 shadow-[6px_6px_0px_#060E1C] flex flex-col justify-between min-h-[380px] overflow-hidden">
      {/* Top Corkboard Pin */}
      <div className="flex items-center justify-center mb-3 relative z-10">
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF8EB] px-3.5 py-1.5 border border-[#7C4C17] shadow-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-dark inline-block" />
          <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#3B230A]">
            NOTICE BOARD
          </span>
        </div>
      </div>

      {/* Pinned Paper Sheet */}
      <div className="relative bg-[#FFFDF7] rounded-xl border-2 border-[#E6DAC3] p-5 shadow-md flex-1 flex flex-col justify-between">
        {/* Red pushpin + Ribbon badge */}
        <div className="w-3.5 h-3.5 rounded-full bg-rose-600 shadow mx-auto -mt-7 mb-3 border border-white" />

        {slide === 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-700">
                <Calendar className="w-3.5 h-3.5" /> Upcoming Session
              </span>
              <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white rotate-2 shadow-sm">
                LIVE ROOM
              </span>
            </div>

            <h3 className="font-heading text-lg font-black text-navy leading-snug">
              {nextLessonTitle}
            </h3>
            <p className="text-xs font-bold text-slate-600">
              {nextLessonSubject} · Tutor {nextLessonTutor}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Join on time, take live notes, and answer questions during class to earn bonus Skill Points!
            </p>

            <div className="pt-2 space-y-2">
              <Link
                href={lessonHref}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs px-4 py-3 shadow-sm transition-colors"
              >
                <Play className="w-4 h-4 fill-current" /> Enter Classroom →
              </Link>
              <Link
                href="/dash/student/quiz"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy font-bold text-xs px-3 py-2 transition-colors"
              >
                Quick Warmup Quiz
              </Link>
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-700">
                <Trophy className="w-3.5 h-3.5" /> Pod League Standings
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                {skillPoints} SP
              </span>
            </div>

            {activePodName && (
              <div className="rounded-lg bg-navy/5 border border-navy/10 px-3 py-2 text-xs font-bold text-navy">
                Your Cohort: <span className="text-indigo-700">{activePodName}</span>
              </div>
            )}

            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {podLeaderboard.length > 0 ? (
                podLeaderboard.map((pod, idx) => (
                  <div
                    key={pod.podId}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-black text-amber-600">#{idx + 1}</span>
                      <span className="font-bold text-navy truncate">{pod.podName}</span>
                    </div>
                    <span className="font-black text-navy shrink-0">{pod.totalPoints} pts</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 py-3">
                  Complete today&apos;s quiz or lesson turn to post your Pod&apos;s first league points!
                </p>
              )}
            </div>

            <Link
              href="/dash/student/leaderboard"
              className="w-full inline-flex items-center justify-center rounded-xl bg-navy text-yellow font-black text-xs px-4 py-2.5"
            >
              Open Full League →
            </Link>
          </div>
        )}

        {slide === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-purple-700">
                <ClipboardList className="w-3.5 h-3.5" /> Action Queue
              </span>
              <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-900">
                {pendingTaskCount} Pending
              </span>
            </div>

            <h3 className="font-heading text-base font-black text-navy">
              {pendingTaskCount > 0
                ? `${pendingTaskCount} assignment${pendingTaskCount === 1 ? '' : 's'} waiting`
                : 'All caught up on assignments!'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Submit pending work, practise past questions, or join your school peer game room to sharpen skills.
            </p>

            <div className="pt-2 space-y-2">
              <Link
                href="/dash/student/assignments"
                className="w-full inline-flex items-center justify-center rounded-xl bg-yellow hover:bg-yellow-light text-navy font-black text-xs px-4 py-3 border-2 border-navy"
              >
                Open Assignments →
              </Link>
              <Link
                href="/dash/student/games/rooms"
                className="w-full inline-flex items-center justify-center rounded-xl bg-slate-100 text-navy font-bold text-xs px-3 py-2"
              >
                Visit Peer Game Rooms
              </Link>
            </div>
          </div>
        )}

        {/* Dots indicator */}
        <div className="flex items-center justify-center gap-1.5 pt-3">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Notice board slide ${idx + 1}`}
              onClick={() => setSlide(idx)}
              className={`h-2 rounded-full transition-all ${
                slide === idx ? 'w-5 bg-navy' : 'w-2 bg-slate-300'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Left / Right Circular Carousel Controls */}
      <button
        type="button"
        aria-label="Previous notice"
        onClick={() => setSlide((prev) => (prev - 1 + totalSlides) % totalSlides)}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-dark/55 hover:bg-dark/80 text-white flex items-center justify-center shadow"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Next notice"
        onClick={() => setSlide((prev) => (prev + 1) % totalSlides)}
        className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-dark/55 hover:bg-dark/80 text-white flex items-center justify-center shadow"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
