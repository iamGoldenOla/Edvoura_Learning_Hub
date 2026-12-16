'use client';

import React, { useEffect, useRef, useState } from 'react';

export type CinematicPreset = 'lift' | 'zoom' | 'slide-left' | 'slide-right' | 'flip-up';

interface CinematicRevealProps {
  children: React.ReactNode;
  className?: string;
  preset?: CinematicPreset;
  delayMs?: number;
  threshold?: number;
}

/**
 * Pronounced, GPU-accelerated scroll reveal wrapper with stagger support.
 * Honors prefers-reduced-motion automatically.
 */
export function CinematicReveal({
  children,
  className = '',
  preset = 'lift',
  delayMs = 0,
  threshold = 0.12,
}: CinematicRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold, rootMargin: '0px 0px -48px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  const hiddenTransform =
    preset === 'zoom'
      ? 'translate3d(0, 44px, 0) scale(0.9)'
      : preset === 'slide-left'
      ? 'translate3d(-56px, 24px, 0) scale(0.96)'
      : preset === 'slide-right'
      ? 'translate3d(56px, 24px, 0) scale(0.96)'
      : preset === 'flip-up'
      ? 'perspective(1100px) rotateX(10deg) translate3d(0, 52px, 0) scale(0.95)'
      : 'translate3d(0, 52px, 0) scale(0.96)';

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1) rotateX(0deg)' : hiddenTransform,
        transitionProperty: 'opacity, transform',
        transitionDuration: '850ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        transitionDelay: `${visible ? delayMs : 0}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
}

/**
 * Scroll-scrubbed depth wrapper that glides smoothly as the visitor scrolls down the Hero.
 */
export function CinematicScrollParallax({
  children,
  className = '',
  speed = 0.14,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportMid = window.innerHeight * 0.5;
      const elMid = rect.top + rect.height * 0.5;
      const delta = Math.max(-220, Math.min(220, viewportMid - elMid));
      setOffset(delta * speed);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: `translate3d(0, ${offset.toFixed(1)}px, 0)`,
        transition: 'transform 80ms linear',
      }}
    >
      {children}
    </div>
  );
}
