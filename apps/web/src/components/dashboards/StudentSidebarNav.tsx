'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgeCheck,
  BookOpen,
  Calendar,
  Calculator,
  ClipboardList,
  Cog,
  Flame,
  Gamepad2,
  Glasses,
  GraduationCap,
  Layers,
  Layout,
  Library,
  LineChart,
  MessageCircle,
  MessageSquare,
  MonitorPlay,
  Network,
  NotebookPen,
  PlayCircle,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Tv,
  UserCircle2,
  Users,
  Video,
  Volume2,
} from 'lucide-react';

import { useBand } from './BandContext';
import type { LearnerBand } from './BandContext';

type NavEntry = {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  exact?: boolean;
};

type NavSection = {
  title: string;
  items: NavEntry[];
};

const KNOWN_STUDENT_ROUTES = new Set([
  '/dash/student',
  '/dash/student/3d-lab',
  '/dash/student/analytics',
  '/dash/student/anatomy-lab',
  '/dash/student/assembly',
  '/dash/student/assignments',
  '/dash/student/correction-pod',
  '/dash/student/docs',
  '/dash/student/worksheets',
  '/dash/student/homework',
  '/dash/student/badges',
  '/dash/student/classes',
  '/dash/student/exam-prep',
  '/dash/student/flashcards',
  '/math-studio',
  '/vocabulary',
  '/anatomy-lab',
  '/roadmap',
  '/dash/student/math-studio',
  '/dash/student/vocabulary',
  '/dash/student/roadmap',
  '/dash/student/games',
  '/dash/student/games/rooms',
  '/dash/student/games/current-affairs',
  '/dash/student/games/millionaire',
  '/dash/student/games/monopoly',
  '/dash/student/games/chess',
  '/dash/student/games/jenga',
  '/dash/student/games/word-play',
  '/dash/student/games/scrabble',
  '/dash/student/games/ayo-opon',
  '/dash/student/games/puzzle',
  '/dash/student/games/sudoku',
  '/dash/student/games/color-sort',
  '/dash/student/garden',
  '/dash/student/leaderboard',
  '/dash/student/library',
  '/dash/student/literacy',
  '/dash/student/live',
  '/dash/student/live/classroom',
  '/dash/student/message',
  '/dash/student/mock-exams',
  '/dash/student/notes',
  '/dash/student/nursery',
  '/dash/student/past-questions',
  '/dash/student/planner',
  '/dash/student/quiz',
  '/dash/student/quiz-bank',
  '/dash/student/read',
  '/dash/student/rewards',
  '/dash/student/stickers',
  '/dash/student/stories',
  '/dash/student/storybook-library',
  '/dash/student/streak',
  '/dash/student/subjects',
  '/dash/student/tracker',
  '/dash/student/tutor',
  '/dash/student/tutor-chat',
  '/dash/student/virtual-class',
  '/dash/student/spelling-bee',
  '/dash/student/videos',
  '/dash/profile',
]);

