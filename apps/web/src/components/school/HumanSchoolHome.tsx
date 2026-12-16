'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Hammer,
  HelpCircle,
  Sparkles,
  Star,
  Trophy,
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

const SAMPLE_STORIES = [
  {
    quote:
      'Edvoura matched me with a dedicated tutor for my AP Calculus prep. The live feedback and structured lesson tools helped everything click.',
    name: 'Sarah Jenkins',
    role: 'High School Senior, Toronto',
    location: 'Canada · Sample',
    img: '/images/client_canada.png',
  },
  {
    quote:
      'My daughter loves the Explorer Band. The sticker rewards and playful games keep her looking forward to her lessons every afternoon.',
    name: 'Wei Zhang',
    role: 'Parent of Grade 2 Student',
    location: 'China · Sample',
    img: '/images/client_china.png',
  },
  {
    quote:
      'We use the platform for focused weekend tutoring sessions. Having clear weekly reports keeps our whole family aligned.',
    name: 'David Miller',
    role: 'Parent of 8th Grader',
    location: 'USA · Sample',
    img: '/images/client_usa.png',
  },
];

const HERO_SLIDES = [
  {
    src: '/images/tutor_session.png',
    alt: 'Dedicated Edvoura educator leading a live online lesson',
    tag: 'Live 1-on-1 & Pod Lessons',
    caption: 'Educators who know every learner by name.',
  },
  {
    src: '/images/hero_student.png',
    alt: 'Teen student studying comfortably with a live tutor',
    tag: 'Grades 7–12 & Exam Prep',
    caption: 'Structured WAEC, JAMB, IGCSE & SAT mentoring.',
  },
  {
    src: '/images/client_china.png',
    alt: 'Young primary learner smiling during a guided lesson',
    tag: 'Primary School · Grades 1–6',
    caption: 'Warm daily coaching for reading, maths & confidence.',
  },
  {
    src: '/images/client_canada.png',
    alt: 'Parent and adult mentor celebrating learning progress',
    tag: 'Parents & Lifelong Learners',
    caption: 'Clear weekly reports & flexible adult study tracks.',
  },
];

