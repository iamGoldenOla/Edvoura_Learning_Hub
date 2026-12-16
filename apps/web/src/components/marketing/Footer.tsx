import React from 'react';
import Link from 'next/link';

import { siteContact } from '@/lib/site';
import NewsletterSubscription from './NewsletterSubscription';

const platformLinks = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Skill Roadmap', href: '/roadmap' },
  { label: 'Vocabulary Atlas', href: '/vocabulary' },
  { label: 'Pricing', href: '/pricing' },
];

const companyLinks = [
  { label: 'Blog', href: '/blog' },
  { label: 'Careers', href: '/careers' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
];

const supportLinks = [
  { label: 'Help Centre', href: '/help' },
  { label: 'Terms of Service', href: '/terms' },
  { label: 'Student Guide', href: '/guide/student' },
  { label: 'Parent Guide', href: '/guide/parent' },
];

export default function Footer({
  transparentCampus = false,
  showDispatch = true,
}: {
  transparentCampus?: boolean;
  showDispatch?: boolean;
}) {
  return (
    <>
      {/* Dedicated Edvoura Dispatch Section Above Footer */}
      {showDispatch && (
        <section
          className={`relative z-20 border-t py-10 sm:py-12 ${
            transparentCampus
              ? 'bg-[#0A1628]/24 backdrop-blur-[4px] border-white/20'
              : 'bg-[#0A1628] border-white/10'
          }`}
        >
          <div className="w-full px-3 sm:px-5 lg:px-6">
            <NewsletterSubscription variant="footer" source="Global Dispatch Section" />
          </div>
        </section>
      )}

      <footer
        className={`relative z-20 text-white border-t ${
          transparentCampus
            ? 'bg-gradient-to-b from-[#0A1628]/28 via-[#060E1C]/48 to-[#060E1C]/68 backdrop-blur-[4px] border-yellow/30'
            : 'bg-dark border-yellow/20'
        }`}
      >
      <div className="w-full px-3 sm:px-5 lg:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 lg:grid-cols-[1.35fr_0.9fr_0.9fr_0.9fr_1.35fr] lg:gap-8">
          <div className="lg:pr-6">
            <Link href="/" className="group mb-6 flex items-center gap-3 perspective-[1000px]">
              <div className="kinetic-logo relative h-10 w-10 flex-shrink-0">
                <div className="absolute inset-0 rotate-12 rounded-xl bg-yellow shadow-xl transition-transform duration-500 group-hover:rotate-[30deg]" />
                <div className="absolute inset-0 flex items-center justify-center rounded-xl border-2 border-yellow bg-navy transition-transform duration-500 group-hover:rotate-0 -rotate-6">
                  <span className="font-heading text-xl font-black text-yellow">E</span>
                </div>
              </div>

              <div className="flex flex-col -space-y-1.5 pt-1">
                <span className="premium-shimmer-text font-heading text-xl font-black uppercase leading-none tracking-tighter text-white md:text-2xl">
                  EDVOURA
                </span>
                <span className="mt-1 font-heading text-[9px] font-black uppercase leading-none tracking-[0.2em] text-white md:text-[10px]">
                  LEARNING <span className="text-yellow">HUB</span>
                  <span className="text-yellow">.</span>
                </span>
              </div>
            </Link>

            <div className="group relative mb-6 overflow-hidden py-1 pl-4">
              <div className="absolute bottom-0 left-0 top-0 w-1 rounded-full bg-gradient-to-b from-yellow via-white to-yellow" />
              <p className="font-heading text-base sm:text-lg font-black italic leading-snug tracking-wide text-white">
                &ldquo;Where Learners&apos; Dreams
                <br />
                Come True&rdquo;
              </p>
            </div>

            <p className="max-w-[280px] text-sm font-medium leading-relaxed text-white/75">
              A premium global learning ecosystem empowering the next generation of leaders.
            </p>
          </div>

          <div>
            <h4 className="mb-5 text-sm font-bold uppercase tracking-widest text-white/65">Platform</h4>
            <ul className="space-y-3">
              {platformLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-base font-medium text-white/85 transition-colors duration-200 hover:text-yellow">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-5 text-sm font-bold uppercase tracking-widest text-white/65">Company</h4>
            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-base font-medium text-white/85 transition-colors duration-200 hover:text-yellow">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-5 text-sm font-bold uppercase tracking-widest text-white/65">Support</h4>
            <ul className="space-y-3">
              {supportLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-base font-medium text-white/85 transition-colors duration-200 hover:text-yellow">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-5 text-sm font-bold uppercase tracking-widest text-white/65">Contact &amp; Inquiries</h4>
            <ul className="space-y-3 text-sm text-white/90 font-semibold">
              <li className="hover:text-yellow transition-colors duration-200">
                <span className="text-xs uppercase tracking-wider text-yellow font-bold block">General / Admissions</span>
                <a href={`mailto:${siteContact.email.info}`} className="break-all sm:whitespace-nowrap">{siteContact.email.info}</a>
              </li>
              <li className="hover:text-emerald-300 transition-colors duration-200">
                <span className="text-xs uppercase tracking-wider text-emerald-400 font-bold block">Tutor Careers</span>
                <a href={`mailto:${siteContact.email.careers}`} className="break-all sm:whitespace-nowrap">{siteContact.email.careers}</a>
              </li>
              <li className="hover:text-sky-300 transition-colors duration-200">
                <span className="text-xs uppercase tracking-wider text-sky-400 font-bold block">Platform Support</span>
                <a href={`mailto:${siteContact.email.support}`} className="break-all sm:whitespace-nowrap">{siteContact.email.support}</a>
              </li>
              <li className="hover:text-yellow transition-colors duration-200">
                <span className="text-xs uppercase tracking-wider text-yellow font-bold block">Billing &amp; Payments</span>
                <a href={`mailto:${siteContact.email.payment}`} className="break-all sm:whitespace-nowrap">{siteContact.email.payment}</a>
              </li>
              <li className="pt-2.5 border-t border-white/15 hover:text-yellow transition-colors duration-200">
                <a href={`tel:${siteContact.phone.support}`}>Tel: {siteContact.phone.support}</a>
                <span className="text-white/40 mx-1.5">•</span>
                <a href={`tel:${siteContact.phone.secondary}`}>{siteContact.phone.secondary}</a>
              </li>
              <li className="hover:text-sky-300 transition-colors duration-200">
                <a href={siteContact.phone.telegramUrl} target="_blank" rel="noreferrer">Telegram: {siteContact.phone.telegram}</a>
              </li>
              <li className="leading-relaxed text-white/75">{siteContact.address}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-navy-light/30 pt-8 md:flex-row">
          <p className="text-sm text-white/75">© {new Date().getFullYear()} Edvoura Learning Hub. All rights reserved.</p>
          <div className="flex items-center gap-4 text-sm text-white/75">
            <Link href="/credits" className="hover:text-yellow transition-colors">
              Open Source Credits
            </Link>
            <span>•</span>
            <span>{siteContact.domain}</span>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
}
