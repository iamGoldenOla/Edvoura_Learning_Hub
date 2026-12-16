'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useActionState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signup } from './actions';
import {
  GraduationCap, Users, BookOpen, Compass,
  ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff,
  Video, Volume2, Phone, Sparkles
} from 'lucide-react';
import { UniqueCodeVerificationGate } from '@/components/ui/UniqueCodeVerificationGate';
import { AvatarPickerGrid } from '@/components/ui/AvatarPickerGrid';
import { EDVOURA_AVATARS } from '@/lib/avatars';
import { speakGuidanceText } from '@/lib/voice/speak';
import {
  CLASS_FORMAT_OPTIONS,
  normalizeClassFormat,
  type ClassFormatPreference,
} from '@/lib/school/classFormat';

type TrackKey = 'parent_k12' | 'exam_prep' | 'adult_literacy' | 'adult_continuing' | 'tutor';

const LEARNING_TRACKS = [
  {
    id: 'parent_k12' as TrackKey,
    role: 'parent',
    learnerTrack: 'k12_ward',
    label: 'Parent Enrolling Child',
    badge: 'Track A · Grades 1–12',
    desc: 'Register your child and unlock their grade-specific 3D classroom & dashboard automatically.',
    icon: Users,
    audioText: 'Track A: Parent enrolling a child in Grades 1 to 12. Register once to unlock your child dashboard.',
  },
  {
    id: 'exam_prep' as TrackKey,
    role: 'student',
    learnerTrack: 'exam_pod',
    label: 'Student · Exam Prep & Pods',
    badge: 'Track B · WAEC / IGCSE / JAMB',
    desc: 'Join a 5–10 peer Exam Pod with timed CBT drills, AI tutoring, and Skill Point leagues.',
    icon: GraduationCap,
    audioText: 'Track B: Student exam preparation. Practise WAEC, NECO, JAMB, IGCSE, Cambridge, and TOEFL with your peer pod.',
  },
  {
    id: 'adult_literacy' as TrackKey,
    role: 'student',
    learnerTrack: 'adult_literacy',
    label: 'Adult Literacy Studio',
    badge: 'Track C · Audio-Guided',
    desc: 'Warm, voice-guided reading, phonics & everyday numbers with gentle guided entry.',
    icon: Volume2,
    audioText: 'Track C: Adult Literacy Studio. Simple guided entry for reading, writing, and everyday numbers with voice assistance on every screen.',
  },
  {
    id: 'adult_continuing' as TrackKey,
    role: 'student',
    learnerTrack: 'adult_continuing',
    label: 'Adult Continuing Study',
    badge: 'Track D · Lifelong & Career',
    desc: 'Flexible self-paced lessons, live cohorts, and practical mastery for working adults.',
    icon: Compass,
    audioText: 'Track D: Adult continuing education for career skills and lifelong learning.',
  },
];

const EXAM_TRACK_OPTIONS = ['WAEC', 'NECO', 'GCE', 'JAMB', 'IGCSE', 'Cambridge', 'TOEFL'];

const studentGrades = Array.from({ length: 12 }, (_, i) => i + 1);

type ParentChildDraft = {
  fullName: string;
  grade: string;
  email: string;
};

const createEmptyParentChild = (): ParentChildDraft => ({
  fullName: '',
  grade: '',
  email: '',
});

function SignupPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '';
  const initialRoleParam = searchParams.get('role') ?? '';
  const initialTrackParam = searchParams.get('track') ?? '';
  const initialGradeParam = (searchParams.get('grade') ?? '').replace(/^grade_/i, '');
  const initialFormatParam = searchParams.get('format') ?? '';
  const validInitialRole = ['student', 'parent', 'tutor'].includes(initialRoleParam) ? initialRoleParam : '';
  const validInitialGrade = studentGrades.some((g) => String(g) === initialGradeParam) ? initialGradeParam : '';

  const initialTrack: TrackKey | '' =
    initialTrackParam === 'adult_literacy'
      ? 'adult_literacy'
      : initialTrackParam === 'adult_continuing'
        ? 'adult_continuing'
        : initialTrackParam === 'exam_prep' || validInitialRole === 'student'
          ? 'exam_prep'
          : validInitialRole === 'parent'
            ? 'parent_k12'
            : validInitialRole === 'tutor'
              ? 'tutor'
              : '';

  const [step, setStep] = useState(1);
  const [selectedTrack, setSelectedTrack] = useState<TrackKey | ''>(initialTrack);
  const [selectedRole, setSelectedRole] = useState(validInitialRole);
  const [selectedGrade, setSelectedGrade] = useState(validInitialGrade);
  const [examTrack, setExamTrack] = useState<string>('WAEC');
  const [audioGuidance, setAudioGuidance] = useState<boolean>(initialTrack === 'adult_literacy');
  const [literacyName, setLiteracyName] = useState('');
  const [literacyPhone, setLiteracyPhone] = useState('');
  const [literacyPin, setLiteracyPin] = useState('');
  const [literacyError, setLiteracyError] = useState<string | null>(null);
  const [isLiteracySubmitting, setIsLiteracySubmitting] = useState(false);
  const [classFormat, setClassFormat] = useState<ClassFormatPreference>(() =>
    initialFormatParam ? normalizeClassFormat(initialFormatParam) : 'both',
  );
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [parentChildrenCount, setParentChildrenCount] = useState(1);
  const [parentChildren, setParentChildren] = useState<ParentChildDraft[]>([
    { fullName: '', grade: validInitialGrade, email: '' },
  ]);
  const [existingChildLinks, setExistingChildLinks] = useState<string[]>(['']);
  const [tutorType, setTutorType] = useState<'class_teacher' | 'subject_teacher' | 'both'>('class_teacher');
  const [tutorGrade, setTutorGrade] = useState<string>('grade_1');
  const [tutorSubjects, setTutorSubjects] = useState<string>('Mathematics, English Studies');
  const [selectedAvatar, setSelectedAvatar] = useState(EDVOURA_AVATARS[1]);
  const [state, formAction, isPending] = useActionState(signup, null);

  const canProceedStep1 = selectedRole !== '' && selectedRole !== 'admin' && selectedTrack !== '';
  const canProceedStep2 = formData.fullName && formData.email && formData.password && formData.password === formData.confirmPassword && formData.password.length >= 6;

  const activeLearnerTrack =
    selectedTrack === 'exam_prep'
      ? 'exam_pod'
      : selectedTrack === 'adult_literacy'
        ? 'adult_literacy'
        : selectedTrack === 'adult_continuing'
          ? 'adult_continuing'
          : 'k12_ward';

  const handleSelectTrack = (track: TrackKey) => {
    setSelectedTrack(track);
    setLiteracyError(null);
    if (track === 'parent_k12') {
      setSelectedRole('parent');
      setAudioGuidance(false);
    } else if (track === 'exam_prep') {
      setSelectedRole('student');
      setAudioGuidance(false);
    } else if (track === 'adult_literacy') {
      setSelectedRole('student');
      setAudioGuidance(true);
      speakGuidanceText('Adult Literacy Studio selected. Tap Continue, then enter your name, phone number, and any 4 secret numbers.');
    } else if (track === 'adult_continuing') {
      setSelectedRole('student');
      if (!selectedGrade) setSelectedGrade('12');
      setAudioGuidance(false);
    } else if (track === 'tutor') {
      setSelectedRole('tutor');
      setAudioGuidance(false);
    }
  };

  const handleLiteracySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLiteracyError(null);
    setIsLiteracySubmitting(true);
    try {
      const res = await fetch('/api/auth/adult-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          fullName: literacyName,
          phone: literacyPhone,
          pin: literacyPin,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        const msg = data.error || 'Could not complete registration. Please check your phone and 4 numbers.';
        setLiteracyError(msg);
        speakGuidanceText(msg);
        setIsLiteracySubmitting(false);
        return;
      }
      speakGuidanceText(`Welcome ${literacyName}! Your reading studio is ready.`);
      router.push(data.redirectTo || '/dash/student/literacy');
      router.refresh();
    } catch {
      const msg = 'Internet connection issue. Please try again.';
      setLiteracyError(msg);
      speakGuidanceText(msg);
      setIsLiteracySubmitting(false);
    }
  };

  const passwordStrength = () => {
    const p = formData.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 6) score++;
    if (p.length >= 10) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return Math.min(score, 4);
  };

  const strengthColors = ['bg-error', 'bg-warning', 'bg-yellow', 'bg-success'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];
  const strength = passwordStrength();

  const updateParentChildrenCount = (nextCount: number) => {
    const safeCount = Math.min(4, Math.max(1, nextCount));
    setParentChildrenCount(safeCount);
    setParentChildren((previous) => {
      if (previous.length === safeCount) return previous;
      if (previous.length > safeCount) return previous.slice(0, safeCount);
      return [...previous, ...Array.from({ length: safeCount - previous.length }, () => createEmptyParentChild())];
    });
  };

  return (
    <div className="min-h-screen flex">
      {state?.pendingVerification && state.uniqueCode ? (
        <UniqueCodeVerificationGate
          fullName={state.fullName || formData.fullName || 'New Member'}
          email={state.email || formData.email}
          role={selectedRole || state.role || 'student'}
          uniqueCode={state.uniqueCode}
          onVerified={() => {
            window.location.href = state.redirectTo || '/dash';
          }}
        />
      ) : null}

      {/* Left Panel — Single Full-Bleed Real Classroom Photo + Flat Solid Dark-Navy Overlay (Zero Shadows, Zero Gradients) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0A1628] border-r-4 border-[#0A1628] flex-col justify-between p-10">
        <img
          src="/images/tutor_session.png"
          alt="Dedicated Edvoura educator leading an interactive classroom"
          className="absolute inset-0 w-full h-full object-cover object-[50%_20%]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[#0A1628]/80" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-10 h-10 bg-[#F5C518] rounded-xl border-2 border-[#0A1628] flex items-center justify-center">
              <span className="text-[#0A1628] font-heading font-black text-xl leading-none">E</span>
            </div>
            <div>
              <span className="block text-white font-heading font-black text-lg tracking-tight leading-none">
                EDVOURA
              </span>
              <span className="block text-[9px] font-heading font-black uppercase tracking-[0.18em] text-[#F5C518] mt-1">
                LEARNING HUB.
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-[#F5C518] text-white hover:text-[#0A1628] border border-white/25 hover:border-[#0A1628] text-xs font-heading font-black uppercase tracking-wider transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>

        <div className="relative z-10 my-auto py-8">
          <h2 className="font-heading font-black text-white text-3xl xl:text-4xl leading-tight mb-4 max-w-md">
            Welcome to Edvoura Learning Hub
          </h2>
          <p className="text-white/85 text-base leading-relaxed max-w-md">
            Live human instruction, structured Grades 1–12 classrooms, Exam Prep Pods, and voice-guided Adult Literacy.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-2.5 text-left">
          <div className="rounded-xl bg-[#0A1628]/85 border border-white/20 p-3">
            <Video className="w-4 h-4 text-[#F5C518] mb-1" />
            <span className="text-white text-xs font-bold block">Live Google Meet</span>
          </div>
          <div className="rounded-xl bg-[#0A1628]/85 border border-white/20 p-3">
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] mb-1" />
            <span className="text-white text-xs font-bold block">Grades 1–12 Track</span>
          </div>
          <div className="rounded-xl bg-[#0A1628]/85 border border-white/20 p-3">
            <Users className="w-4 h-4 text-[#0EA5E9] mb-1" />
            <span className="text-white text-xs font-bold block">Parent Visibility</span>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-lg">
          {/* Mobile Brand + Back Link */}
          <div className="lg:hidden flex items-center justify-between gap-3 mb-8">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 bg-[#F5C518] rounded-lg border-2 border-[#0A1628] flex items-center justify-center">
                <span className="text-[#0A1628] font-heading font-black text-lg leading-none">E</span>
              </div>
              <div>
                <span className="block text-[#0A1628] font-heading font-black text-base tracking-tight leading-none">
                  EDVOURA
                </span>
                <span className="block text-[8px] font-heading font-black uppercase tracking-[0.16em] text-[#D97706] mt-0.5">
                  LEARNING HUB.
                </span>
              </div>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0A1628]/20 text-xs font-bold text-[#0A1628] hover:bg-[#FAF7F0]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
          </div>

          {/* Step Indicator */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2, 3].map((s) => (
              <React.Fragment key={s}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  s < step ? 'bg-success text-white' :
                  s === step ? 'bg-yellow text-navy' :
                  'bg-grey-light text-grey'
                }`}>
                  {s < step ? <CheckCircle2 className="w-4 h-4" /> : s}
                </div>
                {s < 3 && <div className={`flex-1 h-0.5 ${s < step ? 'bg-success' : 'bg-grey-light'}`} />}
              </React.Fragment>
            ))}
            <span className="ml-3 text-xs text-grey font-medium">Step {step} of 3</span>
          </div>

          {state?.error && (
            <div className="mb-6 p-4 bg-error/10 border border-error/20 text-error text-sm rounded-xl">
              {state.error}
            </div>
          )}

          {/* STEP 1: Who is learning today? (4-Track Role-Based Entry) */}
          {step === 1 && (
            <div className="animate-fade-up">
              <div className="flex items-start justify-between gap-3 mb-2">
                <h1 className="font-heading font-extrabold text-navy text-2xl">Who is learning today?</h1>
                <button
                  type="button"
                  onClick={() =>
                    speakGuidanceText('Welcome to Edvoura. Choose Parent enrolling a child, Student Exam Prep, Adult Literacy Studio with voice guidance, or Adult Continuing Study.')
                  }
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-navy/10 hover:bg-yellow/25 text-navy text-[11px] font-bold transition-colors"
                  title="Read options aloud"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Listen
                </button>
              </div>
              <p className="text-grey text-sm mb-6">Pick the track built for your learning goals.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
                {LEARNING_TRACKS.map((track) => {
                  const isSelected = selectedTrack === track.id;
                  const isLiteracy = track.id === 'adult_literacy';
                  return (
                    <div
                      key={track.id}
                      className={`relative rounded-2xl border-2 transition-colors duration-200 ${
                        isSelected
                          ? 'border-[#F5C518] bg-[#FAF7F0]'
                          : isLiteracy
                            ? 'border-[#22C55E] bg-[#ECFDF5]'
                            : 'border-[#E2E8F0] hover:border-[#0A1628] bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectTrack(track.id)}
                        className="w-full p-4 text-left"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isSelected ? 'bg-yellow text-navy' : isLiteracy ? 'bg-emerald-500 text-white' : 'bg-off-white text-navy'
                          }`}>
                            <track.icon className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-navy/5 text-navy">
                            {track.badge}
                          </span>
                        </div>
                        <p className="font-heading font-bold text-navy text-sm pr-6">{track.label}</p>
                        <p className="text-grey text-xs mt-1 leading-snug">{track.desc}</p>
                      </button>

                      {isLiteracy && (
                        <button
                          type="button"
                          aria-label="Hear Adult Literacy voice instructions"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakGuidanceText(track.audioText);
                          }}
                          className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-navy text-yellow text-[10px] font-bold"
                        >
                          <Volume2 className="w-3 h-3" /> Hear Audio
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mb-6 flex items-center justify-between rounded-xl border border-grey-light bg-off-white/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-navy" />
                  <span className="text-xs font-semibold text-navy">Applying to teach on Edvoura?</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTrack('tutor')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                    selectedTrack === 'tutor'
                      ? 'bg-navy text-yellow'
                      : 'bg-white border border-grey-light text-navy hover:border-navy'
                  }`}
                >
                  Tutor Onboarding →
                </button>
              </div>

              <button
                disabled={!canProceedStep1}
                onClick={() => setStep(2)}
                className="w-full bg-yellow hover:bg-yellow-light text-navy font-heading font-bold py-3.5 rounded-xl transition-colors text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2A: Adult Literacy Low-Text Voice + PIN Onboarding */}
          {step === 2 && selectedTrack === 'adult_literacy' && (
            <div className="animate-fade-up">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex items-center gap-1.5 text-xs text-grey hover:text-navy font-medium mb-6 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>

              <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-4 mb-6 flex items-center justify-between gap-3">
                <div>
                  <p className="font-heading font-extrabold text-emerald-950 text-base">Voice Tutor Ready</p>
                  <p className="text-xs text-emerald-900 mt-0.5">No email or hard password needed. Just 3 simple boxes.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakGuidanceText('Box one: write your name. Box two: write your phone number. Box three: pick any 4 secret numbers you remember. Then press Start My Studio.')
                  }
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy text-yellow text-xs font-extrabold shadow"
                >
                  <Volume2 className="w-4 h-4" /> Listen
                </button>
              </div>

              {literacyError && (
                <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                  {literacyError}
                </div>
              )}

              <form onSubmit={handleLiteracySubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-extrabold text-navy mb-1.5">1. Your First Name</label>
                  <input
                    type="text"
                    required
                    value={literacyName}
                    onChange={(e) => setLiteracyName(e.target.value)}
                    placeholder="e.g. Grace"
                    className="w-full px-4 py-3.5 rounded-xl border-2 border-grey-light bg-off-white text-navy text-base font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-extrabold text-navy mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-emerald-600" /> 2. Your Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={literacyPhone}
                    onChange={(e) => setLiteracyPhone(e.target.value)}
                    placeholder="e.g. 0803 123 4567"
                    className="w-full px-4 py-3.5 rounded-xl border-2 border-grey-light bg-off-white text-navy text-base font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-extrabold text-navy mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" /> 3. Pick a Secret Access Passcode
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4}"
                    maxLength={4}
                    required
                    value={literacyPin}
                    onChange={(e) => setLiteracyPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full px-4 py-3.5 rounded-xl border-2 border-grey-light bg-off-white text-navy text-2xl font-black tracking-[0.5em] text-center focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-xs text-grey mt-1">Keep your secret passcode safe — it unlocks your reading lessons.</p>
                </div>

                <button
                  type="submit"
                  disabled={isLiteracySubmitting}
                  className="w-full bg-[#059669] hover:bg-[#047857] text-white font-heading font-extrabold py-4 rounded-xl transition-colors text-base flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isLiteracySubmitting ? 'Preparing Your Studio...' : 'Start My Reading Studio →'}
                </button>
              </form>
            </div>
          )}

          {/* STEP 2: Standard Details */}
          {step === 2 && selectedTrack !== 'adult_literacy' && (
            <div className="animate-fade-up">
              <button onClick={() => setStep(1)} className="flex items-center gap-1.5 text-xs text-grey hover:text-navy font-medium mb-6 transition-colors">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>

              <h1 className="font-heading font-extrabold text-navy text-2xl mb-2">Your details</h1>
              <p className="text-grey text-sm mb-8">Create your Edvoura account.</p>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-navy mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-navy mb-1.5">Email address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-navy mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Minimum 6 characters"
                      className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey pr-12"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-grey hover:text-navy">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {/* Strength bar */}
                  {formData.password && (
                    <div className="mt-2">
                      <div className="flex gap-1">
                        {[0, 1, 2, 3].map((i) => (
                          <div key={i} className={`flex-1 h-1 rounded-full transition-all ${i < strength ? strengthColors[strength - 1] : 'bg-grey-light'}`} />
                        ))}
                      </div>
                      <p className="text-[10px] text-grey mt-1 text-right font-medium">{strength > 0 ? strengthLabels[strength - 1] : ''}</p>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-navy mb-1.5">Confirm Password</label>
                  <input
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="Re-enter your password"
                    className={`w-full px-4 py-3 rounded-xl border bg-off-white text-navy text-sm focus:outline-none focus:ring-2 transition-all placeholder:text-grey ${
                      formData.confirmPassword && formData.confirmPassword !== formData.password
                        ? 'border-error focus:border-error focus:ring-error/20'
                        : 'border-grey-light focus:border-yellow focus:ring-yellow/20'
                    }`}
                  />
                  {formData.confirmPassword && formData.confirmPassword !== formData.password && (
                    <p className="text-[10px] text-error mt-1 font-medium">Passwords do not match</p>
                  )}
                </div>
              </div>

              <button
                disabled={!canProceedStep2}
                onClick={() => setStep(3)}
                className="w-full mt-8 bg-yellow hover:bg-yellow-light text-navy font-heading font-bold py-3.5 rounded-xl transition-colors text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 3: Personalise */}
          {step === 3 && (
            <div className="animate-fade-up">
              <button onClick={() => setStep(2)} className="flex items-center gap-1.5 text-xs text-grey hover:text-navy font-medium mb-6 transition-colors">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>

              <h1 className="font-heading font-extrabold text-navy text-2xl mb-2">Personalise your experience</h1>
              <p className="text-grey text-sm mb-8">
                {selectedRole === 'student' && 'Select your class grade to tailor your student dashboard automatically.'}
                {selectedRole === 'parent' && 'Tell us about your children.'}
                {selectedRole === 'tutor' && 'Tell us about your teaching experience.'}
              </p>

              <form action={formAction}>
                {/* Hidden fields to pass all data to server action */}
                <input type="hidden" name="role" value={selectedRole} />
                <input type="hidden" name="fullName" value={formData.fullName} />
                <input type="hidden" name="email" value={formData.email} />
                <input type="hidden" name="password" value={formData.password} />
                <input type="hidden" name="learnerBand" value="" />
                <input type="hidden" name="learnerTrack" value={activeLearnerTrack} />
                <input type="hidden" name="examTrack" value={selectedTrack === 'exam_prep' ? examTrack : ''} />
                <input type="hidden" name="audioGuidance" value={audioGuidance ? 'true' : 'false'} />
                <input type="hidden" name="selectedGrade" value={selectedGrade} />
                <input type="hidden" name="classFormat" value={classFormat} />
                <input type="hidden" name="parentChildrenJson" value={JSON.stringify(parentChildren)} />
                <input type="hidden" name="parentExistingChildEmailsJson" value={JSON.stringify(existingChildLinks)} />
                <input type="hidden" name="childName" value={parentChildren[0]?.fullName ?? ''} />
                <input type="hidden" name="childGrade" value={parentChildren[0]?.grade ?? ''} />
                <input type="hidden" name="tutorType" value={tutorType} />
                <input type="hidden" name="tutorGrade" value={tutorGrade} />
                <input type="hidden" name="tutorSubjects" value={tutorSubjects} />
                <input type="hidden" name="avatarPath" value={selectedAvatar.src} />
                <input type="hidden" name="avatarConfigJson" value={JSON.stringify({ shirtColor: selectedAvatar.shirtColor, hairColor: selectedAvatar.hairColor, portraitSrc: selectedAvatar.src })} />
                <input type="hidden" name="redirectTo" value={next} />

                {/* Student: Grade selector + Exam Prep Pod choice */}
                {selectedRole === 'student' && (
                  <div className="mb-8 space-y-5">
                    {selectedTrack === 'exam_prep' && (
                      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-950 mb-2">
                          Target Exam Pod (5–10 peers)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {EXAM_TRACK_OPTIONS.map((exam) => (
                            <button
                              key={exam}
                              type="button"
                              onClick={() => setExamTrack(exam)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                                examTrack === exam
                                  ? 'bg-navy text-yellow border-navy shadow-sm'
                                  : 'bg-white text-navy border-grey-light hover:border-navy'
                              }`}
                            >
                              {exam}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">
                        {selectedTrack === 'adult_continuing' ? 'Learning Level Equivalent' : 'Student Grade'}
                      </label>
                      <select
                        name="grade"
                        value={selectedGrade}
                        onChange={(event) => setSelectedGrade(event.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20"
                      >
                        <option value="">Select grade</option>
                        {studentGrades.map((grade) => (
                          <option key={grade} value={String(grade)}>
                            Grade {grade}
                          </option>
                        ))}
                      </select>
                      <p className="mt-2 text-xs text-grey">
                        Grades 1-3 = Explorer, 4-6 = Builder, 7-12 = Achiever.
                      </p>
                    </div>
                  </div>
                )}

                {/* Class Format Selector: 1-on-1, Group, or Both (Every student unlocks School Assembly & Peer Game Rooms) */}
                {(selectedRole === 'student' || selectedRole === 'parent' || selectedRole === 'tutor') && (
                  <div className="mb-8 rounded-2xl border border-navy/15 bg-off-white/70 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-sm font-bold text-navy">
                        {selectedRole === 'tutor' ? 'Teaching Format' : 'Preferred Class Format'}
                      </label>
                      <span className="inline-flex items-center rounded-full bg-yellow/25 px-2.5 py-0.5 text-[10px] font-bold text-navy">
                        Includes School Assembly &amp; Peer Games
                      </span>
                    </div>
                    <p className="text-xs text-grey">
                      {selectedRole === 'tutor'
                        ? 'Choose whether you run 1-on-1 coaching, group cohorts & assemblies, or both.'
                        : 'All learners automatically access the School Assembly, Soft Skills Hall, and Key-Stage Peer Game Rooms.'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {CLASS_FORMAT_OPTIONS.map((opt) => {
                        const isSelected = classFormat === opt.id;
                        const desc =
                          selectedRole === 'parent'
                            ? opt.parentDesc
                            : selectedRole === 'tutor'
                              ? opt.tutorDesc
                              : opt.studentDesc;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setClassFormat(opt.id)}
                            aria-pressed={isSelected}
                            className={`rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-yellow bg-yellow/15 shadow-sm'
                                : 'border-grey-light bg-white hover:border-navy/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="text-xs font-extrabold text-navy">{opt.label}</span>
                            </div>
                            <span className="inline-block rounded bg-navy/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-navy/70 mb-1.5">
                              {opt.badge}
                            </span>
                            <p className="text-[11px] text-grey leading-snug">{desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(selectedRole === 'student' || selectedRole === 'parent' || selectedRole === 'tutor') && (
                  <div className="mb-8">
                    <AvatarPickerGrid
                      selectedSrc={selectedAvatar.src}
                      onSelect={setSelectedAvatar}
                      title={
                        selectedRole === 'parent'
                          ? 'Pick Your Parent Portrait Avatar'
                          : selectedRole === 'tutor'
                            ? 'Pick Your Faculty Portrait Avatar'
                            : 'Pick Your Classroom Avatar'
                      }
                      subtitle={
                        selectedRole === 'parent'
                          ? 'Choose the portrait shown on your Parent Portal (you can update this anytime in Consent & Settings).'
                          : 'Your avatar sits at your 3D classroom desk and appears beside your name.'
                      }
                    />
                  </div>
                )}

                {/* Parent: Children info */}
                {selectedRole === 'parent' && (
                  <div className="space-y-5 mb-8">
                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">Number of children</label>
                      <select
                        name="childrenCount"
                        value={String(parentChildrenCount)}
                        onChange={(event) => updateParentChildrenCount(Number.parseInt(event.target.value, 10) || 1)}
                        className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20"
                      >
                        <option value="1">1 child</option>
                        <option value="2">2 children</option>
                        <option value="3">3 children</option>
                        <option value="4">4 children</option>
                      </select>
                    </div>
                    {parentChildren.map((child, index) => (
                      <div key={`child-${index}`} className="rounded-xl border border-grey-light p-4 bg-off-white/60 space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-grey">Child {index + 1}</p>
                        <div>
                          <label className="block text-sm font-semibold text-navy mb-1.5">Child&apos;s name</label>
                          <input
                            type="text"
                            value={child.fullName}
                            onChange={(event) =>
                              setParentChildren((previous) =>
                                previous.map((entry, entryIndex) =>
                                  entryIndex === index ? { ...entry, fullName: event.target.value } : entry,
                                ),
                              )
                            }
                            placeholder="Enter child's name"
                            className="w-full px-4 py-3 rounded-xl border border-grey-light bg-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-navy mb-1.5">Child&apos;s grade</label>
                          <select
                            value={child.grade}
                            onChange={(event) =>
                              setParentChildren((previous) =>
                                previous.map((entry, entryIndex) =>
                                  entryIndex === index ? { ...entry, grade: event.target.value } : entry,
                                ),
                              )
                            }
                            className="w-full px-4 py-3 rounded-xl border border-grey-light bg-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20"
                          >
                            <option value="">Select grade</option>
                            {Array.from({ length: 12 }, (_, i) => (
                              <option key={i + 1} value={String(i + 1)}>
                                Grade {i + 1}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-navy mb-1.5">
                            Child&apos;s existing account email (optional)
                          </label>
                          <input
                            type="email"
                            value={child.email}
                            onChange={(event) =>
                              setParentChildren((previous) =>
                                previous.map((entry, entryIndex) =>
                                  entryIndex === index ? { ...entry, email: event.target.value } : entry,
                                ),
                              )
                            }
                            placeholder="child@example.com"
                            className="w-full px-4 py-3 rounded-xl border border-grey-light bg-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
                          />
                        </div>
                      </div>
                    ))}

                    <div className="rounded-xl border border-grey-light p-4 bg-off-white/40 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-grey">
                        Link Existing Child Account (Optional)
                      </p>
                      <p className="text-xs text-grey">
                        If your child already has a student account, add their email here so your parent account can link on first login.
                      </p>
                      {existingChildLinks.map((email, index) => (
                        <input
                          key={`existing-child-${index}`}
                          type="email"
                          value={email}
                          onChange={(event) =>
                            setExistingChildLinks((prev) =>
                              prev.map((entry, entryIndex) =>
                                entryIndex === index ? event.target.value : entry,
                              ),
                            )
                          }
                          placeholder={`Existing child email ${index + 1}`}
                          className="w-full px-4 py-3 rounded-xl border border-grey-light bg-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
                        />
                      ))}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExistingChildLinks((prev) => (prev.length >= 4 ? prev : [...prev, '']))
                          }
                          className="rounded-lg border border-grey-light px-3 py-2 text-xs font-semibold text-navy hover:bg-white"
                        >
                          Add Another Email
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExistingChildLinks((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
                          }
                          className="rounded-lg border border-grey-light px-3 py-2 text-xs font-semibold text-grey hover:bg-white"
                        >
                          Remove Last
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tutor: Experience & Teaching Role */}
                {selectedRole === 'tutor' && (
                  <div className="space-y-5 mb-8">
                    <div className="p-4 rounded-xl border border-navy/20 bg-yellow/10 space-y-3">
                      <label className="block text-sm font-bold text-navy">Teacher Assignment Role</label>
                      <p className="text-xs text-grey">Specifies which lesson notes & curriculum subjects you have authorization to manage.</p>
                      
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'class_teacher', label: 'Class Teacher', desc: 'Grade Level Only' },
                          { id: 'subject_teacher', label: 'Subject Teacher', desc: 'Specific Subjects' },
                          { id: 'both', label: 'Both Roles', desc: 'Grade & Subject' },
                        ].map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setTutorType(item.id as any)}
                            className={`p-2.5 rounded-lg border text-center transition-all ${
                              tutorType === item.id
                                ? 'border-yellow bg-yellow font-bold text-navy shadow-sm'
                                : 'border-grey-light bg-white text-navy hover:border-navy-light'
                            }`}
                          >
                            <div className="text-xs">{item.label}</div>
                            <div className="text-[9px] opacity-75 font-normal">{item.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {(tutorType === 'class_teacher' || tutorType === 'both') && (
                      <div>
                        <label className="block text-sm font-semibold text-navy mb-1.5">Assigned Class Grade</label>
                        <select
                          value={tutorGrade}
                          onChange={(e) => setTutorGrade(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20"
                        >
                          <option value="grade_1">Primary 1 (Grade 1)</option>
                          <option value="grade_2">Primary 2 (Grade 2)</option>
                          <option value="grade_3">Primary 3 (Grade 3)</option>
                          <option value="grade_4">Primary 4 (Grade 4)</option>
                          <option value="grade_5">Primary 5 (Grade 5)</option>
                          <option value="grade_6">Primary 6 (Grade 6)</option>
                          <option value="grade_7">JSS 1 (Grade 7)</option>
                          <option value="grade_8">JSS 2 (Grade 8)</option>
                          <option value="grade_9">JSS 3 (Grade 9)</option>
                          <option value="grade_10">SS 1 (Grade 10)</option>
                          <option value="grade_11">SS 2 (Grade 11)</option>
                          <option value="grade_12">SS 3 (Grade 12)</option>
                        </select>
                      </div>
                    )}

                    {(tutorType === 'subject_teacher' || tutorType === 'both') && (
                      <div>
                        <label className="block text-sm font-semibold text-navy mb-1.5">Assigned Subject(s)</label>
                        <input
                          type="text"
                          value={tutorSubjects}
                          onChange={(e) => setTutorSubjects(e.target.value)}
                          placeholder="e.g. Mathematics, Physics, Chemistry, English"
                          className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
                        />
                        <p className="text-[10px] text-grey mt-1">Separate multiple subjects with commas (e.g. Chemistry, Physics, Further Mathematics)</p>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">Highest qualification</label>
                      <select name="qualification" className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20">
                        <option value="">Select qualification</option>
                        <option value="bsc">B.Sc / B.A</option>
                        <option value="msc">M.Sc / M.A</option>
                        <option value="phd">Ph.D</option>
                        <option value="pgde">PGDE</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">Years of experience</label>
                      <input name="experience" type="number" min="0" aria-label="e.g. 5" placeholder="e.g. 5" className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">Brief bio</label>
                      <textarea name="bio" rows={3} placeholder="Tell students and parents about yourself..." className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey resize-none" />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isPending || (selectedRole === 'student' && !selectedGrade)}
                  className="w-full bg-yellow hover:bg-yellow-light text-navy font-heading font-bold py-3.5 rounded-xl transition-colors text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending ? 'Saving account...' : 'Save and Go to Dashboard ->'}
                </button>
              </form>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-grey">
            Already have an account?{' '}
            <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="text-yellow font-semibold hover:text-yellow-dim transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SignupPageContent />
    </Suspense>
  );
}
