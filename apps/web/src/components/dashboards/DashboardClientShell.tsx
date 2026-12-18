'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import {
  BarChart3,
  ArrowLeft,
  BookMarked,
  BookCheck,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Crown,
  Info,
  DollarSign,
  FileText,
  Flame,
  Gamepad2,
  Gift,
  Glasses,
  Home,
  Layers,
  LifeBuoy,
  MessageCircle,
  NotebookPen,
  PanelTop,
  PlayCircle,
  ShieldCheck,
  ScrollText,
  Settings2,
  Search,
  Star,
  TrendingUp,
  User,
  UserCog,
  Users,
  Video,
  Activity,
  CreditCard,
  Shield,
  Sparkles,
  Menu,
  Volume2,
  X,
} from 'lucide-react';

import { BandProvider, useBand } from '@/components/dashboards/BandContext';
import DashboardQueryActionBridge from '@/components/dashboards/DashboardQueryActionBridge';
import DashboardToastViewport from '@/components/dashboards/DashboardToastViewport';
import StudentSidebarNav, { StudentBottomNav } from '@/components/dashboards/StudentSidebarNav';
import TutorEdinaFloatingCompanion from '@/components/dashboards/ai/TutorEdinaFloatingCompanion';
import { LogoutButton } from '@/components/ui/logout-button';
import type { LearnerBand } from '@/components/dashboards/BandContext';
import { createClient } from '@/utils/supabase/client';
import { getDefaultAvatar } from '@/lib/avatars';

