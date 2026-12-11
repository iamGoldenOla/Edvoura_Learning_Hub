'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  GraduationCap,
  HelpCircle,
  Home,
  Lock,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  CAMPUS_COMPLEXES,
  CAMPUS_FACILITIES,
  CAMPUS_FACULTY,
  PLOT_STAGE_META,
  SCHOOL_GRADES,
  STUDENT_LAND_PLOTS,
  type CampusComplex,
  type CampusFacility,
  type GradeBuilding,
  type StudentLandPlot,
} from '@/lib/school/grades';
import type { ProjectedWaypoint } from '@/components/school/SchoolBackdrop3D';
const SchoolBackdrop3D = dynamic(() => import('@/components/school/SchoolBackdrop3D'), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 bg-gradient-to-b from-[#4085db] via-[#cbe4fb] to-[#8bc285]"
    />
  ),
});
import GradeDetailPanel from '@/components/school/GradeDetailPanel';
import SchoolGatesIntro from '@/components/school/SchoolGatesIntro';
import CampusDirectory from '@/components/school/CampusDirectory';
import Classroom360Tour from '@/components/school/Classroom360Tour';
import { createClient } from '@/utils/supabase/client';

function check3DCapability(): {
  hasWebGL: boolean;
  reducedMotion: boolean;
} {
  if (typeof window === 'undefined') {
    return { hasWebGL: true, reducedMotion: false };
  }
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  let hasWebGL = false;
  try {
    const canvas = document.createElement('canvas');
    hasWebGL = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    hasWebGL = false;
  }
  return { hasWebGL, reducedMotion };
}

const CHAPTERS = [
  { id: 'arrival', label: 'A · Welcome' },
  { id: 'discover', label: 'B · School Complexes' },
  { id: 'grades', label: 'C · Classes & Homes' },
  { id: 'facilities', label: 'D · Academic Halls' },
  { id: 'community', label: 'E · Staff Quarters' },
  { id: 'services', label: 'F · Tutoring' },
  { id: 'join', label: 'G · Enrol' },
];