const LOCKED_NAV_BY_BAND: Record<LearnerBand, NavSection[]> = {
  '1-3': [
    {
      title: 'Explorer Core',
      items: [
        { href: '/dash/student', icon: Layout, label: 'Home', exact: true },
        { href: '/dash/student/notes', icon: BookOpen, label: 'Curriculum & Notes' },
        { href: '/dash/student/virtual-class', icon: Sparkles, label: 'Edina Virtual Class' },
        { href: '/dash/student/live', icon: Video, label: 'Live Class' },
        { href: '/dash/student/homework', icon: ClipboardList, label: 'Homework' },
        { href: '/dash/student/worksheets', icon: Layers, label: 'Worksheets (NEW)' },
        { href: '/dash/student/docs', icon: ScrollText, label: 'Docs (NEW)' },
        { href: '/dash/student/correction-pod', icon: Users, label: 'Correction Pod' },
        { href: '/dash/student/read', icon: BookOpen, label: 'Read & Spelling' },
        { href: '/dash/student/flashcards', icon: Layers, label: 'Flashcards' },
      ],
    },
    {
      title: 'Interactive Studios',
      items: [
        { href: '/dash/student/vocabulary', icon: Sparkles, label: 'Word Atlas' },
        { href: '/dash/student/math-studio', icon: Calculator, label: 'Math Studio' },
        { href: '/dash/student/anatomy-lab', icon: Cog, label: 'STEM MechLab' },
        { href: '/dash/student/3d-lab', icon: Glasses, label: '3D & VR Lab' },
      ],
    },
    {
      title: 'Play & Rewards',
      items: [
        { href: '/dash/student/games', icon: Gamepad2, label: 'Play Zone' },
        { href: '/dash/student/stickers', icon: Trophy, label: 'Prize Box' },
        { href: '/dash/profile', icon: UserCircle2, label: 'Profile' },
      ],
    },
  ],
  '4-6': [
    {
      title: 'Learn & Classes',
      items: [
        { href: '/dash/student', icon: Layout, label: 'Home', exact: true },
        { href: '/dash/student/notes', icon: BookOpen, label: 'Curriculum & Notes' },
        { href: '/dash/student/virtual-class', icon: Sparkles, label: 'Edina Virtual Class' },
        { href: '/dash/student/live', icon: Video, label: 'Live Class' },
        { href: '/dash/student/subjects', icon: GraduationCap, label: 'Classes & Subjects' },
        { href: '/dash/student/assignments', icon: ClipboardList, label: 'Assignments' },
        { href: '/dash/student/worksheets', icon: Layers, label: 'Worksheets (NEW)' },
        { href: '/dash/student/docs', icon: ScrollText, label: 'Docs (NEW)' },
        { href: '/dash/student/correction-pod', icon: Users, label: 'Correction Pod' },
        { href: '/dash/student/library', icon: Library, label: 'Library & Notes' },
      ],
    },
    {
      title: 'Interactive Studios',
      items: [
        { href: '/dash/student/vocabulary', icon: Sparkles, label: 'Word Atlas' },
        { href: '/dash/student/math-studio', icon: Calculator, label: 'Math Studio' },
        { href: '/dash/student/anatomy-lab', icon: Cog, label: 'STEM MechLab' },
        { href: '/dash/student/roadmap', icon: Network, label: 'Skill Roadmap' },
        { href: '/dash/student/3d-lab', icon: Glasses, label: '3D & VR Lab' },
      ],
    },
    {
      title: 'Community & Growth',
      items: [
        { href: '/dash/student/assembly', icon: Users, label: 'Assembly & Peer Rooms' },
        { href: '/dash/student/games', icon: Gamepad2, label: 'Play Zone' },
        { href: '/dash/student/tracker', icon: LineChart, label: 'Progress & Badges' },
        { href: '/dash/student/message', icon: MessageSquare, label: 'Messages' },
        { href: '/dash/profile', icon: UserCircle2, label: 'Profile' },
      ],
    },
  ],
  '7-12': [
    {
      title: 'Academic & Exams',
      items: [
        { href: '/dash/student', icon: Layout, label: 'Home', exact: true },
        { href: '/dash/student/notes', icon: BookOpen, label: 'Curriculum & Notes' },
        { href: '/dash/student/virtual-class', icon: Sparkles, label: 'Edina Virtual Class' },
        { href: '/dash/student/live', icon: Video, label: 'Live Class' },
        { href: '/dash/student/subjects', icon: GraduationCap, label: 'Classes & Subjects' },
        { href: '/dash/student/assignments', icon: ClipboardList, label: 'Assignments' },
        { href: '/dash/student/worksheets', icon: Layers, label: 'Worksheets (NEW)' },
        { href: '/dash/student/docs', icon: ScrollText, label: 'Docs (NEW)' },
        { href: '/dash/student/correction-pod', icon: Users, label: 'Correction Pod' },
        { href: '/dash/student/exam-prep', icon: Target, label: 'Exam Prep & Mocks' },
        { href: '/dash/student/past-questions', icon: ScrollText, label: 'Past Questions' },
      ],
    },
    {
      title: 'Interactive Studios',
      items: [
        { href: '/dash/student/vocabulary', icon: Sparkles, label: 'Word Atlas' },
        { href: '/dash/student/math-studio', icon: Calculator, label: 'Math Studio' },
        { href: '/dash/student/anatomy-lab', icon: Cog, label: 'STEM MechLab' },
        { href: '/dash/student/roadmap', icon: Network, label: 'Skill Roadmap' },
        { href: '/dash/student/3d-lab', icon: Glasses, label: '3D & VR Lab' },
      ],
    },
    {
      title: 'Community & Growth',
      items: [
        { href: '/dash/student/games', icon: Gamepad2, label: 'Play Zone & Rooms' },
        { href: '/dash/student/assembly', icon: Users, label: 'School Assembly' },
        { href: '/dash/student/analytics', icon: LineChart, label: 'Analytics & Progress' },
        { href: '/dash/student/tutor-chat', icon: MessageCircle, label: 'Messages' },
        { href: '/dash/profile', icon: UserCircle2, label: 'Profile' },
      ],
    },
  ],
};

class SidebarErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: unknown) {
    console.error('StudentSidebarNav caught error:', error);
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const safeHref = (href: string) => (KNOWN_STUDENT_ROUTES.has(href) ? href : '/dash/student');
const isActiveRoute = (pathname: string, href: string, exact?: boolean) =>
  exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

const NavItem = ({ href, icon: Icon, label, active }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; active?: boolean; }) => {
  const isNew = label.endsWith('(NEW)');
  const displayLabel = isNew ? label.replace(/\s*\(NEW\)$/, '') : label;
  return (
    <Link href={safeHref(href)} aria-current={active ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all border-[3px] mb-1.5 ${active ? 'bg-yellow border-dark text-dark shadow-[3px_3px_0px_#ffffff] translate-x-[-2px] translate-y-[-2px]' : 'bg-transparent border-transparent text-white/80 hover:bg-white/10 hover:border-white/20 hover:text-white'}`}>
      <Icon className="h-5 w-5 shrink-0" />
      <span className="text-sm font-black tracking-tight">{displayLabel}</span>
      {isNew && (
        <span className={`ml-auto rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${active ? 'bg-dark text-yellow' : 'bg-sky-500/25 text-sky-300 border border-sky-400/40'}`}>
          NEW
        </span>
      )}
      {active && !isNew ? <div className="ml-auto h-2.5 w-2.5 rounded-full border-[2px] border-dark bg-white" /> : null}
    </Link>
  );
};

const renderSections = (pathname: string, sections: NavSection[]) =>
  sections.map((section, sectionIndex) => (
    <div key={section.title} className={sectionIndex === 0 ? 'space-y-1.5' : 'mt-4 space-y-1.5 border-t border-slate-800 pt-4'}>
      <p className="mb-2 px-4 text-xs font-black uppercase tracking-[0.16em] text-white/50">{section.title}</p>
      {section.items.map((item) => (
        <NavItem key={`${section.title}-${item.href}`} href={item.href} icon={item.icon} label={item.label} active={isActiveRoute(pathname, item.href, item.exact)} />
      ))}
    </div>
  ));

function LockedSidebarNav({ initialBand }: { initialBand: LearnerBand }) {
  const pathname = usePathname();
  const sections = LOCKED_NAV_BY_BAND[initialBand] ?? LOCKED_NAV_BY_BAND['7-12'];
  return <div>{renderSections(pathname, sections)}</div>;
}

const TRACK_NAV_OVERRIDES: Record<string, NavSection[]> = {
  adult_literacy: [
    {
      title: 'Reading & Writing',
      items: [
        { href: '/dash/student', icon: Layout, label: 'My Workspace', exact: true },
        { href: '/dash/student/virtual-class', icon: Sparkles, label: 'Edina Virtual Class' },
        { href: '/dash/student/literacy', icon: Volume2, label: 'Phonics & Letters' },
        { href: '/dash/student/library', icon: Library, label: 'Reading Practice' },
        { href: '/dash/student/assignments', icon: NotebookPen, label: 'Writing & Uploads' },
        { href: '/dash/student/live', icon: Video, label: 'Live Tutor' },
        { href: '/dash/student/vocabulary', icon: BookOpen, label: 'Word Builder' },
        { href: '/dash/profile', icon: UserCircle2, label: 'My Profile' },
      ],
    },
  ],
  adult_continuing: [
    {
      title: 'Adult Workspace',
      items: [
        { href: '/dash/student', icon: Layout, label: 'Home Workspace', exact: true },
        { href: '/dash/student/live', icon: Video, label: 'Live Coaching' },
        { href: '/dash/student/library', icon: Library, label: 'Reading Library' },
        { href: '/dash/student/assignments', icon: NotebookPen, label: 'Writing & Tasks' },
        { href: '/dash/student/worksheets', icon: Layers, label: 'Worksheets (NEW)' },
        { href: '/dash/student/docs', icon: ScrollText, label: 'Docs (NEW)' },
        { href: '/dash/student/vocabulary', icon: Sparkles, label: 'Word Atlas' },
        { href: '/dash/student/notes', icon: ScrollText, label: 'My Notes' },
        { href: '/dash/student/tutor-chat', icon: MessageCircle, label: 'Messages' },
        { href: '/dash/profile', icon: UserCircle2, label: 'Profile' },
      ],
    },
  ],
  exam_pod: [
    {
      title: 'Exam Prep Core',
      items: [
        { href: '/dash/student', icon: Target, label: 'Exam Command Center', exact: true },
        { href: '/dash/student/virtual-class', icon: Sparkles, label: 'Edina Virtual Class' },
        { href: '/dash/student/exam-prep', icon: GraduationCap, label: 'Timed CBT Mocks' },
        { href: '/dash/student/past-questions', icon: ScrollText, label: 'Past Questions' },
        { href: '/dash/student/assignments', icon: ClipboardList, label: 'Mock Submissions' },
        { href: '/dash/student/worksheets', icon: Layers, label: 'Worksheets (NEW)' },
        { href: '/dash/student/docs', icon: ScrollText, label: 'Docs (NEW)' },
        { href: '/dash/student/correction-pod', icon: Users, label: '3D Correction Pod' },
        { href: '/dash/student/live', icon: Video, label: 'Live Exam Class' },
      ],
    },
    {
      title: 'Revision & Analytics',
      items: [
        { href: '/dash/student/quiz', icon: PlayCircle, label: 'AI Study Hub' },
        { href: '/dash/student/vocabulary', icon: Sparkles, label: 'Word Atlas' },
        { href: '/dash/student/math-studio', icon: Calculator, label: 'Math Studio' },
        { href: '/dash/student/anatomy-lab', icon: Cog, label: 'STEM MechLab' },
        { href: '/dash/student/analytics', icon: LineChart, label: 'Readiness Analytics' },
        { href: '/dash/profile', icon: UserCircle2, label: 'Profile' },
      ],
    },
  ],
};

function StudentSidebarNavContent({
  initialBand,
  learnerTrack = null,
}: {
  initialBand: LearnerBand;
  learnerTrack?: string | null;
}) {
  const { band } = useBand();
  const pathname = usePathname();
  const activeBand = band || initialBand;
  const sections =
    (learnerTrack && TRACK_NAV_OVERRIDES[learnerTrack]) ||
    LOCKED_NAV_BY_BAND[activeBand] ||
    LOCKED_NAV_BY_BAND[initialBand] ||
    LOCKED_NAV_BY_BAND['7-12'];
  const isAdult = learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing';

  return (
    <div>
      {renderSections(pathname, sections)}
      {!isAdult && (
        <div className="mt-5 mx-2 rounded-2xl border-2 border-white/15 bg-white/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-white/75">
            <span>3D Campus</span>
            <span className="text-yellow">TOUR</span>
          </div>
          <Link
            href="/campus"
            className="block w-full rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-bold text-white/90 transition-colors"
          >
            Tour 3D Campus →
          </Link>
        </div>
      )}
    </div>
  );
}

export default function StudentSidebarNav({
  initialBand,
  learnerTrack = null,
}: {
  initialBand: LearnerBand;
  learnerTrack?: string | null;
}) {
  return (
    <SidebarErrorBoundary fallback={<LockedSidebarNav initialBand={initialBand} />}>
      <StudentSidebarNavContent initialBand={initialBand} learnerTrack={learnerTrack} />
    </SidebarErrorBoundary>
  );
}

const PRIMARY_BOTTOM_ITEMS: NavEntry[] = [
  { href: '/dash/student/live', icon: PlayCircle, label: 'Live' },
  { href: '/dash/student/3d-lab', icon: Glasses, label: '3D VR' },
  { href: '/dash/student/games', icon: Gamepad2, label: 'Games' },
  { href: '/dash/student/rewards', icon: Star, label: 'Rewards' },
  { href: '/dash/profile', icon: UserCircle2, label: 'Profile' },
];

const BottomNavItem = ({ href, icon: Icon, label, active }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; active?: boolean; }) => (
  <Link href={safeHref(href)} aria-current={active ? 'page' : undefined} className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[9px] font-black uppercase tracking-wider transition-all flex-1 text-center ${
    active
      ? 'bg-yellow border-[2px] border-dark text-dark shadow-[2px_2px_0px_#060E1C]'
      : 'text-dark/50 hover:text-dark border-[2px] border-transparent'
  }`}>
    <Icon className="h-4 w-4" />
    <span className="whitespace-nowrap overflow-hidden text-ellipsis max-w-full">{label}</span>
  </Link>
);

function StudentBottomNavContent() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-dark bg-white py-1 lg:hidden">
      <div className="mx-auto flex items-center justify-around gap-1 px-2 max-w-md w-full">
        {PRIMARY_BOTTOM_ITEMS.map((item) => (
           <BottomNavItem key={item.href} href={item.href} icon={item.icon} label={item.label} active={isActiveRoute(pathname, item.href, item.exact)} />
        ))}
      </div>
    </nav>
  );
}

export function StudentBottomNav({ initialBand }: { initialBand: LearnerBand }) {
  return (
    <SidebarErrorBoundary fallback={<StudentBottomNavContent />}>
      <StudentBottomNavContent />
    </SidebarErrorBoundary>
  );
}
