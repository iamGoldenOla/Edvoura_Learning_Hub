'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';
import { User } from '@supabase/supabase-js';

import { createClient } from '@/utils/supabase/client';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: '3D Campus', href: '/campus' },
  { label: 'Services', href: '/services' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

const blogSubmenu = [
  { label: 'Blog & Academic Insights', href: '/blog', desc: 'Pedagogy, exam prep guides & learning science' },
  { label: 'About Edvoura', href: '/about', desc: 'Our mission, methodology & Master Tutors' },
  { label: 'Careers & Teach With Us', href: '/careers', desc: 'Join our elite top 3% tutor network ($25–$45/hr)' },
];

const portalLinks = [
  { label: 'Student Portal', role: 'student', icon: 'S', desc: 'Learning and dashboard' },
  { label: 'Tutor Portal', role: 'tutor', icon: 'T', desc: 'Teaching and schedule' },
  { label: 'Parent Portal', role: 'parent', icon: 'P', desc: 'Monitoring and growth' },
];

const servicesSubmenu = [
  { label: 'All Tutoring Services', href: '/services', desc: '1-on-1 personalized global tutoring' },
  { label: 'Curriculum Matrix™', href: '/roadmap', desc: '1,860+ K-12 learning pathways' },
  { label: 'LexiCore™ Word Atlas', href: '/vocabulary', desc: '7,298 illustrated words with audio' },
  { label: 'MathMotion Studio™', href: '/math-studio', desc: '60 FPS interactive visual math proofs' },
  { label: 'STEM MechLab™', href: '/anatomy-lab', desc: 'Physical machines for computing & physics' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [blogOpen, setBlogOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showPromo, setShowPromo] = useState(false);

  useEffect(() => {
    // Keep the immersive 3D campus arrival on '/' unobstructed by popup flyers
    if (typeof window !== 'undefined' && !user && pathname !== '/') {
      const hasSeen = sessionStorage.getItem('edvoura_seen_flyer');
      if (!hasSeen) {
        const timer = setTimeout(() => {
          setShowPromo(true);
        }, 4000);
        return () => clearTimeout(timer);
      }
    }
  }, [user, pathname]);

  const closePromo = () => {
    sessionStorage.setItem('edvoura_seen_flyer', 'true');
    setShowPromo(false);
  };

  useEffect(() => {
    const supabase = createClient();

    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
    };

    void checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setSignInOpen(false);
        setServicesOpen(false);
        setBlogOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    document.body.dataset.mobileMenu = mobileOpen ? 'open' : 'closed';
    return () => {
      delete document.body.dataset.mobileMenu;
    };
  }, [mobileOpen]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const isHomeCampus = pathname === '/campus';

  return (
    <>
      <nav
        className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 border-b ${
          isHomeCampus
            ? scrolled
              ? 'border-white/20 bg-[#0A1628]/44 shadow-[0_10px_32px_rgba(6,14,28,0.28),inset_0_-1px_0_rgba(255,255,255,0.18)] backdrop-blur-md'
              : 'border-white/20 bg-[#0A1628]/24 shadow-[0_8px_28px_rgba(6,14,28,0.18),inset_0_-1px_0_rgba(255,255,255,0.22)] backdrop-blur-md'
            : scrolled
              ? 'border-yellow/15 bg-dark/96 shadow-xl backdrop-blur-xl'
              : 'border-white/10 bg-navy/88 backdrop-blur-xl'
        }`}
      >
        <div className="w-full px-3 sm:px-5 lg:px-6 flex h-16 items-center justify-between gap-2 sm:h-[72px] max-w-full overflow-x-clip">
          <Link
            href="/"
            className="group flex min-w-0 max-w-[calc(100%-4.5rem)] items-center gap-2.5 perspective-[1000px] sm:gap-3"
          >
            <div className="kinetic-logo relative h-8 w-8 flex-shrink-0 sm:h-10 sm:w-10 xl:h-11 xl:w-11">
              <div className="absolute inset-0 rotate-12 rounded-xl bg-yellow shadow-[4px_4px_0px_rgba(0,0,0,0.2)] transition-transform duration-500 group-hover:rotate-[30deg]" />
              <div className="absolute inset-0 flex items-center justify-center rounded-xl border-2 border-yellow bg-navy shadow-xl transition-transform duration-500 group-hover:rotate-0 -rotate-6">
                <span className="font-heading text-base font-black text-yellow sm:text-xl xl:text-2xl">E</span>
              </div>
              <div className="absolute -right-1 -top-1 h-3.5 w-3.5 animate-pulse rounded-full border-2 border-navy bg-success shadow-lg" />
            </div>

            <div className="flex min-w-0 flex-col justify-center">
              <div className="flex min-w-0 items-center gap-2">
                <span className="campus-title-3d premium-shimmer-text font-heading text-[clamp(0.96rem,6.8vw,1.55rem)] font-black leading-none tracking-[-0.045em] uppercase text-white lg:text-[1.6rem] xl:text-[1.8rem]">
                  EDVOURA
                </span>
                <div className="hidden h-[2px] w-4 bg-yellow/50 xl:block xl:w-6" />
              </div>
              <div className="flex min-w-0 flex-col mt-0.5">
                <span className="font-heading text-[7px] font-black leading-none tracking-[0.14em] uppercase text-white shadow-sm sm:text-[9px] xl:text-[10px]">
                  LEARNING <span className="text-yellow">HUB</span>
                  <span className="text-yellow">.</span>
                </span>
                <span className="text-[6.5px] sm:text-[8.5px] font-black uppercase tracking-[0.08em] text-yellow mt-1 leading-none">
                  Where Learners&apos; Dreams Come True
                </span>
              </div>
            </div>
          </Link>

          <div className="hidden items-center gap-3 lg:flex xl:gap-5 shrink-0">
            <div className="flex items-center gap-2.5 xl:gap-4">
              {navLinks.map((link) => {
                if (link.label === 'Services') {
                  return (
                    <div
                      key={link.href}
                      className="relative flex items-center"
                      onMouseEnter={() => setServicesOpen(true)}
                      onMouseLeave={() => setServicesOpen(false)}
                    >
                      <Link
                        href="/services"
                        onClick={() => setServicesOpen(false)}
                        className="flex items-center text-[12px] font-extrabold uppercase tracking-[0.07em] text-white/90 transition-colors duration-200 hover:text-yellow xl:text-[13px] py-1 whitespace-nowrap"
                      >
                        {link.label}
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setServicesOpen((v) => !v);
                        }}
                        aria-label="Toggle Services menu"
                        className="ml-1 p-0.5 text-white/70 hover:text-yellow transition-colors"
                      >
                        <svg
                          className={`h-3 w-3 transition-transform duration-200 ${servicesOpen ? 'rotate-180 text-yellow' : ''}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {servicesOpen && (
                        <div className="absolute left-0 top-full z-30 pt-2">
                          <div className="w-80 rounded-2xl border-2 border-white/20 bg-navy p-3 shadow-[8px_8px_0px_#000] animate-in fade-in slide-in-from-top-1 duration-150">
                            <div className="flex flex-col gap-1">
                              {servicesSubmenu.map((sub) => (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setServicesOpen(false)}
                                  className="group flex flex-col rounded-xl p-2.5 transition-colors hover:bg-white/10"
                                >
                                  <span className="text-xs font-black uppercase tracking-wider text-white group-hover:text-yellow transition-colors">
                                    {sub.label}
                                  </span>
                                  <span className="text-[10px] text-white/60 font-medium">
                                    {sub.desc}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (link.label === 'Blog') {
                  return (
                    <div
                      key={link.href}
                      className="relative flex items-center"
                      onMouseEnter={() => setBlogOpen(true)}
                      onMouseLeave={() => setBlogOpen(false)}
                    >
                      <Link
                        href="/blog"
                        onClick={() => setBlogOpen(false)}
                        className="flex items-center text-[12px] font-extrabold uppercase tracking-[0.07em] text-white/90 transition-colors duration-200 hover:text-yellow xl:text-[13px] py-1 whitespace-nowrap"
                      >
                        {link.label}
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setBlogOpen((v) => !v);
                        }}
                        aria-label="Toggle Blog & Careers menu"
                        className="ml-1 p-0.5 text-white/70 hover:text-yellow transition-colors"
                      >
                        <svg
                          className={`h-3 w-3 transition-transform duration-200 ${blogOpen ? 'rotate-180 text-yellow' : ''}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {blogOpen && (
                        <div className="absolute left-0 top-full z-30 pt-2">
                          <div className="w-72 rounded-2xl border-2 border-white/20 bg-navy p-3 shadow-[8px_8px_0px_#000] animate-in fade-in slide-in-from-top-1 duration-150">
                            <div className="flex flex-col gap-1">
                              {blogSubmenu.map((sub) => (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setBlogOpen(false)}
                                  className="group flex flex-col rounded-xl p-2.5 transition-colors hover:bg-white/10"
                                >
                                  <span className="text-xs font-black uppercase tracking-wider text-white group-hover:text-yellow transition-colors">
                                    {sub.label}
                                  </span>
                                  <span className="text-[10px] text-white/60 font-medium">
                                    {sub.desc}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-[12px] font-extrabold uppercase tracking-[0.07em] text-white/90 transition-colors duration-200 hover:text-yellow xl:text-[13px] whitespace-nowrap"
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="relative flex shrink-0 items-center gap-2 border-l border-white/10 pl-2.5 xl:gap-3 xl:pl-4">
              {user ? (
                <>
                  <Link
                    href="/dash"
                    className="whitespace-nowrap px-2.5 py-2 text-xs xl:text-[13px] font-black uppercase tracking-[0.1em] text-white transition-colors hover:text-yellow"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="whitespace-nowrap rounded-lg border-2 border-white/25 px-3.5 py-1.5 text-xs xl:text-[13px] font-heading font-black uppercase tracking-[0.1em] text-white transition-all hover:border-yellow hover:text-yellow"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 xl:gap-4">
                  <div className="group relative">
                    <button
                      type="button"
                      onClick={() => setSignInOpen((open) => !open)}
                      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs xl:text-[13px] font-heading font-black uppercase tracking-[0.14em] transition-all xl:px-4 cursor-pointer ${
                        isHomeCampus
                          ? `campus-btn-3d ${signInOpen ? 'border-yellow text-yellow' : ''}`
                          : signInOpen
                            ? 'border-2 border-yellow bg-white/5 text-yellow'
                            : 'border-2 border-transparent bg-transparent text-white hover:text-yellow'
                      }`}
                    >
                      Sign In
                      <svg
                        className={`h-3 w-3 transition-transform duration-300 ${signInOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {signInOpen && (
                      <>
                        <button
                          type="button"
                          className="fixed inset-0 z-10"
                          onClick={() => setSignInOpen(false)}
                          aria-label="Close sign in menu"
                        />
                        <div className="reveal-luxury absolute right-0 top-full z-20 mt-3 w-64 animate-in rounded-2xl border-2 border-white/10 bg-navy p-3 shadow-[12px_12px_0px_#000] duration-200 fade-in slide-in-from-top-2">
                          <div className="flex flex-col gap-1">
                            {portalLinks.map((item) => (
                              <Link
                                key={item.role}
                                href={`/login?role=${item.role}`}
                                onClick={() => setSignInOpen(false)}
                                className="group/item flex items-center gap-4 rounded-xl p-3 transition-all hover:bg-white/5"
                              >
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-lg transition-all duration-300 group-hover/item:scale-110 group-hover/item:bg-yellow group-hover/item:text-navy">
                                  {item.icon}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[11px] font-black uppercase tracking-widest text-white transition-colors group-hover/item:text-yellow">
                                    {item.label}
                                  </span>
                                  <span className="text-[9px] font-bold uppercase tracking-tighter text-grey opacity-50">
                                    {item.desc}
                                  </span>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <Link
                    href="/signup"
                    className={
                      isHomeCampus
                        ? 'campus-btn-3d-gold whitespace-nowrap rounded-xl px-3 py-2 text-[11px] xl:text-[13px] font-heading font-black uppercase tracking-[0.08em] xl:px-4 xl:py-2.5'
                        : 'whitespace-nowrap rounded-lg bg-yellow px-3 py-2 text-[11px] xl:text-[13px] font-heading font-black uppercase tracking-[0.08em] text-navy shadow-[4px_4px_0px_rgba(0,0,0,0.5)] transition-all duration-200 hover:translate-x-1 hover:translate-y-1 hover:bg-yellow-light hover:shadow-none active:scale-95 xl:px-4 xl:py-2.5'
                    }
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-white/10 bg-white/5 text-white transition-colors hover:border-yellow hover:text-yellow lg:hidden"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-panel"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-[100] bg-navy/75 backdrop-blur-md">
          <button type="button" className="absolute inset-0" onClick={() => setMobileOpen(false)} aria-label="Close menu overlay" />
          <div
            id="mobile-nav-panel"
            className="absolute right-0 top-0 flex h-full w-[min(88vw,380px)] flex-col border-l-4 border-navy bg-dark px-5 pb-8 pt-5 shadow-[-12px_0_0_#F5C518]"
          >
            <div className="mb-8 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-heading text-xl font-black uppercase tracking-tight text-white">Menu</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-yellow/90">
                  Explore Edvoura
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-white/10 bg-white/5 text-white transition-colors hover:border-yellow hover:text-yellow"
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="mb-6 rounded-2xl border-2 border-white/10 bg-navy px-4 py-3">
              <p className="font-heading text-lg font-black uppercase text-white">Edvoura Learning Hub</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-yellow">
                Where learners&apos; dreams come true
              </p>
            </div>

            <div className="flex flex-1 flex-col overflow-y-auto pr-1">
              <div className="flex flex-col gap-2">
                {navLinks.map((link, i) => (
                  <React.Fragment key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="animate-fade-up rounded-2xl border-2 border-white/10 bg-white/5 px-4 py-3.5 font-heading text-lg font-bold text-white transition-colors hover:border-yellow hover:text-yellow"
                      style={{ animationDelay: `${i * 0.08}s` }}
                    >
                      {link.label}
                    </Link>
                    {link.label === 'Services' && (
                      <div className="ml-4 flex flex-col gap-1.5 border-l-2 border-yellow/40 pl-3">
                        <Link
                          href="/roadmap"
                          onClick={() => setMobileOpen(false)}
                          className="py-1.5 text-xs font-black uppercase tracking-wider text-white/80 hover:text-yellow"
                        >
                          🗺️ Curriculum Matrix™
                        </Link>
                        <Link
                          href="/vocabulary"
                          onClick={() => setMobileOpen(false)}
                          className="py-1.5 text-xs font-black uppercase tracking-wider text-white/80 hover:text-yellow"
                        >
                          📖 LexiCore™ (7,298 Words)
                        </Link>
                        <Link
                          href="/math-studio"
                          onClick={() => setMobileOpen(false)}
                          className="py-1.5 text-xs font-black uppercase tracking-wider text-white/80 hover:text-yellow"
                        >
                          📐 MathMotion Studio™
                        </Link>
                        <Link
                          href="/anatomy-lab"
                          onClick={() => setMobileOpen(false)}
                          className="py-1.5 text-xs font-black uppercase tracking-wider text-white/80 hover:text-yellow"
                        >
                          ⚙️ STEM MechLab™
                        </Link>
                      </div>
                    )}
                    {link.label === 'Blog' && (
                      <div className="ml-4 flex flex-col gap-1.5 border-l-2 border-yellow/40 pl-3">
                        <Link
                          href="/blog"
                          onClick={() => setMobileOpen(false)}
                          className="py-1.5 text-xs font-black uppercase tracking-wider text-white/80 hover:text-yellow"
                        >
                          📰 Blog &amp; Academic Insights
                        </Link>
                        <Link
                          href="/careers"
                          onClick={() => setMobileOpen(false)}
                          className="py-1.5 text-xs font-black uppercase tracking-wider text-white/80 hover:text-yellow"
                        >
                          💼 Careers &amp; Teach With Us
                        </Link>
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-8">
                {!user ? (
                  <>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-grey opacity-80">Portal Selection</p>
                    <div className="grid grid-cols-1 gap-2">
                      {portalLinks.map((item) => (
                        <Link
                          key={item.role}
                          href={`/login?role=${item.role}`}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/5 p-4 transition-all hover:border-yellow"
                        >
                          <span className="text-xl">{item.icon}</span>
                          <span className="text-xs font-black uppercase tracking-widest text-white">{item.label}</span>
                        </Link>
                      ))}
                    </div>
                    <Link
                      href="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="mt-2 w-full rounded-xl bg-yellow px-8 py-4 text-center font-heading font-black uppercase tracking-widest text-navy shadow-[4px_4px_0px_#000] transition-all hover:bg-yellow-light"
                    >
                      Get Started →
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/dash"
                      onClick={() => setMobileOpen(false)}
                      className="w-full rounded-xl bg-yellow px-8 py-4 text-center font-heading font-black uppercase tracking-widest text-navy shadow-[4px_4px_0px_#000] transition-all hover:bg-yellow-light"
                    >
                      Go to Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        void handleSignOut();
                        setMobileOpen(false);
                      }}
                      className="w-full rounded-xl border-2 border-white/10 bg-white/5 px-8 py-4 text-center font-heading font-black uppercase tracking-widest text-white transition-colors hover:border-yellow hover:text-yellow"
                    >
                      Sign Out
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {showPromo && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-navy/80 p-4 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full max-w-[420px] border-8 border-navy bg-white p-4 shadow-[15px_15px_0px_#F5C518] rounded-[2rem] transform rotate-1 animate-in zoom-in-95 duration-300">
            {/* Close Button */}
            <button
              onClick={closePromo}
              className="absolute -right-3 -top-3 z-10 flex h-10 w-10 items-center justify-center rounded-xl border-4 border-navy bg-error text-white shadow-[4px_4px_0px_#0A1628] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_#0A1628] transition-all"
              aria-label="Close promotion"
            >
              <X className="h-5 w-5 stroke-[3px]" />
            </button>

            {/* Flyer Image */}
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border-4 border-navy bg-off-white">
              <Image
                src="/images/flyer.jpg"
                alt="Edvoura Tutoring Service Flyer"
                fill
                className="object-cover"
                priority
              />
            </div>

            {/* CTA Buttons */}
            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/signup"
                onClick={closePromo}
                className="flex w-full items-center justify-center gap-2 bg-yellow text-navy border-4 border-navy font-heading font-black py-4 rounded-xl shadow-[4px_4px_0px_#0A1628] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_#0A1628] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all text-base sm:text-lg uppercase tracking-wider"
              >
                Sign Up Now <ArrowRight className="w-5 h-5" />
              </Link>
              <button
                onClick={closePromo}
                className="text-center font-heading text-[10px] font-black uppercase tracking-widest text-navy/60 hover:text-navy transition-colors py-1"
              >
                No thanks, I will browse first
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
