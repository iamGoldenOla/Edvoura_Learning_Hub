import React from 'react';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';

export type BuildingHeroVariant = 'academy' | 'tutoring' | 'admissions' | 'library' | 'administration';

interface BuildingVisualConfig {
  placard: string;
  subPlacard: string;
  accent: string;
  roof: string;
  highlight: string;
}

const VARIANT_CONFIG: Record<BuildingHeroVariant, BuildingVisualConfig> = {
  academy: {
    placard: 'MAIN GATE & HERITAGE HALL',
    subPlacard: 'GLOBAL K–12 & ADULT LEARNING',
    accent: '#F5C518',
    roof: '#1E293B',
    highlight: '#15803D',
  },
  tutoring: {
    placard: 'TUTORING STUDIOS & ADULT WING',
    subPlacard: '1-ON-1 MASTERY · SMALL COHORTS',
    accent: '#1D4ED8',
    roof: '#0A1628',
    highlight: '#F5C518',
  },
  admissions: {
    placard: 'ADMISSIONS & TUITION HALL',
    subPlacard: 'FROM $20/SESSION · WORLDWIDE',
    accent: '#0F766E',
    roof: '#1E293B',
    highlight: '#F5C518',
  },
  library: {
    placard: 'GRAND LIBRARY & INSIGHTS',
    subPlacard: 'CURRICULUM GUIDES · RESEARCH',
    accent: '#7E22CE',
    roof: '#1E293B',
    highlight: '#F5C518',
  },
  administration: {
    placard: 'ADMINISTRATION & SUPPORT',
    subPlacard: 'FAMILY CARE · TUTOR CAREERS',
    accent: '#B45309',
    roof: '#0A1628',
    highlight: '#F5C518',
  },
};

interface SchoolBuildingHeroProps {
  variant: BuildingHeroVariant;
  eyebrow: string;
  title: string;
  description: string;
  dark?: boolean;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export default function SchoolBuildingHero({
  variant,
  eyebrow,
  title,
  description,
  dark = false,
  actions,
  children,
}: SchoolBuildingHeroProps) {
  const cfg = VARIANT_CONFIG[variant];

  return (
    <section
      className={`relative overflow-hidden border-b border-[#0A1628]/12 pt-28 pb-16 sm:pt-32 sm:pb-20 ${
        dark
          ? 'bg-gradient-to-br from-[#0A1628] via-[#132645] to-[#081222] text-white'
          : 'bg-gradient-to-br from-[#F8F6F1] via-white to-[#EDF4FC] text-[#0A1628]'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage: dark
            ? 'radial-gradient(rgba(245,197,24,0.12) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(10,22,40,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,22,40,0.03) 1px, transparent 1px)',
          backgroundSize: dark ? '28px 28px' : '44px 44px',
        }}
      />

      <div className="marketing-container relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Intro Column */}
          <div className="lg:col-span-7 space-y-5">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.12em] ${
                dark
                  ? 'bg-[#F5C518]/18 text-[#F5C518] border border-[#F5C518]/30'
                  : 'bg-[#F5C518]/25 text-[#0A1628] border border-[#0A1628]/12'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5C518]" />
              {eyebrow}
            </div>

            <h1
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.07]"
            >
              {title}
            </h1>

            <p
              className={`text-base sm:text-lg leading-relaxed max-w-2xl ${
                dark ? 'text-white/85' : 'text-[#334155]'
              }`}
            >
              {description}
            </p>

            {actions && <div className="pt-1 flex flex-wrap items-center gap-3">{actions}</div>}
            {children && <div className="pt-2">{children}</div>}
          </div>

          {/* Crisp Static Architectural School Building Card */}
          <div className="lg:col-span-5">
            <div
              className={`rounded-[26px] border-2 p-5 sm:p-6 ${
                dark
                  ? 'bg-white/96 text-[#0A1628] border-white shadow-[10px_10px_0_0_#F5C518]'
                  : 'bg-white text-[#0A1628] border-[#0A1628] shadow-[10px_10px_0_0_#0A1628]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white"
                  style={{ backgroundColor: cfg.roof }}
                >
                  <Building2 className="w-3 h-3 text-[#F5C518]" />
                  {cfg.placard}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Edvoura Campus
                </span>
              </div>

              <svg
                viewBox="0 0 420 225"
                className="w-full h-44 sm:h-52 rounded-2xl bg-gradient-to-b from-[#DCEBFB] to-[#F3F8FC] border border-[#0A1628]/12"
                aria-hidden="true"
              >
                {/* Ground & Walkway */}
                <rect x="0" y="172" width="420" height="53" fill="#A5CC9B" />
                <polygon points="178,172 242,172 274,225 146,225" fill="#E2E8F0" />

                {/* Architectural Wing Facade */}
                <rect x="44" y="76" width="332" height="100" rx="6" fill="#FFFFFF" stroke="#0A1628" strokeWidth="2.5" />
                <rect x="38" y="62" width="344" height="16" rx="4" fill={cfg.roof} stroke="#0A1628" strokeWidth="2.5" />

                {/* Solar / Upper Clerestory Roofline */}
                <rect x="135" y="34" width="150" height="30" rx="4" fill={cfg.roof} stroke="#0A1628" strokeWidth="2.5" />
                <rect x="150" y="42" width="120" height="14" rx="2" fill="#0A1628" />
                <text x="210" y="52" textAnchor="middle" fill="#F5C518" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
                  {cfg.placard}
                </text>

                {/* Accent Cornice */}
                <rect x="44" y="76" width="332" height="6" fill={cfg.accent} />

                {/* Recessed Mullioned Windows */}
                {[64, 126, 240, 302].map((wx) => (
                  <g key={wx}>
                    <rect x={wx} y="96" width="52" height="58" rx="4" fill="#BFE2FF" stroke="#1E293B" strokeWidth="2.2" />
                    <line x1={wx + 26} y1="96" x2={wx + 26} y2="154" stroke="#1E293B" strokeWidth="1.8" />
                    <line x1={wx} y1="125" x2={wx + 52} y2="125" stroke="#1E293B" strokeWidth="1.8" />
                  </g>
                ))}

                {/* Grand Portal Canopy */}
                <rect x="188" y="112" width="44" height="64" rx="4" fill="#0A1628" />
                <rect x="194" y="118" width="14" height="56" rx="2" fill="#93C5FD" opacity="0.65" />
                <rect x="212" y="118" width="14" height="56" rx="2" fill="#93C5FD" opacity="0.65" />
                <rect x="178" y="104" width="64" height="10" rx="3" fill={cfg.highlight} stroke="#0A1628" strokeWidth="2" />

                {/* Landscaping Trees */}
                <circle cx="24" cy="152" r="15" fill="#2D7A4F" />
                <rect x="21" y="164" width="6" height="14" fill="#7C4A2D" />
                <circle cx="396" cy="152" r="15" fill="#2D7A4F" />
                <rect x="393" y="164" width="6" height="14" fill="#7C4A2D" />

                {/* Walking Learners */}
                <circle cx="190" cy="192" r="4" fill="#0A1628" />
                <rect x="186" y="196" width="8" height="12" rx="2" fill="#1D4ED8" />
                <circle cx="228" cy="195" r="4" fill="#0A1628" />
                <rect x="224" y="199" width="8" height="12" rx="2" fill="#F5C518" />
              </svg>

              <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#475569]">{cfg.subPlacard}</span>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 font-extrabold text-[#0A1628] hover:text-[#1D4ED8] transition-colors shrink-0"
                >
                  3D Campus
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
