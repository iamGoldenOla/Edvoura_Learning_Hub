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
  HelpCircle,
  Sparkles,
  Star,
  User,
  Users,
} from 'lucide-react';
import SchoolGatesIntro from '@/components/school/SchoolGatesIntro';
import { CinematicReveal, CinematicScrollParallax } from '@/components/school/CinematicReveal';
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
                className="glass-pill-btn-navy inline-flex items-center justify-center text-center gap-2 px-5 py-2.5 rounded-full font-heading font-black text-xs sm:text-sm leading-none uppercase tracking-wider"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                Explore 3D School Campus
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                href={dashboardHref ?? '/signup?role=parent'}
                className="glass-pill-btn-light inline-flex items-center justify-center text-center gap-2 px-5 py-2.5 rounded-full font-heading font-extrabold text-xs sm:text-sm leading-none uppercase tracking-wider"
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
            <CinematicScrollParallax speed={0.12}>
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
            </CinematicScrollParallax>
          </div>
        </div>
      </section>

      {/* ===== STRUCTURED LEARNING STAGES (EXPLORER · BUILDER · ACHIEVER) ===== */}
      <section className="bg-white py-16 px-3 sm:px-6 lg:px-8 border-b-4 border-[#0A1628] overflow-hidden">
        <div className="w-full">
          <CinematicReveal preset="lift">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-[11px] font-heading font-black uppercase tracking-[0.16em] text-[#B8860B]">
                  Three Clear Learning Stages
                </span>
                <h2 className="mt-1 font-heading font-extrabold text-3xl sm:text-4xl text-[#0A1628]">
                  Every Age, One Organized Curriculum.
                </h2>
              </div>
              <p className="text-sm sm:text-base text-[#0A1628]/75 font-medium max-w-md">
                Learners move naturally from playful early literacy to structured subjects and confident exam mastery — each inside their own grade dashboard.
              </p>
            </div>
          </CinematicReveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Stage 1: Explorer Band */}
            <CinematicReveal preset="flip-up" delayMs={0} className="flex">
            <div className="rounded-3xl border border-[#0A1628]/12 bg-white/90 backdrop-blur-md shadow-[0_14px_34px_rgba(10,22,40,0.08)] hover:-translate-y-1 hover:shadow-[0_22px_44px_rgba(14,165,233,0.14)] transition-all duration-300 overflow-hidden flex flex-col w-full">
              <div className="h-1.5 bg-gradient-to-r from-[#38BDF8] to-[#0284C7]" />
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#0A1628]/10 bg-white">
                <img
                  src="/images/teddy.png"
                  alt="Explorer Band friendly teddy bear mascot and learning blocks"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <span className="glass-pill-sky inline-flex items-center px-3.5 py-1.5 rounded-full font-heading font-black text-[10px] leading-none uppercase tracking-wider mb-3">
                    Grades 1–3 · Explorer Band
                  </span>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl text-[#0A1628] mb-2">
                    Learning That Feels Like Playtime
                  </h3>
                  <p className="text-sm text-[#0A1628]/80 font-medium leading-relaxed mb-4">
                    For our youngest scholars, we replace rigid tables with vibrant sticker books, storybooks, phonics practice, and visual reward gardens.
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm font-bold text-[#0A1628]">
                    {[
                      'Digital stickers and reading milestones',
                      'Interactive story-based & phonetic lessons',
                      'Safe, kid-friendly Grade 1, 2 & 3 dashboards',
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/signup?role=parent"
                  className="glass-pill-sky self-start inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full font-heading font-black text-xs leading-none uppercase tracking-wider mt-1"
                >
                  Start Explorer Track <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            </div>
            </CinematicReveal>

            {/* Stage 2: Builder Band */}
            <CinematicReveal preset="flip-up" delayMs={140} className="flex">
            <div className="rounded-3xl border border-[#0A1628]/12 bg-white/90 backdrop-blur-md shadow-[0_14px_34px_rgba(10,22,40,0.08)] hover:-translate-y-1 hover:shadow-[0_22px_44px_rgba(16,185,129,0.14)] transition-all duration-300 overflow-hidden flex flex-col w-full">
              <div className="h-1.5 bg-gradient-to-r from-[#34D399] to-[#059669]" />
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#0A1628]/10 bg-white">
                <img
                  src="/images/client_china.png"
                  alt="Intermediate Builder Band learner studying online"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <span className="glass-pill-emerald inline-flex items-center px-3.5 py-1.5 rounded-full font-heading font-black text-[10px] leading-none uppercase tracking-wider mb-3">
                    Grades 4–6 · Builder Band
                  </span>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl text-[#0A1628] mb-2">
                    Building Mastery &amp; Confidence
                  </h3>
                  <p className="text-sm text-[#0A1628]/80 font-medium leading-relaxed mb-4">
                    Intermediate learners step into structured core subjects, spelling bees, homework submission hubs, and steady daily study streaks.
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm font-bold text-[#0A1628]">
                    {[
                      'Subject-level progress & quiz challenges',
                      'Structured homework upload & tutor grading',
                      'Consistency streaks & supervised Play Zone',
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/signup?role=parent"
                  className="glass-pill-emerald self-start inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full font-heading font-black text-xs leading-none uppercase tracking-wider mt-1"
                >
                  Start Builder Track <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            </div>
            </CinematicReveal>

            {/* Stage 3: Achiever Band & Exam Prep */}
            <CinematicReveal preset="flip-up" delayMs={280} className="flex">
            <div className="rounded-3xl border border-[#0A1628]/12 bg-white/90 backdrop-blur-md shadow-[0_14px_34px_rgba(10,22,40,0.08)] hover:-translate-y-1 hover:shadow-[0_22px_44px_rgba(29,78,216,0.14)] transition-all duration-300 overflow-hidden flex flex-col w-full">
              <div className="h-1.5 bg-gradient-to-r from-[#3B82F6] to-[#1E3A8A]" />
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#0A1628]/10 bg-white">
                <img
                  src="/images/hero_student.png"
                  alt="Senior school scholar preparing for exams"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <span className="glass-pill-btn-navy inline-flex items-center px-3.5 py-1.5 rounded-full font-heading font-black text-[10px] leading-none uppercase tracking-wider mb-3">
                    Grades 7–12 · Achiever &amp; Exam Prep
                  </span>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl text-[#0A1628] mb-2">
                    Exam Readiness &amp; Guided Pods
                  </h3>
                  <p className="text-sm text-[#0A1628]/80 font-medium leading-relaxed mb-4">
                    Senior learners prepare for WAEC, NECO, JAMB, IGCSE, Cambridge &amp; TOEFL through 1-on-1 tutoring and collaborative Exam Pods.
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm font-bold text-[#0A1628]">
                    {[
                      'Timed CBT mock exams & past-paper drills',
                      'Sciences, Mathematics, English & Coding labs',
                      'Live Tutor Meet links & school Assembly Hall',
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/signup"
                  className="glass-pill-btn-navy self-start inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full font-heading font-black text-xs leading-none uppercase tracking-wider mt-1"
                >
                  Choose Exam or Study Track <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            </div>
            </CinematicReveal>
          </div>
        </div>
      </section>

      {/* ===== ADULT LITERACY STUDIO & PURE 3D CAMPUS PREVIEW ===== */}
      <section className="py-16 px-3 sm:px-6 lg:px-8 bg-[#0A1628] text-white border-b-4 border-[#0A1628] overflow-hidden">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <CinematicReveal preset="slide-left" className="lg:col-span-6 space-y-5">
            <div>
              <span className="text-[11px] font-heading font-black uppercase tracking-[0.16em] text-[#F5C518]">
                Adult Studio &amp; Virtual Campus
              </span>
              <h2 className="mt-1 font-heading font-extrabold text-3xl sm:text-4xl leading-tight text-white">
                Dignity-First Adult Learning &amp; Our Living 3D Campus
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/80 font-medium leading-relaxed">
                Adults learning to read, write, or upskill get a calm private audio studio, while every enrolled family can walk through all 12 Grade Buildings in our interactive 3D campus anytime.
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
                <h3 className="font-heading text-lg font-extrabold">Voice-Guided Studio Access</h3>
                <p className="text-xs text-white/75 mt-0.5">
                  Phone number + private passcode access with calm voice instructions for phonics, reading, writing, and everyday numeracy.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/campus"
                className="glass-pill-btn-navy inline-flex items-center justify-center text-center gap-2 px-5 py-2.5 rounded-full font-heading font-black text-xs sm:text-sm leading-none uppercase tracking-wider"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                Launch Pure 3D Campus
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
              <Link
                href="/signup"
                className="glass-pill-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-heading font-bold text-xs sm:text-sm leading-none"
              >
                Choose Your Track
              </Link>
            </div>
          </CinematicReveal>

          <CinematicReveal preset="slide-right" delayMs={120} className="lg:col-span-6">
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
                    Interactive 3D Campus Tour
                  </span>
                  <strong className="text-base sm:text-lg font-heading font-extrabold text-white">
                    Explore All 12 Grade Buildings &amp; Sports Arena →
                  </strong>
                </div>
              </div>
            </Link>
          </CinematicReveal>
        </div>
      </section>

      {/* FACULTY & INTERACTIVE GRADE 1–12 DIRECTORY */}
      <section id="community" className="py-20 px-3 sm:px-6 lg:px-8 bg-[#FAF7F0] border-b-4 border-[#0A1628] overflow-hidden">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10">
          <CinematicReveal preset="slide-left" className="lg:col-span-5 space-y-5">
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
          </CinematicReveal>

          <CinematicReveal preset="slide-right" delayMs={100} className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-heading font-black uppercase tracking-[0.14em] text-[#B8860B]">
                  Academic Structure
                </span>
                <h2 className="mt-1 font-heading text-3xl font-extrabold text-[#0A1628]">
                  Grades 1–12 Classrooms
                </h2>
              </div>

              <div className="inline-flex rounded-full border border-[#0A1628]/20 bg-white/70 backdrop-blur-md p-1 gap-1 shadow-sm">
                {(['all', 'elementary', 'junior', 'senior'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveWingFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs leading-none font-heading font-bold capitalize cursor-pointer transition-all ${
                      activeWingFilter === tab
                        ? 'glass-pill-btn-navy'
                        : 'text-[#0A1628]/75 hover:bg-white/80'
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
          </CinematicReveal>
        </div>
      </section>

      {/* ===== SAMPLE FAMILY STORIES ===== */}
      <section className="relative py-20 px-3 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#F4F8FF] to-white border-b-4 border-[#0A1628] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[780px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.12),transparent_65%)]"
        />
        <div className="relative w-full">
          <CinematicReveal preset="lift">
            <div className="text-center mb-14">
              <span className="glass-pill-btn-light inline-flex items-center text-[10px] font-heading font-black uppercase tracking-[0.16em] px-4 py-1.5 rounded-full mb-3">
                Sample Testimonials
              </span>
              <h2 className="font-heading font-black text-[#0A1628] text-4xl sm:text-5xl mb-3">
                How Families Experience Edvoura
              </h2>
              <p className="text-[#0A1628]/75 text-base sm:text-lg font-semibold max-w-2xl mx-auto">
                Illustrative examples of how our Explorer, Builder, and Achiever pathways support learners worldwide.
              </p>
            </div>
          </CinematicReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {SAMPLE_STORIES.map((client, idx) => {
              const accentBars = [
                'from-[#0EA5E9] via-[#38BDF8] to-[#1D4ED8]',
                'from-[#10B981] via-[#34D399] to-[#059669]',
                'from-[#2563EB] via-[#3B82F6] to-[#1E3A8A]',
              ];
              return (
              <CinematicReveal key={client.name} preset="zoom" delayMs={idx * 130} className="flex">
              <div
                className="group relative bg-white/85 backdrop-blur-md border border-[#0A1628]/12 rounded-3xl shadow-[0_14px_34px_rgba(10,22,40,0.08),inset_0_1px_1px_rgba(255,255,255,0.9)] hover:-translate-y-1.5 hover:shadow-[0_22px_46px_rgba(29,78,216,0.14)] transition-all duration-300 flex flex-col justify-between w-full overflow-hidden"
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${accentBars[idx % accentBars.length]}`} />
                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#0A1628]/10 shadow-xs">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        ))}
                      </div>
                      <span className="font-heading text-3xl leading-none text-[#1D4ED8]/20 select-none">&ldquo;</span>
                    </div>
                    <p className="text-[#0A1628]/90 text-[15px] sm:text-base font-semibold leading-relaxed mb-6">
                      &ldquo;{client.quote}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-3.5 border-t border-[#0A1628]/10 pt-5">
                    <img
                      src={client.img}
                      alt={client.name}
                      className="w-14 h-14 rounded-2xl border border-[#0A1628]/15 object-cover object-[50%_20%] shrink-0 bg-white shadow-sm"
                    />
                    <div className="min-w-0">
                      <p className="font-heading font-black text-[#0A1628] text-base truncate">{client.name}</p>
                      <p className="text-[#0A1628]/65 text-xs font-bold">{client.role}</p>
                      <div className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#1D4ED8]/15">
                        <Globe className="w-3 h-3 text-[#1D4ED8]" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#0A1628]">
                          {client.location}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              </CinematicReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== LATEST INSIGHTS (BLOG PREVIEW) ===== */}
      <section className="relative bg-gradient-to-br from-[#FFFDF8] via-[#FBF4DE] to-[#EEF5FF] py-20 px-3 sm:px-6 lg:px-8 border-b-4 border-[#0A1628] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(245,197,24,0.22),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.14),transparent_70%)]"
        />
        <div className="relative w-full">
          <CinematicReveal preset="lift">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <span className="inline-flex items-center text-[10px] font-heading font-black uppercase tracking-[0.16em] px-3.5 py-1 rounded-full border border-[#0A1628]/15 bg-white/75 backdrop-blur-sm text-[#0A1628]/75 mb-2.5">
                Editorial &amp; Pedagogy
              </span>
              <h2 className="font-heading font-black text-[#0A1628] text-4xl sm:text-5xl mb-2">
                Latest Insights
              </h2>
              <p className="text-[#0A1628]/75 text-base sm:text-lg font-bold max-w-xl">
                Deep dives into structured pedagogy, study habits, and global education.
              </p>
            </div>
            <Link
              href="/blog"
              className="glass-pill-btn-navy font-heading font-black px-5 py-2.5 rounded-full inline-flex items-center justify-center gap-2 self-start md:self-auto text-sm leading-none"
            >
              Visit Blog <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
          </CinematicReveal>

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
            ].map((post, idx) => (
              <CinematicReveal key={post.title} preset={idx === 0 ? 'slide-left' : 'slide-right'} delayMs={idx * 120} className="flex">
              <Link
                href="/blog"
                className="group rounded-3xl border border-[#0A1628]/15 bg-white/90 backdrop-blur-md p-5 shadow-[0_14px_34px_rgba(10,22,40,0.08)] hover:-translate-y-1.5 hover:shadow-[0_22px_44px_rgba(29,78,216,0.14)] transition-all duration-300 flex flex-col w-full"
              >
                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-[#0A1628]/15 mb-5">
                  <img
                    src={post.img}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <span className="inline-block bg-[#EFF6FF] border border-[#1D4ED8]/20 text-[#0A1628] text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full mb-3 self-start">
                  {post.date}
                </span>
                <h3 className="font-heading font-black text-[#0A1628] text-2xl mb-2 group-hover:text-blue-700 transition-colors">
                  {post.title}
                </h3>
                <p className="text-[#0A1628]/75 font-semibold text-sm mb-4 flex-1">{post.excerpt}</p>
                <span className="inline-flex items-center gap-2 text-[#1D4ED8] font-heading font-black text-xs uppercase tracking-wider">
                  Read Articles <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
              </CinematicReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ADMISSIONS FAQ + GLOBAL CORRIDORS + CLEAN CTA CLOSE */}
      <section className="py-16 px-3 sm:px-6 lg:px-8 bg-white overflow-hidden">
        <CinematicReveal preset="lift" className="w-full space-y-6">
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
                className="glass-pill-btn-navy inline-flex items-center justify-center text-center gap-2 font-heading font-black px-7 py-2.5 rounded-full text-sm sm:text-base leading-none uppercase tracking-wider"
              >
                {dashboardHref ? 'Open Dashboard' : 'Join Edvoura Now'}
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/campus"
                className="glass-pill-btn-light inline-flex items-center gap-2 font-heading font-black px-6 py-2.5 rounded-full text-sm sm:text-base leading-none uppercase tracking-wider"
              >
                Tour 3D Campus
              </Link>
            </div>
          </div>
        </CinematicReveal>
      </section>
    </div>
  );
}
