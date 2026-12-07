'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  Compass,
  Globe,
  GraduationCap,
  HelpCircle,
  Layers,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import {
  SCHOOL_GRADES,
  WING_META,
  type GradeBuilding,
  type SchoolWing,
} from '@/lib/school/grades';
import SchoolBackdrop2D from '@/components/school/SchoolBackdrop2D';
import GradeBuildingsRow from '@/components/school/GradeBuildingsRow';
import GradeDetailPanel from '@/components/school/GradeDetailPanel';
import SchoolGatesIntro from '@/components/school/SchoolGatesIntro';

const SchoolBackdrop3D = dynamic(() => import('@/components/school/SchoolBackdrop3D'), {
  ssr: false,
});

type BackdropMode = 'lite' | '3d';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

function checkStatic3DCapability(): { supported: boolean; reason: string | null; reducedMotion: boolean } {
  if (typeof window === 'undefined') {
    return { supported: false, reason: 'Client only', reducedMotion: false };
  }
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (reducedMotion) {
    return { supported: false, reason: 'Reduced motion', reducedMotion: true };
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: NetworkInformationLike;
  };
  if (nav.connection?.saveData === true) {
    return { supported: false, reason: 'Save-Data on', reducedMotion: false };
  }
  const eff = nav.connection?.effectiveType;
  if (eff === 'slow-2g' || eff === '2g' || eff === '3g') {
    return { supported: false, reason: `Slow network (${eff})`, reducedMotion: false };
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) {
    return { supported: false, reason: 'Low memory device', reducedMotion: false };
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) {
    return { supported: false, reason: 'Low CPU cores', reducedMotion: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (!gl2) {
      return { supported: false, reason: 'WebGL2 unavailable', reducedMotion: false };
    }
    return { supported: true, reason: null, reducedMotion: false };
  } catch {
    return { supported: false, reason: 'WebGL2 unavailable', reducedMotion: false };
  }
}

function probeFrameRate(durationMs = 1000): Promise<number> {
  return new Promise((resolve) => {
    let frames = 0;
    let start = 0;
    let rafId = 0;
    const step = (now: number) => {
      if (!start) start = now;
      frames += 1;
      const elapsed = now - start;
      if (elapsed >= durationMs) {
        resolve((frames * 1000) / Math.max(elapsed, 1));
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    window.setTimeout(() => {
      window.cancelAnimationFrame(rafId);
      if (frames > 0) {
        resolve((frames * 1000) / durationMs);
      } else {
        resolve(0);
      }
    }, durationMs + 250);
  });
}

const SAMPLE_INSIGHTS = [
  {
    tag: 'Study Habits',
    title: 'Building a Calm 45-Minute Study Rhythm at Home',
    summary:
      'Short, predictable blocks with a five-minute recap help younger learners stay focused without afternoon burnout.',
  },
  {
    tag: 'Numeracy',
    title: 'Why Visual Models Come Before Speed Drills',
    summary:
      'Number lines, bar models, and real-world word problems build lasting confidence before timed practice begins.',
  },
  {
    tag: 'Secondary Prep',
    title: 'Transitioning from Guided Lessons to Independent Note-Taking',
    summary:
      'In Grades 7 to 12, tutors coach students on structuring study notes, essay outlines, and weekly revision plans.',
  },
];

const SAMPLE_TUTORS = [
  {
    name: 'Amara Okafor',
    role: 'Explorer Wing · Literacy & Phonics',
    bio: 'Leads story-driven reading circles and structured phonics warm-ups for Grades 1–3.',
    accent: 'var(--gem-emerald)',
  },
  {
    name: 'Daniel Chen',
    role: 'Builder Wing · Mathematics & Science',
    bio: 'Specializes in visual problem solving, lab demos, and middle-grade transition skills.',
    accent: 'var(--gem-amethyst)',
  },
  {
    name: 'Sofia Al-Mansoor',
    role: 'Achiever Wing · Secondary Humanities & Writing',
    bio: 'Guides Grades 7–12 students through analytical essays, research projects, and exam prep.',
    accent: 'var(--gem-diamond)',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Sarah Jenkins',
    initials: 'SJ',
    accent: 'var(--gem-ruby)',
    location: 'Toronto, Canada · Parent of Grade 4 Student',
    quote:
      'Having one calm, structured online school day with a consistent tutor changed how our daughter approaches math.',
  },
  {
    name: 'Wei Zhang',
    initials: 'WZ',
    accent: 'var(--gem-opal)',
    location: 'Shanghai, China · Parent of Grade 7 Student',
    quote:
      'The small group discussions keep our son engaged, and the weekly parent notes make it easy to follow his progress.',
  },
  {
    name: 'David Miller',
    initials: 'DM',
    accent: 'var(--gem-garnet)',
    location: 'Dubai, UAE · Parent of Grade 10 Student',
    quote:
      'Switching between group seminars and focused one-on-one sessions gave our teenager clear structure before exams.',
  },
];

const ADMISSIONS_FAQS = [
  {
    q: 'How do I choose between Group and One-on-One classes?',
    a: 'Group classes suit learners who enjoy discussion and peer energy. One-on-One sessions are tailored to a single student’s pace, schedule, and specific subject goals.',
  },
  {
    q: 'Can my child switch grades or adjust subjects later?',
    a: 'Yes. After your diagnostic placement chat, our admissions team can adjust subject focus or pacing at the start of any term.',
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

function parseGradeFromHash(hash: string): GradeBuilding | null {
  const match = /^#grade-(\d{1,2})$/.exec(hash.trim());
  if (!match) return null;
  const num = Number(match[1]);
  return SCHOOL_GRADES.find((g) => g.gradeNumber === num) ?? null;
}

function SheetBadge({ num, label }: { num: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border-2 border-[#060E1C] shadow-[2px_2px_0_0_#060E1C] mb-4">
      <span className="font-mono text-xs font-black px-1.5 py-0.5 rounded bg-[#060E1C] text-[#F5C518]">
        {num}
      </span>
      <span className="text-xs font-extrabold uppercase tracking-wider text-[#060E1C]">
        {label}
      </span>
    </div>
  );
}

export default function SchoolSheets() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [selectedGrade, setSelectedGrade] = useState<GradeBuilding | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [backdropMode, setBackdropMode] = useState<BackdropMode>('lite');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isSceneActive, setIsSceneActive] = useState(true);
  const [capability, setCapability] = useState<{ supported: boolean; reason: string | null }>({
    supported: false,
    reason: null,
  });

  useEffect(() => {
    let cancelled = false;
    const staticCheck = checkStatic3DCapability();
    setReducedMotion(staticCheck.reducedMotion);

    if (!staticCheck.supported) {
      setCapability({ supported: false, reason: staticCheck.reason });
      return;
    }

    // ~1s frame-rate probe: require >= 45fps before enabling 3D
    probeFrameRate(1000).then((fps) => {
      if (cancelled) return;
      if (fps >= 45) {
        setCapability({ supported: true, reason: null });
      } else {
        setCapability({ supported: false, reason: 'Low frame rate' });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = sceneRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsSceneActive(entry.isIntersecting);
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleWebGLError = useCallback(() => {
    setCapability({ supported: false, reason: 'WebGL2 unavailable' });
    setBackdropMode('lite');
  }, []);

  const handleLowPerformance = useCallback(() => {
    setCapability({ supported: false, reason: 'Low frame rate' });
    setBackdropMode('lite');
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      setSelectedGrade(parseGradeFromHash(window.location.hash));
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const handleSelectGrade = useCallback((grade: GradeBuilding) => {
    setSelectedGrade(grade);
    window.history.replaceState(null, '', `#grade-${grade.gradeNumber}`);
  }, []);

  const handleCloseGrade = useCallback(() => {
    setSelectedGrade(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  const scrollToGradeNumber = useCallback((gradeNumber: number) => {
    const grade = SCHOOL_GRADES.find((g) => g.gradeNumber === gradeNumber);
    if (grade) {
      handleSelectGrade(grade);
    }
  }, [handleSelectGrade]);

  return (
    <div ref={sceneRef} className="relative overflow-x-clip">
      <SchoolGatesIntro isLite={backdropMode === 'lite'} reducedMotion={reducedMotion} />

      {backdropMode === '3d' && capability.supported ? (
        <SchoolBackdrop3D
          selectedGradeId={selectedGrade?.id ?? null}
          isActive={isSceneActive}
          onWebGLError={handleWebGLError}
          onLowPerformance={handleLowPerformance}
        />
      ) : (
        <SchoolBackdrop2D isActive={isSceneActive} />
      )}

      <div className="relative z-10">
        {/* 00 — SCHOOL FRONT */}
        <section id="school-front" className="pt-28 sm:pt-32 pb-14 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="bg-[#F7F8FC]/90 backdrop-blur-[2px] border-3 border-[#060E1C] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0_0_#060E1C]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <SheetBadge num="00" label="School Front" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border-2 border-[#060E1C] text-xs font-bold text-[#060E1C]">
                    <Compass className="w-3.5 h-3.5" />
                    Grades 1–12 · Live Online Campus
                  </span>
                  <div
                    role="group"
                    aria-label="Campus backdrop mode"
                    className="inline-flex items-center rounded-full bg-white border-2 border-[#060E1C] p-0.5 shadow-[2px_2px_0_0_#060E1C]"
                  >
                    <button
                      type="button"
                      aria-pressed={backdropMode === 'lite'}
                      onClick={() => setBackdropMode('lite')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black transition-colors cursor-pointer ${
                        backdropMode === 'lite'
                          ? 'bg-[#060E1C] text-[#F5C518]'
                          : 'text-[#060E1C] hover:bg-[#F7F8FC]'
                      }`}
                    >
                      <Layers className="w-3 h-3" />
                      Lite (2D)
                    </button>
                    <button
                      type="button"
                      aria-pressed={backdropMode === '3d'}
                      disabled={!capability.supported}
                      title={
                        capability.supported
                          ? 'Switch to interactive 3D campus backdrop'
                          : capability.reason ?? '3D unavailable'
                      }
                      onClick={() => capability.supported && setBackdropMode('3d')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black transition-colors ${
                        !capability.supported
                          ? 'text-[#060E1C]/40 cursor-not-allowed'
                          : backdropMode === '3d'
                          ? 'bg-[#060E1C] text-[#F5C518] cursor-pointer'
                          : 'text-[#060E1C] hover:bg-[#F7F8FC] cursor-pointer'
                      }`}
                    >
                      <Box className="w-3 h-3" />
                      {capability.supported ? 'Full (3D)' : `3D (${capability.reason ?? 'Off'})`}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8">
                  <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-black tracking-tight text-[#060E1C] leading-[1.06]">
                    Walk Through the Gates. Find Your Child&apos;s Grade.
                  </h1>
                  <p className="mt-4 text-base sm:text-lg font-medium text-[#060E1C]/80 max-w-2xl leading-relaxed">
                    Every grade at Edvoura has its own building, pace, and live teaching format.
                    Explore all twelve gemstone buildings below, compare Group and One-on-One
                    classes, and step inside the right classroom for your child.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-sm sm:text-base border-2 border-[#060E1C] shadow-[4px_4px_0_0_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#060E1C] transition-all"
                    >
                      Start Enrolment
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <a
                      href="#campus-buildings"
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white text-[#060E1C] font-bold text-sm sm:text-base border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] hover:bg-[#060E1C] hover:text-white transition-colors"
                    >
                      Explore Grade Buildings
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-4">
                  <div className="bg-white border-2 border-[#060E1C] rounded-2xl p-5 shadow-[4px_4px_0_0_#060E1C] space-y-3">
                    <div className="text-xs font-black uppercase tracking-wider text-[#060E1C]/60">
                      Campus Quick Guide
                    </div>
                    <ul className="space-y-2.5 text-sm font-semibold text-[#060E1C]">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
                        <span>12 structured grade buildings from Grade 1 to Grade 12</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
                        <span>Choose small Group cohorts or private One-on-One tutoring</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#7E22CE]" />
                        <span>Clear weekly parent updates and guided homework support</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* 12 Gemstone Buildings Row */}
              <div id="campus-buildings" className="mt-8 pt-6 border-t-2 border-[#060E1C]/15">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h2 className="text-lg sm:text-xl font-black text-[#060E1C]">
                    Campus Street · Select Any Grade Building
                  </h2>
                  <span className="text-xs font-bold text-[#060E1C]/70">
                    Click or tap a building to inspect its classroom &amp; sample day
                  </span>
                </div>
                <GradeBuildingsRow
                  selectedGradeId={selectedGrade?.id ?? null}
                  onSelectGrade={handleSelectGrade}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 01 — WINGS */}
        <section id="wings" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <SheetBadge num="01" label="School Wings" />
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C] mb-2">
              Three Wings Built Around How Children Grow
            </h2>
            <p className="text-sm sm:text-base font-medium text-[#060E1C]/80 max-w-2xl mb-8">
              As students move from Grade 1 to Grade 12, their classroom environment evolves from
              story-led foundations to independent academic mastery.
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              {(['Explorer', 'Builder', 'Achiever'] as SchoolWing[]).map((wing, idx) => {
                const meta = WING_META[wing];
                const firstGradeNum = wing === 'Explorer' ? 1 : wing === 'Builder' ? 4 : 7;
                const badgeColor =
                  wing === 'Explorer'
                    ? 'var(--gem-emerald)'
                    : wing === 'Builder'
                    ? 'var(--gem-amethyst)'
                    : 'var(--gem-diamond)';
                return (
                  <div
                    key={wing}
                    className="bg-[#F7F8FC] border-3 border-[#060E1C] rounded-2xl p-6 shadow-[6px_6px_0_0_#060E1C] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className="px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider text-white border-2 border-[#060E1C]"
                          style={{ backgroundColor: badgeColor }}
                        >
                          {meta.gradesLabel}
                        </span>
                        <span className="font-mono text-xs font-black text-[#060E1C]/50">
                          WING 0{idx + 1}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-[#060E1C]">{wing} Wing</h3>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#060E1C]/65 mt-0.5">
                        {meta.subtitle}
                      </p>
                      <p className="text-sm font-medium text-[#060E1C]/80 mt-3 leading-relaxed">
                        {meta.description}
                      </p>
                      <ul className="mt-4 space-y-1.5">
                        {meta.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-center gap-2 text-xs font-bold text-[#060E1C]"
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-[#060E1C]"
                              style={{ backgroundColor: badgeColor }}
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollToGradeNumber(firstGradeNum)}
                      className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#060E1C] font-extrabold text-xs border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] hover:bg-[#F5C518] transition-colors cursor-pointer"
                    >
                      Open Grade {firstGradeNum} Building
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 02 — CLASSROOM */}
        <section id="classroom" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-[#F7F8FC] border-3 border-[#060E1C] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="02" label="Inside the Classroom" />
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6">
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C]">
                  Live Teaching Designed for Real Interaction
                </h2>
                <p className="mt-3 text-sm sm:text-base font-medium text-[#060E1C]/80 leading-relaxed">
                  Students do not just watch pre-recorded videos. Every live lesson combines shared
                  interactive whiteboards, guided practice problems, and immediate tutor check-ins.
                </p>
                <div className="mt-6 grid sm:grid-cols-2 gap-3">
                  {[
                    'Interactive shared whiteboard',
                    'Structured 45–60 min pacing',
                    'Real-time tutor feedback',
                    'Weekly parent summary notes',
                  ].map((point) => (
                    <div
                      key={point}
                      className="bg-white border-2 border-[#060E1C] rounded-xl px-4 py-3 text-xs font-extrabold text-[#060E1C] shadow-[3px_3px_0_0_#060E1C]"
                    >
                      {point}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="bg-white border-3 border-[#060E1C] rounded-2xl p-5 shadow-[6px_6px_0_0_#060E1C]">
                  <div className="flex items-center justify-between border-b-2 border-[#060E1C] pb-3 mb-4">
                    <span className="text-xs font-black uppercase tracking-wider text-[#060E1C]">
                      Live Lesson Flow · Sample Session
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#15803D] text-white text-[11px] font-bold border border-[#060E1C]">
                      Interactive
                    </span>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="p-3 rounded-xl bg-[#F7F8FC] border-2 border-[#060E1C]">
                      <span className="font-mono text-xs font-black text-[#1D4ED8]">00–10 MIN</span>
                      <p className="font-bold text-[#060E1C] mt-0.5">
                        Warm-up recall &amp; concept check from last session
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F7F8FC] border-2 border-[#060E1C]">
                      <span className="font-mono text-xs font-black text-[#7E22CE]">10–35 MIN</span>
                      <p className="font-bold text-[#060E1C] mt-0.5">
                        Guided whiteboard walkthrough &amp; collaborative practice
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F7F8FC] border-2 border-[#060E1C]">
                      <span className="font-mono text-xs font-black text-[#B45309]">35–50 MIN</span>
                      <p className="font-bold text-[#060E1C] mt-0.5">
                        Independent checkpoint &amp; next-step home assignment
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03 — GROUP VS ONE-ON-ONE */}
        <section id="class-formats" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <SheetBadge num="03" label="Group vs One-on-One" />
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C] mb-6">
              Two Formats. One Consistent Curriculum.
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-[#F7F8FC] border-3 border-[#060E1C] rounded-2xl p-6 sm:p-8 shadow-[6px_6px_0_0_#060E1C]">
                <div className="w-11 h-11 rounded-xl bg-[#1D4ED8] text-white border-2 border-[#060E1C] flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-black text-[#060E1C]">Small Group Classes</h3>
                <p className="mt-2 text-sm font-medium text-[#060E1C]/80 leading-relaxed">
                  Structured peer cohorts matched by grade level so students practice explaining
                  ideas aloud, listening to classmates, and keeping a steady weekly routine.
                </p>
                <ul className="mt-4 space-y-2 text-xs font-bold text-[#060E1C]">
                  <li>• Fixed weekly timetable across time zones</li>
                  <li>• Guided peer discussion &amp; group projects</li>
                  <li>• Ideal for steady term-long momentum</li>
                </ul>
              </div>

              <div className="bg-[#F7F8FC] border-3 border-[#060E1C] rounded-2xl p-6 sm:p-8 shadow-[6px_6px_0_0_#060E1C]">
                <div className="w-11 h-11 rounded-xl bg-[#F5C518] text-[#060E1C] border-2 border-[#060E1C] flex items-center justify-center mb-4">
                  <User className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-black text-[#060E1C]">One-on-One Tutoring</h3>
                <p className="mt-2 text-sm font-medium text-[#060E1C]/80 leading-relaxed">
                  Dedicated private sessions built around a single learner&apos;s pace—whether
                  catching up on core concepts, accelerating ahead, or preparing for exams.
                </p>
                <ul className="mt-4 space-y-2 text-xs font-bold text-[#060E1C]">
                  <li>• Flexible scheduling around family commitments</li>
                  <li>• Custom lesson depth and immediate Q&amp;A</li>
                  <li>• Ideal for targeted support or exam readiness</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 04 — LIBRARY */}
        <section id="library" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <SheetBadge num="04" label="School Library" />
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C]">
                  Parent &amp; Student Reading Notes
                </h2>
                <p className="text-sm sm:text-base font-medium text-[#060E1C]/80 mt-1">
                  Practical guides from our teaching team on study habits and subject readiness.
                </p>
              </div>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-sm font-black text-[#060E1C] underline decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
              >
                About our approach
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {SAMPLE_INSIGHTS.map((article) => (
                <article
                  key={article.title}
                  className="bg-white border-3 border-[#060E1C] rounded-2xl p-6 shadow-[5px_5px_0_0_#060E1C] flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F7F8FC] border border-[#060E1C] text-[11px] font-black uppercase tracking-wider text-[#060E1C]">
                      <BookOpen className="w-3 h-3" />
                      {article.tag}
                    </span>
                    <h3 className="mt-3 text-lg font-black text-[#060E1C] leading-snug">
                      {article.title}
                    </h3>
                    <p className="mt-2 text-sm font-medium text-[#060E1C]/75 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 05 — STAFF ROOM */}
        <section id="staff-room" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-[#F7F8FC] border-3 border-[#060E1C] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="05" label="Staff Room" />
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C]">
                  Meet the Educators Behind Each Wing
                </h2>
                <p className="text-sm sm:text-base font-medium text-[#060E1C]/80 mt-1">
                  Subject specialists matched to your child&apos;s grade level and learning style.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {SAMPLE_TUTORS.map((tutor) => (
                <div
                  key={tutor.name}
                  className="bg-white border-2 border-[#060E1C] rounded-2xl p-5 shadow-[4px_4px_0_0_#060E1C]"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="w-9 h-9 rounded-xl border-2 border-[#060E1C] flex items-center justify-center text-white font-black text-sm"
                      style={{ backgroundColor: tutor.accent }}
                    >
                      <GraduationCap className="w-4 h-4" />
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F7F8FC] border border-[#060E1C] text-[10px] font-black uppercase tracking-wider text-[#060E1C]">
                      Sample
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-[#060E1C]">{tutor.name}</h3>
                  <p className="text-xs font-bold text-[#060E1C]/70 mt-0.5">{tutor.role}</p>
                  <p className="text-sm font-medium text-[#060E1C]/80 mt-3 leading-relaxed">
                    {tutor.bio}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 06 — PLAY YARD */}
        <section id="play-yard" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <SheetBadge num="06" label="Play Yard & Clubs" />
            <div className="bg-white border-3 border-[#060E1C] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0_0_#060E1C]">
              <div className="grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5">
                  <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C]">
                    Curiosity Beyond the Core Timetable
                  </h2>
                  <p className="mt-3 text-sm sm:text-base font-medium text-[#060E1C]/80 leading-relaxed">
                    School life includes friendly challenges and creative clubs where students build
                    confidence alongside peers from around the world.
                  </p>
                </div>
                <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                  {[
                    {
                      title: 'Weekly Spelling & Word Bee',
                      desc: 'Friendly vocabulary rounds for Explorer and Builder grades.',
                    },
                    {
                      title: 'Logic & Puzzle Studio',
                      desc: 'Visual math riddles, pattern games, and chess-style strategy.',
                    },
                    {
                      title: 'Creative Writing Circle',
                      desc: 'Short story prompts, illustration sharing, and peer feedback.',
                    },
                    {
                      title: 'STEM Maker Showcases',
                      desc: 'Termly mini-projects presented live to classmates and parents.',
                    },
                  ].map((club) => (
                    <div
                      key={club.title}
                      className="bg-[#F7F8FC] border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]"
                    >
                      <div className="flex items-center gap-2 font-black text-sm text-[#060E1C]">
                        <Sparkles className="w-4 h-4 text-[#B45309] shrink-0" />
                        {club.title}
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-[#060E1C]/75 leading-relaxed">
                        {club.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 07 — PARENTS' OFFICE */}
        <section id="parents-office" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <SheetBadge num="07" label="Parents' Office" />
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C] mb-2">
              Voices from the Family Community
            </h2>
            <p className="text-sm sm:text-base font-medium text-[#060E1C]/80 mb-6">
              Illustrative family perspectives across our primary, middle, and secondary wings.
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <figure
                  key={item.name}
                  className="bg-[#F7F8FC] border-3 border-[#060E1C] rounded-2xl p-6 shadow-[5px_5px_0_0_#060E1C] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="w-11 h-11 rounded-full border-2 border-[#060E1C] flex items-center justify-center text-white font-black text-xs shrink-0"
                          style={{ backgroundColor: item.accent }}
                        >
                          {item.initials}
                        </span>
                        <div>
                          <figcaption className="text-sm font-black text-[#060E1C]">
                            {item.name}
                          </figcaption>
                          <p className="text-[11px] font-bold text-[#060E1C]/65">{item.location}</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#060E1C] text-[10px] font-black uppercase tracking-wider text-[#060E1C]">
                        Sample
                      </span>
                    </div>
                    <blockquote className="text-sm font-medium text-[#060E1C]/85 leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  </div>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 08 — ADMISSIONS OFFICE */}
        <section id="admissions" className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-[#F7F8FC] border-3 border-[#060E1C] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="08" label="Admissions Office" />
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C]">
                  Simple Admissions &amp; Clear Tuition
                </h2>
                <p className="text-sm sm:text-base font-medium text-[#060E1C]/80 leading-relaxed">
                  Sessions start at{' '}
                  <span className="font-black text-[#060E1C]">$20/session</span>, with flexible
                  options for Group cohorts and private One-on-One study.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-sm border-2 border-[#060E1C] shadow-[4px_4px_0_0_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#060E1C] transition-all"
                  >
                    Start Enrolment
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#060E1C] font-bold text-sm border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] hover:bg-[#060E1C] hover:text-white transition-colors"
                  >
                    Speak with Admissions
                  </Link>
                </div>

                {/* Preserved SEO Global Corridor Links */}
                <div className="pt-4 border-t-2 border-[#060E1C]/15">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#060E1C]/70 mb-2.5">
                    <Globe className="w-3.5 h-3.5" />
                    Global Learning Corridors
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CORRIDOR_LINKS.map((corridor) => (
                      <Link
                        key={corridor.href}
                        href={corridor.href}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#060E1C] text-xs font-bold text-[#060E1C] hover:bg-[#F5C518] transition-colors"
                      >
                        {corridor.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#060E1C]/70 mb-1">
                  <HelpCircle className="w-4 h-4" />
                  Frequently Asked Questions
                </div>
                {ADMISSIONS_FAQS.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={faq.q}
                      className="bg-white border-2 border-[#060E1C] rounded-2xl overflow-hidden shadow-[3px_3px_0_0_#060E1C]"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-black text-sm text-[#060E1C] cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm font-medium text-[#060E1C]/80 border-t border-[#060E1C]/15 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 09 — GATES AT DUSK */}
        <section id="gates-at-dusk" className="pt-12 pb-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto bg-[#060E1C] text-white border-3 border-[#060E1C] rounded-3xl p-8 sm:p-12 shadow-[8px_8px_0_0_#F5C518] text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/25 mb-4">
              <span className="font-mono text-xs font-black px-1.5 py-0.5 rounded bg-[#F5C518] text-[#060E1C]">
                09
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                Gates at Dusk
              </span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Every Grade Has a Door. Step Inside Today.
            </h2>
            <p className="mt-4 text-sm sm:text-base font-medium text-white/80 max-w-xl mx-auto leading-relaxed">
              Book a placement conversation or start your family account in minutes. Explore
              pricing or jump straight into enrolment.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-sm sm:text-base border-2 border-[#060E1C] hover:bg-white transition-colors"
              >
                Enrol Your Child
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-transparent text-white font-bold text-sm sm:text-base border-2 border-white/40 hover:border-white transition-colors"
              >
                View Tuition &amp; Plans
              </Link>
            </div>
          </div>
        </section>
      </div>

      <GradeDetailPanel grade={selectedGrade} onClose={handleCloseGrade} />
    </div>
  );
}