const NavItem = ({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
}) => (
  <Link href={href} className="block group mb-1.5">
    <div
      className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all border-[3px] ${
        active 
          ? 'bg-yellow border-dark text-dark shadow-[3px_3px_0px_#ffffff] translate-x-[-2px] translate-y-[-2px]' 
          : 'bg-transparent border-transparent text-white/80 hover:bg-white/10 hover:border-white/20 hover:text-white'
      }`}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="text-sm font-black tracking-tight">{label}</span>
      {active ? <div className="ml-auto h-2.5 w-2.5 rounded-full border-[2px] border-dark bg-white" /> : null}
    </div>
  </Link>
);

export default function DashboardClientShell({
  role,
  initialBand,
  learnerTrack = null,
  viewerName,
  viewerSecondaryLabel,
  viewerAvatarPath,
  subscriptionStatus,
  hasAccess = true,
  parentChildren = [],
  children,
}: {
  role: string;
  initialBand: LearnerBand;
  learnerTrack?: string | null;
  viewerName: string;
  viewerSecondaryLabel: string;
  viewerAvatarPath?: string | null;
  subscriptionStatus?: string | null;
  hasAccess?: boolean;
  parentChildren?: Array<{
    userId: string;
    fullName: string | null;
    gradeLevelName: string;
    gradeLevelCode: string;
  }>;
  children: React.ReactNode;
}) {
  const [mobileMenuOpenedPath, setMobileMenuOpenedPath] = useState<string | null>(null);
  const pathname = usePathname();
  const isMobileMenuOpen = mobileMenuOpenedPath === pathname;
  const router = useRouter();
  const isSuperAdmin = role === 'super_admin';
  
  const effectiveRole: 'student' | 'parent' | 'tutor' | 'admin' =
    pathname.startsWith('/dash/parent')
      ? 'parent'
      : pathname.startsWith('/dash/tutor')
        ? 'tutor'
        : pathname.startsWith('/dash/admin')
          ? 'admin'
          : 'student';

  useEffect(() => {
    if (hasAccess === false) {
      if (effectiveRole === 'parent' && pathname !== '/dash/parent/billing' && pathname !== '/dash/profile') {
        router.push('/dash/parent/billing');
      } else if (effectiveRole === 'student' && pathname !== '/dash/student/subscription-inactive' && pathname !== '/dash/profile') {
        router.push('/dash/student/subscription-inactive');
      }
    }
  }, [hasAccess, effectiveRole, pathname, router]);

  const [timeLabel, setTimeLabel] = useState('--:--');
  const [avatarUrl, setAvatarUrl] = useState<string>(() => getDefaultAvatar(role, viewerName).src);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; body: string | null; status: string; created_at: string }>
  >([]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [notifOpen]);

  const quickSearchItems = React.useMemo(() => {
    const byRole: Record<'student' | 'parent' | 'tutor' | 'admin', Array<{ label: string; href: string }>> = {
      student: [
        { label: 'Overview Home', href: '/dash/student' },
        { label: 'Edina Virtual Classroom', href: '/dash/student/virtual-class' },
        { label: 'Live Classroom', href: '/dash/student/live' },
        { label: 'Flashcards', href: '/dash/student/flashcards' },
        { label: 'Word Atlas (LexiCore)', href: '/dash/student/vocabulary' },
        { label: 'Math Studio (MathMotion)', href: '/dash/student/math-studio' },
        { label: 'STEM MechLab', href: '/dash/student/anatomy-lab' },
        { label: 'Curriculum Skill Roadmap', href: '/dash/student/roadmap' },
        { label: '3D & Virtual Reality Lab', href: '/dash/student/3d-lab' },
        { label: 'Classes', href: '/dash/student/classes' },
        { label: 'Subjects', href: '/dash/student/subjects' },
        { label: 'Assignments & Homework', href: '/dash/student/assignments' },
        { label: 'Interactive Worksheets Studio', href: '/dash/student/worksheets' },
        { label: 'Edvoura Docs (Word Studio)', href: '/dash/student/docs' },
        { label: '3D Assignment Correction Pod', href: '/dash/student/correction-pod' },
        { label: 'AI Study Hub & Quiz', href: '/dash/student/quiz' },
        { label: 'Games Play Zone', href: '/dash/student/games' },
        { label: 'Spelling Bee', href: '/dash/student/spelling-bee' },
        { label: 'Notes', href: '/dash/student/notes' },
        { label: 'Library', href: '/dash/student/library' },
        { label: 'Videos', href: '/dash/student/videos' },
        { label: 'Magic Garden', href: '/dash/student/garden' },
        { label: 'Rewards & Badges', href: '/dash/student/rewards' },
        { label: 'Profile', href: '/dash/profile' },
      ],
      tutor: [
        { label: 'Tutor Overview', href: '/dash/tutor' },
        { label: 'Live Classroom Stage', href: '/dash/tutor/live/classroom' },
        { label: '3D & Virtual Reality Lab', href: '/dash/tutor/3d-lab' },
        { label: "Today's Schedule", href: '/dash/tutor/schedule' },
        { label: 'Student Roster', href: '/dash/tutor/roster' },
        { label: 'Attendance Register', href: '/dash/tutor/attendance' },
        { label: 'Lesson Notes & Plans', href: '/dash/tutor/lesson-notes' },
        { label: 'Worksheets Studio (Twinkl-Style)', href: '/dash/tutor/worksheets' },
        { label: 'Assignments & Builder', href: '/dash/tutor/builder' },
        { label: 'Grading Queue', href: '/dash/tutor/grading' },
        { label: '3D Correction Pod', href: '/dash/tutor/correction-pod' },
        { label: 'Messages', href: '/dash/tutor/messages' },
        { label: 'Teaching Resources Studio', href: '/dash/tutor/resources' },
        { label: 'Assignments & Builder', href: '/dash/tutor/builder' },
        { label: 'Edvoura AI Generator', href: '/dash/tutor/ai' },
        { label: 'Earnings & Invoices', href: '/dash/tutor/earnings' },
        { label: 'Profile & Availability', href: '/dash/tutor/profile' },
      ],
      parent: [
        { label: 'Parent Overview', href: '/dash/parent' },
        { label: 'Child Snapshot', href: '/dash/parent/children' },
        { label: 'Lessons & Attendance', href: '/dash/parent/monitor' },
        { label: 'Homework & Progress', href: '/dash/parent/reports' },
        { label: 'Rewards & Engagement', href: '/dash/parent/rewards' },
        { label: 'Messages', href: '/dash/parent/messages' },
        { label: 'Billing & Subscription', href: '/dash/parent/billing' },
        { label: 'Notifications', href: '/dash/parent/notifications' },
        { label: 'Consent & Settings', href: '/dash/profile' },
      ],
      admin: [
        { label: 'Operational Overview', href: '/dash/admin' },
        { label: 'Users & Roles', href: '/dash/admin/users' },
        { label: 'Students', href: '/dash/admin/students' },
        { label: 'Parents', href: '/dash/admin/parents' },
        { label: 'Tutors & Approvals', href: '/dash/admin/tutors' },
        { label: 'Academic Setup', href: '/dash/admin/academic' },
        { label: 'Lesson Oversight', href: '/dash/admin/lessons' },
        { label: 'Finance & Billing', href: '/dash/admin/finance' },
        { label: 'AI Control Center', href: '/dash/admin/ai' },
        { label: 'Notification Center', href: '/dash/admin/notifications' },
        { label: 'Analytics', href: '/dash/admin/analytics' },
        { label: 'Support & Moderation', href: '/dash/admin/support' },
      ],
    };
    const items = byRole[effectiveRole] ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items.slice(0, 6);
    return items.filter((i) => i.label.toLowerCase().includes(q));
  }, [effectiveRole, searchQuery]);

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const supabase = createClient();
        const { data: userRes } = await supabase.auth.getUser();
        const uid = userRes?.user?.id;
        if (!uid) return;
        const { data } = await supabase
          .from('notifications')
          .select('id, title, body, status, created_at')
          .eq('recipient_user_id', uid)
          .order('created_at', { ascending: false })
          .limit(12);
        if (active && data) {
          setNotifications(
            data as Array<{ id: string; title: string; body: string | null; status: string; created_at: string }>
          );
        }
      } catch (_) {}
    };
    void loadNotifications();
    return () => {
      active = false;
    };
  }, [pathname]);

  const unreadCount = notifications.filter((n) => n.status === 'unread').length;

  const handleMarkAllRead = async () => {
    const unreadIds = notifications.filter((n) => n.status === 'unread').map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, status: 'read' })));
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: unreadIds }),
      });
    } catch (_) {}
  };
  const showStudentBottomNav = effectiveRole === 'student';
  const showTutorBottomNav = effectiveRole === 'tutor';
  const showParentBottomNav = effectiveRole === 'parent';
  const showAdminBottomNav = effectiveRole === 'admin';
  const cleanViewerName = (viewerName || '').trim() || 'Member';
  const roleLabel =
    effectiveRole === 'tutor'
      ? `${cleanViewerName} · Tutor Studio`
      : effectiveRole === 'parent'
        ? `${cleanViewerName}'s Dashboard`
        : effectiveRole === 'admin'
          ? `${cleanViewerName} · ${isSuperAdmin ? 'Super Admin Portal' : 'Admin Portal'}`
          : viewerSecondaryLabel
            ? `${cleanViewerName}'s ${viewerSecondaryLabel} Hub`
            : `${cleanViewerName}'s Learning Hub`;

  useEffect(() => {
    const updateTime = () => {
      setTimeLabel(
        new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' }),
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadAvatar = async () => {
      if (!viewerAvatarPath) {
        setAvatarUrl(getDefaultAvatar(role, viewerName).src);
        return;
      }
      if (viewerAvatarPath.startsWith('/') || viewerAvatarPath.startsWith('http')) {
        setAvatarUrl(viewerAvatarPath);
        return;
      }
      const supabase = createClient();
      const signed = await supabase.storage.from('avatars').createSignedUrl(viewerAvatarPath, 60 * 60 * 24 * 7);
      if (cancelled) return;
      if (!signed.error && signed.data?.signedUrl) {
        setAvatarUrl(signed.data.signedUrl);
        return;
      }
      const fallback = supabase.storage.from('avatars').getPublicUrl(viewerAvatarPath);
      if (fallback.data.publicUrl) {
        setAvatarUrl(fallback.data.publicUrl);
      }
    };
    loadAvatar();
    return () => { cancelled = true; };
  }, [viewerAvatarPath, viewerName]);

  const canSwitchBands = ['admin', 'super_admin', 'tutor'].includes(role);

  return (
    <BandProvider initialBand={initialBand} canSwitchBand={canSwitchBands}>
      <DashboardToastViewport />
      <DashboardQueryActionBridge />
      <div className="flex min-h-screen bg-off-white text-dark overflow-x-hidden">
        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 z-40 bg-dark/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpenedPath(null)}
          />
        )}

        <aside className={`fixed top-0 z-50 flex h-screen w-[86vw] max-w-[320px] flex-col bg-dark p-5 transition-transform lg:sticky lg:w-72 lg:translate-x-0 lg:p-6 shadow-[4px_0_0_#060E1C] ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}>
          <div className="mb-8 flex items-center gap-4 rounded-2xl border-[3px] border-dark bg-yellow px-4 py-4 shadow-[4px_4px_0px_#ffffff]">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-[3px] border-dark bg-white text-dark shadow-[2px_2px_0px_#060E1C]">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-black text-dark tracking-tight leading-none">EDVOURA</p>
              <p className="text-[9px] font-black text-dark/70 uppercase tracking-[0.2em] mt-1">
                {effectiveRole.toUpperCase()} PORTAL
              </p>
            </div>
          </div>

          <nav className="custom-scrollbar flex-1 space-y-1 overflow-y-auto pr-2 pb-6">
            <p className="px-4 mb-2 mt-2 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Navigation</p>

            {hasAccess === false ? (
              <>
                {effectiveRole === 'parent' ? (
                  <NavItem
                    href="/dash/parent/billing"
                    icon={CreditCard}
                    label="Billing & Subscription"
                    active={pathname === '/dash/parent/billing'}
                  />
                ) : null}
                {effectiveRole === 'student' ? (
                  <NavItem
                    href="/dash/student/subscription-inactive"
                    icon={Info}
                    label="Subscription Inactive"
                    active={pathname === '/dash/student/subscription-inactive'}
                  />
                ) : null}
              </>
            ) : (
              <>
                {effectiveRole !== 'student' ? (
                  <NavItem
                    href={`/dash/${effectiveRole}`}
                    icon={Crown}
                    label="Overview"
                    active={pathname === `/dash/${effectiveRole}`}
                  />
                ) : null}

                {effectiveRole === 'student' ? <StudentSidebarNav initialBand={initialBand} learnerTrack={learnerTrack} /> : null}
                {effectiveRole === 'tutor' ? <TutorSidebarNav /> : null}
                {effectiveRole === 'parent' ? <ParentSidebarNav /> : null}
                {effectiveRole === 'admin' ? <AdminSidebarNav isSuperAdmin={isSuperAdmin} /> : null}
              </>
            )}

            <p className="px-4 mb-2 mt-8 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">System</p>
            <NavItem href="/" icon={ArrowLeft} label="Exit Portal" />
          </nav>

          <div className="mt-4 space-y-4 border-t-[3px] border-white/10 pt-6">
            <div className="flex items-center gap-3 rounded-2xl border-[3px] border-dark bg-white p-3 shadow-[4px_4px_0px_#ffffff]">
              <div className="h-10 w-10 overflow-hidden rounded-xl border-[2px] border-dark bg-off-white">
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-dark">{viewerName}</p>
                <p className="truncate text-[10px] font-bold text-dark/60 uppercase tracking-widest">
                  {viewerSecondaryLabel || effectiveRole}
                </p>
              </div>
            </div>
            <LogoutButton variant="brutalist" />
          </div>
        </aside>

        <div className="flex h-screen flex-1 flex-col overflow-hidden bg-off-white w-full min-w-0">
          <header className="border-b-[4px] border-dark bg-white px-4 py-3 sm:px-8 sm:py-4 z-[45] relative w-full min-w-0">
            <div className="flex items-center justify-between gap-2 sm:gap-4 w-full min-w-0">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3 flex-shrink">
                {/* Back Arrow Button for Sub-pages */}
                {pathname !== '/dash/student' && pathname !== '/dash/tutor' && pathname !== '/dash/parent' && pathname !== '/dash/admin' && pathname !== '/dash' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.history.length > 1) {
                        router.back();
                      } else {
                        router.push(`/dash/${effectiveRole}`);
                      }
                    }}
                    className="flex items-center gap-1 sm:gap-1.5 rounded-xl border-[3px] border-dark bg-yellow px-2.5 py-1.5 text-dark shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all active:scale-95 shrink-0"
                    title="Go Back to Dashboard"
                    aria-label="Go Back"
                  >
                    <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
                    <span className="hidden sm:inline text-xs font-black uppercase tracking-wider">Back</span>
                  </button>
                )}

                {/* Mobile Menu Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpenedPath(isMobileMenuOpen ? null : pathname)}
                  aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  className="rounded-xl border-[3px] border-dark bg-white p-2 text-dark shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none lg:hidden shrink-0"
                >
                  {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>

                <div className="hidden sm:block relative shrink-0">
                  <div className="flex items-center gap-2 rounded-xl border-[3px] border-dark bg-off-white px-3 py-1.5 shadow-[2px_2px_0px_#060E1C]">
                    <Search className="h-4 w-4 text-dark/50 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && quickSearchItems.length > 0) {
                          router.push(quickSearchItems[0].href);
                          setSearchQuery('');
                          setSearchFocused(false);
                        }
                      }}
                      placeholder="Quick jump..."
                      aria-label="Search dashboard pages"
                      className="w-32 md:w-44 bg-transparent text-xs font-black text-dark placeholder:text-dark/40 outline-none"
                    />
                  </div>
                  {searchFocused && (
                    <div className="absolute left-0 top-12 w-64 rounded-2xl border-[3px] border-dark bg-white p-2 shadow-[6px_6px_0px_#060E1C] z-50 space-y-1">
                      <p className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-dark/50">
                        Jump to page
                      </p>
                      {quickSearchItems.length > 0 ? (
                        quickSearchItems.map((item) => (
                          <button
                            key={item.href}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              router.push(item.href);
                              setSearchQuery('');
                              setSearchFocused(false);
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-black text-dark hover:bg-yellow transition-colors flex items-center justify-between"
                          >
                            <span>{item.label}</span>
                            <span className="text-[10px] text-dark/40">↵</span>
                          </button>
                        ))
                      ) : (
                        <p className="px-2.5 py-2 text-xs font-bold text-dark/50">No matching page</p>
                      )}
                    </div>
                  )}
                </div>
                <p className="truncate text-xs sm:text-sm font-black text-dark/60 min-w-0">{roleLabel}</p>
                {subscriptionStatus && (
                  <span
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border-[2.5px] border-dark px-2.5 py-1 text-[10px] font-black uppercase tracking-widest shadow-[2px_2px_0px_#060E1C] shrink-0"
                    style={{
                      background: subscriptionStatus === 'active' ? '#dcfce7'
                        : subscriptionStatus === 'trialing' ? '#fef3c7'
                        : subscriptionStatus === 'past_due' ? '#ffedd5'
                        : '#fecaca',
                      color: subscriptionStatus === 'active' ? '#15803d'
                        : subscriptionStatus === 'trialing' ? '#a16207'
                        : subscriptionStatus === 'past_due' ? '#c2410c'
                        : '#b91c1c',
                    }}
                  >
                    <span style={{
                      width: '6px', height: '6px', borderRadius: '50%',
                      background: subscriptionStatus === 'active' ? '#22c55e'
                        : subscriptionStatus === 'trialing' ? '#f59e0b'
                        : subscriptionStatus === 'past_due' ? '#f97316'
                        : '#ef4444',
                    }} />
                    {subscriptionStatus === 'active' ? 'Active'
                      : subscriptionStatus === 'trialing' ? 'Trial'
                      : subscriptionStatus === 'past_due' ? 'Past Due'
                      : subscriptionStatus === 'canceled' ? 'Canceled'
                      : 'Inactive'}
                  </span>
                )}
                {effectiveRole === 'student' && canSwitchBands ? <StudentBandSwitcher /> : null}
                {role === 'parent' && parentChildren.length > 0 ? (
                  <ParentChildrenSwitcher
                    childrenList={parentChildren}
                    pathname={pathname}
                    onSelectChild={(childId) =>
                      router.push(childId ? `/dash/parent/ward/${childId}` : '/dash/parent')
                    }
                  />
                ) : null}
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <div className="hidden sm:block rounded-xl border-[3px] border-dark bg-white px-3 py-2 text-right shadow-[2px_2px_0px_#060E1C]">
                  <p suppressHydrationWarning className="text-sm font-black text-dark">{timeLabel}</p>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-dark/50">Local Time</p>
                </div>
                <div ref={notifRef} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setNotifOpen(!notifOpen)}
                    className="relative rounded-xl border-[3px] border-dark bg-white p-2 sm:p-2.5 text-dark transition-all hover:translate-x-[1px] hover:translate-y-[1px] shadow-[2px_2px_0px_#060E1C] hover:shadow-none active:scale-95"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5 sm:h-5 sm:w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 min-w-[18px] h-[18px] px-1 rounded-full border-[2px] border-white bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-12 sm:top-14 w-80 max-w-[90vw] rounded-2xl border-[3px] border-dark bg-white shadow-[6px_6px_0px_#060E1C] z-50 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 bg-yellow/40 border-b-[2px] border-dark">
                        <span className="text-xs font-black uppercase tracking-wider text-dark">
                          Notifications ({unreadCount} unread)
                        </span>
                        <div className="flex items-center gap-2">
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={handleMarkAllRead}
                              className="text-[10px] font-black uppercase text-blue-700 hover:underline"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="text-xs font-black text-dark/60 hover:text-dark"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-dark/10">
                        {notifications.length > 0 ? (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`p-3 text-left ${n.status === 'unread' ? 'bg-blue-50/70' : 'bg-white'}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-black text-dark leading-snug">{n.title || 'Update'}</p>
                                {n.status === 'unread' && (
                                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />
                                )}
                              </div>
                              {n.body && <p className="text-[11px] font-semibold text-dark/65 mt-1">{n.body}</p>}
                            </div>
                          ))
                        ) : (
                          <div className="p-6 text-center text-xs font-bold text-dark/50">
                            You&apos;re all caught up — no new notifications.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="lg:hidden shrink-0">
                  <LogoutButton />
                </div>
              </div>
            </div>
          </header>

          <main className={`custom-scrollbar flex-1 overflow-y-auto p-4 sm:p-5 lg:p-7 w-full min-w-0 overflow-x-hidden relative ${showStudentBottomNav || showTutorBottomNav || showParentBottomNav || showAdminBottomNav ? 'pb-28' : ''}`}>
            <div className="mx-auto w-full max-w-[1760px] min-w-0">{children}</div>
          </main>
        </div>

        {showStudentBottomNav ? (
          <StudentBottomNav initialBand={initialBand} />
        ) : null}
        {showTutorBottomNav ? (
          <TutorBottomNav />
        ) : null}
        {showParentBottomNav ? (
          <ParentBottomNav />
        ) : null}
        {showAdminBottomNav ? (
          <AdminBottomNav isSuperAdmin={isSuperAdmin} />
        ) : null}
        <TutorEdinaFloatingCompanion
          role={effectiveRole}
          band={initialBand}
          learnerTrack={learnerTrack}
          viewerName={viewerName}
          gradeLabel={viewerSecondaryLabel}
        />
      </div>
    </BandProvider>
  );
}

