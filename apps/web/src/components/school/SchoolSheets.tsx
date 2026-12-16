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
  Map as MapIcon,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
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
import type { CameraAngleId, ProjectedWaypoint, SchoolCameraControls } from '@/components/school/SchoolBackdrop3D';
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

function Eyebrow({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-heading font-black uppercase tracking-[0.12em] mb-3 backdrop-blur-md bg-[#F5C518]/18 border border-[#F5C518]/45 text-[#F5C518] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#F5C518] shadow-[0_0_8px_#F5C518]" />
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

export default function SchoolSheets({ campusOnly = false }: { campusOnly?: boolean }) {
  const router = useRouter();
  const sceneRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [curtainOpen, setCurtainOpen] = useState(campusOnly);
  const [showDirectoryModal, setShowDirectoryModal] = useState(false);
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
  const [autoTour, setAutoTour] = useState(campusOnly);
  const [cameraAngle, setCameraAngle] = useState<CameraAngleId>('story');
  const cameraControlRef = useRef<SchoolCameraControls | null>(null);
  const [pureView, setPureView] = useState(false);
  const [welcomeCollapsed, setWelcomeCollapsed] = useState(false);
  const [gradeTab, setGradeTab] = useState<'grid' | 'plots' | 'directory'>('grid');
  const [activeChapter, setActiveChapter] = useState(0);
  const [hideDotsNearFooter, setHideDotsNearFooter] = useState(false);
  const lastChapterRef = useRef(0);
  const lastHideDotsRef = useRef(false);

  // Keep the Welcome dock persistently visible until the visitor manually minimizes it or toggles Hide Cards.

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
    setCameraAngle('story');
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
      {!campusOnly && (
        <SchoolGatesIntro
          isLite={!hasWebGL}
          reducedMotion={reducedMotion}
          sceneReady={sceneReady}
          onRevealStart={handleRevealStart}
        />
      )}

      {campusOnly && (
        <div className="fixed top-[80px] left-4 z-40 flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <div className="campus-glass-card flex items-center gap-1 p-1 rounded-full">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold text-white/95 hover:bg-white/15 transition-colors"
            >
              ← School Home
            </Link>
            <button
              type="button"
              onClick={() => setShowDirectoryModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
            >
              Directory
            </button>
            <Link
              href={dashboardHref ?? '/signup?role=parent'}
              className="campus-btn-3d-gold inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[11px] font-heading font-black uppercase tracking-wider"
            >
              {dashboardHref ? 'Dashboard' : 'Enroll'}
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Interactive 3D Campus Stage */}
      {hasWebGL && mount3D ? (
        <SchoolBackdrop3D
          cameraAngle={cameraAngle}
          cameraControlRef={cameraControlRef}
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

      {/* Always-Visible Campus Quick Actions & Sign Up CTA (Bottom Thumb-Zone on Mobile, Top-Left on Desktop) */}
      <div className={`fixed bottom-4 left-3 right-20 md:right-auto md:top-[80px] md:left-4 md:bottom-auto z-40 flex flex-wrap items-center gap-2 transition-opacity duration-300 ${curtainOpen && !isInspecting ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <Link
          href={focusedComplex?.gradeNumbers[0] ? `/signup?role=parent&grade=${focusedComplex.gradeNumbers[0]}` : '/signup?role=parent'}
          className="campus-btn-3d-gold inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-heading font-black uppercase tracking-wider shadow-lg hover:brightness-105 transition-all"
        >
          <span>Enroll / Sign Up Free</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        {campusOnly && (
          <Link
            href="/"
            className="campus-glass-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-heading font-bold text-white hover:bg-white/20 transition-all"
          >
            <Home className="w-3.5 h-3.5 text-[#F5C518]" />
            <span className="hidden sm:inline">Home</span>
          </Link>
        )}
      </div>

      {/* Refined Studio View Controls (Top-Right) */}
      <div className={`fixed top-[80px] right-4 z-40 flex items-center gap-1.5 transition-opacity duration-300 ${curtainOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="campus-glass-card flex flex-wrap items-center justify-end gap-1 p-1 rounded-full">
          {!isInspecting && hasWebGL && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFocusedComplexId(null);
                  setAutoTour((t) => !t);
                }}
                aria-label={autoTour ? 'Pause campus orbit' : 'Resume campus orbit'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold cursor-pointer transition-all ${
                  autoTour
                    ? 'bg-white/25 text-white border border-white/40'
                    : 'text-white/80 hover:bg-white/15'
                }`}
              >
                {autoTour ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden sm:inline">{autoTour ? 'Orbiting' : 'Auto Orbit'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocusedComplexId(null);
                  setSelectedGrade(null);
                  setSelectedFacility(null);
                  setSelectedPlot(null);
                  setCameraAngle((prev) => (prev === 'birdseye' ? 'story' : 'birdseye'));
                }}
                aria-label={cameraAngle === 'birdseye' ? 'Return to street-level tour' : 'Switch to Aerial Campus Map'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold cursor-pointer transition-all ${
                  cameraAngle === 'birdseye'
                    ? 'campus-btn-3d-gold'
                    : 'text-white/85 hover:bg-white/15'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{cameraAngle === 'birdseye' ? 'Campus Walk' : 'Aerial Map'}</span>
              </button>
              {!campusOnly && (
                <button
                  type="button"
                  onClick={() => setPureView((v) => !v)}
                  aria-label={pureView ? 'Show info cards' : 'Hide info cards for clean view'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold cursor-pointer transition-all ${
                    pureView
                      ? 'campus-btn-3d-gold'
                      : 'text-white/85 hover:bg-white/15'
                  }`}
                >
                  {pureView ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{pureView ? 'Show Info' : 'Clean View'}</span>
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => setForceDusk((d) => (d === true ? false : true))}
            aria-label="Toggle Daylight or Evening lighting"
            className="text-white/85 hover:bg-white/15 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold cursor-pointer transition-all"
          >
            {forceDusk === true ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{forceDusk === true ? 'Daylight' : 'Evening'}</span>
          </button>
          {(isInspecting || focusedComplexId || cameraAngle !== 'story') && (
            <button
              type="button"
              onClick={() => {
                handleCloseGrade();
                setSelectedFacility(null);
                setSelectedPlot(null);
                setFocusedComplexId(null);
                setCameraAngle('story');
                cameraControlRef.current?.resetView();
              }}
              title="Return to full campus overview"
              aria-label="Return to campus overview"
              className="campus-btn-3d-gold inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-heading font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Overview</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle Architectural Compass & Zoom Controls (Bottom-Right, lifted cleanly above bottom Sign Up / ChatWidget on mobile) */}
      {hasWebGL && curtainOpen && !hideDotsNearFooter && (
        <div
          aria-label="Camera zoom and orbit controls"
          className="fixed bottom-[86px] right-3 md:bottom-[92px] md:right-4 z-40 flex flex-col items-center gap-1 opacity-80 hover:opacity-100 transition-opacity duration-200"
        >
          <div className="campus-glass-card flex flex-col p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => cameraControlRef.current?.zoomBy(-8)}
              aria-label="Zoom in"
              title="Zoom in"
              className="w-8 h-8 rounded-lg text-white/90 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => cameraControlRef.current?.zoomBy(8)}
              aria-label="Zoom out"
              title="Zoom out"
              className="w-8 h-8 rounded-lg text-white/90 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="campus-glass-card flex items-center p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => cameraControlRef.current?.rotateBy(0.35)}
              aria-label="Rotate camera left"
              title="Rotate left"
              className="w-8 h-8 rounded-lg text-white/90 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => cameraControlRef.current?.rotateBy(-0.35)}
              aria-label="Rotate camera right"
              title="Rotate right"
              className="w-8 h-8 rounded-lg text-white/90 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sticky 3-Second "Who Is This For?" Bottom Audience Switcher (Hidden on Mobile; Desktop Always Available) */}
      <div
        role="region"
        aria-label="Campus audience switcher"
        className={`fixed bottom-16 left-3 right-3 md:bottom-3 md:left-1/2 md:right-auto md:-translate-x-1/2 z-40 md:w-auto md:max-w-[960px] flex flex-col items-start md:items-center gap-2 transition-all duration-300 ${
          uiVisible && !pureView && !hideDotsNearFooter
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {focusedComplex && (
          <div className="campus-glass-card w-full max-w-[740px] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white border border-white/25"
                  style={{ backgroundColor: focusedComplex.accentColor }}
                >
                  {focusedComplex.wingBadge}
                </span>
                <span className="text-[11px] font-extrabold text-[#F5C518]">From $20/session</span>
              </div>
              <strong className="campus-title-3d block text-sm font-extrabold text-white truncate mt-0.5">
                {focusedComplex.name}
              </strong>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openComplexTour(focusedComplex.id)}
                className="campus-btn-3d-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-heading font-black uppercase tracking-wider cursor-pointer"
              >
                Enter 360° Classroom
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <Link
                href="/signup?role=parent"
                className="campus-btn-3d hidden sm:inline-flex items-center px-3 py-2 rounded-xl text-xs font-heading font-bold"
              >
                Parent Sign Up
              </Link>
              <button
                type="button"
                onClick={() => setFocusedComplexId(null)}
                aria-label="Reset camera to campus overview"
                className="campus-btn-3d w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="campus-glass-card hidden md:flex items-center gap-1 px-2 py-1.5 rounded-full max-w-full overflow-x-auto no-scrollbar">
          <span className="hidden lg:inline-block pl-2 pr-1 text-[10px] font-heading font-bold uppercase tracking-wider text-white/75 shrink-0">
            School Wings:
          </span>
          {audienceItems.map((item) => {
            const active = focusedComplexId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => focusAudienceComplex(active ? null : item.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-heading font-bold cursor-pointer transition-all ${
                  active
                    ? 'campus-btn-3d-gold'
                    : 'text-white/90 hover:bg-white/15 hover:text-[#F5C518]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle Right-Edge 7-Chapter Vertical Progress Dots (Desktop, Story Mode Only) */}
      {!campusOnly && (
        <nav
          aria-label="Campus story sections"
          className={`campus-glass-card fixed right-4 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col gap-2.5 px-2 py-2.5 rounded-full transition-opacity duration-200 ${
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
                  ? 'bg-[#F5C518] scale-125 ring-2 ring-white/80 shadow-[0_0_10px_#F5C518]'
                  : 'bg-white/35 hover:bg-white/80'
              }`}
            />
          ))}
        </nav>
      )}

      {/* Clean Pure Campus Scroll Spacer when campusOnly=true, or 7-Chapter Cards when false */}
      {campusOnly ? (
        <div className="min-h-[220vh] pointer-events-none" aria-hidden="true" />
      ) : (
        <div className={`relative z-10 pointer-events-none transition-opacity duration-200 ${uiVisible && !pureView && !isInspecting ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
        {/* SECTION A — ARRIVAL AT EDVOURA (Clean Calm Single-Card Entry so Campus Breathes) */}
        <section
          id="arrival"
          className="min-h-screen flex items-end pt-24 pb-20 sm:pb-24 px-1.5 sm:px-2.5 lg:px-4 w-full"
        >
          {welcomeCollapsed && !focusedComplexId ? (
            <div
              className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} flex flex-wrap items-center gap-2.5 transition-all duration-300`}
            >
              <button
                type="button"
                onClick={() => setWelcomeCollapsed(false)}
                className="campus-btn-3d inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-heading font-extrabold cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-[#F5C518] shadow-[0_0_8px_#F5C518]" />
                Welcome · Explore Campus
              </button>
              <Link
                href={dashboardHref ?? '/signup?role=parent'}
                className="campus-btn-3d-gold inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-heading font-black uppercase tracking-wider"
              >
                {dashboardHref ? 'Resume Dashboard' : 'Sign Up Free'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div
              className={`${uiVisible && !pureView && !focusedComplexId ? 'pointer-events-auto opacity-100 visible' : 'pointer-events-none opacity-0 invisible hidden'} campus-glass-card transition-opacity duration-200 w-full max-w-[410px] rounded-[24px] p-4 sm:p-5`}
            >
              <div className="flex items-start justify-between gap-2">
                <Eyebrow label="Live Online School · Grades 1–12 & Adults" />
                <button
                  type="button"
                  onClick={() => setWelcomeCollapsed(true)}
                  aria-label="Minimize welcome card to see more campus"
                  title="Minimize card"
                  className="campus-btn-3d w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <h1 className="campus-title-3d text-[1.4rem] sm:text-[1.72rem] font-extrabold text-white leading-[1.12]">
                Real Tutors. Structured Grades. A Living School Online.
              </h1>
              <p className="mt-1.5 text-xs sm:text-[13px] font-semibold text-white/90 leading-relaxed">
                Dedicated 1-on-1 mentoring &amp; small-group classes for Elementary (G1–6), Junior &amp; Senior High (G7–12), Exam Prep, and Adult Study.
              </p>

              {/* Prominent Human Class Visual (full face & smile cleanly framed inside 1:1 / 5:4 container) */}
              <div className="mt-3.5 rounded-2xl overflow-hidden border border-white/25 bg-white/10">
                <div className="relative h-56 sm:h-60 w-full">
                  <img
                    src="/images/tutor_session.png"
                    alt="Live 1-on-1 tutoring session with an Edvoura educator"
                    className="w-full h-full object-cover object-[50%_26%]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0A1628]/90 via-[#0A1628]/45 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-heading font-extrabold text-white">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Real Tutors Live Daily
                    </span>
                    <a
                      href="#community"
                      className="text-[11px] font-bold text-[#F5C518] hover:underline"
                    >
                      Meet Faculty →
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <Link
                  href={dashboardHref ?? '/signup?role=parent'}
                  className="campus-btn-3d-gold inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-heading font-black text-[11px] uppercase tracking-wider"
                >
                  {dashboardHref ? 'Open My Dashboard' : 'Enroll / Sign Up'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href="#discover"
                  className="campus-btn-3d inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-heading font-bold text-[11px]"
                >
                  Tour School Wings
                </a>
              </div>
            </div>
          )}
        </section>

        {/* SECTION B — DISCOVER THE MASTER-PLANNED SCHOOL COMPLEXES */}
        <section
          id="discover"
          className="min-h-[90vh] flex items-end lg:items-center py-14 px-1.5 sm:px-2.5 lg:px-3 w-full"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} campus-glass-card w-full max-w-[430px] rounded-[26px] p-5 sm:p-6`}>
            <Eyebrow label="School Buildings & Programs" />
            <h2 className="campus-title-3d text-2xl sm:text-3xl font-extrabold text-white leading-[1.12]">
              Distinct School Buildings &amp; 360° Classrooms.
            </h2>
            <p className="mt-2 text-sm text-white/85 font-medium">
              Click any wing below — or tap a building on campus — to step inside our real classrooms.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="relative aspect-square rounded-xl overflow-hidden border border-white/25">
                <img src="/images/client_china.png" alt="Elementary and middle school student smiling at desk" className="w-full h-full object-cover object-[50%_20%]" />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0A1628]/85 to-transparent" />
                <span className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded bg-[#0A1628]/80 text-[10px] font-bold text-white">Elementary &amp; Junior</span>
              </div>
              <div className="relative aspect-square rounded-xl overflow-hidden border border-white/25">
                <img src="/images/hero_student.png" alt="Senior high student studying online" className="w-full h-full object-cover object-[50%_20%]" />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0A1628]/85 to-transparent" />
                <span className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded bg-[#0A1628]/80 text-[10px] font-bold text-white">Senior &amp; Exam Prep</span>
              </div>
            </div>
            <div className="mt-4 space-y-2.5">
              {CAMPUS_COMPLEXES.filter((c) =>
                ['elementary-complex', 'junior-complex', 'senior-complex', 'igcse-prep', 'waec-prep', 'adult-education'].includes(c.id),
              ).map((complex) => (
                <button
                  key={complex.id}
                  type="button"
                  onClick={() => openComplexTour(complex.id)}
                  className="campus-glass-tile w-full flex items-center justify-between gap-3 p-3 rounded-2xl text-left cursor-pointer"
                >
                  <div>
                    <strong className="block text-sm font-heading font-extrabold text-white">
                      {complex.name}
                    </strong>
                    <span className="text-xs text-white/70">{complex.wingBadge}</span>
                  </div>
                  <span
                    className="shrink-0 px-3 py-1.5 rounded-xl text-white text-xs font-heading font-black border border-white/30 shadow-[0_3px_0_rgba(6,14,28,0.5)]"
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
          className="min-h-[94vh] flex items-end lg:items-center py-14 px-1.5 sm:px-2.5 lg:px-3 w-full"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} campus-glass-card w-full max-w-[500px] rounded-[26px] p-5 sm:p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <Eyebrow label="Grades 1–12 & Study Neighborhood" />
              <div className="inline-flex rounded-full bg-white/10 border border-white/25 backdrop-blur-sm p-1 mb-2 gap-1">
                <button
                  type="button"
                  onClick={() => setGradeTab('grid')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-heading font-extrabold cursor-pointer transition-all ${
                    gradeTab === 'grid' ? 'campus-btn-3d-gold' : 'text-white/85 hover:text-[#F5C518]'
                  }`}
                >
                  Grades 1–12
                </button>
                <button
                  type="button"
                  onClick={() => setGradeTab('plots')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-heading font-extrabold cursor-pointer transition-all ${
                    gradeTab === 'plots' ? 'campus-btn-3d-gold' : 'text-white/85 hover:text-[#F5C518]'
                  }`}
                >
                  Student Homes
                </button>
                <button
                  type="button"
                  onClick={() => setGradeTab('directory')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-heading font-extrabold cursor-pointer transition-all ${
                    gradeTab === 'directory' ? 'campus-btn-3d-gold' : 'text-white/85 hover:text-[#F5C518]'
                  }`}
                >
                  Search
                </button>
              </div>
            </div>

            <h2 className="campus-title-3d text-2xl sm:text-3xl font-extrabold text-white leading-[1.12]">
              {gradeTab === 'plots'
                ? 'Earn-as-You-Learn Student Study Neighborhood.'
                : 'Every Class Inside Elementary, Junior & Senior Schools.'}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-white/85 font-medium">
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
                      className={`p-2.5 rounded-xl text-left cursor-pointer ${
                        isSel
                          ? 'campus-btn-3d-gold'
                          : 'campus-glass-tile'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-xs font-heading font-extrabold ${isSel ? 'text-[#0A1628]' : 'text-white'}`}>
                          Grade {grade.gradeNumber}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/60"
                          style={{ backgroundColor: grade.accentColor }}
                        />
                      </div>
                      <span className={`block text-[11px] mt-0.5 ${isSel ? 'text-[#0A1628]/80 font-bold' : 'text-white/75'}`}>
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
                      className={`p-2.5 rounded-xl text-left cursor-pointer ${
                        isSel ? 'campus-btn-3d-gold' : 'campus-glass-tile'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`inline-flex items-center gap-1 text-xs font-heading font-extrabold ${isSel ? 'text-[#0A1628]' : 'text-white'}`}>
                          <Home className="w-3 h-3" />
                          {plot.label}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white border border-white/25"
                          style={{ backgroundColor: meta.badgeColor }}
                        >
                          {plot.isPrivate ? 'Private' : 'Open'}
                        </span>
                      </div>
                      <span className={`block text-[10px] mt-0.5 truncate ${isSel ? 'text-[#0A1628]/80' : 'text-white/75'}`}>
                        {plot.stageName}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}

            {gradeTab === 'directory' && (
              <div className="mt-4 max-h-[380px] overflow-y-auto rounded-2xl bg-[#F8F6F1]/92 text-[#0A1628] p-3">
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
          className="min-h-[92vh] flex items-end lg:items-center py-14 px-1.5 sm:px-2.5 lg:px-3 w-full"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} campus-glass-card w-full max-w-[470px] rounded-[26px] p-5 sm:p-6`}>
            <Eyebrow label="Academic Halls & Student Life" />
            <h2 className="campus-title-3d text-2xl sm:text-3xl font-extrabold text-white leading-[1.12]">
              Library Rotunda, Science Lab &amp; Campus Centers.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-white/85 font-medium">
              Open the 360° interior tour of any academic hall below or zoom straight onto the live Football Pitch and Basketball Court on campus.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CAMPUS_COMPLEXES.filter((c) => ['admin-hall', 'library-centre', 'science-lab', 'staff-quarters'].includes(c.id)).map((complex) => (
                <button
                  key={complex.id}
                  type="button"
                  onClick={() => openComplexTour(complex.id)}
                  className="campus-glass-tile p-3 rounded-xl text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-heading font-extrabold text-white truncate">{complex.shortLabel}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-[#F5C518] text-[#0A1628]">
                      360°
                    </span>
                  </div>
                  <span className="block text-[11px] text-white/75 mt-0.5 truncate">{complex.wingBadge}</span>
                </button>
              ))}
              {CAMPUS_FACILITIES.filter((f) => ['sports-pitch', 'basketball-court', 'gaming-arena', 'vr-lab'].includes(f.id)).map((fac) => {
                const isLiveCampusSports = fac.id === 'sports-pitch' || fac.id === 'basketball-court';
                if (isLiveCampusSports) {
                  return (
                    <button
                      key={fac.id}
                      type="button"
                      onClick={() => focusAudienceComplex(fac.id)}
                      className="campus-glass-tile p-3 rounded-xl text-left cursor-pointer block"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-heading font-extrabold text-white truncate">{fac.name}</span>
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-emerald-400/25 border border-emerald-300/50 text-emerald-200">
                          Live Here
                        </span>
                      </div>
                      <span className="block text-[11px] text-white/75 mt-0.5 truncate">{fac.description}</span>
                    </button>
                  );
                }
                return (
                  <Link
                    key={fac.id}
                    href={`/campus/${fac.id}`}
                    className="campus-glass-tile p-3 rounded-xl text-left cursor-pointer block"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-heading font-extrabold text-white truncate">{fac.name}</span>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                          fac.status === 'operational'
                            ? 'bg-emerald-400/25 border border-emerald-300/50 text-emerald-200'
                            : 'bg-amber-400/25 border border-amber-300/50 text-amber-200'
                        }`}
                      >
                        {fac.status === 'operational' ? 'Open' : 'Soon'}
                      </span>
                    </div>
                    <span className="block text-[11px] text-white/75 mt-0.5 truncate">{fac.description}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION E — STAFF QUARTERS & FACULTY */}
        <section
          id="community"
          className="min-h-[90vh] flex items-end lg:items-center py-14 px-1.5 sm:px-2.5 lg:px-3 w-full"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} campus-glass-card w-full max-w-[430px] rounded-[26px] p-5 sm:p-6`}>
            <Eyebrow label="Staff Quarters & Teaching Faculty" />
            <h2 className="campus-title-3d text-2xl sm:text-3xl font-extrabold text-white leading-[1.12]">
              Meet Our Teaching Faculty &amp; Tutors.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-white/85 font-medium">
              Every classroom inside Elementary, Junior, Senior High, Exam Prep, and Adult Education is led by dedicated academic instruction.
            </p>
            <div className="mt-4 space-y-2.5">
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
                  className="campus-glass-tile p-3.5 rounded-2xl flex items-start gap-3"
                >
                  <span
                    className="w-11 h-11 rounded-xl border-2 border-[#F5C518]/70 flex items-center justify-center font-heading font-black text-xs text-white shrink-0 mt-0.5"
                    style={{ backgroundColor: tutor.accentColor }}
                  >
                    {initials}
                  </span>
                  <div>
                    <strong className="block text-sm font-heading font-extrabold text-white">{tutor.name}</strong>
                    <span className="block text-[11px] font-bold text-[#F5C518]">{tutor.title} · {tutor.department}</span>
                    <p className="text-xs text-white/80 mt-1">{tutor.subjects.join(' · ')}</p>
                  </div>
                </div>
                );
              })}
              <div className="campus-glass-tile p-3.5 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <strong className="block text-xs font-heading font-extrabold text-white">Tour Staff Quarters (360°)</strong>
                  <span className="block text-[11px] text-white/75">View teaching roster &amp; faculty spaces</span>
                </div>
                <button
                  type="button"
                  onClick={() => openComplexTour('staff-quarters')}
                  className="campus-btn-3d-gold shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-heading font-black cursor-pointer"
                >
                  Enter 360°
                </button>
              </div>
              <Link
                href="/contact"
                className="campus-btn-3d block p-3 rounded-2xl text-xs font-heading font-bold text-center"
              >
                Passionate educator? Join our growing faculty →
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION F — DISCOVER EDVOURA'S SERVICES */}
        <section
          id="services"
          className="min-h-[90vh] flex items-end lg:items-center py-14 px-1.5 sm:px-2.5 lg:px-3 w-full"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} campus-glass-card w-full max-w-[430px] rounded-[26px] p-5 sm:p-6`}>
            <Eyebrow label="Academic & Adult Programs" />
            <h2 className="campus-title-3d text-2xl sm:text-3xl font-extrabold text-white leading-[1.12]">
              1-on-1 Mastery, Small Cohorts &amp; Adult Learning.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-white/85 font-medium">
              Sessions start at <strong className="text-[#F5C518]">$20/session</strong> — tailored
              live online tutorials for K–12 students, exam candidates, and adult learners.
            </p>
            <div className="mt-3.5 rounded-2xl overflow-hidden border border-white/25 bg-white/10 flex items-center gap-3 p-2">
              <img
                src="/images/tutor_session.png"
                alt="Live 1-on-1 online tutoring session"
                className="w-24 h-20 rounded-xl object-cover object-top shrink-0 border border-white/30"
              />
              <div className="min-w-0">
                <p className="text-xs font-heading font-extrabold text-white">Live Google Meet + Digital Classroom</p>
                <p className="text-[11px] text-white/80 mt-0.5">Real-time lessons, guided homework feedback, and parent weekly reports.</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <Link href="/services" className="campus-glass-tile p-3 rounded-xl">
                <div className="flex items-center gap-1.5 font-heading font-extrabold text-white">
                  <User className="w-3.5 h-3.5 text-[#F5C518]" />
                  1-on-1 Tutoring
                </div>
                <span className="block text-white/75 mt-1">Paced to your child · From $20/hr</span>
              </Link>
              <Link href="/roadmap" className="campus-glass-tile p-3 rounded-xl">
                <div className="flex items-center gap-1.5 font-heading font-extrabold text-white">
                  <Users className="w-3.5 h-3.5 text-sky-300" />
                  Curriculum Matrix™
                </div>
                <span className="block text-white/75 mt-1">1,860+ K-12 learning pathways</span>
              </Link>
              <Link href="/math-studio" className="campus-glass-tile p-3 rounded-xl">
                <div className="flex items-center gap-1.5 font-heading font-extrabold text-white">
                  <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  MathMotion Studio™
                </div>
                <span className="block text-white/75 mt-1">Interactive visual math proofs</span>
              </Link>
              <Link href="/anatomy-lab" className="campus-glass-tile p-3 rounded-xl">
                <div className="flex items-center gap-1.5 font-heading font-extrabold text-white">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                  STEM MechLab™ &amp; LexiCore™
                </div>
                <span className="block text-white/75 mt-1">3D science &amp; 7,298 illustrated words</span>
              </Link>
            </div>
            <div className="mt-4">
              <Link
                href="/services"
                className="campus-btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-heading font-bold"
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
          className="min-h-[94vh] flex items-end lg:items-center py-14 pb-20 px-1.5 sm:px-2.5 lg:px-3 w-full"
        >
          <div className={`${uiVisible && !pureView ? 'pointer-events-auto' : 'pointer-events-none'} campus-glass-card w-full max-w-[490px] rounded-[28px] p-6 sm:p-7 border-[#F5C518]/50`}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full backdrop-blur-md bg-[#F5C518]/20 border border-[#F5C518]/50 text-[#F5C518] font-heading font-black text-[10px] uppercase tracking-wider mb-3">
              Arrived at the Edvoura Gates · Golden Hour
            </div>
            <h2 className="campus-title-3d text-2xl sm:text-4xl font-extrabold text-white leading-[1.1]">
              Walk Through the Gates. Meet Your Tutor Today.
            </h2>
            <p className="mt-2.5 text-sm text-white/90 leading-relaxed">
              Every child&apos;s journey starts with a real educator who listens, assesses gently, and builds a structured learning rhythm with parents kept in the loop every week.
            </p>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/10 border border-white/20 p-3">
              <div className="flex -space-x-2 shrink-0">
                <img src="/images/client_canada.png" alt="Parent advisor" className="w-11 h-11 rounded-full object-cover object-[50%_20%] border-2 border-[#F5C518]" />
                <img src="/images/client_usa.png" alt="Academic counselor" className="w-11 h-11 rounded-full object-cover object-[50%_20%] border-2 border-white/80" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-heading font-extrabold text-white">Personal Onboarding for Every Family</p>
                <p className="text-[11px] text-white/80">Grades 1–12 · Exam Prep · Adult Literacy</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/signup"
                className="campus-btn-3d-gold inline-flex items-center gap-2 px-5 py-3 rounded-xl font-heading font-black text-xs uppercase tracking-wider"
              >
                Start Sign Up
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/signup?role=parent"
                className="campus-btn-3d inline-flex items-center gap-2 px-4 py-3 rounded-xl font-heading font-bold text-xs"
              >
                Parent Enrol
              </Link>
              <Link
                href="/dash/student/games"
                className="campus-btn-3d inline-flex items-center gap-2 px-4 py-3 rounded-xl font-heading font-bold text-xs text-[#F5C518]"
              >
                Student Games
              </Link>
              <Link
                href="/pricing"
                className="campus-btn-3d inline-flex items-center gap-2 px-4 py-3 rounded-xl font-heading font-bold text-xs"
              >
                Pricing ($20/session)
              </Link>
              <Link
                href="/login"
                className="campus-btn-3d inline-flex items-center gap-2 px-4 py-3 rounded-xl font-heading font-bold text-xs"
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
      )}

      {/* Searchable Campus Directory Drawer for Pure 3D Campus Mode */}
      {showDirectoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E1C]/60 backdrop-blur-sm p-4"
          onClick={() => setShowDirectoryModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Campus Directory"
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-3xl border-2 border-[#0A1628] bg-[#FAF7F0] text-[#0A1628] p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#0A1628]/15">
              <div>
                <h3 className="font-heading text-xl font-extrabold text-[#0A1628]">Edvoura Campus Directory</h3>
                <p className="text-xs text-[#0A1628]/65 font-semibold">Search Grades 1–12 and school facilities</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectoryModal(false)}
                aria-label="Close directory"
                className="w-8 h-8 rounded-full border border-[#0A1628]/25 bg-white flex items-center justify-center cursor-pointer hover:bg-[#F5C518]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <CampusDirectory
              selectedGradeId={selectedGrade?.id ?? null}
              onSelectGrade={(grade) => {
                setShowDirectoryModal(false);
                router.push(`/campus/${grade.id}`);
              }}
            />
          </div>
        </div>
      )}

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
            className="campus-glass-card pointer-events-auto w-full max-w-[390px] rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white border border-white/30"
                  style={{ backgroundColor: selectedFacility.accentColor }}
                >
                  <Building2 className="w-3 h-3" />
                  {selectedFacility.category}
                </span>
                <h3 className="campus-title-3d text-2xl font-extrabold text-white mt-2">
                  {selectedFacility.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                aria-label="Close facility details"
                className="campus-btn-3d w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-white/85 leading-relaxed mb-4">{selectedFacility.description}</p>
            <div className="flex flex-col gap-2.5">
              {selectedFacility.route && selectedFacility.status === 'operational' && (
                <Link
                  href={selectedFacility.route}
                  className="campus-btn-3d-gold w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-heading font-black text-xs uppercase tracking-wider"
                >
                  {selectedFacility.route === '/dash/student/games'
                    ? 'Open Student Games Arena'
                    : `Launch ${selectedFacility.shortLabel}`}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {selectedFacility.id !== 'sports-pitch' && selectedFacility.id !== 'basketball-court' && (
                <Link
                  href={`/campus/${selectedFacility.id}`}
                  className="campus-btn-3d w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-heading font-black text-xs uppercase tracking-wider"
                >
                  Open {selectedFacility.shortLabel} Page
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link
                href="/signup?role=parent"
                className="campus-btn-3d w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-heading font-extrabold text-xs"
              >
                Parent Sign Up (Creates Student Dashboard)
              </Link>
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                className="campus-btn-3d w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-heading font-extrabold text-xs cursor-pointer"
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
            className="campus-glass-card pointer-events-auto w-full max-w-[390px] rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white border border-white/30"
                  style={{ backgroundColor: PLOT_STAGE_META[selectedPlot.stage].badgeColor }}
                >
                  <Home className="w-3 h-3" />
                  {selectedPlot.district}
                </span>
                <h3 className="campus-title-3d text-2xl font-extrabold text-white mt-2">
                  {selectedPlot.label} — {selectedPlot.stageName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlot(null)}
                aria-label="Close parcel details"
                className="campus-btn-3d w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-white/85 leading-relaxed mb-3">
              {PLOT_STAGE_META[selectedPlot.stage].summary}
            </p>
            <div className="campus-glass-tile rounded-xl p-3 text-xs space-y-1.5 mb-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white/75">Coursework Milestone</span>
                <span className="font-extrabold text-[#F5C518]">{selectedPlot.assignmentsRequired} Assignments</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-white/75">Access</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-white">
                  {selectedPlot.isPrivate && <Lock className="w-3 h-3 text-[#F5C518]" />}
                  {selectedPlot.isPrivate ? 'Private Student Space' : 'Open Student Showcase'}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/dash/student/garden"
                className="campus-btn-3d-gold w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-heading font-black text-xs uppercase tracking-wider"
              >
                Open Student Garden &amp; Home
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setSelectedPlot(null)}
                className="campus-btn-3d w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-heading font-extrabold text-xs cursor-pointer"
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
