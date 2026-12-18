'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Gamepad2,
  HeartHandshake,
  Megaphone,
  Mic,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import type { StudentDashboardData } from '@/lib/app-context';
import { getKeyStage } from '@/lib/school/keyStage';
import { getClassFormatMeta, type ClassFormatPreference } from '@/lib/school/classFormat';

interface AssemblyTopic {
  id: string;
  pillar: 'Soft Skills' | 'Values & Morals' | 'Digital Citizenship' | 'Leadership';
  title: string;
  prompt: string;
  actionStep: string;
  color: string;
}

const ASSEMBLY_TOPICS: AssemblyTopic[] = [
  {
    id: 'integrity-first',
    pillar: 'Values & Morals',
    title: 'Honesty & Academic Integrity',
    prompt: 'True confidence comes from solving problems honestly and asking for help when stuck.',
    actionStep: 'Attempt every quiz question independently before checking hints or notes.',
    color: 'bg-yellow/30',
  },
  {
    id: 'confident-voice',
    pillar: 'Soft Skills',
    title: 'Active Listening & Public Speaking',
    prompt: 'Speak clearly, wait your turn in group discussions, and summarise a classmate’s idea kindly.',
    actionStep: 'Share one clear explanation aloud during your next Google Meet live session.',
    color: 'bg-sky-100',
  },
  {
    id: 'kind-teamwork',
    pillar: 'Leadership',
    title: 'Respect, Empathy & Teamwork',
    prompt: 'Encourage teammates in quiz competitions — we celebrate effort and sportsmanship over bragging.',
    actionStep: 'Send an encouraging comment after completing a peer challenge or group project.',
    color: 'bg-emerald-100',
  },
  {
    id: 'safe-digital-citizen',
    pillar: 'Digital Citizenship',
    title: 'Focus & Online Child Safety',
    prompt: 'Protect private information, keep rooms within your Key Stage, and step away for healthy breaks.',
    actionStep: 'Review your Key-Stage badge before joining any peer game room.',
    color: 'bg-purple-100',
  },
];

const QUIZ_COMPETITIONS = [
  {
    title: 'Inter-Grade Quiz Challenge',
    desc: 'Adaptive grade-matched sprint across Mathematics, English & Science.',
    href: '/dash/student/quiz',
    badge: 'CORE QUIZ',
    bg: 'bg-amber-100',
    icon: Trophy,
  },
  {
    title: 'Edvoura Spelling Bee Stage',
    desc: 'Voice-assisted spelling mastery and vocabulary precision rounds.',
    href: '/dash/student/spelling-bee',
    badge: 'SPELLING',
    bg: 'bg-pink-100',
    icon: Mic,
  },
  {
    title: 'Do You Know? Fact Arena',
    desc: 'Peer challenge trivia covering STEM milestones and everyday reasoning.',
    href: '/dash/student/games/do-you-know',
    badge: 'TRIVIA',
    bg: 'bg-emerald-100',
    icon: Compass,
  },
  {
    title: 'Global Current Affairs Cup',
    desc: 'World geography, civic awareness, and headline comprehension.',
    href: '/dash/student/games/current-affairs',
    badge: 'CURRENT AFFAIRS',
    bg: 'bg-sky-100',
    icon: Megaphone,
  },
];

