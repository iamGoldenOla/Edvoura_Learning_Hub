'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquare, Send, X, Sparkles, ChevronRight, Phone } from 'lucide-react';
import { siteContact } from '@/lib/site';
import QuickTrialModal from './QuickTrialModal';

interface ChatMsg {
  id: string;
  sender: 'advisor' | 'user';
  text: string;
  ctaHref?: string;
  ctaLabel?: string;
}

const INITIAL_MESSAGES: ChatMsg[] = [
  {
    id: 'greet-1',
    sender: 'advisor',
    text: "Hello! I'm Coach Tunde, your Edvoura Advisor. Ask me any question right here, or switch to WhatsApp or Telegram anytime!",
  },
];

function buildAdvisorReply(input: string): Omit<ChatMsg, 'id' | 'sender'> {
  const q = input.toLowerCase();
  if (q.includes('price') || q.includes('cost') || q.includes('pay') || q.includes('plan')) {
    return {
      text: 'Plans start from $20/session for tailored 1-on-1 coaching, and include School Assembly & Peer Game Rooms.',
      ctaHref: '/pricing',
      ctaLabel: 'View Pricing Plans →',
    };
  }
  if (q.includes('adult') || q.includes('pin') || q.includes('literacy')) {
    return {
      text: 'Adult Literacy Studio uses just your Name, Phone Number, and a 4-digit PIN — with step-by-step voice guidance.',
      ctaHref: '/signup?track=adult_literacy',
      ctaLabel: 'Start Audio + PIN Studio →',
    };
  }
  if (q.includes('exam') || q.includes('waec') || q.includes('jamb') || q.includes('igcse') || q.includes('pod')) {
    return {
      text: 'Exam Prep Students (WAEC, NECO, JAMB, IGCSE, Cambridge, TOEFL) join interactive 5–10 peer Pods with live AI Tutor coaching & Skill Points.',
      ctaHref: '/signup?track=exam_prep',
      ctaLabel: 'Join Exam Prep Pod →',
    };
  }
  if (q.includes('parent') || q.includes('child') || q.includes('grade') || q.includes('sign')) {
    return {
      text: "Choose 'Parent Enrolling Child' in our 4-track signup to auto-create your child's Grade 1–12 dashboard and switch with one click.",
      ctaHref: '/signup?role=parent',
      ctaLabel: 'Register Child →',
    };
  }
  return {
    text: 'We support 1-on-1 tutoring, Exam Prep Pods, and Voice-Guided Adult Literacy. Would you prefer chatting directly with a live coordinator on WhatsApp or Telegram below?',
  };
}

function ScholarAvatarSvg() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id="avatarGlow" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#060E1C" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="url(#avatarGlow)" />
      {/* Yellow scholar collar/shoulders */}
      <path d="M13 58c3-11 11-16 19-16s16 5 19 16" fill="#F5C518" />
      <path d="M25 42l7 7 7-7" fill="#FFFFFF" />
      {/* Warm face */}
      <circle cx="32" cy="30" r="11.5" fill="#C68652" />
      {/* Eyes & friendly smile */}
      <circle cx="27.8" cy="29.5" r="1.4" fill="#060E1C" />
      <circle cx="36.2" cy="29.5" r="1.4" fill="#060E1C" />
      <path d="M28 34c2.4 2.4 5.6 2.4 8 0" stroke="#060E1C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* Mortarboard graduation cap */}
      <polygon points="32,11 49,18 32,24 15,18" fill="#0F172A" stroke="#F5C518" strokeWidth="1.3" />
      <rect x="23" y="20" width="18" height="4.5" rx="2" fill="#1E293B" />
      <line x1="46" y1="19" x2="48" y2="27" stroke="#F5C518" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="48" cy="28" r="2.1" fill="#FF4757" />
      {/* Live audio headset mic */}
      <path d="M20.5 31v4c0 3 2.5 4.8 6 4.8" stroke="#38BDF8" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="20.5" cy="30" r="2.5" fill="#38BDF8" />
    </svg>
  );
}

