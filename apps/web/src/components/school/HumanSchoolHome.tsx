'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Globe,
  GraduationCap,
  HelpCircle,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import SchoolGatesIntro from '@/components/school/SchoolGatesIntro';
import { CAMPUS_FACULTY, SCHOOL_GRADES } from '@/lib/school/grades';
import { createClient } from '@/utils/supabase/client';

const ADMISSIONS_FAQS = [
  {
    q: 'How do I choose between 1-on-1 and Group classes?',
    a: '1-on-1 classes are paced strictly to your child’s strengths, weak spots, and family schedule. Small-group pods and school assemblies add peer discussion, quizzes, and teamwork.',
  },
  {
    q: 'Does a parent have to create an email for a young child?',
    a: 'No. When a parent signs up and adds a child (Grades 1–12), Edvoura automatically provisions a clean @edvoura.internal login email and a short kid-friendly access pass code linked to your Parent Portal.',
  },
  {
    q: 'What curriculum & exams do Edvoura tutors support?',
    a: 'Grades 1–12 core academics aligned with Nigerian & British/Cambridge standards, plus WAEC, NECO, GCE, JAMB, IGCSE, TOEFL preparation, and dignity-first Adult Literacy.',
  },
  {
    q: 'What equipment does my child need to join?',
    a: 'A reliable internet connection, a laptop or tablet with a camera and microphone, and a quiet desk space are all that is required.',
  },
];

const CORRIDOR_LINKS = [
  { href: '/online-tutoring-uzbekistan', label: 'Uzbekistan' },
  { href: '/online-tutoring-japan', label: 'Japan' },
  { href: '/online-tutoring-china', label: 'China' },
  { href: '/online-tutoring-south-korea', label: 'South Korea' },
  { href: '/online-tutoring-canada', label: 'Canada' },
  { href: '/online-tutoring-uae', label: 'UAE' },
];