export default function HumanSchoolHome() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [dashboardHref, setDashboardHref] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeWingFilter, setActiveWingFilter] = useState<'all' | 'elementary' | 'junior' | 'senior'>('all');
  const [slideIdx, setSlideIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setReducedMotion(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
    }
  }, []);

  useEffect(() => {
    if (reducedMotion || sliderPaused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [reducedMotion, sliderPaused]);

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
      />

      {/* HERO — Warm, Calm Human Welcome (Full-Width) */}
      <section className="pt-32 pb-16 sm:pt-36 sm:pb-24 lg:pt-40 px-3 sm:px-6 lg:px-8 border-b-4 border-[#0A1628]">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5C518] border-2 border-[#0A1628] text-[11px] font-heading font-black uppercase tracking-[0.12em] text-[#0A1628]">
              <span className="w-2 h-2 rounded-full bg-[#0A1628]" />
              Live Human-Led School · Grades 1–12 &amp; Adults
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl xl:text-[3.65rem] font-extrabold tracking-tight leading-[1.06] text-[#0A1628]">
              Walk Through the Gates. Find Your Child&apos;s Grade.
            </h1>

            <p className="text-base sm:text-lg text-[#0A1628]/80 leading-relaxed max-w-xl font-medium">
              We pair every learner with a caring human educator for live Google Meet lessons, structured daily practice, and clear weekly progress updates parents can trust — from Primary 1 through Senior High, Exam Prep, and Adult Literacy.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/campus"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-[#F5C518] text-[#0A1628] border-2 border-[#0A1628] shadow-[5px_5px_0px_#0A1628] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0A1628] transition-all font-heading font-black text-xs sm:text-sm uppercase tracking-wider"
              >
                <Building2 className="w-4 h-4" />
                Explore 3D School Campus
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href={dashboardHref ?? '/signup?role=parent'}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-[#0A1628] text-white border-2 border-[#0A1628] shadow-[5px_5px_0px_#F5C518] hover:bg-[#132645] transition-all font-heading font-extrabold text-xs sm:text-sm uppercase tracking-wider"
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

          <div
            className="lg:col-span-6"
            onMouseEnter={() => setSliderPaused(true)}
            onMouseLeave={() => setSliderPaused(false)}
          >
            <div className="rounded-3xl overflow-hidden border-[3px] border-[#0A1628] bg-[#0A1628]">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#132645]">
                {HERO_SLIDES.map((slide, i) => (
                  <img
                    key={slide.src}
                    src={slide.src}
                    alt={slide.alt}
                    aria-hidden={i !== slideIdx}
                    className={`absolute inset-0 w-full h-full object-cover object-[50%_20%] transition-opacity duration-500 ${
                      i === slideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  />
                ))}

                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                  aria-label="Previous showcase slide"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FAF7F0] border-2 border-[#0A1628] text-[#0A1628] flex items-center justify-center hover:bg-[#F5C518] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                  aria-label="Next showcase slide"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FAF7F0] border-2 border-[#0A1628] text-[#0A1628] flex items-center justify-center hover:bg-[#F5C518] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="px-5 py-4 bg-[#0A1628] text-white border-t-[3px] border-[#F5C518] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-heading font-black uppercase tracking-[0.14em] text-[#F5C518] block">
                    {HERO_SLIDES[slideIdx].tag}
                  </span>
                  <p className="text-sm sm:text-base font-heading font-extrabold mt-0.5 text-white">
                    {HERO_SLIDES[slideIdx].caption}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0" role="tablist" aria-label="Choose slide">
                  {HERO_SLIDES.map((s, i) => (
                    <button
                      key={s.src}
                      type="button"
                      role="tab"
                      aria-selected={i === slideIdx}
                      aria-label={`View slide ${i + 1}: ${s.tag}`}
                      onClick={() => setSlideIdx(i)}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        i === slideIdx ? 'w-7 bg-[#F5C518]' : 'w-2.5 bg-white/35 hover:bg-white/65'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== EXPLORER BAND (GRADES 1–3 WITH TEDDY BEAR) ===== */}
      <section className="bg-[#0EA5E9] py-20 px-3 sm:px-6 lg:px-8 border-b-4 border-[#0A1628] relative overflow-hidden">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="relative group w-full min-w-0">
            <div className="relative bg-white border-4 border-[#0A1628] rounded-[2.5rem] shadow-[12px_12px_0px_#0A1628] overflow-hidden">
              <img
                src="/images/teddy.png"
                alt="Explorer Band friendly teddy bear mascot and learning blocks"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="hidden sm:flex absolute -top-6 -right-4 w-20 h-20 bg-[#F5C518] border-4 border-[#0A1628] rounded-3xl items-center justify-center rotate-12 shadow-[6px_6px_0px_#0A1628]">
              <Star className="w-10 h-10 text-[#0A1628] fill-[#0A1628]" />
            </div>
          </div>

          <div className="w-full min-w-0">
            <div className="inline-block bg-white border-[3px] border-[#0A1628] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider px-4 py-1.5 rounded-xl mb-6 shadow-[4px_4px_0px_#0A1628]">
              Grades 1–3 · Explorer Band
            </div>
            <h2 className="font-heading font-black text-white text-4xl sm:text-5xl md:text-6xl mb-6 leading-[1.08] drop-shadow-[3px_3px_0px_#0A1628]">
              Learning that feels like Playtime.
            </h2>
            <div className="bg-white border-[3px] border-[#0A1628] rounded-2xl p-5 sm:p-6 shadow-[8px_8px_0px_#0A1628] mb-6">
              <p className="text-[#0A1628] text-base sm:text-lg font-bold leading-relaxed">
                For our youngest learners (The Explorer Band), we replace rigid tables with vibrant sticker books, storybooks, phonics practice, and visual reward gardens.
              </p>
            </div>

            <ul className="space-y-3.5 mb-8 bg-[#0A1628] text-white border-[3px] border-[#0A1628] rounded-2xl p-5 sm:p-6 shadow-[8px_8px_0px_#F5C518]">
              {[
                'Earn digital stickers and reading milestones',
                'Interactive story-based and phonetic lesson formats',
                'Safe, kid-friendly Grade 1, 2 & 3 dashboards with short pass codes',
              ].map((feature) => (
                <li key={feature} className="flex items-center gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-[#22C55E] border-2 border-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-bold text-sm sm:text-base">{feature}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/signup?role=parent"
              className="inline-flex items-center justify-center gap-2 bg-[#F5C518] text-[#0A1628] font-heading font-black px-7 py-4 rounded-2xl border-[3px] border-[#0A1628] shadow-[6px_6px_0px_#0A1628] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[3px_3px_0px_#0A1628] transition-all text-base sm:text-lg"
            >
              Discover The Explorer <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== BUILDER BAND (GRADES 4–6) ===== */}
      <section className="bg-[#22C55E] py-20 px-3 sm:px-6 lg:px-8 border-b-4 border-[#0A1628] relative overflow-hidden">
        <div className="w-full flex flex-col lg:flex-row-reverse gap-12 lg:gap-16 items-center">
          <div className="relative flex-1 w-full min-w-0">
            <div className="relative bg-white border-4 border-[#0A1628] rounded-[2.5rem] shadow-[12px_12px_0px_#0A1628] overflow-hidden">
              <div className="aspect-[16/11] w-full">
                <img
                  src="/images/client_china.png"
                  alt="Intermediate Builder Band learner studying online"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              </div>
            </div>
            <div className="hidden sm:flex absolute -bottom-5 -right-3 w-20 h-20 bg-[#0A1628] border-4 border-white rounded-3xl items-center justify-center -rotate-6 shadow-[6px_6px_0px_#F5C518]">
              <Hammer className="w-10 h-10 text-[#F5C518]" />
            </div>
          </div>

          <div className="flex-1 w-full min-w-0">
            <div className="inline-block bg-white border-[3px] border-[#0A1628] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider px-4 py-1.5 rounded-xl mb-6 shadow-[4px_4px_0px_#0A1628]">
              Grades 4–6 · Builder Band
            </div>
            <h2 className="font-heading font-black text-white text-4xl sm:text-5xl md:text-6xl mb-6 leading-[1.08] drop-shadow-[3px_3px_0px_#0A1628]">
              Building Mastery &amp; Confidence.
            </h2>
            <div className="bg-white border-[3px] border-[#0A1628] rounded-2xl p-5 sm:p-6 shadow-[8px_8px_0px_#0A1628] mb-6">
              <p className="text-[#0A1628] text-base sm:text-lg font-bold leading-relaxed">
                For our intermediate learners (The Builder Band), students step up into structured subjects, spelling bees, homework submission hubs, and consistent study streaks.
              </p>
            </div>

            <ul className="space-y-3.5 mb-8 bg-[#0A1628] text-white border-[3px] border-[#0A1628] rounded-2xl p-5 sm:p-6 shadow-[8px_8px_0px_#F5C518]">
              {[
                'Subject-level progress & quiz challenges',
                'Structured homework upload & tutor grading feedback',
                'Consistency streaks & safe supervised Play Zone',
              ].map((feature) => (
                <li key={feature} className="flex items-center gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-[#F5C518] border-2 border-[#0A1628] flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4 text-[#0A1628]" />
                  </div>
                  <span className="font-bold text-sm sm:text-base">{feature}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/signup?role=parent"
              className="inline-flex items-center justify-center gap-2 bg-[#0A1628] text-white font-heading font-black px-7 py-4 rounded-2xl border-[3px] border-white shadow-[6px_6px_0px_#F5C518] hover:translate-x-0.5 hover:translate-y-0.5 transition-all text-base sm:text-lg"
            >
              Discover The Builder <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== ACHIEVER BAND + ADULT TRACK + PURE 3D CAMPUS BRIDGE ===== */}
      <section className="py-20 px-3 sm:px-6 lg:px-8 bg-[#0A1628] text-white border-b-4 border-[#0A1628]">
        <div className="w-full space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-block bg-white border-[3px] border-[#0A1628] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider px-4 py-1.5 rounded-xl shadow-[4px_4px_0px_#F5C518]">
              Grades 7–12 · Achiever View + Exam Prep &amp; Adult Literacy
            </div>
            <h2 className="font-heading font-black text-4xl sm:text-5xl md:text-6xl leading-tight">
              Exam Readiness &amp; Our Living 3D School Campus
            </h2>
            <p className="text-base sm:text-lg text-white/80 font-medium leading-relaxed">
              Senior learners prepare for WAEC, NECO, JAMB, IGCSE, Cambridge &amp; TOEFL in focused 1-on-1 classes or Exam Pods — while Adult Literacy learners get a private, voice-guided PIN studio. And every learner can step inside our pure interactive 3D campus anytime.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border-2 border-white/20 bg-white/6 p-5 space-y-2">
                <span className="text-[10px] font-heading font-black uppercase tracking-wider text-[#F5C518]">
                  Grades 7–12 &amp; Exam Prep Pods
                </span>
                <h3 className="font-heading text-xl font-extrabold">Timed Past-Paper Drills &amp; Live Coaching</h3>
                <p className="text-sm text-white/75">
                  Targeted subject mastery across Mathematics, Physics, Chemistry, Biology, English, and Coding — with dedicated Tutor Google Meet links and Assembly peer groups.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-white/20 bg-white/6 p-5 flex items-center gap-4">
                <img
                  src="/images/client_canada.png"
                  alt="Adult education advisor"
                  className="w-16 h-16 rounded-2xl object-cover object-[50%_20%] border-2 border-[#F5C518] shrink-0"
                />
                <div>
                  <span className="text-[10px] font-heading font-black uppercase tracking-wider text-emerald-300">
                    Adult Literacy &amp; Continuing Study
                  </span>
                  <h3 className="font-heading text-lg font-extrabold">Dignity-First Voice-Guided Studio</h3>
                  <p className="text-xs text-white/75 mt-0.5">
                    Phone + 4-digit PIN entry with audio instructions for phonics, reading, writing, and practical numeracy.
                  </p>
                </div>
              </div>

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
                  href="/signup"
                  className="inline-flex items-center gap-2 px-5 py-4 rounded-2xl bg-white/10 border border-white/25 text-white font-heading font-bold text-xs sm:text-sm hover:bg-white/18 transition-all"
                >
                  Choose Your Track
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Link
                href="/campus"
                className="group block rounded-3xl overflow-hidden border-[3px] border-[#F5C518] bg-[#060E1C]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src="/images/campus/campus-biophilic-courtyard.jpg"
                    alt="Preview of Edvoura 3D interactive school campus"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 sm:p-6 bg-[#060E1C] border-t-[3px] border-[#F5C518] flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-heading font-black uppercase tracking-widest text-[#F5C518] block">
                      Card-Free 3D Campus Tour
                    </span>
                    <strong className="text-lg sm:text-xl font-heading font-extrabold text-white">
                      Explore All 12 Grade Buildings &amp; Sports Arena →
                    </strong>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FACULTY & INTERACTIVE GRADE 1–12 DIRECTORY */}
      <section id="community" className="py-20 px-3 sm:px-6 lg:px-8 bg-[#FAF7F0] border-b-4 border-[#0A1628]">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10">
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

      {/* ===== SAMPLE FAMILY STORIES ===== */}
      <section className="py-20 px-3 sm:px-6 lg:px-8 bg-white border-b-4 border-[#0A1628]">
        <div className="w-full">
          <div className="text-center mb-14">
            <span className="inline-block text-[10px] font-heading font-black uppercase tracking-[0.16em] px-3 py-1 rounded-full border border-[#0A1628]/25 bg-[#FAF7F0] text-[#0A1628]/70 mb-3">
              Sample Testimonials
            </span>
            <h2 className="font-heading font-black text-[#0A1628] text-4xl sm:text-5xl mb-3">
              How Families Experience Edvoura
            </h2>
            <p className="text-[#0A1628]/75 text-base sm:text-lg font-semibold max-w-2xl mx-auto">
              Illustrative examples of how our Explorer, Builder, and Achiever pathways support learners worldwide.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {SAMPLE_STORIES.map((client) => (
              <div
                key={client.name}
                className="bg-[#FAF7F0] border-[3px] border-[#0A1628] rounded-3xl p-7 shadow-[8px_8px_0px_#0A1628] flex flex-col justify-between"
              >
                <div>
                  <div className="flex gap-1 mb-5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-[#F5C518] text-[#0A1628]" />
                    ))}
                  </div>
                  <p className="text-[#0A1628] text-base font-bold italic leading-relaxed mb-6">
                    &ldquo;{client.quote}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-3.5 border-t-2 border-[#0A1628]/10 pt-5">
                  <img
                    src={client.img}
                    alt={client.name}
                    className="w-14 h-14 rounded-2xl border-2 border-[#0A1628] object-cover object-[50%_20%] shrink-0 bg-white"
                  />
                  <div>
                    <p className="font-heading font-black text-[#0A1628] text-base">{client.name}</p>
                    <p className="text-[#0A1628]/70 text-xs font-bold">{client.role}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Globe className="w-3 h-3 text-[#0A1628]/50" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#0A1628] bg-white px-2 py-0.5 rounded border border-[#0A1628]/15">
                        {client.location}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== LATEST INSIGHTS (BLOG PREVIEW) ===== */}
      <section className="bg-[#F5C518] py-20 px-3 sm:px-6 lg:px-8 border-b-4 border-[#0A1628]">
        <div className="w-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <h2 className="font-heading font-black text-[#0A1628] text-4xl sm:text-5xl mb-2">
                Latest Insights
              </h2>
              <p className="text-[#0A1628]/85 text-base sm:text-lg font-bold max-w-xl">
                Deep dives into structured pedagogy, study habits, and global education.
              </p>
            </div>
            <Link
              href="/blog"
              className="bg-white border-[3px] border-[#0A1628] text-[#0A1628] font-heading font-black px-6 py-3.5 rounded-2xl shadow-[5px_5px_0px_#0A1628] hover:translate-x-0.5 hover:translate-y-0.5 transition-all inline-flex items-center gap-2 self-start md:self-auto text-sm"
            >
              Visit Blog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              {
                title: 'How Personal Online Tutoring Closes Learning Gaps',
                excerpt: 'Why dedicated 1-on-1 instruction paired with calm home routines transforms confidence.',
                img: '/images/campus/campus-library-rotunda.jpg',
                date: 'Featured Insight',
              },
              {
                title: 'The Science of Consistent Study Habits & Streaks',
                excerpt: 'How structured daily habits and positive reinforcement help learners build lasting study rhythm.',
                img: '/images/campus/campus-heritage-hall.jpg',
                date: 'Pedagogy',
              },
            ].map((post) => (
              <Link
                key={post.title}
                href="/blog"
                className="group rounded-3xl border-[3px] border-[#0A1628] bg-white p-5 shadow-[8px_8px_0px_#0A1628] hover:-translate-y-1 transition-all flex flex-col"
              >
                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border-2 border-[#0A1628] mb-5">
                  <img
                    src={post.img}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <span className="inline-block bg-[#FAF7F0] border-2 border-[#0A1628] text-[#0A1628] text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-lg mb-3 self-start">
                  {post.date}
                </span>
                <h3 className="font-heading font-black text-[#0A1628] text-2xl mb-2 group-hover:text-blue-700 transition-colors">
                  {post.title}
                </h3>
                <p className="text-[#0A1628]/75 font-semibold text-sm mb-4 flex-1">{post.excerpt}</p>
                <span className="inline-flex items-center gap-2 text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider">
                  Read Articles <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ADMISSIONS FAQ + GLOBAL CORRIDORS + CLEAN CTA CLOSE */}
      <section className="py-16 px-3 sm:px-6 lg:px-8 bg-white">
        <div className="w-full space-y-6">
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

          <div className="mt-10 rounded-3xl border-[3px] border-[#0A1628] bg-[#EF4444] text-white p-8 sm:p-10 text-center shadow-[8px_8px_0px_#0A1628]">
            <h2 className="font-heading font-black text-3xl sm:text-5xl mb-5 drop-shadow-[3px_3px_0px_#0A1628]">
              Begin Your Child&apos;s Learning Journey Today.
            </h2>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href={dashboardHref ?? '/signup?role=parent'}
                className="inline-flex items-center gap-2 bg-[#F5C518] text-[#0A1628] font-heading font-black px-8 py-4 rounded-2xl border-[3px] border-[#0A1628] shadow-[5px_5px_0px_#0A1628] hover:translate-x-0.5 hover:translate-y-0.5 transition-all text-base uppercase tracking-wider"
              >
                {dashboardHref ? 'Open Dashboard' : 'Join Edvoura Now'}
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/campus"
                className="inline-flex items-center gap-2 bg-white text-[#0A1628] font-heading font-black px-7 py-4 rounded-2xl border-[3px] border-[#0A1628] shadow-[5px_5px_0px_#0A1628] hover:bg-[#FAF7F0] transition-all text-base uppercase tracking-wider"
              >
                Tour 3D Campus
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