function StudentBandSwitcher() {
  const { band, setBand } = useBand();
  return (
    <label className="hidden items-center gap-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 md:flex">
      Grade View
      <select aria-label="Switch student grade dashboard view" value={band} onChange={(event) => setBand(event.target.value as LearnerBand)} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700">
        <option value="1-3">Grades 1-3</option>
        <option value="4-6">Grades 4-6</option>
        <option value="7-12">Grades 7-12</option>
      </select>
    </label>
  );
}

function ParentChildrenSwitcher({
  childrenList,
  pathname,
  onSelectChild,
}: {
  childrenList: Array<{
    userId: string;
    fullName: string | null;
    gradeLevelName: string;
    gradeLevelCode: string;
  }>;
  pathname: string;
  onSelectChild: (childId: string) => void;
}) {
  const activeWardMatch = /^\/dash\/parent\/ward\/([^/]+)/.exec(pathname);
  const currentWardId = activeWardMatch?.[1] ?? '';
  return (
    <label className="hidden items-center gap-2 rounded-xl border-[2px] border-dark bg-white px-2.5 py-1 text-xs font-black text-dark shadow-[2px_2px_0px_#060E1C] md:flex">
      My Children
      <select
        aria-label="Select enrolled child classroom"
        value={currentWardId}
        onChange={(e) => onSelectChild(e.target.value)}
        className="rounded-lg border border-dark/25 bg-off-white px-2 py-1 text-xs font-black text-dark outline-none"
      >
        <option value="">Parent Overview</option>
        {childrenList.map((child) => (
          <option key={child.userId} value={child.userId}>
            {child.fullName || 'Child'} ({child.gradeLevelName})
          </option>
        ))}
      </select>
    </label>
  );
}



function TutorSidebarNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tutorNav = [
    { href: '/dash/tutor/live/classroom', label: 'Live Classroom Stage', icon: Video },
    { href: '/dash/tutor/3d-lab', label: '3D & VR Lab Studio', icon: Glasses },
    { href: '/dash/tutor/schedule', label: "Today's Classes", icon: CalendarClock },
    { href: '/dash/tutor/roster', label: 'Students', icon: Users },
    { href: '/dash/tutor/attendance', label: 'Attendance Register', icon: CheckSquare },
    { href: '/dash/tutor/lesson-notes', label: 'Lesson Notes & Plans', icon: ScrollText },
    { href: '/dash/tutor/worksheets', label: 'Worksheets Studio', icon: FileText },
    { href: '/dash/tutor/builder?tool=assignment', label: 'Assignments', icon: NotebookPen },
    { href: '/dash/tutor/builder?tool=quiz', label: 'Quizzes & Challenges', icon: Star },
    { href: '/dash/tutor/grading', label: 'Grading Queue', icon: ClipboardCheck },
    { href: '/dash/tutor/correction-pod', label: '3D Correction Pod', icon: Users },
    { href: '/dash/tutor/roster?view=insights', label: 'Engagement Insights', icon: TrendingUp },
    { href: '/dash/tutor/messages', label: 'Messages', icon: MessageCircle },
    { href: '/dash/tutor/resources', label: 'Teaching Resources Studio', icon: Sparkles },
    { href: '/dash/tutor/builder?tool=resources', label: 'Uploaded Files', icon: BookOpen },
    { href: '/dash/tutor/earnings', label: 'Invoice and Payment', icon: DollarSign },
    { href: '/dash/tutor/profile', label: 'Profile and Availability', icon: Settings2 },
  ];
  const toolsNav = [
    { href: '/dash/tutor/resources?tool=vocabulary', label: 'LexiCore™ Word Atlas', icon: BookMarked },
    { href: '/dash/tutor/resources?tool=math-studio', label: 'MathMotion Studio™', icon: TrendingUp },
    { href: '/dash/tutor/resources?tool=anatomy-lab', label: 'STEM MechLab™', icon: Layers },
    { href: '/dash/tutor/resources?tool=roadmap', label: 'Curriculum Matrix™', icon: ShieldCheck },
    { href: '/dash/tutor/ai', label: 'Edvoura AI Generator', icon: Sparkles },
  ];
  const isActive = (href: string) => {
    const [basePath, queryString] = href.split('?');
    if (basePath === '/dash/tutor') {
      if (pathname !== basePath) return false;
    } else if (!(pathname === basePath || pathname.startsWith(`${basePath}/`))) {
      return false;
    }

    if (!queryString) {
      return true;
    }

    const hrefParams = new URLSearchParams(queryString);
    return Array.from(hrefParams.entries()).every(
      ([key, value]) => searchParams.get(key) === value,
    );
  };
  return (
    <div className="space-y-1.5">
      <p className="mb-2 mt-4 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Tutor Workspace</p>
      {tutorNav.map((item) => <NavItem key={`${item.href}-${item.label}`} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />)}
      <div className="mt-4 space-y-1.5 border-t-[3px] border-white/10 pt-4">
        <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Teaching Tools</p>
        {toolsNav.map((item) => <NavItem key={item.label} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />)}
      </div>
    </div>
  );
}