const ADMISSIONS_FAQS = [
  {
    q: 'How do I choose between Group and One-on-One classes?',
    a: 'Group classes suit learners who enjoy discussion and peer energy. One-on-One sessions are tailored to a single student’s pace, schedule, and specific subject goals.',
  },
  {
    q: 'How does the Student Study Neighborhood work?',
    a: 'Every learner receives a dedicated parcel on campus. As students submit assignments and complete lessons on their dashboard, their parcel grows from a planted garden into a timber foundation, a modern study studio, and a full scholar residence. Private residences remain visible only to their owner.',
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

function Eyebrow({ label, dark = false }: { label: string; dark?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.1em] mb-3 ${
        dark ? 'bg-[#F5C518]/18 text-[#F5C518]' : 'bg-[#F5C518]/25 text-[#0A1628]'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#F5C518]" />
      {label}
    </div>
  );
}

type HoverTipState = { label: string; pos: { x: number; y: number } } | null;

function WaypointPinsLayer({
  registerSetter,
  visible,
  welcomeCollapsed,
  onFocusComplex,
}: {
  registerSetter: (fn: (wps: ProjectedWaypoint[]) => void) => void;
  visible: boolean;
  welcomeCollapsed: boolean;
  onFocusComplex: (id: string) => void;
}) {
  const [waypoints, setWaypoints] = useState<ProjectedWaypoint[]>([]);

  useEffect(() => {
    registerSetter(setWaypoints);
  }, [registerSetter]);

  if (!visible) return null;

  return (
    <div aria-label="Interactive campus landmark pins" className="fixed inset-0 z-20 pointer-events-none hidden md:block">
      {waypoints
        .filter((wp) => {
          if (!wp.visible) return false;
          const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
          const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
          if (wp.x < 430 && wp.y > vh - (welcomeCollapsed ? 180 : 490)) return false;
          if (wp.x > vw - 110) return false;
          return true;
        })
        .map((wp) => (
          <button
            key={wp.id}
            type="button"
            onClick={() => onFocusComplex(wp.id)}
            style={{ left: wp.x, top: wp.y, transform: 'translate(-50%, -100%)' }}
            className="pointer-events-auto absolute group flex flex-col items-center cursor-pointer focus:outline-none"
            title={`Fly to ${wp.label}`}
          >
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8F6F1] text-[#0A1628] font-heading text-[10px] font-black uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628] group-hover:bg-[#F5C518] group-hover:-translate-y-0.5 transition-all whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-sm border border-[#0A1628] shrink-0" style={{ backgroundColor: wp.accentColor }} />
              {wp.label}
            </span>
            <span className="w-[2px] h-2.5 bg-[#0A1628] group-hover:bg-[#F5C518]" />
          </button>
        ))}
    </div>
  );
}

function HoverTooltipLayer({
  registerSetter,
  visible,
}: {
  registerSetter: (fn: (tip: HoverTipState) => void) => void;
  visible: boolean;
}) {
  const [hoverTip, setHoverTip] = useState<HoverTipState>(null);

  useEffect(() => {
    registerSetter(setHoverTip);
  }, [registerSetter]);

  if (!visible || !hoverTip) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed z-40 pointer-events-none px-3.5 py-1.5 rounded-full bg-[#0A1628]/95 text-white text-xs font-bold border border-[#F5C518] shadow-lg"
      style={{
        left: Math.min(hoverTip.pos.x + 12, typeof window !== 'undefined' ? window.innerWidth - 250 : hoverTip.pos.x),
        top: Math.max(hoverTip.pos.y - 36, 82),
      }}
    >
      {hoverTip.label}
    </div>
  );
}

export default function SchoolSheets() {
  const router = useRouter();
  const sceneRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<GradeBuilding | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<CampusFacility | null>(null);
  const [selectedPlot, setSelectedPlot] = useState<StudentLandPlot | null>(null);
  const [focusedComplexId, setFocusedComplexId] = useState<string | null>(null);
  const waypointSetterRef = useRef<((wps: ProjectedWaypoint[]) => void) | null>(null);
  const hoverSetterRef = useRef<((tip: HoverTipState) => void) | null>(null);
  const [dashboardHref, setDashboardHref] = useState<string | null>(null);
  const [tourTarget, setTourTarget] = useState<{
    complex: CampusComplex;
    initialGradeNumber?: number;
  } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isSceneActive, setIsSceneActive] = useState(true);
  const [forceDusk, setForceDusk] = useState<boolean | null>(null);
  const [autoTour, setAutoTour] = useState(true);
  const [pureView, setPureView] = useState(false);
  const [welcomeCollapsed, setWelcomeCollapsed] = useState(false);
  const [gradeTab, setGradeTab] = useState<'grid' | 'plots' | 'directory'>('grid');
  const [activeChapter, setActiveChapter] = useState(0);
  const [hideDotsNearFooter, setHideDotsNearFooter] = useState(false);
  const lastChapterRef = useRef(0);
  const lastHideDotsRef = useRef(false);

  // Smart auto-minimize: let parents read the Welcome dock for ~7s after reveal, then tuck into a compact pill so the autonomous campus tour shines unobstructed
  useEffect(() => {
    if (!curtainOpen || reducedMotion) return;
    const t = window.setTimeout(() => {
      setWelcomeCollapsed(true);
    }, 7000);
    return () => window.clearTimeout(t);
  }, [curtainOpen, reducedMotion]);

  const [mount3D, setMount3D] = useState(false);

  useEffect(() => {
    const check = check3DCapability();
    setHasWebGL(check.hasWebGL);
    setReducedMotion(check.reducedMotion);
    // Defer heavy 3D mount by one paint frame so initial HTML, fonts, and opening gates stay instant
    const t = window.setTimeout(() => setMount3D(true), 60);
    return () => window.clearTimeout(t);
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
        // Offline / anonymous session: fail silently
      }
    })();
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
        if (entry) setIsSceneActive(entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const footer = document.querySelector('footer');
      if (!footer) return;
      const top = footer.getBoundingClientRect().top;
      const nextHide = top < window.innerHeight * 0.72;
      if (nextHide !== lastHideDotsRef.current) {
        lastHideDotsRef.current = nextHide;
        setHideDotsNearFooter(nextHide);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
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
    setSelectedFacility(null);
    setSelectedPlot(null);
    setSelectedGrade(grade);
    window.history.replaceState(null, '', `#grade-${grade.gradeNumber}`);
  }, []);

  const handleCloseGrade = useCallback(() => {
    setSelectedGrade(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  const handleSelectFacility = useCallback((facility: CampusFacility) => {
    setSelectedGrade(null);
    setSelectedPlot(null);
    setSelectedFacility(facility);
  }, []);

  const handleSelectPlot = useCallback((plot: StudentLandPlot) => {
    setSelectedGrade(null);
    setSelectedFacility(null);
    setSelectedPlot(plot);
  }, []);

  const handleHoverTarget = useCallback(
    (
      target:
        | { kind: 'complex'; complex: CampusComplex; pos: { x: number; y: number } }
        | { kind: 'grade'; grade: GradeBuilding; pos: { x: number; y: number } }
        | { kind: 'facility'; facility: CampusFacility; pos: { x: number; y: number } }
        | { kind: 'plot'; plot: StudentLandPlot; pos: { x: number; y: number } }
        | null,
    ) => {
      if (!target) {
        hoverSetterRef.current?.(null);
      } else if (target.kind === 'complex') {
        hoverSetterRef.current?.({
          label: `${target.complex.name} — Click for 360° Interior Tour`,
          pos: target.pos,
        });
      } else if (target.kind === 'grade') {
        hoverSetterRef.current?.({
          label: `Grade ${target.grade.gradeNumber} · ${target.grade.gemstoneName} — Inspect`,
          pos: target.pos,
        });
      } else if (target.kind === 'facility') {
        hoverSetterRef.current?.({
          label: `${target.facility.name} (${target.facility.status === 'planned' ? 'Coming Soon' : 'Open'})`,
          pos: target.pos,
        });
      } else {
        hoverSetterRef.current?.({
          label: `${target.plot.label} · ${target.plot.stageName} (${target.plot.isPrivate ? 'Private' : 'Open'})`,
          pos: target.pos,
        });
      }
    },
    [],
  );

  const registerWaypointSetter = useCallback((fn: (wps: ProjectedWaypoint[]) => void) => {
    waypointSetterRef.current = fn;
  }, []);

  const registerHoverSetter = useCallback((fn: (tip: HoverTipState) => void) => {
    hoverSetterRef.current = fn;
  }, []);

  const handleProjectWaypoints = useCallback((wps: ProjectedWaypoint[]) => {
    waypointSetterRef.current?.(wps);
  }, []);

  const handleRevealStart = useCallback(() => setCurtainOpen(true), []);
  const handleUserInteract = useCallback(() => setWelcomeCollapsed(true), []);
  const handleSelectComplexFrom3D = useCallback((complex: CampusComplex) => {
    setSelectedGrade(null);
    setSelectedFacility(null);
    setSelectedPlot(null);
    setTourTarget({ complex });
  }, []);
  const handle3DReady = useCallback(() => setSceneReady(true), []);
  const handleWebGLError = useCallback(() => {
    setHasWebGL(false);
    setSceneReady(true);
  }, []);

  const handleScrollProgress = useCallback((progress: number) => {
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(progress * CHAPTERS.length));
    if (idx !== lastChapterRef.current) {
      lastChapterRef.current = idx;
      setActiveChapter(idx);
    }
  }, []);

  const isInspecting = Boolean(tourTarget || selectedGrade || selectedFacility || selectedPlot);
  const uiVisible = curtainOpen && !isInspecting;
  const focusedComplex = focusedComplexId
    ? CAMPUS_COMPLEXES.find((c) => c.id === focusedComplexId) ?? null
    : null;

  const focusAudienceComplex = useCallback((id: string | null) => {
    if (!id) {
      setFocusedComplexId(null);
      return;
    }
    const isComplex = CAMPUS_COMPLEXES.some((c) => c.id === id);
    if (isComplex) {
      setSelectedFacility(null);
      setFocusedComplexId(id);
      if (typeof window !== 'undefined' && window.scrollY > 260) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    const fac = CAMPUS_FACILITIES.find((f) => f.id === id);
    if (fac) {
      setFocusedComplexId(null);
      setSelectedGrade(null);
      setSelectedPlot(null);
      setSelectedFacility(fac);
    }
  }, []);

  const openComplexTour = useCallback((complexId: string, initialGradeNumber?: number) => {
    const complex = CAMPUS_COMPLEXES.find((c) => c.id === complexId);
    if (!complex) return;
    setSelectedGrade(null);
    setSelectedFacility(null);
    setSelectedPlot(null);
    setTourTarget({ complex, initialGradeNumber });
  }, []);

  const openGradeTour = useCallback((gradeNumber: number) => {
    const complex = CAMPUS_COMPLEXES.find((c) => c.gradeNumbers.includes(gradeNumber));
    if (complex) {
      setSelectedGrade(null);
      setSelectedFacility(null);
      setSelectedPlot(null);
      setTourTarget({ complex, initialGradeNumber: gradeNumber });
    } else {
      router.push(`/campus/grade-${gradeNumber}`);
    }
  }, [router]);

  const audienceItems = [
    { id: 'elementary-complex', label: 'Elementary (G1–6)' },
    { id: 'junior-complex', label: 'Junior (G7–9)' },
    { id: 'senior-complex', label: 'Senior (G10–12)' },
    { id: 'igcse-prep', label: 'IGCSE / Cambridge' },
    { id: 'waec-prep', label: 'WAEC / JAMB' },
    { id: 'adult-education', label: 'Adult Study' },
    { id: 'staff-quarters', label: 'Staff Quarters' },
  ];

  return (
    <div ref={sceneRef} className="relative overflow-x-clip">
      <SchoolGatesIntro
        isLite={!hasWebGL}
        reducedMotion={reducedMotion}
        sceneReady={sceneReady}
        onRevealStart={handleRevealStart}
      />

      {/* Interactive 3D Campus Stage */}
      {hasWebGL && mount3D ? (
        <SchoolBackdrop3D
          cameraAngle="story"
          focusedComplexId={focusedComplexId}
          selectedGradeId={selectedGrade?.id ?? null}
          selectedFacilityId={selectedFacility?.id ?? null}
          selectedPlotId={selectedPlot?.id ?? null}
          forceDusk={forceDusk}
          autoTour={autoTour}
          isActive={isSceneActive && !tourTarget}
          reducedMotion={reducedMotion}
          onProjectWaypoints={handleProjectWaypoints}
          onUserInteract={handleUserInteract}
          onSelectComplex={handleSelectComplexFrom3D}
          onSelectGrade={handleSelectGrade}
          onSelectFacility={handleSelectFacility}
          onSelectPlot={handleSelectPlot}
          onHoverTarget={handleHoverTarget}
          onScrollProgress={handleScrollProgress}
          onReady={handle3DReady}
          onWebGLError={handleWebGLError}
        />
      ) : hasWebGL ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 bg-gradient-to-b from-[#4085db] via-[#cbe4fb] to-[#8bc285]"
        />
      ) : (
        <div className="fixed inset-0 z-0 flex items-center justify-center bg-gradient-to-br from-[#0A1628] via-[#1B3461] to-[#060E1C] text-white p-6 text-center">
          <div className="max-w-md rounded-2xl bg-white/10 border border-white/20 p-6 backdrop-blur-md">
            <p className="font-heading font-bold text-lg text-[#F5C518]">Campus Preview Unavailable</p>
            <p className="mt-2 text-sm text-white/80">
              Enable graphics acceleration in your browser to tour the interactive campus, or explore
              Grades 1–12 and student facilities in the sections below.
            </p>
          </div>
        </div>
      )}

      {/* Floating DOM WaypointPinsLayer disabled in favor of physical 3D rooftop signage mounted directly on each building */}
      <WaypointPinsLayer
        registerSetter={registerWaypointSetter}
        visible={false}
        welcomeCollapsed={welcomeCollapsed}
        onFocusComplex={focusAudienceComplex}
      />

      {/* Hover Tooltip (Isolated layer) */}
      <HoverTooltipLayer registerSetter={registerHoverSetter} visible={hasWebGL} />

      {/* Subtle Campus Atmosphere, Auto-Tour & Pure View Controls (Top-Right) */}
      <div className={`fixed top-[80px] right-4 z-40 flex items-center gap-1.5 transition-opacity duration-300 ${curtainOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="flex flex-wrap items-center justify-end gap-1 p-1 rounded-full bg-[#F8F6F1]/96 border border-[#0A1628]/15 shadow-lg">
          {!isInspecting && hasWebGL && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFocusedComplexId(null);
                  setAutoTour((t) => !t);
                }}
                aria-label={autoTour ? 'Pause automatic campus tour' : 'Play automatic campus tour'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                  autoTour
                    ? 'bg-[#0A1628] text-[#F5C518]'
                    : 'text-[#0A1628] hover:bg-white'
                }`}
              >
                {autoTour ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden sm:inline">{autoTour ? 'Touring' : 'Auto Tour'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPureView((v) => !v)}
                aria-label={pureView ? 'Show info cards' : 'Hide info cards for pure campus view'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                  pureView
                    ? 'bg-[#F5C518] text-[#0A1628]'
                    : 'text-[#0A1628] hover:bg-white'
                }`}
              >
                {pureView ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{pureView ? 'Show Cards' : 'Hide Cards'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setForceDusk((d) => (d === true ? false : true))}
            aria-label="Toggle Morning or Golden Dusk lighting"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold text-[#0A1628] hover:bg-white transition-colors cursor-pointer"
          >
            {forceDusk === true ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{forceDusk === true ? 'Morning Light' : 'Golden Dusk'}</span>
          </button>
          {(isInspecting || focusedComplexId) && (
            <button
              type="button"
              onClick={() => {
                handleCloseGrade();
                setSelectedFacility(null);
                setSelectedPlot(null);
                setFocusedComplexId(null);
              }}
              title="Return to full campus overview"
              aria-label="Return to campus overview"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#0A1628] text-[#F5C518] text-[11px] font-extrabold hover:bg-[#1B3461] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Campus Overview</span>
            </button>
          )}
        </div>
      </div>

      {/* Sticky 3-Second "Who Is This For?" Bottom Audience Switcher & Focused Complex Preview */}
      <div
        role="region"
        aria-label="Campus audience switcher"
        className={`fixed bottom-3 left-3 right-[188px] lg:left-1/2 lg:right-auto lg:-translate-x-1/2 z-40 lg:w-auto lg:max-w-[760px] flex flex-col items-start lg:items-center gap-2 transition-all duration-300 ${
          uiVisible && !pureView && !hideDotsNearFooter
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {focusedComplex && (
          <div className="w-full max-w-[740px] rounded-2xl bg-[#F8F6F1]/97 border-2 border-[#0A1628] px-4 py-2.5 shadow-[4px_4px_0_0_#0A1628] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white"
                  style={{ backgroundColor: focusedComplex.accentColor }}
                >
                  {focusedComplex.wingBadge}
                </span>
                <span className="text-[11px] font-extrabold text-[#B45309]">From $20/session</span>
              </div>
              <strong className="block text-sm font-extrabold text-[#0A1628] truncate mt-0.5">
                {focusedComplex.name}
              </strong>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openComplexTour(focusedComplex.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5C518] text-[#0A1628] text-xs font-black uppercase tracking-wider border-2 border-[#0A1628] hover:bg-[#FFD84D] cursor-pointer"
              >
                Enter 360° Classroom
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <Link
                href="/signup?role=parent"
                className="hidden sm:inline-flex items-center px-3 py-2 rounded-xl bg-[#0A1628] text-white text-xs font-bold hover:bg-[#1B3461]"
              >
                Parent Sign Up
              </Link>
              <button
                type="button"
                onClick={() => setFocusedComplexId(null)}
                aria-label="Reset camera to campus overview"
                className="w-8 h-8 rounded-full bg-white border border-[#0A1628]/20 flex items-center justify-center text-[#0A1628] hover:bg-[#F5C518] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/95 border border-[#0A1628]/15 shadow-xl max-w-full overflow-x-auto no-scrollbar">
          <span className="hidden lg:inline-block pl-2 pr-1 text-[10px] font-black uppercase tracking-wider text-[#475569] shrink-0">
            Tour Building:
          </span>
          {audienceItems.map((item) => {
            const active = focusedComplexId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => focusAudienceComplex(active ? null : item.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0A1628] text-[#F5C518]'
                    : 'bg-[#F8F6F1] text-[#0A1628] hover:bg-[#F5C518]/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle Right-Edge 7-Chapter Vertical Progress Dots (Desktop) */}
      <nav
        aria-label="Campus story sections"
        className={`fixed right-4 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col gap-2.5 px-2 py-2.5 rounded-full bg-[#F8F6F1]/95 border border-[#0A1628]/12 transition-opacity duration-200 ${
          hideDotsNearFooter || !uiVisible || pureView ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
      >
        {CHAPTERS.map((chap, idx) => (
          <a
            key={chap.id}
            href={`#${chap.id}`}
            title={chap.label}
            aria-label={chap.label}
            className={`block w-2.5 h-2.5 rounded-full transition-all ${
              activeChapter === idx
                ? 'bg-[#0A1628] scale-125 ring-2 ring-[#F5C518]'
                : 'bg-[#0A1628]/25 hover:bg-[#0A1628]/60'
            }`}
          />
        ))}
      </nav>

      {/* 7-CHAPTER CAMPUS EXPERIENCE */}
      <div className={`relative z-10 pointer-events-none transition-opacity duration-500 ${uiVisible && !pureView ? 'opacity-100' : 'opacity-0'}`}>
        {/* SECTION A — ARRIVAL AT EDVOURA (Smart Auto-Minimize Dock: full on entry, tucks into sleek pill when touring) */}
        <section
          id="arrival"
          className="min-h-screen flex items-end pt-24 pb-20 sm:pb-24 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          {welcomeCollapsed && !focusedComplexId ? (
            <div
              className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} flex flex-wrap items-center gap-2 transition-all duration-300`}
            >
              <button
                type="button"
                onClick={() => setWelcomeCollapsed(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/95 border border-[#0A1628]/15 text-[#0A1628] text-xs font-extrabold shadow-lg hover:bg-white cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-[#F5C518] ring-2 ring-[#0A1628]/20" />
                Welcome · Explore Campus
              </button>
              <Link
                href={dashboardHref ?? '/signup?role=parent'}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0A1628] text-[#F5C518] text-xs font-extrabold shadow-lg hover:bg-[#1B3461]"
              >
                {dashboardHref ? 'Resume Dashboard' : 'Sign Up Free'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div
              className={`${uiVisible && !pureView && !focusedComplexId ? 'pointer-events-auto' : 'pointer-events-none'} ${focusedComplexId ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300 w-full max-w-[350px] rounded-[22px] bg-white/96 border border-[#0A1628]/12 p-4 sm:p-5 shadow-[0_18px_44px_rgba(10,22,40,0.14)]`}
            >
              <div className="flex items-start justify-between gap-2">
                <Eyebrow label="Online Learning · All Ages" />
                <button
                  type="button"
                  onClick={() => setWelcomeCollapsed(true)}
                  aria-label="Minimize welcome card to see more campus"
                  title="Minimize card"
                  className="w-7 h-7 rounded-full bg-[#F8F6F1] border border-[#0A1628]/12 flex items-center justify-center text-[#0A1628] hover:bg-[#F5C518] cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <h1
                style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                className="text-[1.35rem] sm:text-[1.75rem] font-bold tracking-tight text-[#0A1628] leading-[1.1]"
              >
                Welcome to Edvoura Learning Hub.
              </h1>
              <p className="mt-1 text-xs sm:text-[13px] font-semibold text-[#334155] leading-relaxed">
                Where learners&apos; dreams come true — live 1-on-1 &amp; group classes from Grades 1–12 to exam mastery &amp; adult study.
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <a
                  href="#discover"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-[11px] uppercase tracking-wider border-2 border-[#0A1628] shadow-[2px_2px_0_0_#0A1628] hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all"
                >
                  Explore Campus
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <Link
                  href={dashboardHref ?? '/signup?role=parent'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1628] text-white font-bold text-[11px] hover:bg-[#1B3461] transition-colors"
                >
                  {dashboardHref ? 'Resume My Dashboard' : 'Sign Up Free'}
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* SECTION B — DISCOVER THE MASTER-PLANNED SCHOOL COMPLEXES */}
        <section
          id="discover"
          className="min-h-[90vh] flex items-end lg:items-center lg:justify-end py-14 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[420px] rounded-[26px] bg-white/96 border border-[#0A1628]/12 p-5 sm:p-6 shadow-[0_20px_50px_rgba(10,22,40,0.14)]`}>
            <Eyebrow label="School Buildings & Programs" />
            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-3xl font-bold text-[#0A1628] leading-[1.12]"
            >
              Distinct School Buildings &amp; 360° Classrooms.
            </h2>
            <p className="mt-2 text-sm text-[#334155] font-medium">
              Click any building below — or tap its landmark directly in the 3D community — to step inside our 360° interactive classroom tour.
            </p>
            <div className="mt-4 space-y-2">
              {CAMPUS_COMPLEXES.filter((c) =>
                ['elementary-complex', 'junior-complex', 'senior-complex', 'igcse-prep', 'waec-prep', 'adult-education'].includes(c.id),
              ).map((complex) => (
                <button
                  key={complex.id}
                  type="button"
                  onClick={() => openComplexTour(complex.id)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F8F6F1] border border-[#0A1628]/10 hover:border-[#0A1628] hover:bg-white text-left transition-all cursor-pointer"
                >
                  <div>
                    <strong className="block text-sm font-extrabold text-[#0A1628]">
                      {complex.name}
                    </strong>
                    <span className="text-xs text-[#475569]">{complex.wingBadge}</span>
                  </div>
                  <span
                    className="shrink-0 px-3 py-1.5 rounded-xl text-white text-xs font-extrabold"
                    style={{ backgroundColor: complex.accentColor }}
                  >
                    360° Tour
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION C — EXPLORE GRADES 1–12 & STUDENT STUDY NEIGHBORHOOD */}
        <section
          id="grades"
          className="min-h-[94vh] flex items-end lg:items-center py-14 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[490px] rounded-[26px] bg-white/96 border border-[#0A1628]/12 p-5 sm:p-6 shadow-[0_20px_50px_rgba(10,22,40,0.14)]`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <Eyebrow label="Grades 1–12 & Study Neighborhood" />
              <div className="inline-flex rounded-full bg-[#F8F6F1] border border-[#0A1628]/15 p-0.5 mb-2">
                <button
                  type="button"
                  onClick={() => setGradeTab('grid')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer ${
                    gradeTab === 'grid' ? 'bg-[#0A1628] text-[#F5C518]' : 'text-[#0A1628]'
                  }`}
                >
                  Grades 1–12
                </button>
                <button
                  type="button"
                  onClick={() => setGradeTab('plots')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer ${
                    gradeTab === 'plots' ? 'bg-[#0A1628] text-[#F5C518]' : 'text-[#0A1628]'
                  }`}
                >
                  Student Homes
                </button>
                <button
                  type="button"
                  onClick={() => setGradeTab('directory')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer ${
                    gradeTab === 'directory' ? 'bg-[#0A1628] text-[#F5C518]' : 'text-[#0A1628]'
                  }`}
                >
                  Search
                </button>
              </div>
            </div>

            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-3xl font-bold text-[#0A1628] leading-[1.12]"
            >
              {gradeTab === 'plots'
                ? 'Earn-as-You-Learn Student Study Neighborhood.'
                : 'Every Class Inside Elementary, Junior & Senior Schools.'}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#334155] font-medium">
              {gradeTab === 'plots'
                ? 'Completing coursework and assignments grows your personal campus parcel from a planted garden into a full scholar residence. Private residences remain visible only to their owner.'
                : 'Click any class below to enter its 360° classroom interior inside Elementary (1–6), Junior (7–9), or Senior High (10–12).'}
            </p>

            {gradeTab === 'grid' && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SCHOOL_GRADES.map((grade) => {
                  const isSel = selectedGrade?.id === grade.id;
                  return (
                    <button
                      key={grade.id}
                      type="button"
                      onClick={() => openGradeTour(grade.gradeNumber)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSel
                          ? 'bg-[#0A1628] text-white border-[#0A1628] shadow-[2px_2px_0_0_#F5C518]'
                          : 'bg-white/90 text-[#0A1628] border-[#0A1628]/14 hover:border-[#0A1628]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold">Grade {grade.gradeNumber}</span>
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: grade.accentColor }} />
                      </div>
                      <span className={`block text-[11px] mt-0.5 ${isSel ? 'text-white/80' : 'text-[#475569]'}`}>
                        {grade.gemstoneName} · {grade.gradeNumber <= 6 ? 'Elementary' : grade.gradeNumber <= 9 ? 'Junior' : 'Senior'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {gradeTab === 'plots' && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {STUDENT_LAND_PLOTS.map((plot) => {
                  const meta = PLOT_STAGE_META[plot.stage];
                  const isSel = selectedPlot?.id === plot.id;
                  return (
                    <Link
                      key={plot.id}
                      href={`/campus/${plot.id}`}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSel
                          ? 'bg-[#0A1628] text-white border-[#0A1628]'
                          : 'bg-white/90 text-[#0A1628] border-[#0A1628]/14 hover:border-[#0A1628]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold">
                          <Home className="w-3 h-3" />
                          {plot.label}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white"
                          style={{ backgroundColor: meta.badgeColor }}
                        >
                          {plot.isPrivate ? 'Private' : 'Open'}
                        </span>
                      </div>
                      <span className={`block text-[10px] mt-0.5 truncate ${isSel ? 'text-white/80' : 'text-[#475569]'}`}>
                        {plot.stageName}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}

            {gradeTab === 'directory' && (
              <div className="mt-4 max-h-[380px] overflow-y-auto pr-1">
                <CampusDirectory
                  selectedGradeId={selectedGrade?.id ?? null}
                  onSelectGrade={(grade) => router.push(`/campus/${grade.id}`)}
                />
              </div>
            )}
          </div>
        </section>

        {/* SECTION D — ACADEMIC COMPLEXES & SHARED FACILITIES */}
        <section
          id="facilities"
          className="min-h-[92vh] flex items-end lg:items-center lg:justify-end py-14 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[460px] rounded-[26px] bg-white/96 border border-[#0A1628]/12 p-5 sm:p-6 shadow-[0_20px_50px_rgba(10,22,40,0.14)]`}>
            <Eyebrow label="Academic Halls & Student Life" />
            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-3xl font-bold text-[#0A1628] leading-[1.12]"
            >
              Library Rotunda, Science Lab &amp; Campus Centers.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#334155] font-medium">
              Open the 360° interior tour of any academic hall below or navigate directly to its specialist portal.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CAMPUS_COMPLEXES.filter((c) => ['admin-hall', 'library-centre', 'science-lab', 'staff-quarters'].includes(c.id)).map((complex) => (
                <button
                  key={complex.id}
                  type="button"
                  onClick={() => openComplexTour(complex.id)}
                  className="p-2.5 rounded-xl bg-white/95 border border-[#0A1628]/15 hover:border-[#0A1628] text-left transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0A1628] truncate">{complex.shortLabel}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-[#0A1628] text-[#F5C518]">
                      360°
                    </span>
                  </div>
                  <span className="block text-[11px] text-[#475569] mt-0.5 truncate">{complex.wingBadge}</span>
                </button>
              ))}
              {CAMPUS_FACILITIES.filter((f) => ['sports-pitch', 'basketball-court', 'gaming-arena', 'vr-lab'].includes(f.id)).map((fac) => (
                <Link
                  key={fac.id}
                  href={`/campus/${fac.id}`}
                  className="p-2.5 rounded-xl bg-white/95 border border-[#0A1628]/12 hover:border-[#0A1628] text-left transition-all cursor-pointer block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0A1628] truncate">{fac.name}</span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                        fac.status === 'operational'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {fac.status === 'operational' ? 'Open' : 'Soon'}
                    </span>
                  </div>
                  <span className="block text-[11px] text-[#475569] mt-0.5 truncate">{fac.description}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION E — STAFF QUARTERS & FACULTY */}
        <section
          id="community"
          className="min-h-[90vh] flex items-end lg:items-center py-14 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[420px] rounded-[26px] bg-white/96 border border-[#0A1628]/12 p-5 sm:p-6 shadow-[0_20px_50px_rgba(10,22,40,0.14)]`}>
            <Eyebrow label="Staff Quarters & Teaching Faculty" />
            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-3xl font-bold text-[#0A1628] leading-[1.12]"
            >
              Meet Our Teaching Faculty &amp; Tutors.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#334155] font-medium">
              Every classroom inside Elementary, Junior, Senior High, Exam Prep, and Adult Education is led by dedicated academic instruction.
            </p>
            <div className="mt-4 space-y-2.5">
              {CAMPUS_FACULTY.map((tutor) => (
                <div
                  key={tutor.id}
                  className="p-3.5 rounded-2xl bg-white/95 border border-[#0A1628]/12 flex items-start gap-3"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0A1628] text-[#F5C518] flex items-center justify-center shrink-0 mt-0.5">
                    <GraduationCap className="w-4 h-4" />
                  </span>
                  <div>
                    <strong className="block text-sm font-extrabold text-[#0A1628]">{tutor.name}</strong>
                    <span className="block text-[11px] font-bold text-[#7E22CE]">{tutor.title} · {tutor.department}</span>
                    <p className="text-xs text-[#334155] mt-1">{tutor.subjects.join(' · ')}</p>
                  </div>
                </div>
              ))}
              <div className="p-3 rounded-2xl bg-[#F8F6F1] border border-[#0A1628]/12 flex items-center justify-between gap-3">
                <div>
                  <strong className="block text-xs font-extrabold text-[#0A1628]">Tour Staff Quarters (360°)</strong>
                  <span className="block text-[11px] text-[#475569]">View teaching roster &amp; faculty spaces</span>
                </div>
                <button
                  type="button"
                  onClick={() => openComplexTour('staff-quarters')}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-[#0A1628] text-[#F5C518] text-xs font-extrabold cursor-pointer hover:bg-[#1B3461]"
                >
                  Enter 360°
                </button>
              </div>
              <Link
                href="/contact"
                className="block p-3 rounded-2xl border border-dashed border-[#0A1628]/25 text-xs font-bold text-[#0A1628] hover:bg-[#F8F6F1] transition-colors"
              >
                Passionate educator? Join our growing faculty →
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION F — DISCOVER EDVOURA'S SERVICES */}
        <section
          id="services"
          className="min-h-[90vh] flex items-end lg:items-center lg:justify-end py-14 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[420px] rounded-[26px] bg-white/96 border border-[#0A1628]/12 p-5 sm:p-6 shadow-[0_20px_50px_rgba(10,22,40,0.14)]`}>
            <Eyebrow label="Academic & Adult Programs" />
            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-3xl font-bold text-[#0A1628] leading-[1.12]"
            >
              1-on-1 Mastery, Small Cohorts &amp; Adult Learning.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#334155] font-medium">
              Sessions start at <strong className="text-[#0A1628]">$20/session</strong> — tailored
              live online tutorials for K–12 students, exam candidates, and adult learners.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <Link href="/services" className="p-3 rounded-xl bg-white border border-[#0A1628]/12 hover:border-[#0A1628]">
                <div className="flex items-center gap-1.5 font-extrabold text-[#0A1628]">
                  <User className="w-3.5 h-3.5 text-[#B45309]" />
                  1-on-1 Tutoring
                </div>
                <span className="block text-[#475569] mt-1">Paced to your child · From $20/hr</span>
              </Link>
              <Link href="/roadmap" className="p-3 rounded-xl bg-white border border-[#0A1628]/12 hover:border-[#0A1628]">
                <div className="flex items-center gap-1.5 font-extrabold text-[#0A1628]">
                  <Users className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Curriculum Matrix™
                </div>
                <span className="block text-[#475569] mt-1">1,860+ K-12 learning pathways</span>
              </Link>
              <Link href="/math-studio" className="p-3 rounded-xl bg-white border border-[#0A1628]/12 hover:border-[#0A1628]">
                <div className="flex items-center gap-1.5 font-extrabold text-[#0A1628]">
                  <Sparkles className="w-3.5 h-3.5 text-[#7E22CE]" />
                  MathMotion Studio™
                </div>
                <span className="block text-[#475569] mt-1">Interactive visual math proofs</span>
              </Link>
              <Link href="/anatomy-lab" className="p-3 rounded-xl bg-white border border-[#0A1628]/12 hover:border-[#0A1628]">
                <div className="flex items-center gap-1.5 font-extrabold text-[#0A1628]">
                  <BookOpen className="w-3.5 h-3.5 text-[#0E7490]" />
                  STEM MechLab™ &amp; LexiCore™
                </div>
                <span className="block text-[#475569] mt-1">3D science &amp; 7,298 illustrated words</span>
              </Link>
            </div>
            <div className="mt-4">
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0A1628] underline decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
              >
                Explore all tutoring services
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION G — JOIN THE SCHOOL AT THE GOLDEN-HOUR GATES */}
        <section
          id="join"
          className="min-h-[94vh] flex items-end lg:items-center py-14 pb-20 px-3.5 sm:px-8 max-w-[1340px] mx-auto"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[480px] rounded-[28px] bg-[#0A1628]/97 border-2 border-[#F5C518] text-white p-6 sm:p-7 shadow-[8px_8px_0_0_#F5C518]`}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5C518] text-[#0A1628] font-heading font-black text-[10px] uppercase tracking-wider mb-3">
              Arrived at the Edvoura Gates · Golden Hour
            </div>
            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-2xl sm:text-4xl font-bold text-white leading-[1.1]"
            >
              Walk Through the Gates. Step Inside Your Account.
            </h2>
            <p className="mt-2.5 text-sm text-white/85 leading-relaxed">
              Your tour arrives right at the Edvoura Entrance Gate. Sign up to create your Student
              or Parent portal, launch the Games &amp; Sports Arena, or sign into your classroom.
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#060E1C] hover:bg-[#FFD84D] transition-colors"
              >
                Start Sign Up
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/signup?role=parent"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white text-[#0A1628] font-extrabold text-xs hover:bg-[#F5C518] transition-colors"
              >
                Parent Enrol
              </Link>
              <Link
                href="/dash/student/games"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#F5C518]/50 text-[#F5C518] font-bold text-xs hover:bg-[#F5C518] hover:text-[#0A1628] transition-colors"
              >
                Student Games
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/30 text-white font-bold text-xs hover:border-white transition-colors"
              >
                Pricing ($20/session)
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/30 text-white font-bold text-xs hover:border-white transition-colors"
              >
                Sign In
              </Link>
            </div>

            <div className="mt-6 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/65">
                <HelpCircle className="w-3.5 h-3.5 text-[#F5C518]" />
                Admissions FAQ
              </div>
              {ADMISSIONS_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="rounded-xl bg-white/6 border border-white/12 overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-white cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3 text-xs text-white/75 border-t border-white/10 pt-2">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-white/12">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/60 mb-2">
                <Globe className="w-3.5 h-3.5 text-[#F5C518]" />
                Global Learning Corridors
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CORRIDOR_LINKS.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    className="px-2.5 py-1 rounded-lg bg-white/8 border border-white/14 text-[11px] font-semibold text-white/85 hover:bg-[#F5C518] hover:text-[#0A1628] transition-colors"
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 360° Sunlit Interactive Classroom & Building Interior Tour */}
      {tourTarget && (
        <Classroom360Tour
          complex={tourTarget.complex}
          initialGradeNumber={tourTarget.initialGradeNumber}
          onClose={() => setTourTarget(null)}
        />
      )}

      {/* Selected Grade Building Inspection Drawer */}
      <GradeDetailPanel grade={selectedGrade} onClose={handleCloseGrade} />

      {/* Selected Campus Facility Inspection Card (Zero screen blur so 3D building stays crisp!) */}
      {selectedFacility && (
        <div
          className="fixed inset-0 z-50 pointer-events-none flex items-end md:items-center md:justify-end p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="pointer-events-auto w-full max-w-[390px] rounded-3xl bg-[#F8F6F1] border-2 border-[#0A1628] p-6 shadow-[8px_8px_0_0_#0A1628]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: selectedFacility.accentColor }}
                >
                  <Building2 className="w-3 h-3" />
                  {selectedFacility.category}
                </span>
                <h3
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-2xl font-bold text-[#0A1628] mt-2"
                >
                  {selectedFacility.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                aria-label="Close facility details"
                className="w-8 h-8 rounded-full bg-white border border-[#0A1628]/20 flex items-center justify-center text-[#0A1628] hover:bg-[#F5C518] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-4">{selectedFacility.description}</p>
            <div className="flex flex-col gap-2.5">
              {selectedFacility.route && selectedFacility.status === 'operational' && (
                <Link
                  href={selectedFacility.route}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628]"
                >
                  {selectedFacility.route === '/dash/student/games'
                    ? 'Open Student Games Arena'
                    : `Launch ${selectedFacility.shortLabel}`}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link
                href={`/campus/${selectedFacility.id}`}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] hover:bg-[#F5C518] transition-colors"
              >
                Open {selectedFacility.shortLabel} Page
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/signup?role=parent"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1628] text-white font-extrabold text-xs hover:bg-[#1B3461] transition-colors"
              >
                Parent Sign Up (Creates Student Dashboard)
              </Link>
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0A1628] font-extrabold text-xs border border-[#0A1628]/25 hover:border-[#0A1628] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Return to Campus Tour
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Student Study Home Drawer (Zero screen blur so 3D parcel stays crisp!) */}
      {selectedPlot && (
        <div
          className="fixed inset-0 z-50 pointer-events-none flex items-end md:items-center md:justify-end p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="pointer-events-auto w-full max-w-[390px] rounded-3xl bg-[#F8F6F1] border-2 border-[#0A1628] p-6 shadow-[8px_8px_0_0_#0A1628]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: PLOT_STAGE_META[selectedPlot.stage].badgeColor }}
                >
                  <Home className="w-3 h-3" />
                  {selectedPlot.district}
                </span>
                <h3
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-2xl font-bold text-[#0A1628] mt-2"
                >
                  {selectedPlot.label} — {selectedPlot.stageName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlot(null)}
                aria-label="Close parcel details"
                className="w-8 h-8 rounded-full bg-white border border-[#0A1628]/20 flex items-center justify-center text-[#0A1628] hover:bg-[#F5C518] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-3">
              {PLOT_STAGE_META[selectedPlot.stage].summary}
            </p>
            <div className="rounded-xl bg-white border border-[#0A1628]/12 p-3 text-xs space-y-1.5 mb-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#475569]">Coursework Milestone</span>
                <span className="font-extrabold text-[#0A1628]">{selectedPlot.assignmentsRequired} Assignments</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#475569]">Access</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#0A1628]">
                  {selectedPlot.isPrivate && <Lock className="w-3 h-3 text-amber-600" />}
                  {selectedPlot.isPrivate ? 'Private Student Space' : 'Open Student Showcase'}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/dash/student/garden"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628]"
              >
                Open Student Garden &amp; Home
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setSelectedPlot(null)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0A1628] font-extrabold text-xs border border-[#0A1628]/25 hover:border-[#0A1628] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Return to Campus Tour
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
