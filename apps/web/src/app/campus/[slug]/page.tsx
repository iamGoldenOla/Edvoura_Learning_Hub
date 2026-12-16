import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Home,
  Lock,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import GradeClassroomExperience from '@/components/school/GradeClassroomExperience';
import {
  CAMPUS_COMPLEXES,
  CAMPUS_FACILITIES,
  CAMPUS_FACULTY,
  PLOT_STAGE_META,
  SCHOOL_GRADES,
  STUDENT_LAND_PLOTS,
  WING_META,
  getGradeDestinationRoute,
} from '@/lib/school/grades';

const NON_PAGE_CAMPUS_SPORTS_IDS = new Set(['sports-pitch', 'basketball-court']);

export function generateStaticParams() {
  const slugs = new Set<string>([
    ...CAMPUS_COMPLEXES.map((c) => c.id),
    ...SCHOOL_GRADES.map((g) => g.id),
    ...CAMPUS_FACILITIES.filter((f) => !NON_PAGE_CAMPUS_SPORTS_IDS.has(f.id)).map((f) => f.id),
    ...STUDENT_LAND_PLOTS.map((p) => p.id),
  ]);
  return Array.from(slugs).map((slug) => ({ slug }));
}

function BuildingArtwork({
  title,
  subtitle,
  accentColor,
}: {
  title: string;
  subtitle: string;
  accentColor: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-[#0A1628] bg-gradient-to-br from-[#F8F6F1] via-white to-[#EEF4FB] p-6 sm:p-8 shadow-[6px_6px_0_0_#0A1628]">
      <div className="flex items-center justify-between gap-3 mb-4">
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider text-white"
          style={{ backgroundColor: accentColor }}
        >
          <Building2 className="w-3.5 h-3.5" />
          Edvoura Campus Building
        </span>
        <span className="text-xs font-bold text-[#475569]">{subtitle}</span>
      </div>

      <svg viewBox="0 0 420 210" className="w-full h-44 sm:h-52 rounded-2xl bg-[#DCEBFB]/70 border border-[#0A1628]/12" aria-hidden="true">
        <rect x="0" y="165" width="420" height="45" fill="#A9CF9E" />
        <rect x="36" y="72" width="348" height="98" rx="6" fill="#FFFFFF" stroke="#0A1628" strokeWidth="3" />
        <rect x="30" y="58" width="360" height="18" rx="4" fill={accentColor} stroke="#0A1628" strokeWidth="3" />
        <rect x="148" y="34" width="124" height="28" rx="4" fill="#0A1628" />
        <text x="210" y="52" textAnchor="middle" fill="#F5C518" fontSize="11" fontWeight="800" fontFamily="sans-serif">
          {title.toUpperCase()}
        </text>
        {/* Recessed window bays */}
        {[58, 134, 232, 308].map((wx) => (
          <g key={wx}>
            <rect x={wx} y="92" width="54" height="58" rx="4" fill="#BFE2FF" stroke="#1E293B" strokeWidth="2.5" />
            <line x1={wx + 27} y1="92" x2={wx + 27} y2="150" stroke="#1E293B" strokeWidth="2" />
            <line x1={wx} y1="121" x2={wx + 54} y2="121" stroke="#1E293B" strokeWidth="2" />
          </g>
        ))}
        {/* Entrance portal */}
        <rect x="190" y="108" width="40" height="62" rx="4" fill="#0A1628" />
        <rect x="182" y="102" width="56" height="9" rx="2" fill="#F5C518" stroke="#0A1628" strokeWidth="2" />
        <circle cx="24" cy="148" r="14" fill="#2D7A4F" />
        <rect x="21" y="158" width="6" height="14" fill="#7C4A2D" />
        <circle cx="396" cy="148" r="14" fill="#2D7A4F" />
        <rect x="393" y="158" width="6" height="14" fill="#7C4A2D" />
      </svg>
    </div>
  );
}

export default async function CampusBuildingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const complex = CAMPUS_COMPLEXES.find((c) => c.id === slug);
  const grade = SCHOOL_GRADES.find((g) => g.id === slug);
  const facility =
    !complex && !NON_PAGE_CAMPUS_SPORTS_IDS.has(slug)
      ? CAMPUS_FACILITIES.find((f) => f.id === slug)
      : undefined;
  const plot = STUDENT_LAND_PLOTS.find((p) => p.id === slug);

  if (!complex && !grade && !facility && !plot) {
    notFound();
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F8FC] text-[#0A1628] font-body overflow-x-clip">
      <Navbar />

      <main className="flex-1 pt-28 pb-20 px-4 sm:px-8 max-w-6xl mx-auto w-full">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0A1628] hover:text-[#1D4ED8]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Interactive 3D Campus
          </Link>
        </div>

        {/* CAMPUS COMPLEX PAGE (Elementary 1-6, Junior 7-9, Senior 10-12, IGCSE, WAEC, Adult, Staff Quarters, etc.) */}
        {complex && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white mb-2.5"
                  style={{ backgroundColor: complex.accentColor }}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {complex.wingBadge}
                </span>
                <h1
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-3xl sm:text-5xl font-bold text-[#0A1628] leading-[1.08]"
                >
                  {complex.name}
                </h1>
                <p className="mt-3 text-base text-[#334155] leading-relaxed">{complex.summary}</p>
              </div>

              <BuildingArtwork
                title={complex.shortLabel}
                subtitle={complex.wingBadge}
                accentColor={complex.accentColor}
              />

              {complex.gradeNumbers.length > 0 && (
                <section className="rounded-3xl bg-white border-2 border-[#0A1628] p-6 shadow-[4px_4px_0_0_#0A1628]">
                  <h2 className="text-xs font-black uppercase tracking-wider text-[#0A1628] mb-4">
                    Classes Inside This Building
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {complex.gradeNumbers.map((gNum) => {
                      const g = SCHOOL_GRADES.find((item) => item.gradeNumber === gNum);
                      if (!g) return null;
                      return (
                        <Link
                          key={g.id}
                          href={`/campus/${g.id}`}
                          className="p-4 rounded-2xl bg-[#F8F6F1] border border-[#0A1628]/15 hover:border-[#0A1628] transition-all flex items-center justify-between gap-2"
                        >
                          <div>
                            <strong className="block text-sm font-extrabold text-[#0A1628]">
                              Grade {g.gradeNumber} · {g.gemstoneName}
                            </strong>
                            <span className="text-xs text-[#475569]">{g.ageRange} · {g.subjects.slice(0, 2).join(', ')}</span>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#0A1628] shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}

              {complex.id === 'staff-quarters' && (
                <section className="rounded-3xl bg-white border-2 border-[#0A1628] p-6 shadow-[4px_4px_0_0_#0A1628]">
                  <h2 className="text-xs font-black uppercase tracking-wider text-[#0A1628] mb-4">
                    Certified Edvoura Tutors Directory
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CAMPUS_FACULTY.map((tutor) => (
                      <div key={tutor.id} className="p-4 rounded-2xl bg-[#F8F6F1] border border-[#0A1628]/12">
                        <strong className="block text-sm font-extrabold text-[#0A1628]">{tutor.name}</strong>
                        <span className="block text-xs font-bold text-[#475569]">{tutor.title}</span>
                        <span className="block text-[11px] text-[#334155] mt-1">{tutor.subjects.join(' · ')}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {complex.gradeNumbers.length === 0 && complex.id !== 'staff-quarters' && (
                <section className="rounded-3xl bg-white border-2 border-[#0A1628] p-6 shadow-[4px_4px_0_0_#0A1628]">
                  <h2 className="text-xs font-black uppercase tracking-wider text-[#0A1628] mb-3">
                    Programs &amp; Tracks Offered
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {complex.tracks.map((tr) => (
                      <span
                        key={tr}
                        className="px-3.5 py-2 rounded-xl bg-[#F8F6F1] border border-[#0A1628]/15 text-xs font-bold text-[#0A1628]"
                      >
                        {tr}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-3xl bg-[#0A1628] text-white border-2 border-[#0A1628] p-6 sm:p-7 shadow-[8px_8px_0_0_#F5C518] space-y-4">
              <h2
                style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                className="text-2xl font-bold"
              >
                Join {complex.shortLabel}
              </h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Parents registering automatically provision both a Parent Portal and their child&apos;s Student Dashboard. Adult learners and secondary students can sign up directly or sign in.
              </p>
              <div className="space-y-3 pt-1">
                <Link
                  href={complex.gradeNumbers[0] ? `/signup?role=parent&grade=${complex.gradeNumbers[0]}` : '/signup?role=parent'}
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider hover:bg-[#FFD84D] transition-colors"
                >
                  <span>Parent Sign Up (Auto-Creates Student Dashboard)</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <Link
                  href={complex.gradeNumbers[0] ? `/signup?role=student&grade=${complex.gradeNumbers[0]}` : '/signup?role=student'}
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-white/10 border border-white/25 text-white font-bold text-xs hover:bg-white/18 transition-colors"
                >
                  <span>Student / Adult Learner Sign Up</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 rounded-xl border border-white/25 text-white/90 font-bold text-xs hover:border-[#F5C518] transition-colors"
                >
                  <span>Sign In to Existing Portal</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </aside>
          </div>
        )}

        {/* GRADE 1–12 BUILDING PAGE: Opens with Wooden Classroom Door -> Real-Avatar 3D Classroom Tour */}
        {grade && (
          <GradeClassroomExperience
            grade={grade}
            complex={
              CAMPUS_COMPLEXES.find((c) => c.gradeNumbers.includes(grade.gradeNumber)) ??
              CAMPUS_COMPLEXES[0]
            }
            overviewContent={
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2.5">
                      <span
                        className="px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white"
                        style={{ backgroundColor: grade.accentColor }}
                      >
                        Grade {grade.gradeNumber}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white border border-[#0A1628]/15 text-xs font-bold text-[#334155]">
                        {grade.wing} Wing · {grade.ageRange}
                      </span>
                    </div>
                    <h1
                      style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                      className="text-3xl sm:text-5xl font-bold text-[#0A1628] leading-[1.08]"
                    >
                      Grade {grade.gradeNumber} — {grade.gemstoneName} Building
                    </h1>
                    <p className="mt-3 text-base text-[#334155] leading-relaxed">
                      {grade.tagline} {WING_META[grade.wing].subtitle}
                    </p>
                  </div>

                  <BuildingArtwork
                    title={`Grade ${grade.gradeNumber} · ${grade.gemstoneName}`}
                    subtitle={`${grade.wing} Wing (${grade.ageRange})`}
                    accentColor={grade.accentColor}
                  />

                  <section className="rounded-3xl bg-white border-2 border-[#0A1628] p-6 shadow-[4px_4px_0_0_#0A1628]">
                    <div className="flex items-center gap-2 mb-3">
                      <BookOpen className="w-4 h-4 text-[#0A1628]" />
                      <h2 className="text-xs font-black uppercase tracking-wider text-[#0A1628]">
                        Core Subjects &amp; Live Class Formats
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-5">
                      {grade.subjects.map((subj) => (
                        <span
                          key={subj}
                          className="px-3 py-1.5 rounded-xl bg-[#F8F6F1] border border-[#0A1628]/15 text-xs font-bold text-[#0A1628]"
                        >
                          {subj}
                        </span>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-[#F8F6F1] border border-[#0A1628]/12">
                        <div className="flex items-center gap-1.5 font-extrabold text-sm text-[#0A1628]">
                          <Users className="w-4 h-4 text-[#1D4ED8]" />
                          Small-Group Live Class
                        </div>
                        <p className="mt-1.5 text-xs text-[#334155]">{grade.classTypes.group.summary}</p>
                        <p className="mt-2 text-[11px] font-bold text-[#0A1628]">{grade.classTypes.group.scheduleNote}</p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#F8F6F1] border border-[#0A1628]/12">
                        <div className="flex items-center gap-1.5 font-extrabold text-sm text-[#0A1628]">
                          <GraduationCap className="w-4 h-4 text-[#B45309]" />
                          1-on-1 Personal Tutor
                        </div>
                        <p className="mt-1.5 text-xs text-[#334155]">{grade.classTypes.oneOnOne.summary}</p>
                        <p className="mt-2 text-[11px] font-bold text-[#0A1628]">{grade.classTypes.oneOnOne.scheduleNote}</p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-3xl bg-white border-2 border-[#0A1628] p-6">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#0A1628]" />
                        <h2 className="text-xs font-black uppercase tracking-wider text-[#0A1628]">
                          Sample Daily Rhythm
                        </h2>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#475569]">
                        <Calendar className="w-3.5 h-3.5" />
                        {grade.nextIntake}
                      </span>
                    </div>
                    <div className="divide-y divide-[#0A1628]/10">
                      {grade.sampleDay.map((slot) => (
                        <div key={slot.time} className="py-2.5 flex items-baseline gap-3 text-sm">
                          <span
                            className="font-mono text-xs font-extrabold px-2 py-0.5 rounded text-white shrink-0"
                            style={{ backgroundColor: grade.accentColor }}
                          >
                            {slot.time}
                          </span>
                          <span className="font-medium text-[#0A1628]">{slot.activity}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Right Sign-Up / Portal Card */}
                <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-3xl bg-[#0A1628] text-white border-2 border-[#0A1628] p-6 sm:p-7 shadow-[8px_8px_0_0_#F5C518] space-y-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5C518]/20 text-[#F5C518] text-[11px] font-extrabold uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{`Grade ${grade.gradeNumber} Admissions & Portal`}</span>
                    </span>
                    <h2
                      style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                      className="text-2xl sm:text-3xl font-bold mt-3 leading-tight"
                    >
                      Start in Grade {grade.gradeNumber} Today.
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm text-white/80 leading-relaxed">
                      When a parent signs up, Edvoura automatically provisions both your Parent Portal
                      and your child&apos;s personalized Grade {grade.gradeNumber} Student Dashboard.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <Link
                      href={`/signup?role=parent&grade=${grade.gradeNumber}`}
                      className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider hover:bg-[#FFD84D] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Parent Sign Up (Auto-Creates Student Dashboard)
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>

                    <Link
                      href={`/signup?role=student&grade=${grade.gradeNumber}`}
                      className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-white/10 border border-white/25 text-white font-bold text-xs hover:bg-white/18 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-[#F5C518]" />
                        Student Sign Up · Grade {grade.gradeNumber}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>

                    <Link
                      href={getGradeDestinationRoute(grade.gradeNumber)}
                      className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 rounded-xl border border-white/25 text-white/90 font-bold text-xs hover:border-[#F5C518] transition-colors"
                    >
                      <span>Already Enrolled? Sign In to Grade {grade.gradeNumber} Classroom</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>
                  </div>

                  <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-white/75">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#F5C518] shrink-0" />
                      <span>Starting at $20/session · Cambridge, IB, US &amp; WAEC pathways</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#F5C518] shrink-0" />
                      <span>Automatic parent + child progress tracking included</span>
                    </div>
                  </div>
                </aside>
              </div>
            }
          />
        )}

        {/* CAMPUS FACILITY BUILDING PAGE */}
        {facility && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white mb-2.5"
                  style={{ backgroundColor: facility.accentColor }}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {facility.category}
                </span>
                <h1
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-3xl sm:text-5xl font-bold text-[#0A1628] leading-[1.08]"
                >
                  {facility.name}
                </h1>
                <p className="mt-3 text-base text-[#334155] leading-relaxed">{facility.description}</p>
              </div>

              <BuildingArtwork
                title={facility.shortLabel}
                subtitle={facility.status === 'operational' ? 'Open Access' : 'Opening Soon'}
                accentColor={facility.accentColor}
              />

              <div className="rounded-3xl bg-white border-2 border-[#0A1628] p-6 space-y-3">
                <h2 className="text-xs font-black uppercase tracking-wider text-[#0A1628]">
                  What You Can Do Here
                </h2>
                <ul className="space-y-2 text-sm text-[#334155]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      Parents can create a family account that automatically creates their child&apos;s Student Dashboard.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      Adult learners and secondary students can book 1-on-1 live tutoring or launch interactive study rooms.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      Existing students, parents, tutors, and school administrators can sign straight into their role dashboard.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-3xl bg-[#0A1628] text-white border-2 border-[#0A1628] p-6 sm:p-7 shadow-[8px_8px_0_0_#F5C518] space-y-4">
              <h2
                style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                className="text-2xl font-bold"
              >
                Access {facility.shortLabel}
              </h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Sign up as a parent (automatically setting up your child&apos;s Student Dashboard), join as a student or adult learner, or sign in to continue.
              </p>

              <div className="space-y-3 pt-1">
                <Link
                  href="/signup?role=parent"
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider hover:bg-[#FFD84D] transition-colors"
                >
                  <span>Parent Sign Up (Auto-Creates Student Dashboard)</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <Link
                  href="/signup?role=student"
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-white/10 border border-white/25 text-white font-bold text-xs hover:bg-white/18 transition-colors"
                >
                  <span>Student / Adult Learner Sign Up</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                {facility.status === 'operational' && facility.route && (
                  <Link
                    href={facility.route}
                    className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 rounded-xl bg-white text-[#0A1628] font-extrabold text-xs hover:bg-[#F5C518] transition-colors"
                  >
                    <span>Open {facility.shortLabel} Directly</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                )}
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 rounded-xl border border-white/25 text-white/90 font-bold text-xs hover:border-[#F5C518] transition-colors"
                >
                  <span>Sign In to Existing Account</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </aside>
          </div>
        )}

        {/* STUDENT STUDY HOME PAGE */}
        {plot && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white mb-2.5"
                  style={{ backgroundColor: PLOT_STAGE_META[plot.stage].badgeColor }}
                >
                  <Home className="w-3.5 h-3.5" />
                  {plot.stageName}
                </span>
                <h1
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-3xl sm:text-5xl font-bold text-[#0A1628] leading-[1.08]"
                >
                  {plot.label} — Student Study Neighborhood
                </h1>
                <p className="mt-3 text-base text-[#334155] leading-relaxed">
                  {PLOT_STAGE_META[plot.stage].summary}
                </p>
              </div>

              <BuildingArtwork
                title={plot.label}
                subtitle={plot.isPrivate ? 'Private Student Space' : 'Open Student Showcase'}
                accentColor={PLOT_STAGE_META[plot.stage].badgeColor}
              />

              <div className="rounded-2xl bg-white border-2 border-[#0A1628] p-5 flex items-center justify-between text-sm">
                <span className="font-bold text-[#475569]">Access Privacy</span>
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0A1628]">
                  {plot.isPrivate && <Lock className="w-4 h-4 text-amber-600" />}
                  {plot.isPrivate ? 'Private to Student Owner' : 'Open Community Showcase'}
                </span>
              </div>
            </div>

            <aside className="lg:col-span-5 rounded-3xl bg-[#0A1628] text-white border-2 border-[#0A1628] p-6 sm:p-7 shadow-[8px_8px_0_0_#F5C518] space-y-4">
              <h2
                style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                className="text-2xl font-bold"
              >
                Unlock Your Study Home
              </h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Complete lessons and assignments inside the Student Dashboard to grow your personal study space. Parents signing up automatically provision their child&apos;s dashboard.
              </p>
              <Link
                href="/signup?role=parent"
                className="w-full inline-flex items-center justify-between gap-2 px-5 py-3.5 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider hover:bg-[#FFD84D]"
              >
                <span>Parent Sign Up (Creates Student Dashboard)</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
              <Link
                href="/dash/student/garden"
                className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/25 text-white font-bold text-xs hover:bg-white/18"
              >
                <span>Open Student Progression Hub</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
