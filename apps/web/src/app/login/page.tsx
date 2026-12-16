'use client';

import { Suspense, useActionState, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, BookOpen, Phone, Volume2, ShieldCheck } from 'lucide-react';
import { login } from './actions';
import { createClient } from '@/utils/supabase/client';
import { speakGuidanceText } from '@/lib/voice/speak';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '';
  const oauthError = searchParams.get('error');
  const [loginMode, setLoginMode] = useState<'email' | 'pin'>(
    searchParams.get('mode') === 'pin' ? 'pin' : 'email'
  );
  const [state, formAction, isPending] = useActionState(login, null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const [emailVal, setEmailVal] = useState('');
  const [passVal, setPassVal] = useState('');
  const [codeVal, setCodeVal] = useState('');
  const [pinPhone, setPinPhone] = useState('');
  const [pinDigits, setPinDigits] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isPinPending, setIsPinPending] = useState(false);

  const handlePinSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setIsPinPending(true);
    try {
      const res = await fetch('/api/auth/adult-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          phone: pinPhone,
          pin: pinDigits,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        const msg = json.error || 'Could not sign in with your phone and PIN.';
        setPinError(msg);
        speakGuidanceText(msg);
        setIsPinPending(false);
        return;
      }
      speakGuidanceText('Welcome back. Opening your literacy studio now.');
      router.push(json.redirectTo || '/dash/student/literacy');
      router.refresh();
    } catch {
      const msg = 'Network error. Please check your internet and try again.';
      setPinError(msg);
      speakGuidanceText(msg);
      setIsPinPending(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleError(null);
    setIsGooglePending(true);

    const supabase = createClient();
    const redirectTo = new URL('/auth/callback', window.location.origin);

    if (next.startsWith('/')) {
      redirectTo.searchParams.set('next', next);
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectTo.toString(),
      },
    });

    if (error) {
      setGoogleError(error.message);
      setIsGooglePending(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Single Full-Bleed Real Student Photo + Flat Solid Dark-Navy Overlay (Zero Shadows, Zero Gradients) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0A1628] border-r-4 border-[#0A1628] flex-col justify-between p-10">
        <img
          src="/images/hero_student.png"
          alt="Edvoura learner studying comfortably at desk"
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
            Learn. Grow. Excel.
          </h2>
          <p className="text-white/85 text-base leading-relaxed max-w-md">
            Sign in to join your Google Meet classroom, review assignments, and track your weekly progress.
          </p>
        </div>

        <div className="relative z-10 rounded-2xl bg-[#0A1628]/85 border border-white/20 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0A1628] rounded-xl flex items-center justify-center border border-[#F5C518]">
              <BookOpen className="w-5 h-5 text-[#F5C518]" />
            </div>
            <div>
              <p className="text-white text-sm font-bold">Grades 1–12 &amp; Adult Portals</p>
              <p className="text-white/75 text-xs">Dedicated classrooms &amp; live tutoring</p>
            </div>
          </div>
          <span className="bg-[#22C55E] text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full">
            Live
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-between gap-3 mb-10">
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

          <h1 className="font-heading font-extrabold text-navy text-3xl mb-2">Welcome back</h1>
          <p className="text-grey text-sm mb-5">Sign in to continue your learning journey.</p>

          <div
            role="tablist"
            aria-label="Choose sign in method"
            className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-off-white border border-grey-light mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === 'email'}
              onClick={() => setLoginMode('email')}
              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                loginMode === 'email'
                  ? 'bg-navy text-white'
                  : 'text-navy/70 hover:text-navy'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Email &amp; Pass
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === 'pin'}
              onClick={() => {
                setLoginMode('pin');
                speakGuidanceText('Phone voice studio access. Enter your phone number and secret pass numbers.');
              }}
              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                loginMode === 'pin'
                  ? 'bg-navy text-white'
                  : 'text-navy/70 hover:text-navy'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              Audio Studio Access
            </button>
          </div>

          {state?.error && loginMode === 'email' ? (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-xl space-y-1">
              <div>{state.error}</div>
            </div>
          ) : null}

          {pinError && loginMode === 'pin' ? (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-xl">
              {pinError}
            </div>
          ) : null}

          {oauthError ? (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-xl">
              {oauthError}
            </div>
          ) : null}

          {loginMode === 'pin' ? (
            <form onSubmit={handlePinSignIn} className="space-y-5">
              <div className="rounded-xl bg-[#FAF7F0] border-2 border-[#0A1628] p-3.5 flex items-center justify-between gap-3">
                <p className="text-xs font-bold text-[#0A1628] leading-snug">
                  Adult Literacy Guided Sign In
                </p>
                <button
                  type="button"
                  onClick={() =>
                    speakGuidanceText('Enter your phone number in box one, and your secret access numbers in box two, then tap Open My Learning Studio.')
                  }
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A1628] text-[#F5C518] text-xs font-bold"
                >
                  <Volume2 className="w-4 h-4" />
                  Listen
                </button>
              </div>
              <div>
                <label className="block text-sm font-semibold text-navy mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={pinPhone}
                  onChange={(e) => setPinPhone(e.target.value)}
                  placeholder="e.g. 0803 123 4567"
                  className="w-full px-4 py-3.5 rounded-xl border border-grey-light bg-off-white text-navy text-base font-bold focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-navy mb-1.5">Passcode</label>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  required
                  value={pinDigits}
                  onChange={(e) => setPinDigits(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full px-4 py-3.5 rounded-xl border border-grey-light bg-off-white text-navy text-xl font-black tracking-[0.5em] text-center focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20"
                />
              </div>
              <button
                type="submit"
                disabled={isPinPending}
                className="w-full bg-yellow hover:bg-yellow-light text-navy font-heading font-bold py-4 rounded-xl transition-colors text-base disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isPinPending ? 'Opening Studio...' : 'Open My Learning Studio →'}
              </button>
            </form>
          ) : (
            <form action={formAction} className="space-y-5">
            <input type="hidden" name="next" value={next} />
            <div>
              <label className="block text-sm font-semibold text-navy mb-1.5">Email address</label>
              <input
                name="email"
                type="email"
                required
                value={emailVal}
                onChange={(e) => setEmailVal(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-navy mb-1.5">Unique Security Pass Code</label>
              <input
                name="uniqueCode"
                type="text"
                required
                value={codeVal}
                onChange={(e) => setCodeVal(e.target.value.toUpperCase())}
                placeholder="e.g. EDV-JOHN-20260814-1234 or PAR-MARY-20260814-5678"
                className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm font-mono uppercase tracking-wider focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey placeholder:normal-case placeholder:font-sans"
              />
              <p className="text-[11px] font-bold text-grey mt-1">Required security gate code generated at signup.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-navy mb-1.5">Password</label>
              <input
                name="password"
                type="password"
                required
                value={passVal}
                onChange={(e) => setPassVal(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-grey-light bg-off-white text-navy text-sm focus:outline-none focus:border-yellow focus:ring-2 focus:ring-yellow/20 transition-all placeholder:text-grey"
              />
              <div className="mt-2 flex justify-end">
                <Link href="/forgot-password" className="text-xs font-semibold text-yellow hover:text-yellow-dim transition-colors">
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-yellow hover:bg-yellow-light text-navy font-heading font-bold py-3.5 rounded-xl transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isPending ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>
          )}

          {googleError ? (
            <div className="mt-5 rounded-xl border border-error/20 bg-error/10 p-4 text-sm text-error">
              {googleError}
            </div>
          ) : null}

          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-grey-light" />
            <span className="text-xs text-grey font-medium">or</span>
            <div className="flex-1 h-px bg-grey-light" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGooglePending}
            className="w-full border border-grey-light hover:border-navy-light text-navy font-medium py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            {isGooglePending ? 'Redirecting to Google...' : 'Continue with Google'}
          </button>

          <p className="mt-8 text-center text-sm text-grey">
            Don&apos;t have an account?{' '}
            <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'} className="text-yellow font-semibold hover:text-yellow-dim transition-colors">
              Sign up free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LoginPageContent />
    </Suspense>
  );
}
