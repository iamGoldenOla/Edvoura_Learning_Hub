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
  Minus,
  Moon,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Sun,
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
import CampusDirectory from '@/components/school/CampusDirectory';

const SchoolBackdrop3D = dynamic(() => import('@/components/school/SchoolBackdrop3D'), {
  ssr: false,
});

type BackdropMode = 'lite' | '3d';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

function checkStatic3DCapability(): {
  autoEnable: boolean;
  canTry3D: boolean;
  reason: string | null;
  reducedMotion: boolean;
} {
  if (typeof window === 'undefined') {
    return { autoEnable: false, canTry3D: false, reason: 'Client only', reducedMotion: false };
  }
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (reducedMotion) {
    return { autoEnable: false, canTry3D: false, reason: 'Reduced motion', reducedMotion: true };
  }

  let hasWebGL2 = false;
  let hasAnyWebGL = false;
  try {
    const canvas = document.createElement('canvas');
    hasWebGL2 = Boolean(canvas.getContext('webgl2'));
    hasAnyWebGL = hasWebGL2 || Boolean(canvas.getContext('webgl'));
  } catch {
    hasWebGL2 = false;
    hasAnyWebGL = false;
  }

  if (!hasAnyWebGL) {
    return { autoEnable: false, canTry3D: false, reason: 'WebGL unavailable', reducedMotion: false };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: NetworkInformationLike;
  };
  if (!hasWebGL2) {
    return { autoEnable: false, canTry3D: true, reason: 'WebGL2 unavailable', reducedMotion: false };
  }
  if (nav.connection?.saveData === true) {
    return { autoEnable: false, canTry3D: true, reason: 'Save-Data on', reducedMotion: false };
  }
  const eff = nav.connection?.effectiveType;
  if (eff === 'slow-2g' || eff === '2g' || eff === '3g') {
    return { autoEnable: false, canTry3D: true, reason: `Slow network (${eff})`, reducedMotion: false };
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) {
    return { autoEnable: false, canTry3D: true, reason: 'Low memory device', reducedMotion: false };
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) {
    return { autoEnable: false, canTry3D: true, reason: 'Low CPU cores', reducedMotion: false };
  }

  return { autoEnable: true, canTry3D: true, reason: null, reducedMotion: false };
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
      resolve(frames > 0 ? (frames * 1000) / durationMs : 0);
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

const CAMPUS_DOCK = [
  { href: '#school-front', label: 'Gates', code: '00' },
  { href: '#wings', label: 'Wings', code: '01' },
  { href: '#classroom', label: 'Classroom', code: '02' },
  { href: '#library', label: 'Library', code: '04' },
  { href: '#staff-room', label: 'Staff Room', code: '05' },
  { href: '#admissions', label: 'Admissions', code: '08' },
  { href: '#gates-at-dusk', label: 'Dusk', code: '09' },
];

function parseGradeFromHash(hash: string): GradeBuilding | null {
  const match = /^#grade-(\d{1,2})$/.exec(hash.trim());
  if (!match) return null;
  const num = Number(match[1]);
  return SCHOOL_GRADES.find((g) => g.gradeNumber === num) ?? null;
}

function SheetBadge({ num, label }: { num: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white border-2 border-[#060E1C] shadow-[2px_2px_0_0_#060E1C] mb-3">
      <span className="font-mono text-[11px] font-black px-1.5 py-0.5 rounded bg-[#060E1C] text-[#F5C518]">
        {num}
      </span>
      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#060E1C]">
        {label}
      </span>
    </div>
  );
}

export default function SchoolSheets() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [selectedGrade, setSelectedGrade] = useState<GradeBuilding | null>(null);
  const [hoveredGrade, setHoveredGrade] = useState<{
    grade: GradeBuilding;
    pos: { x: number; y: number };
  } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [backdropMode, setBackdropMode] = useState<BackdropMode>('lite');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isSceneActive, setIsSceneActive] = useState(true);
  const [zoomOffset, setZoomOffset] = useState(0);
  const [orbitOffset, setOrbitOffset] = useState(0);
  const [forceDusk, setForceDusk] = useState<boolean | null>(null);
  const [directoryTab, setDirectoryTab] = useState<'buildings' | 'directory'>('buildings');
  const userForced3DRef = useRef(false);
  const [capability, setCapability] = useState<{
    autoEnable: boolean;
    canTry3D: boolean;
    reason: string | null;
  }>({
    autoEnable: false,
    canTry3D: false,
    reason: null,
  });

  useEffect(() => {
    let cancelled = false;
    const staticCheck = checkStatic3DCapability();
    setReducedMotion(staticCheck.reducedMotion);
    setCapability({
      autoEnable: staticCheck.autoEnable,
      canTry3D: staticCheck.canTry3D,
      reason: staticCheck.reason,
    });

    if (!staticCheck.autoEnable) {
      return;
    }

    // ~1s frame-rate probe: auto-enable 3D when >= 45fps; otherwise stay Lite with Try 3D unlocked
    probeFrameRate(1000).then((fps) => {
      if (cancelled) return;
      if (fps >= 45) {
        setBackdropMode('3d');
      } else {
        setCapability((prev) => ({ ...prev, autoEnable: false, reason: 'Low frame rate' }));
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
    setCapability({ autoEnable: false, canTry3D: false, reason: 'WebGL unavailable' });
    setBackdropMode('lite');
  }, []);

  const handleLowPerformance = useCallback(() => {
    if (userForced3DRef.current) return;
    setCapability((prev) => ({ ...prev, autoEnable: false, reason: 'Low frame rate' }));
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

  const handleHoverGrade = useCallback(
    (grade: GradeBuilding | null, pos?: { x: number; y: number }) => {
      if (grade && pos) {
        setHoveredGrade({ grade, pos });
      } else {
        setHoveredGrade(null);
      }
    },
    [],
  );

  const scrollToGradeNumber = useCallback(
    (gradeNumber: number) => {
      const grade = SCHOOL_GRADES.find((g) => g.gradeNumber === gradeNumber);
      if (grade) {
        handleSelectGrade(grade);
      }
    },
    [handleSelectGrade],
  );

  return (
    <div ref={sceneRef} className="relative overflow-x-clip">
      <SchoolGatesIntro isLite={backdropMode === 'lite'} reducedMotion={reducedMotion} />

      {backdropMode === '3d' && capability.canTry3D ? (
        <SchoolBackdrop3D
          selectedGradeId={selectedGrade?.id ?? null}
          zoomOffset={zoomOffset}
          orbitOffset={orbitOffset}
          forceDusk={forceDusk}
          isActive={isSceneActive}
          onSelectGrade={handleSelectGrade}
          onHoverGrade={handleHoverGrade}
          onWebGLError={handleWebGLError}
          onLowPerformance={handleLowPerformance}
        />
      ) : (
        <SchoolBackdrop2D
          selectedGradeId={selectedGrade?.id ?? null}
          isActive={isSceneActive}
          forceDusk={forceDusk === true}
        />
      )}

      {/* 3D Building Hover Pill */}
      {hoveredGrade && backdropMode === '3d' && (
        <div
          aria-hidden="true"
          className="fixed z-40 pointer-events-none px-3 py-1.5 rounded-full bg-[#060E1C] text-white text-xs font-black border-2 border-[#F5C518] shadow-[3px_3px_0_0_#060E1C]"
          style={{
            left: Math.min(hoveredGrade.pos.x + 12, typeof window !== 'undefined' ? window.innerWidth - 220 : hoveredGrade.pos.x),
            top: Math.max(hoveredGrade.pos.y - 38, 72),
          }}
        >
          Grade {hoveredGrade.grade.gradeNumber} · {hoveredGrade.grade.gemstoneName} — Tap to enter
        </div>
      )}

      {/* Right-Side 3D Camera / Day-Dusk HUD (matches webbo3.com controls) */}
      <div
        aria-label="Campus view controls"
        className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col gap-1.5 pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => setZoomOffset((z) => Math.max(-8, z - 3))}
          title="Zoom in"
          aria-label="Zoom in"
          className="w-10 h-10 rounded-xl bg-white border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] flex items-center justify-center text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoomOffset((z) => Math.min(10, z + 3))}
          title="Zoom out"
          aria-label="Zoom out"
          className="w-10 h-10 rounded-xl bg-white border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] flex items-center justify-center text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setOrbitOffset((o) => o - 0.35)}
          title="Rotate campus left"
          aria-label="Rotate campus left"
          className="w-10 h-10 rounded-xl bg-white border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] flex items-center justify-center text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setOrbitOffset((o) => o + 0.35)}
          title="Rotate campus right"
          aria-label="Rotate campus right"
          className="w-10 h-10 rounded-xl bg-white border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] flex items-center justify-center text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setForceDusk((d) => (d === true ? false : true))}
          title="Toggle Day / Dusk"
          aria-label="Toggle Day or Dusk lighting"
          className="w-10 h-10 rounded-xl bg-white border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] flex items-center justify-center text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
        >
          {forceDusk === true ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setZoomOffset(0);
            setOrbitOffset(0);
            setForceDusk(null);
            handleCloseGrade();
          }}
          title="Reset camera view"
          aria-label="Reset camera view"
          className="w-10 h-10 rounded-xl bg-white border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] flex items-center justify-center text-[10px] font-black text-[#060E1C] hover:bg-[#F5C518] cursor-pointer"
        >
          1x
        </button>
      </div>

      {/* Bottom Floating Quick-Jump Campus Dock */}
      <nav
        aria-label="Campus quick jump"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 hidden lg:flex items-center gap-1.5 px-2.5 py-2 rounded-2xl bg-white/95 backdrop-blur-sm border-2 border-[#060E1C] shadow-[4px_4px_0_0_#060E1C] pointer-events-auto"
      >
        {CAMPUS_DOCK.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black text-[#060E1C] hover:bg-[#F5C518] transition-colors"
          >
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#060E1C] text-[#F5C518]">
              {item.code}
            </span>
            {item.label}
          </a>
        ))}
      </nav>

      {/* Scroll Track: Left Floating Sheets keep 60-70% of desktop viewport open for the 3D campus */}
      <div className="relative z-10 pointer-events-none">
        {/* 00 — SCHOOL FRONT */}
        <section id="school-front" className="pt-24 sm:pt-28 pb-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <SheetBadge num="00" label="School Front" />
              <div
                role="group"
                aria-label="Campus backdrop mode"
                className="inline-flex items-center rounded-full bg-white border-2 border-[#060E1C] p-0.5 shadow-[2px_2px_0_0_#060E1C]"
              >
                <button
                  type="button"
                  aria-pressed={backdropMode === 'lite'}
                  onClick={() => setBackdropMode('lite')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-colors cursor-pointer ${
                    backdropMode === 'lite'
                      ? 'bg-[#060E1C] text-[#F5C518]'
                      : 'text-[#060E1C] hover:bg-[#F7F8FC]'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  2D World
                </button>
                <button
                  type="button"
                  aria-pressed={backdropMode === '3d'}
                  disabled={!capability.canTry3D}
                  title={
                    capability.canTry3D
                      ? capability.reason
                        ? `Open 3D Campus (${capability.reason})`
                        : 'Switch to interactive 3D campus'
                      : capability.reason ?? '3D unavailable'
                  }
                  onClick={() => {
                    if (capability.canTry3D) {
                      userForced3DRef.current = true;
                      setBackdropMode('3d');
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-colors ${
                    !capability.canTry3D
                      ? 'text-[#060E1C]/40 cursor-not-allowed'
                      : backdropMode === '3d'
                      ? 'bg-[#060E1C] text-[#F5C518] cursor-pointer'
                      : 'text-[#060E1C] hover:bg-[#F7F8FC] cursor-pointer'
                  }`}
                >
                  <Box className="w-3 h-3" />
                  {!capability.canTry3D
                    ? `3D (${capability.reason ?? 'Off'})`
                    : '3D Campus'}
                </button>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#060E1C] text-[11px] font-bold text-[#060E1C] mb-3">
              <Compass className="w-3 h-3" />
              Grades 1–12 · Live Online Campus
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#060E1C] leading-[1.08]">
              Walk Through the Gates. Find Your Child&apos;s Grade.
            </h1>
            <p className="mt-3 text-sm font-medium text-[#060E1C]/80 leading-relaxed">
              Every grade at Edvoura has its own building, pace, and live teaching format. Click any
              3D building on the campus or pick a grade below to step inside.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-sm border-2 border-[#060E1C] shadow-[4px_4px_0_0_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#060E1C] transition-all"
              >
                Start Enrolment
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#campus-buildings"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white text-[#060E1C] font-bold text-sm border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C] hover:bg-[#060E1C] hover:text-white transition-colors"
              >
                Explore Grade Buildings
              </a>
            </div>

            <div className="mt-5 bg-white border-2 border-[#060E1C] rounded-2xl p-4 space-y-2 text-xs font-semibold text-[#060E1C]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
                <span>12 structured grade buildings from Grade 1 to Grade 12</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
                <span>Choose small Group cohorts or private One-on-One tutoring</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#7E22CE]" />
                <span>Clear weekly parent updates and guided homework support</span>
              </div>
            </div>
          </div>

          {/* 12 Gemstone Buildings Row & Searchable Campus Directory */}
          <div
            id="campus-buildings"
            className="mt-6 pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-4 sm:p-6 shadow-[8px_8px_0_0_#060E1C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-base sm:text-lg font-black text-[#060E1C]">
                  Campus Street · Grade Buildings &amp; Facilities
                </h2>
                <p className="text-[11px] font-bold text-[#060E1C]/70">
                  Select any Grade 1–12 building to focus the camera &amp; enter its classroom (ambient campus characters &amp; vehicles are simulated)
                </p>
              </div>
              <div className="inline-flex rounded-xl border-2 border-[#060E1C] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setDirectoryTab('buildings')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                    directoryTab === 'buildings'
                      ? 'bg-[#060E1C] text-[#F5C518]'
                      : 'text-[#060E1C] hover:bg-[#F7F8FC]'
                  }`}
                >
                  12 Buildings
                </button>
                <button
                  type="button"
                  onClick={() => setDirectoryTab('directory')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                    directoryTab === 'directory'
                      ? 'bg-[#060E1C] text-[#F5C518]'
                      : 'text-[#060E1C] hover:bg-[#F7F8FC]'
                  }`}
                >
                  Search Directory
                </button>
              </div>
            </div>
            {directoryTab === 'buildings' ? (
              <GradeBuildingsRow
                selectedGradeId={selectedGrade?.id ?? null}
                onSelectGrade={handleSelectGrade}
              />
            ) : (
              <CampusDirectory
                selectedGradeId={selectedGrade?.id ?? null}
                onSelectGrade={handleSelectGrade}
              />
            )}
          </div>
        </section>

        {/* 01 — WINGS */}
        <section id="wings" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="01" label="School Wings" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C]">
              Three Wings Built Around How Children Grow
            </h2>
            <p className="text-sm font-medium text-[#060E1C]/80 mt-2 mb-4">
              As students move from Grade 1 to Grade 12, their classroom environment evolves from
              story-led foundations to independent academic mastery.
            </p>

            <div className="space-y-3">
              {(['Explorer', 'Builder', 'Achiever'] as SchoolWing[]).map((wing) => {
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
                    className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <h3 className="text-base font-black text-[#060E1C]">{wing} Wing</h3>
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-black text-white border border-[#060E1C]"
                        style={{ backgroundColor: badgeColor }}
                      >
                        {meta.gradesLabel}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#060E1C]/75 mb-2.5">{meta.description}</p>
                    <button
                      type="button"
                      onClick={() => scrollToGradeNumber(firstGradeNum)}
                      className="inline-flex items-center gap-1.5 text-xs font-black text-[#060E1C] underline decoration-2 underline-offset-4 hover:text-[#1D4ED8] cursor-pointer"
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
        <section id="classroom" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="02" label="Inside the Classroom" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C]">
              Live Teaching Designed for Real Interaction
            </h2>
            <p className="mt-2 text-sm font-medium text-[#060E1C]/80 leading-relaxed">
              Students do not just watch pre-recorded videos. Every live lesson combines shared
              interactive whiteboards, guided practice problems, and immediate tutor check-ins.
            </p>
            <div className="mt-4 space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-white border-2 border-[#060E1C]">
                <span className="font-mono font-black text-[#1D4ED8]">00–10 MIN</span>
                <p className="font-bold text-[#060E1C] mt-0.5">
                  Warm-up recall &amp; concept check from last session
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border-2 border-[#060E1C]">
                <span className="font-mono font-black text-[#7E22CE]">10–35 MIN</span>
                <p className="font-bold text-[#060E1C] mt-0.5">
                  Guided whiteboard walkthrough &amp; collaborative practice
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border-2 border-[#060E1C]">
                <span className="font-mono font-black text-[#B45309]">35–50 MIN</span>
                <p className="font-bold text-[#060E1C] mt-0.5">
                  Independent checkpoint &amp; next-step home assignment
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 03 — GROUP VS ONE-ON-ONE */}
        <section id="class-formats" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="03" label="Group vs One-on-One" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C] mb-4">
              Two Formats. One Consistent Curriculum.
            </h2>
            <div className="space-y-3">
              <div className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]">
                <div className="flex items-center gap-2 font-black text-base text-[#060E1C]">
                  <Users className="w-4 h-4 text-[#1D4ED8]" />
                  Small Group Classes
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#060E1C]/80 leading-relaxed">
                  Structured peer cohorts matched by grade level with a fixed weekly timetable and
                  guided group discussion.
                </p>
              </div>
              <div className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]">
                <div className="flex items-center gap-2 font-black text-base text-[#060E1C]">
                  <User className="w-4 h-4 text-[#B45309]" />
                  One-on-One Tutoring
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#060E1C]/80 leading-relaxed">
                  Dedicated private sessions built around a single learner&apos;s pace, custom lesson
                  depth, and flexible scheduling.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 04 — LIBRARY */}
        <section id="library" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="04" label="School Library" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C]">
              Parent &amp; Student Reading Notes
            </h2>
            <div className="mt-4 space-y-3">
              {SAMPLE_INSIGHTS.map((article) => (
                <article
                  key={article.title}
                  className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]"
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#7E22CE]">
                    <BookOpen className="w-3 h-3" />
                    {article.tag}
                  </span>
                  <h3 className="mt-1 text-sm font-black text-[#060E1C]">{article.title}</h3>
                  <p className="mt-1 text-xs font-medium text-[#060E1C]/75">{article.summary}</p>
                </article>
              ))}
            </div>
            <Link
              href="/about"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-black text-[#060E1C] underline decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
            >
              About our approach
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* 05 — STAFF ROOM */}
        <section id="staff-room" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="05" label="Staff Room" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C]">
              Meet the Educators Behind Each Wing
            </h2>
            <div className="mt-4 space-y-3">
              {SAMPLE_TUTORS.map((tutor) => (
                <div
                  key={tutor.name}
                  className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-lg border-2 border-[#060E1C] flex items-center justify-center text-white"
                        style={{ backgroundColor: tutor.accent }}
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                      </span>
                      <h3 className="text-sm font-black text-[#060E1C]">{tutor.name}</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#F7F8FC] border border-[#060E1C] text-[10px] font-black uppercase">
                      Sample
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-[#060E1C]/65">{tutor.role}</p>
                  <p className="text-xs font-medium text-[#060E1C]/80 mt-1">{tutor.bio}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 06 — PLAY YARD */}
        <section id="play-yard" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="06" label="Play Yard & Clubs" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C]">
              Curiosity Beyond the Core Timetable
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { title: 'Weekly Spelling & Word Bee', desc: 'Friendly vocabulary rounds.' },
                { title: 'Logic & Puzzle Studio', desc: 'Visual math riddles & strategy.' },
                { title: 'Creative Writing Circle', desc: 'Story prompts & peer feedback.' },
                { title: 'STEM Maker Showcases', desc: 'Termly live student projects.' },
              ].map((club) => (
                <div
                  key={club.title}
                  className="bg-white border-2 border-[#060E1C] rounded-2xl p-3.5 shadow-[3px_3px_0_0_#060E1C]"
                >
                  <div className="flex items-center gap-1.5 font-black text-xs text-[#060E1C]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                    {club.title}
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-[#060E1C]/75">{club.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 07 — PARENTS' OFFICE */}
        <section id="parents-office" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[460px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="07" label="Parents' Office" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C] mb-3">
              Voices from the Family Community
            </h2>
            <div className="space-y-3">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <figure
                  key={item.name}
                  className="bg-white border-2 border-[#060E1C] rounded-2xl p-4 shadow-[3px_3px_0_0_#060E1C]"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full border-2 border-[#060E1C] flex items-center justify-center text-white font-black text-[11px] shrink-0"
                        style={{ backgroundColor: item.accent }}
                      >
                        {item.initials}
                      </span>
                      <div>
                        <figcaption className="text-xs font-black text-[#060E1C]">
                          {item.name}
                        </figcaption>
                        <p className="text-[10px] font-bold text-[#060E1C]/65">{item.location}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#F7F8FC] border border-[#060E1C] text-[10px] font-black uppercase">
                      Sample
                    </span>
                  </div>
                  <blockquote className="text-xs font-medium text-[#060E1C]/85 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 08 — ADMISSIONS OFFICE */}
        <section id="admissions" className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[480px] pointer-events-auto bg-[#F7F8FC]/92 backdrop-blur-sm border-3 border-[#060E1C] rounded-3xl p-5 sm:p-7 shadow-[8px_8px_0_0_#060E1C]">
            <SheetBadge num="08" label="Admissions Office" />
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#060E1C]">
              Simple Admissions &amp; Clear Tuition
            </h2>
            <p className="mt-2 text-sm font-medium text-[#060E1C]/80">
              Sessions start at <span className="font-black text-[#060E1C]">$20/session</span>, with
              flexible options for Group cohorts and private One-on-One study.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-4 mb-5">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-xs border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C]"
              >
                Start Enrolment
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#060E1C] font-bold text-xs border-2 border-[#060E1C] shadow-[3px_3px_0_0_#060E1C]"
              >
                Speak with Admissions
              </Link>
            </div>

            <div className="space-y-2 mb-5">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#060E1C]/70">
                <HelpCircle className="w-3.5 h-3.5" />
                Frequently Asked Questions
              </div>
              {ADMISSIONS_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="bg-white border-2 border-[#060E1C] rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left font-black text-xs text-[#060E1C] cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3 text-xs font-medium text-[#060E1C]/80 border-t border-[#060E1C]/15 pt-2">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t-2 border-[#060E1C]/15">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#060E1C]/70 mb-2">
                <Globe className="w-3.5 h-3.5" />
                Global Learning Corridors
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CORRIDOR_LINKS.map((corridor) => (
                  <Link
                    key={corridor.href}
                    href={corridor.href}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#060E1C] text-[11px] font-bold text-[#060E1C] hover:bg-[#F5C518] transition-colors"
                  >
                    {corridor.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 09 — GATES AT DUSK */}
        <section id="gates-at-dusk" className="pt-10 pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="lg:max-w-[480px] pointer-events-auto bg-[#060E1C] text-white border-3 border-[#060E1C] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0_0_#F5C518]">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/25 mb-3">
              <span className="font-mono text-xs font-black px-1.5 py-0.5 rounded bg-[#F5C518] text-[#060E1C]">
                09
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                Gates at Dusk
              </span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              Every Grade Has a Door. Step Inside Today.
            </h2>
            <p className="mt-3 text-sm font-medium text-white/80 leading-relaxed">
              Book a placement conversation or start your family account in minutes. Explore
              pricing or jump straight into enrolment.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#060E1C] font-black text-sm border-2 border-[#060E1C] hover:bg-white transition-colors"
              >
                Enrol Your Child
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-transparent text-white font-bold text-sm border-2 border-white/40 hover:border-white transition-colors"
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