export default function FloatingQuickChat() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Hide inside authenticated /dash/* routes
  if (pathname?.startsWith('/dash')) {
    return null;
  }

  const isAuthPage = pathname === '/login' || pathname === '/signup';

  const sendMessage = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    setInputText('');

    const userMsg: ChatMsg = { id: `u-${Date.now()}`, sender: 'user', text: clean };
    const replySpec = buildAdvisorReply(clean);
    const botMsg: ChatMsg = {
      id: `a-${Date.now() + 1}`,
      sender: 'advisor',
      ...replySpec,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  return (
    <>
      <div
        className={`fixed z-40 flex flex-col items-end ${
          isAuthPage ? 'bottom-3 right-3' : 'bottom-4 right-4 sm:bottom-5 sm:right-5'
        }`}
      >
        {/* Interactive Chat & Channel Drawer */}
        {isOpen && (
          <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[350px] rounded-3xl border-[3px] border-navy bg-white shadow-[8px_8px_0px_#060E1C] overflow-hidden animate-in slide-in-from-bottom-3 duration-200 text-navy font-sans">
            {/* Advisor Header */}
            <div className="bg-navy text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full border-2 border-yellow overflow-hidden shrink-0">
                  <ScholarAvatarSvg />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      Edvoura Advisor
                    </span>
                  </div>
                  <h4 className="font-heading font-extrabold text-sm leading-tight truncate">
                    Chat Live with Edvoura
                  </h4>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                aria-label="Close chat assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct Conversation Thread */}
            <div ref={scrollRef} className="h-52 overflow-y-auto bg-slate-50 p-3 space-y-2.5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed font-medium ${
                      msg.sender === 'user'
                        ? 'bg-navy text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-navy rounded-bl-sm shadow-sm'
                    }`}
                  >
                    {msg.text}
                    {msg.ctaHref && msg.ctaLabel && (
                      <Link
                        href={msg.ctaHref}
                        onClick={() => setIsOpen(false)}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-yellow px-2.5 py-1 text-[11px] font-black text-navy hover:brightness-105"
                      >
                        {msg.ctaLabel}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
              {['Grades 1–12', 'Exam Pods', 'Adult PIN', 'Pricing'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip)}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-yellow/30 text-[10px] font-extrabold text-navy transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Direct Input Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(inputText);
              }}
              className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your question..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:outline-none focus:border-navy"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="w-9 h-9 rounded-xl bg-navy text-yellow flex items-center justify-center shrink-0 hover:brightness-110"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {/* WhatsApp & Telegram Direct Handoff Strip */}
            <div className="bg-[#F8FAFC] border-t border-slate-200 px-3 py-2.5 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 text-center">
                Prefer WhatsApp or Telegram? Continue there:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/${siteContact.phone.whatsappIntl}?text=${encodeURIComponent(
                    "Hello Edvoura! I'd like help choosing a learning track."
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-500 hover:bg-emerald-600 text-white py-2 text-[11px] font-black transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" /> WhatsApp
                </a>
                <a
                  href={siteContact.phone.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-sky-600 bg-sky-500 hover:bg-sky-600 text-white py-2 text-[11px] font-black transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Telegram
                </a>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setTrialModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 border-navy bg-yellow hover:bg-yellow/90 font-heading font-black text-[11px] uppercase tracking-wider"
              >
                <Sparkles className="w-3.5 h-3.5 text-navy" />
                <span>Book Free Trial</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Compact Circular Illustrated Avatar Trigger (zero layout obstruction!) */}
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`group relative rounded-full border-[3px] border-navy bg-yellow shadow-[3px_3px_0px_#060E1C] hover:-translate-y-0.5 active:translate-y-0 transition-transform overflow-visible cursor-pointer ${
            isAuthPage ? 'w-12 h-12' : 'w-13 h-13 sm:w-14 sm:h-14'
          }`}
          aria-label="Chat live with Edvoura or open WhatsApp and Telegram"
          title="Ask Edvoura · Chat / WhatsApp / Telegram"
        >
          <div className="w-full h-full rounded-full overflow-hidden">
            <ScholarAvatarSvg />
          </div>
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 border-2 border-navy rounded-full animate-pulse" />
          <span className="hidden sm:block pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-navy text-yellow px-3 py-1 text-[11px] font-extrabold border border-yellow/40 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
            Ask Edvoura
          </span>
        </button>
      </div>

      <QuickTrialModal
        isOpen={trialModalOpen}
        onClose={() => setTrialModalOpen(false)}
      />
    </>
  );
}
