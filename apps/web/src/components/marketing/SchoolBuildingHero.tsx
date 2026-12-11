import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2, Compass, Globe, Sparkles } from 'lucide-react';

export type BuildingHeroVariant = 'academy' | 'tutoring' | 'admissions' | 'library' | 'administration';

interface BuildingVisualConfig {
  placard: string;
  subPlacard: string;
  accent: string;
  roof: string;
  imageSrc: string;
  imageAlt: string;
  caption: string;
  metricBadge: string;
}

const VARIANT_CONFIG: Record<BuildingHeroVariant, BuildingVisualConfig> = {
  academy: {
    placard: 'CAMPUS MASTERPLAN & ATHLETICS QUAD',
    subPlacard: 'GLOBAL K–12 & ADULT LEARNING',
    accent: '#F5C518',
    roof: '#0A1628',
    imageSrc: '/images/campus/campus-aerial-complex.jpg',
    imageAlt: 'Edvoura multi-wing terraced architectural school campus overlooking running track, basketball court, and swimming pool',
    caption: 'Multi-Wing Campus · Track & Terraced Gardens',
    metricBadge: 'Grades 1–12 · Exam Prep · Adult',
  },
  tutoring: {
    placard: 'STEM & TUTORING PAVILION',
    subPlacard: '1-ON-1 MASTERY · GROUP ASSEMBLY',
    accent: '#38BDF8',
    roof: '#0A1628',
    imageSrc: '/images/campus/campus-stem-pavilion.jpg',
    imageAlt: 'Golden-hour architectural 3D school STEM and tutoring pavilion with brick, glass curtain walls, navy steel framing, and courtyard decks',
    caption: 'Google Meet WebRTC · 3D & VR Science Labs',
    metricBadge: 'Live Diagnostic + 3D Studios',
  },
  admissions: {
    placard: 'ADMISSIONS & TUITION INVESTMENT',
    subPlacard: 'FROM $20/SESSION · WORLDWIDE',
    accent: '#F5C518',
    roof: '#0F766E',
    imageSrc: '/images/campus/campus-pricing-investment.jpg',
    imageAlt: '3D architectural miniature building on green lawn beside growing stacks of gold coins with green sprouts against a sunlit skyline',
    caption: 'Investing in Long-Term Academic Growth',
    metricBadge: '1-on-1 & Group Tracks Included',
  },
  library: {
    placard: 'GRAND ROTUNDA LIBRARY',
    subPlacard: 'CURRICULUM GUIDES · RESEARCH',
    accent: '#C084FC',
    roof: '#0A1628',
    imageSrc: '/images/campus/campus-library-rotunda.jpg',
    imageAlt: 'Curved timber-slatted glass rotunda school library beside reflecting water pond with sky oculus',
    caption: 'LexiCore™ Word Atlas · Curriculum Archive',
    metricBadge: 'Storybooks, Research & Study Science',
  },
  administration: {
    placard: 'BIOPHILIC COURTYARD & CARE DESK',
    subPlacard: 'FAMILY CARE · TUTOR CAREERS',
    accent: '#F5C518',
    roof: '#B45309',
    imageSrc: '/images/campus/campus-biophilic-courtyard.jpg',
    imageAlt: 'Curved sunlit school courtyard with digital smartboards, timber desks, stairs, and planted green roof walkways',
    caption: 'Open Courtyard · Parent & Tutor Concierge',
    metricBadge: 'Replies Within 24 Hours',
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

  // Variant 3: Admissions / Pricing — Symmetrical Elevated Masthead + Wide Architectural Panorama Showcase
  if (variant === 'admissions') {
    return (
      <section className="relative overflow-hidden border-b-4 border-[#0A1628] bg-gradient-to-b from-[#FAF8F2] via-white to-[#EDF4FC] text-[#0A1628] pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(10,22,40,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,22,40,0.04) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="marketing-container relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.14em] bg-[#F5C518] text-[#0A1628] border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628]">
              <Sparkles className="w-3.5 h-3.5" />
              {eyebrow}
            </div>
            <h1
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-3xl sm:text-5xl lg:text-[3.45rem] font-bold tracking-tight leading-[1.06]"
            >
              {title}
            </h1>
            <p className="text-base sm:text-lg text-[#334155] leading-relaxed">{description}</p>
            {actions && <div className="pt-1 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
          </div>

          <div className="relative rounded-[30px] border-[3px] border-[#0A1628] bg-white p-4 sm:p-6 shadow-[12px_12px_0_0_#0A1628]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 relative aspect-square w-full max-w-[360px] mx-auto rounded-[22px] overflow-hidden border-2 border-[#0A1628] shadow-[6px_6px_0_0_#F5C518] bg-[#EEF6FD]">
                <Image
                  src={cfg.imageSrc}
                  alt={cfg.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 360px"
                  className="object-cover object-center"
                />
              </div>

              <div className="md:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#0A1628] border border-[#0A1628]">
                    <Building2 className="w-3.5 h-3.5" />
                    {cfg.placard}
                  </span>
                  <span className="rounded-full bg-[#0A1628] px-3 py-1 text-[11px] font-bold text-white">
                    {cfg.metricBadge}
                  </span>
                </div>

                <h2
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-2xl sm:text-3xl font-bold text-[#0A1628] leading-tight"
                >
                  {cfg.caption}
                </h2>
                <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                  Flexible family plans designed to compound confidence grade after grade — combining private 1-on-1 tutoring with School Assembly, Soft Skills, and Peer Challenge Games.
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-black uppercase tracking-wider text-[#0F766E]">
                    {cfg.subPlacard}
                  </span>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1628] px-4 py-2 text-xs font-black text-[#F5C518] hover:bg-[#1B3461] transition-colors"
                  >
                    Explore 3D Campus <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                {children && <div className="pt-2">{children}</div>}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Variant 4: Grand Library / Blog — Full-Bleed Atmospheric Architecture Backdrop + Glass Rotunda Frame
  if (variant === 'library') {
    return (
      <section className="relative overflow-hidden border-b-4 border-[#0A1628] bg-[#0A1628] text-white pt-28 pb-16 sm:pt-32 sm:pb-24">
        <Image
          src={cfg.imageSrc}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-22"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628] via-[#0A1628]/92 to-[#0A1628]/70" />

        <div className="marketing-container relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.12em] bg-[#F5C518]/20 text-[#F5C518] border border-[#F5C518]/40">
                <Compass className="w-3.5 h-3.5" />
                {eyebrow}
              </div>
              <h1
                style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                className="text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.06]"
              >
                {title}
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">{description}</p>
              {actions && <div className="pt-1 flex flex-wrap items-center gap-3">{actions}</div>}
              {children && <div className="pt-2">{children}</div>}
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[28px] border-[3px] border-white/85 bg-[#0F1E38] p-3 shadow-[12px_12px_0_0_#F5C518]">
                <div className="relative w-full aspect-[16/10] rounded-[20px] overflow-hidden">
                  <Image
                    src={cfg.imageSrc}
                    alt={cfg.imageAlt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 560px"
                    className="object-cover"
                  />
                </div>
                <div className="mt-3 px-2 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black uppercase tracking-wider text-[#F5C518]">{cfg.placard}</span>
                  <Link href="/" className="inline-flex items-center gap-1 font-bold text-white hover:text-[#F5C518]">
                    Walk Into Campus <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Variant 5: Administration / Contact — Image-First Left Courtyard Frame + Floating Badge
  if (variant === 'administration') {
    return (
      <section className="relative overflow-hidden border-b-4 border-[#0A1628] bg-gradient-to-br from-[#FBF8F1] via-white to-[#FEF9E7] text-[#0A1628] pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="marketing-container relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="relative rounded-[30px] border-[3px] border-[#0A1628] bg-white p-3 shadow-[10px_10px_0_0_#F5C518]">
                <div className="relative w-full aspect-[16/10] rounded-[22px] overflow-hidden">
                  <Image
                    src={cfg.imageSrc}
                    alt={cfg.imageAlt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 560px"
                    className="object-cover"
                  />
                </div>
                <div className="mt-3 px-2 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-black text-[#0A1628]">
                    <Globe className="w-4 h-4 text-[#B45309]" />
                    {cfg.caption}
                  </span>
                  <Link href="/" className="inline-flex items-center gap-1 font-extrabold text-[#1D4ED8] hover:underline">
                    Tour Campus <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.12em] bg-[#0A1628] text-[#F5C518]">
                <Building2 className="w-3.5 h-3.5" />
                {eyebrow}
              </div>
              <h1
                style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]"
              >
                {title}
              </h1>
              <p className="text-base sm:text-lg text-[#334155] leading-relaxed">{description}</p>
              <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#0A1628] bg-[#F5C518]/25 px-3.5 py-2 text-xs font-black text-[#0A1628]">
                {cfg.metricBadge} · Direct Support &amp; Tutor Careers
              </div>
              {actions && <div className="pt-1 flex flex-wrap items-center gap-3">{actions}</div>}
              {children && <div className="pt-2">{children}</div>}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Variant 1 ('academy' -> /about) & Variant 2 ('tutoring' -> /services): Distinct Framed Architectural Showcases
  const isAcademy = variant === 'academy';

  return (
    <section
      className={`relative overflow-hidden border-b-4 border-[#0A1628] pt-28 pb-16 sm:pt-32 sm:pb-20 ${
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
          {/* Editorial Column */}
          <div className={`${isAcademy ? 'lg:col-span-6' : 'lg:col-span-6'} space-y-5`}>
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.12em] ${
                dark
                  ? 'bg-[#F5C518]/18 text-[#F5C518] border border-[#F5C518]/30'
                  : 'bg-[#F5C518]/30 text-[#0A1628] border border-[#0A1628]/15'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5C518]" />
              {eyebrow}
            </div>

            <h1
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-3xl sm:text-5xl lg:text-[3.3rem] font-bold tracking-tight leading-[1.07]"
            >
              {title}
            </h1>

            <p className={`text-base sm:text-lg leading-relaxed max-w-2xl ${dark ? 'text-white/85' : 'text-[#334155]'}`}>
              {description}
            </p>

            {actions && <div className="pt-1 flex flex-wrap items-center gap-3">{actions}</div>}
            {children && <div className="pt-2">{children}</div>}
          </div>

          {/* Architectural Campus Showcase Frame */}
          <div className="lg:col-span-6">
            <div
              className={`rounded-[28px] border-[3px] p-3.5 sm:p-4 ${
                dark
                  ? 'bg-[#0F1E38] text-white border-white/85 shadow-[12px_12px_0_0_#F5C518]'
                  : 'bg-white text-[#0A1628] border-[#0A1628] shadow-[12px_12px_0_0_#0A1628]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#0A1628] text-[#F5C518] border border-[#F5C518]/40">
                  <Building2 className="w-3 h-3" />
                  {cfg.placard}
                </span>
                <span className={`text-[10px] font-black uppercase tracking-wider ${dark ? 'text-sky-300' : 'text-[#475569]'}`}>
                  {cfg.metricBadge}
                </span>
              </div>

              <div
                className={`relative w-full overflow-hidden rounded-[20px] border-2 ${
                  isAcademy ? 'aspect-[4/3]' : 'aspect-[16/10]'
                } ${dark ? 'border-white/15' : 'border-[#0A1628]/15'}`}
              >
                <Image
                  src={cfg.imageSrc}
                  alt={cfg.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A1628]/80 via-[#0A1628]/25 to-transparent p-4">
                  <p className="text-xs font-extrabold text-white">{cfg.caption}</p>
                </div>
              </div>

              <div className="mt-3.5 px-1 flex items-center justify-between gap-2 text-xs">
                <span className={`font-bold ${dark ? 'text-slate-300' : 'text-[#475569]'}`}>{cfg.subPlacard}</span>
                <Link
                  href="/"
                  className={`inline-flex items-center gap-1 font-black transition-colors shrink-0 ${
                    dark ? 'text-[#F5C518] hover:text-white' : 'text-[#0A1628] hover:text-[#1D4ED8]'
                  }`}
                >
                  Open 3D Campus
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