export default function HumanSchoolHome() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [dashboardHref, setDashboardHref] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeWingFilter, setActiveWingFilter] = useState<'all' | 'elementary' | 'junior' | 'senior'>('all');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setReducedMotion(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        const user = data?.user;
        if (!user || cancelled) return;
        const role = String(user.user_metadata?.role || user.app_metadata?.role || 'student').toLowerCase();
        const route =
          role === 'tutor'
            ? '/dash/tutor'
            : role === 'parent'
            ? '/dash/parent'
            : role === 'admin' || role === 'super_admin'
            ? '/dash/admin'
            : '/dash/student';
        if (!cancelled) setDashboardHref(route);
      } catch {
        // Anonymous visitor
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleGrades = SCHOOL_GRADES.filter((g) => {
    if (activeWingFilter === 'elementary') return g.gradeNumber <= 6;
    if (activeWingFilter === 'junior') return g.gradeNumber >= 7 && g.gradeNumber <= 9;
    if (activeWingFilter === 'senior') return g.gradeNumber >= 10;
    return true;
  });

  return (
    <div className="bg-[#FAF7F0] text-[#0A1628] overflow-x-clip">
      <SchoolGatesIntro
        isLite={false}
        reducedMotion={reducedMotion}
        sceneReady={true}
        onRevealStart={() => setCurtainOpen(true)}
      />

      {/* HERO — Warm, Calm Human Welcome */}
      <section className="pt-28 pb-16 sm:pt-32 sm:pb-24 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5C518]/25 border border-[#0A1628]/20 text-[11px] font-heading font-black uppercase tracking-[0.12em] text-[#0A1628]">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Live Human-Led School · Grades 1–12 &amp; Adults
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl xl:text-[3.65rem] font-extrabold tracking-tight leading-[1.06] text-[#0A1628]">
              Real Tutors. Structured Grades. A Living School Online.
            </h1>

            <p className="text-base sm:text-lg text-[#0A1628]/78 leading-relaxed max-w-xl font-medium">
              We pair every child with a dedicated human educator for live Google Meet lessons, interactive homework, and weekly progress updates parents can trust — from Primary 1 through Senior High, Exam Prep, and Adult Literacy.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/campus"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-[#F5C518] text-[#0A1628] border-2 border-[#0A1628] shadow-[4px_4px_0px_#0A1628] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0A1628] transition-all font-heading font-black text-xs sm:text-sm uppercase tracking-wider"
              >
                <Building2 className="w-4 h-4" />
                Explore 3D School Campus
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href={dashboardHref ?? '/signup?role=parent'}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-[#0A1628] text-white border-2 border-[#0A1628] shadow-[4px_4px_0px_#F5C518] hover:bg-[#132645] transition-all font-heading font-extrabold text-xs sm:text-sm uppercase tracking-wider"
              >
                {dashboardHref ? 'Open My Dashboard' : 'Enroll / Sign Up Free'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs font-bold text-[#0A1628]/75">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Dedicated Grade 1–12 Dashboards</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Live 1-on-1 &amp; Group Pods</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Sessions from $20/hr</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-12 gap-3.5 items-stretch">
              <div className="col-span-12 sm:col-span-7 rounded-3xl overflow-hidden border-2 border-[#0A1628] shadow-[8px_8px_0px_#0A1628] bg-white">
                <div className="aspect-[4/4.2] w-full relative">
                  <img
                    src="/images/tutor_session.png"
                    alt="Dedicated Edvoura educator leading a live online lesson"
                    className="w-full h-full object-cover object-[50%_22%]"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#0A1628]/90 via-[#0A1628]/55 to-transparent text-white">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-heading font-black uppercase tracking-wider text-[#F5C518]">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Live Google Meet Classes
                    </span>
                    <p className="text-sm font-heading font-extrabold mt-0.5">
                      Educators who know every learner by name
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-12 sm:col-span-5 flex flex-row sm:flex-col gap-3.5">
                <div className="flex-1 rounded-3xl overflow-hidden border-2 border-[#0A1628] shadow-[6px_6px_0px_#0A1628] bg-white">
                  <div className="aspect-[4/3.6] w-full relative">
                    <img
                      src="/images/hero_student.png"
                      alt="Teen student studying comfortably at home"
                      className="w-full h-full object-cover object-[50%_20%]"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#0A1628]/85 to-transparent text-white">
                      <p className="text-xs font-heading font-extrabold">Grades 7–12 &amp; Exam Prep</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 rounded-3xl overflow-hidden border-2 border-[#0A1628] shadow-[6px_6px_0px_#0A1628] bg-white">
                  <div className="aspect-[4/3.6] w-full relative">
                    <img
                      src="/images/client_china.png"
                      alt="Young learner smiling at study desk"
                      className="w-full h-full object-cover object-[50%_20%]"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#0A1628]/85 to-transparent text-white">
                      <p className="text-xs font-heading font-extrabold">Primary Grades 1–6</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOUR PATHWAYS — Human Story */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-[#0A1628]/10 bg-white">
        <div className="mx-auto max-w-[1380px]">
          <div className="max-w-2xl mb-10">
            <span className="text-[11px] font-heading font-black uppercase tracking-[0.14em] text-[#B8860B]">
              Personalized Pathways
            </span>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-[#0A1628] tracking-tight">
              Built for Families, Teens, Exam Candidates &amp; Adult Learners.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-3xl border-2 border-[#0A1628] bg-[#FAF7F0] overflow-hidden shadow-[6px_6px_0px_#0A1628] flex flex-col">
              <div className="aspect-[16/11] w-full overflow-hidden border-b-2 border-[#0A1628]">
                <img
                  src="/images/client_china.png"
                  alt="Primary school student smiling"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <span className="text-[10px] font-heading font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 border border-emerald-800/30 px-2.5 py-1 rounded-full self-start">
                  Primary · Grades 1–6
                </span>
                <h3 className="mt-3 font-heading text-xl font-extrabold text-[#0A1628]">
                  Warm Foundations &amp; Parent Peace of Mind
                </h3>
                <p className="mt-2 text-sm text-[#0A1628]/75 leading-relaxed flex-1">
                  Parents enrol their child once and get an instant, kid-friendly Grade Dashboard, clean pass code login, phonics/literacy support, and weekly progress visibility.
                </p>
                <Link
                  href="/signup?role=parent"
                  className="mt-5 inline-flex items-center gap-1.5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#0A1628] hover:text-[#B8860B]"
                >
                  Enroll Your Child <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border-2 border-[#0A1628] bg-[#FAF7F0] overflow-hidden shadow-[6px_6px_0px_#0A1628] flex flex-col">
              <div className="aspect-[16/11] w-full overflow-hidden border-b-2 border-[#0A1628]">
                <img
                  src="/images/hero_student.png"
                  alt="Secondary school learner focused at desk"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <span className="text-[10px] font-heading font-black uppercase tracking-wider text-blue-900 bg-blue-100 border border-blue-900/30 px-2.5 py-1 rounded-full self-start">
                  Junior &amp; Senior · Grades 7–12
                </span>
                <h3 className="mt-3 font-heading text-xl font-extrabold text-[#0A1628]">
                  1-on-1 Coaching + Exam Pod Accountability
                </h3>
                <p className="mt-2 text-sm text-[#0A1628]/75 leading-relaxed flex-1">
                  Subject mastery in Mathematics, Sciences, English, and Computing paired with WAEC, NECO, JAMB, IGCSE, Cambridge &amp; TOEFL mock practice.
                </p>
                <Link
                  href="/signup"
                  className="mt-5 inline-flex items-center gap-1.5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#0A1628] hover:text-[#B8860B]"
                >
                  Choose Track <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border-2 border-[#0A1628] bg-[#FAF7F0] overflow-hidden shadow-[6px_6px_0px_#0A1628] flex flex-col">
              <div className="aspect-[16/11] w-full overflow-hidden border-b-2 border-[#0A1628]">
                <img
                  src="/images/client_canada.png"
                  alt="Smiling adult mentor and lifelong learner"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <span className="text-[10px] font-heading font-black uppercase tracking-wider text-amber-950 bg-amber-100 border border-amber-900/30 px-2.5 py-1 rounded-full self-start">
                  Adult Literacy &amp; Lifelong Learning
                </span>
                <h3 className="mt-3 font-heading text-xl font-extrabold text-[#0A1628]">
                  Dignity-First Voice-Guided Adult Studio
                </h3>
                <p className="mt-2 text-sm text-[#0A1628]/75 leading-relaxed flex-1">
                  Simple phone + 4-digit PIN access, spoken audio guidance on every screen, practical reading, writing, numeracy, and career upskilling at your own pace.
                </p>
                <Link
                  href="/signup"
                  className="mt-5 inline-flex items-center gap-1.5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#0A1628] hover:text-[#B8860B]"
                >
                  Start Adult Track <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BRIDGE BAND — Pure Interactive 3D School Campus Invitation */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-[#0A1628] text-white">
        <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5C518]/18 border border-[#F5C518]/45 text-[#F5C518] text-[10px] font-heading font-black uppercase tracking-widest">
              Interactive Architecture
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold leading-tight">
              Walk Our Living 3D Digital Campus — Unobstructed.
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
              Step onto our full-screen 3D school compound with zero text cards blocking the view. Tour every Grade 1–12 building, peek inside 360° classrooms, visit the Library Rotunda, and watch campus sports &amp; activity live.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/campus"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs sm:text-sm uppercase tracking-wider hover:brightness-105 transition-all"
              >
                <Building2 className="w-4 h-4" />
                Launch Pure 3D Campus
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 px-5 py-4 rounded-2xl bg-white/10 border border-white/25 text-white font-heading font-bold text-xs sm:text-sm hover:bg-white/18 transition-all"
              >
                Explore All Services
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Link
              href="/campus"
              className="group block relative rounded-3xl overflow-hidden border-2 border-[#F5C518]/50 shadow-2xl"
            >
              <div className="aspect-[16/10] w-full">
                <img
                  src="/images/campus/campus-biophilic-courtyard.jpg"
                  alt="Preview of Edvoura digital school campus"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#060E1C]/90 via-[#060E1C]/20 to-transparent flex items-end justify-between p-6">
                <div>
                  <span className="text-[10px] font-heading font-black uppercase tracking-widest text-[#F5C518] block">
                    Dedicated Interactive Map
                  </span>
                  <strong className="text-lg sm:text-xl font-heading font-extrabold text-white">
                    Click to Enter /campus →
                  </strong>
                </div>
                <span className="px-4 py-2 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase">
                  Open 3D View
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* FACULTY & GRADE DIRECTORY */}
      <section id="community" className="py-16 px-4 sm:px-6 lg:px-8 bg-[#FAF7F0]">
        <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Teaching Leadership */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <span className="text-[11px] font-heading font-black uppercase tracking-[0.14em] text-[#B8860B]">
                Academic Leadership
              </span>
              <h2 className="mt-1 font-heading text-3xl font-extrabold text-[#0A1628]">
                Meet Our Teaching Faculty.
              </h2>
            </div>

            <div className="space-y-3.5">
              {CAMPUS_FACULTY.map((tutor) => {
                const initials = tutor.name
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <div
                    key={tutor.id}
                    className="rounded-2xl border-2 border-[#0A1628] bg-white p-4 shadow-[4px_4px_0px_#0A1628] flex items-start gap-3.5"
                  >
                    <span
                      className="w-11 h-11 rounded-xl border-2 border-[#0A1628] flex items-center justify-center font-heading font-black text-xs text-white shrink-0"
                      style={{ backgroundColor: tutor.accentColor }}
                    >
                      {initials}
                    </span>
                    <div>
                      <strong className="block font-heading text-base font-extrabold text-[#0A1628]">
                        {tutor.name}
                      </strong>
                      <span className="block text-xs font-bold text-[#0A1628]/70">
                        {tutor.title} · {tutor.department}
                      </span>
                      <p className="mt-1 text-xs text-[#0A1628]/70 leading-relaxed">
                        {tutor.subjects.join(' · ')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/contact"
              className="inline-flex items-center gap-2 text-xs font-heading font-black uppercase tracking-wider text-[#0A1628] hover:text-[#B8860B]"
            >
              Passionate educator? Apply to teach with us <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Interactive Grade 1–12 Directory */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-heading font-black uppercase tracking-[0.14em] text-[#B8860B]">
                  Academic Structure
                </span>
                <h2 className="mt-1 font-heading text-3xl font-extrabold text-[#0A1628]">
                  Grades 1–12 Classrooms
                </h2>
              </div>

              <div className="inline-flex rounded-xl border-2 border-[#0A1628] bg-white p-1 gap-1">
                {(['all', 'elementary', 'junior', 'senior'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveWingFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold capitalize cursor-pointer transition-colors ${
                      activeWingFilter === tab
                        ? 'bg-[#0A1628] text-white'
                        : 'text-[#0A1628]/75 hover:bg-[#FAF7F0]'
                    }`}
                  >
                    {tab === 'all' ? 'All 12' : tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {visibleGrades.map((grade) => (
                <Link
                  key={grade.id}
                  href={`/campus/${grade.id}`}
                  className="rounded-2xl border-2 border-[#0A1628] bg-white p-3.5 shadow-[4px_4px_0px_#0A1628] hover:bg-[#F5C518]/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-heading text-sm font-extrabold text-[#0A1628]">
                      Grade {grade.gradeNumber}
                    </strong>
                    <span
                      className="w-3 h-3 rounded-full border border-[#0A1628]/40 shrink-0"
                      style={{ backgroundColor: grade.accentColor }}
                    />
                  </div>
                  <span className="block text-xs text-[#0A1628]/65 font-semibold mt-0.5">
                    {grade.gemstoneName} · {grade.gradeNumber <= 6 ? 'Elementary' : grade.gradeNumber <= 9 ? 'Junior' : 'Senior'}
                  </span>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
              <Link href="/services" className="rounded-xl border border-[#0A1628]/20 bg-white p-3 hover:border-[#0A1628] transition-colors">
                <User className="w-4 h-4 text-[#B8860B] mb-1" />
                <strong className="block font-heading text-[#0A1628]">1-on-1 Tutoring</strong>
              </Link>
              <Link href="/roadmap" className="rounded-xl border border-[#0A1628]/20 bg-white p-3 hover:border-[#0A1628] transition-colors">
                <Users className="w-4 h-4 text-blue-700 mb-1" />
                <strong className="block font-heading text-[#0A1628]">Curriculum Matrix</strong>
              </Link>
              <Link href="/math-studio" className="rounded-xl border border-[#0A1628]/20 bg-white p-3 hover:border-[#0A1628] transition-colors">
                <Sparkles className="w-4 h-4 text-purple-700 mb-1" />
                <strong className="block font-heading text-[#0A1628]">MathMotion Lab</strong>
              </Link>
              <Link href="/anatomy-lab" className="rounded-xl border border-[#0A1628]/20 bg-white p-3 hover:border-[#0A1628] transition-colors">
                <BookOpen className="w-4 h-4 text-emerald-700 mb-1" />
                <strong className="block font-heading text-[#0A1628]">STEM MechLab</strong>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ADMISSIONS FAQ + GLOBAL CORRIDORS */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-[#0A1628]/10 bg-white">
        <div className="mx-auto max-w-[1000px] space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-heading font-black uppercase tracking-wider text-[#B8860B]">
              <HelpCircle className="w-4 h-4" />
              Admissions Questions
            </div>
            <h2 className="font-heading text-3xl font-extrabold text-[#0A1628]">
              Clear Answers for Parents &amp; Learners
            </h2>
          </div>

          <div className="space-y-3">
            {ADMISSIONS_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="rounded-2xl border-2 border-[#0A1628] bg-[#FAF7F0] overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left font-heading text-sm sm:text-base font-extrabold text-[#0A1628] cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-2 border-t border-[#0A1628]/10 text-sm text-[#0A1628]/80 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#0A1628]/65 mr-2">
              <Globe className="w-3.5 h-3.5" />
              Global Learning Corridors:
            </span>
            {CORRIDOR_LINKS.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="px-3 py-1 rounded-full border border-[#0A1628]/20 bg-[#FAF7F0] text-xs font-bold text-[#0A1628] hover:bg-[#F5C518] transition-colors"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