export function SchoolAssemblyHall({
  studentName,
  gradeDisplayName,
  gradeCode,
  userId,
  classFormat,
  upcomingLessons,
}: {
  studentName: string;
  gradeDisplayName: string;
  gradeCode: string;
  userId: string;
  classFormat: ClassFormatPreference;
  upcomingLessons: StudentDashboardData['upcomingLessons'];
}) {
  const formatMeta = getClassFormatMeta(classFormat);
  const ksInfo = getKeyStage(gradeCode);
  const storageKey = `edvoura_assembly_pledges_${userId}`;

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((v): v is string => typeof v === 'string');
        }
      }
    } catch {
      // Ignore unavailable storage
    }
    return [];
  });
  const [syncedDb, setSyncedDb] = useState(false);

  useEffect(() => {
    let active = true;

    fetch('/api/student/assembly/pledge')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload || payload.fallback) return;
        if (Array.isArray(payload.completedIds)) {
          setCompletedIds(payload.completedIds);
          setSyncedDb(true);
        }
      })
      .catch(() => {
        // Keep local fallback
      });

    return () => {
      active = false;
    };
  }, [storageKey]);

  const togglePledge = (id: string) => {
    const willActivate = !completedIds.includes(id);
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });

    fetch('/api/student/assembly/pledge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId: id, active: willActivate }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload && !payload.fallback) {
          setSyncedDb(true);
        }
      })
      .catch(() => {
        // Fallback already updated locally
      });
  };

  return (
    <div className="space-y-8 pb-12 w-full min-w-0">
      {/* Hero Banner */}
      <section className="rounded-[28px] border-[4px] border-dark bg-[#0A1628] text-white p-6 sm:p-10 shadow-[8px_8px_0px_#F5C518]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-dark bg-[#F5C518] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-dark">
                <Users className="w-3.5 h-3.5" /> School Assembly &amp; Group Hall
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold text-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-[#F5C518]" /> {ksInfo.label} · {gradeDisplayName}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-200">
                Enrollment Mode: {formatMeta.label}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-heading font-black tracking-tight text-white">
              Welcome to Edvoura Assembly, {studentName.split(' ')[0]}!
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Every Edvoura learner — whether enrolled in <strong>1-on-1 Coaching</strong>,{' '}
              <strong>Group Classes</strong>, or <strong>Both</strong> — joins this shared Assembly for weekly
              values &amp; soft-skills sessions, inter-grade quiz competitions, and Key-Stage peer game rooms.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/dash/student/games/rooms"
              className="inline-flex items-center gap-2 rounded-xl border-[3px] border-dark bg-[#F5C518] px-5 py-3 text-xs font-black uppercase tracking-wider text-dark shadow-[4px_4px_0px_#FFFFFF] hover:bg-yellow-300 transition-all"
            >
              <Gamepad2 className="w-4 h-4" /> Open Peer Game Rooms
            </Link>
            <Link
              href="/dash/student/live"
              className="inline-flex items-center gap-2 rounded-xl border-[3px] border-white/30 bg-white/10 px-5 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-white/20 transition-all"
            >
              <Video className="w-4 h-4 text-sky-300" /> Live Google Meet Hall
            </Link>
          </div>
        </div>
      </section>

      {/* Soft Skills, Values & Morals Assembly */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-heading font-black text-dark uppercase tracking-tight flex items-center gap-2">
              <HeartHandshake className="w-6 h-6 text-indigo-700" />
              Soft Skills, Values &amp; Morals Assembly
            </h2>
            <p className="text-xs font-bold text-dark/65 mt-0.5">
              Commit to this week&apos;s character habits ({completedIds.length}/{ASSEMBLY_TOPICS.length} pledged{syncedDb ? ' · synced to your student record' : ''}).
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white px-3 py-1.5 text-xs font-black text-dark shadow-[3px_3px_0px_#060E1C]">
            <Award className="w-4 h-4 text-amber-500" /> {completedIds.length * 25} Assembly Character Points
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ASSEMBLY_TOPICS.map((topic) => {
            const done = completedIds.includes(topic.id);
            return (
              <div
                key={topic.id}
                className={`rounded-[24px] border-[3px] border-dark ${topic.color} p-6 shadow-[6px_6px_0px_#060E1C] flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2">
                  <span className="inline-block rounded-lg border-2 border-dark bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-dark">
                    {topic.pillar}
                  </span>
                  <h3 className="text-lg font-black text-dark">{topic.title}</h3>
                  <p className="text-xs font-bold text-dark/80 leading-relaxed">{topic.prompt}</p>
                  <div className="rounded-xl border-2 border-dark/20 bg-white/85 p-3 text-xs font-semibold text-dark">
                    <strong className="uppercase text-[10px] tracking-wider block text-dark/60 mb-0.5">
                      Weekly Practice Action
                    </strong>
                    {topic.actionStep}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => togglePledge(topic.id)}
                  className={`w-full rounded-xl border-[2.5px] border-dark py-2.5 px-4 text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    done
                      ? 'bg-emerald-400 text-dark shadow-none'
                      : 'bg-white text-dark shadow-[3px_3px_0px_#060E1C] hover:bg-[#F5C518]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {done ? 'Pledged for This Week' : 'Commit to This Value'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inter-Grade Quiz Competitions & Live Group Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-heading font-black text-dark uppercase tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Quiz Competitions &amp; Group Challenges
              </h2>
              <p className="text-xs font-bold text-dark/60 mt-0.5">
                Compete in spelling, current affairs, and curriculum sprints or invite classmates via Peer Game Rooms.
              </p>
            </div>
            <Link
              href="/dash/student/games/rooms"
              className="text-xs font-black uppercase text-indigo-700 hover:underline shrink-0"
            >
              Peer Rooms →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {QUIZ_COMPETITIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-2xl border-[2.5px] border-dark ${item.bg} p-4 shadow-[4px_4px_0px_#060E1C] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Icon className="w-5 h-5 text-dark" />
                      <span className="rounded bg-dark text-[#F5C518] px-2 py-0.5 text-[9px] font-black uppercase tracking-widest">
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-dark">{item.title}</h3>
                    <p className="text-xs font-bold text-dark/70 mt-1">{item.desc}</p>
                  </div>
                  <span className="text-xs font-black text-dark uppercase tracking-wider">Enter Stage →</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-[24px] border-[3px] border-dark bg-white p-6 shadow-[6px_6px_0px_#060E1C] space-y-4">
          <h2 className="text-xl font-heading font-black text-dark uppercase tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-700" />
            Scheduled Assembly &amp; Group Sessions
          </h2>

          {upcomingLessons.length > 0 ? (
            <div className="space-y-3">
              {[...upcomingLessons]
                .sort((a, b) => {
                  const aIsAssembly = /assembly|values|moral|soft skill/i.test(a.title);
                  const bIsAssembly = /assembly|values|moral|soft skill/i.test(b.title);
                  if (aIsAssembly !== bIsAssembly) return aIsAssembly ? -1 : 1;
                  return new Date(a.scheduledStartAt).getTime() - new Date(b.scheduledStartAt).getTime();
                })
                .slice(0, 4)
                .map((lesson) => {
                  const isAssembly = /assembly|values|moral|soft skill/i.test(lesson.title);
                  return (
                    <div
                      key={lesson.id}
                      className={`rounded-xl border-2 border-dark p-3.5 space-y-1.5 ${
                        isAssembly ? 'bg-amber-50' : 'bg-off-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-black text-dark">{lesson.title}</p>
                        {isAssembly && (
                          <span className="shrink-0 rounded-full border border-dark bg-[#F5C518] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-dark">
                            Assembly &amp; Values
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-dark/65">
                        {lesson.subjectName} · {lesson.classTitle}
                        {lesson.tutorName ? ` · Hosted by ${lesson.tutorName}` : ''}
                      </p>
                      <p className="text-[10px] font-black uppercase text-indigo-700">
                        {new Date(lesson.scheduledStartAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                      <Link
                        href={lesson.joinUrl ? `/dash/student/live/classroom?lessonId=${lesson.id}` : '/dash/student/live'}
                        className="inline-flex items-center gap-1 text-[11px] font-black text-dark underline pt-1"
                      >
                        Open Google Meet / Live Class →
                      </Link>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-dark/25 bg-off-white p-5 text-center space-y-2.5">
              <BookOpen className="w-7 h-7 text-dark/35 mx-auto" />
              <p className="text-xs font-bold text-dark/70">
                No tutor-scheduled group assembly or cohort call is active right now.
              </p>
              <Link
                href="/dash/student/live"
                className="inline-flex items-center justify-center rounded-xl border-2 border-dark bg-[#F5C518] px-4 py-2 text-[11px] font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C]"
              >
                Open Live Room Schedule
              </Link>
            </div>
          )}

          <div className="rounded-xl border-2 border-dark/20 bg-sky-50 p-3.5 text-[11px] font-semibold text-dark/80 space-y-1">
            <strong className="block text-dark uppercase text-[10px] tracking-wider">Key-Stage Peer Protection</strong>
            Peer game invites created in your room lobby are locked to <strong>{ksInfo.allowedGrades}</strong> ({ksInfo.keyStage}).
          </div>
        </section>
      </div>
    </div>
  );
}