const BottomNavItem = ({ href, icon: Icon, label, active }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; active?: boolean; }) => (
  <Link href={href} className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-[9px] font-black uppercase tracking-wider transition-all shrink-0 min-w-[52px] ${
    active
      ? 'bg-yellow border-[2px] border-dark text-dark shadow-[2px_2px_0px_#060E1C]'
      : 'text-dark/40 hover:text-dark/70 border-[2px] border-transparent'
  }`}>
    <Icon className="h-4 w-4" />
    <span className="whitespace-nowrap">{label}</span>
  </Link>
);

function TutorBottomNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const allItems = [
    { href: '/dash/tutor', label: "Home", icon: Crown },
    { href: '/dash/tutor/live/classroom', label: "Live", icon: Video },
    { href: '/dash/tutor/3d-lab', label: "3D VR", icon: Glasses },
    { href: '/dash/tutor/schedule', label: "Classes", icon: CalendarClock },
    { href: '/dash/tutor/roster', label: 'Students', icon: Users },
    { href: '/dash/tutor/attendance', label: 'Attend', icon: CheckSquare },
    { href: '/dash/tutor/lesson-notes', label: 'Notes', icon: ScrollText },
    { href: '/dash/tutor/builder?tool=assignment', label: 'Assign', icon: NotebookPen },
    { href: '/dash/tutor/grading', label: 'Grading', icon: ClipboardCheck },
    { href: '/dash/tutor/resources', label: 'Resources', icon: BookOpen },
    { href: '/dash/tutor/messages', label: 'Messages', icon: MessageCircle },
    { href: '/dash/tutor/ai', label: 'AI Gen', icon: Sparkles },
  ];

  const isActive = (href: string) => {
    const [basePath, queryString] = href.split('?');
    if (basePath === '/dash/tutor') {
      if (pathname !== basePath) return false;
    } else if (!(pathname === basePath || pathname.startsWith(`${basePath}/`))) {
      return false;
    }
    if (!queryString) {
      return true;
    }
    const hrefParams = new URLSearchParams(queryString);
    return Array.from(hrefParams.entries()).every(
      ([key, value]) => searchParams.get(key) === value,
    );
  };
  
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-dark bg-white py-1.5 lg:hidden">
      <div className="mx-auto flex items-center gap-1 overflow-x-auto hide-scrollbar px-3 pb-1">
        {allItems.map((item) => (
          <BottomNavItem key={`${item.href}-${item.label}`} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />
        ))}
      </div>
    </nav>
  );
}

function ParentSidebarNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const parentNav = [
    { href: '/dash/parent/children', label: 'Child Snapshot', icon: Users },
    { href: '/dash/parent/monitor', label: 'Lessons & Attendance', icon: CalendarClock },
    { href: '/dash/parent/reports', label: 'Homework & Progress', icon: Activity },
    { href: '/dash/parent/rewards', label: 'Rewards & Engagement', icon: Star },
    { href: '/dash/parent/messages', label: 'Messages', icon: MessageCircle },
    { href: '/dash/parent/billing', label: 'Billing', icon: CreditCard },
    { href: '/dash/parent/notifications', label: 'Notifications', icon: Bell },
    { href: '/dash/parent?ai-insight=true#ai-insights', label: 'Edvoura AI Insights', icon: Sparkles },
    { href: '/dash/profile', label: 'Consent & Settings', icon: Shield },
  ];
  const isActive = (href: string) => {
    const [basePath, queryString] = href.split('?');
    if (queryString) {
      if (pathname !== basePath) return false;
      const params = new URLSearchParams(queryString);
      return Array.from(params.entries()).every(([k, v]) => searchParams.get(k) === v);
    }
    if (basePath === '/dash/parent') {
      return pathname === basePath && !searchParams.get('ai-insight');
    }
    return pathname === basePath || pathname.startsWith(`${basePath}/`);
  };
  return (
    <div className="space-y-1.5">
      <p className="mb-2 mt-4 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Parent Workspace</p>
      {parentNav.map((item) => <NavItem key={`${item.href}-${item.label}`} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />)}
    </div>
  );
}

function AdminSidebarNav({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const pathname = usePathname();
  const adminNav = [
    { href: '/dash/admin', label: 'Operational Overview', icon: Activity, superAdminOnly: false },
    { href: '/dash/admin/users', label: 'Users & Roles', icon: UserCog, superAdminOnly: true },
    { href: '/dash/admin/students', label: 'Student Management', icon: Users, superAdminOnly: false },
    { href: '/dash/admin/parents', label: 'Parent Management', icon: Users, superAdminOnly: false },
    { href: '/dash/admin/tutors', label: 'Tutors & Approvals', icon: ShieldCheck, superAdminOnly: false },
    { href: '/dash/admin/academic', label: 'Academic Setup', icon: BookMarked, superAdminOnly: false },
    { href: '/dash/admin/lessons', label: 'Lesson Oversight', icon: BookCheck, superAdminOnly: false },
    { href: '/dash/admin/assignments', label: 'Assignment Oversight', icon: ClipboardCheck, superAdminOnly: false },
    { href: '/dash/admin/engagement', label: 'Engagement & Rewards', icon: Gift, superAdminOnly: false },
    { href: '/dash/admin/finance', label: 'Billing & Revenue', icon: DollarSign, superAdminOnly: false },
    { href: '/dash/admin/finance/plans', label: 'Subscription Plans', icon: CreditCard, superAdminOnly: true },
    { href: '/dash/admin/ai', label: 'AI Control Center', icon: Sparkles, superAdminOnly: false },
    { href: '/dash/admin/notifications', label: 'Notification Center', icon: Bell, superAdminOnly: false },
    { href: '/dash/admin/support', label: 'Support & Moderation', icon: LifeBuoy, superAdminOnly: false },
    { href: '/dash/admin/analytics', label: 'Reports & Analytics', icon: BarChart3, superAdminOnly: false },
    { href: '/dash/admin/audit-logs', label: 'Audit Logs', icon: ClipboardList, superAdminOnly: true },
    { href: '/dash/admin/settings', label: 'Settings', icon: Settings2, superAdminOnly: true },
  ];
  const isActive = (href: string) => {
    if (href === '/dash/admin') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  return (
    <div className="space-y-1.5">
      <p className="mb-2 mt-4 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">{isSuperAdmin ? 'Super Admin Workspace' : 'Admin Workspace'}</p>
      {adminNav.filter((item) => (item.superAdminOnly ? isSuperAdmin : true)).map((item) => <NavItem key={`${item.href}-${item.label}`} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />)}
    </div>
  );
}

function ParentBottomNav() {
  const pathname = usePathname();
  const parentNav = [
    { href: '/dash/parent/children', label: 'Children', icon: Users },
    { href: '/dash/parent/monitor', label: 'Monitor', icon: CalendarClock },
    { href: '/dash/parent/reports', label: 'Reports', icon: Activity },
    { href: '/dash/parent/rewards', label: 'Rewards', icon: Star },
    { href: '/dash/parent/messages', label: 'Messages', icon: MessageCircle },
    { href: '/dash/parent/billing', label: 'Billing', icon: CreditCard },
    { href: '/dash/parent/notifications', label: 'Alerts', icon: Bell },
    { href: '/dash/profile', label: 'Settings', icon: Shield },
  ];
  const isActive = (href: string) => {
    if (href === '/dash/parent') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-dark bg-white py-1.5 lg:hidden">
      <div className="mx-auto flex items-center gap-1 overflow-x-auto hide-scrollbar px-3 pb-1">
        {parentNav.map((item) => (
          <BottomNavItem key={`${item.href}-${item.label}`} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />
        ))}
      </div>
    </nav>
  );
}

function AdminBottomNav({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const pathname = usePathname();
  const adminNav = [
    { href: '/dash/admin', label: 'Overview', icon: Activity, superAdminOnly: false },
    { href: '/dash/admin/users', label: 'Users', icon: UserCog, superAdminOnly: true },
    { href: '/dash/admin/students', label: 'Students', icon: Users, superAdminOnly: false },
    { href: '/dash/admin/tutors', label: 'Tutors', icon: ShieldCheck, superAdminOnly: false },
    { href: '/dash/admin/finance', label: 'Finance', icon: DollarSign, superAdminOnly: false },
    { href: '/dash/admin/ai', label: 'AI', icon: Sparkles, superAdminOnly: false },
    { href: '/dash/admin/support', label: 'Support', icon: LifeBuoy, superAdminOnly: false },
    { href: '/dash/admin/settings', label: 'Settings', icon: Settings2, superAdminOnly: true },
  ];
  const isActive = (href: string) => {
    if (href === '/dash/admin') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-dark bg-white py-1.5 lg:hidden">
      <div className="mx-auto flex items-center gap-1 overflow-x-auto hide-scrollbar px-3 pb-1">
        {adminNav.filter((item) => (item.superAdminOnly ? isSuperAdmin : true)).map((item) => (
          <BottomNavItem key={`${item.href}-${item.label}`} href={item.href} icon={item.icon} label={item.label} active={isActive(item.href)} />
        ))}
      </div>
    </nav>
  );
}

