'use client';

import { useMemo, useState } from 'react';
import { BookOpen, MessageCircle, Send, Sparkles, Square, Volume2, X } from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import type { LearnerBand } from '@/components/dashboards/BandContext';

interface TutorEdinaFloatingCompanionProps {
  role: 'student' | 'parent' | 'tutor' | 'admin';
  band: LearnerBand;
  learnerTrack?: string | null;
  viewerName: string;
  gradeLabel: string;
}

type CompanionMessage = {
  id: string;
  sender: 'edina' | 'user';
  text: string;
  spoken?: string;
};

export default function TutorEdinaFloatingCompanion({
  role,
  band,
  learnerTrack = null,
  viewerName,
  gradeLabel,
}: TutorEdinaFloatingCompanionProps) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('General Studies');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const firstName = viewerName.trim().split(' ')[0] || 'Friend';

  const quickPrompts = useMemo(() => {
    if (learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing') {
      return [
        { label: 'Sound out "market"', q: 'Break down the word market', subj: 'Reading & Phonics' },
        { label: '2 & 3 letter words', q: 'Show me how 2 letter sounds form 3 letter words like cat and sun', subj: 'Phonics' },
        { label: 'Write a polite message', q: 'Help me write a clear polite work or shop message', subj: 'Writing' },
      ];
    }
    if (learnerTrack === 'exam_pod') {
      return [
        { label: 'WAEC & JAMB Traps', q: 'Fractions and percentages exam traps', subj: 'Mathematics' },
        { label: 'Essay Structure', q: 'How to structure a top-mark WAEC or IGCSE essay', subj: 'English' },
        { label: 'Osmosis & Cells', q: 'Explain Osmosis clearly for Biology exam', subj: 'Biology' },
      ];
    }
    if (role === 'tutor') {
      return [
        { label: 'Teach Fractions Visually', q: 'Best classroom analogy to teach fractions cleanly', subj: 'Mathematics' },
        { label: 'Phonics Blending Steps', q: 'How to guide learners from 2 letter sounds to 3 letter words', subj: 'Literacy' },
        { label: 'Common Science Misconceptions', q: 'What mistakes do pupils make in photosynthesis?', subj: 'Science' },
      ];
    }
    if (role === 'parent') {
      return [
        { label: 'Support Homework Calmly', q: 'How can I guide my child during reading and math homework?', subj: 'Parent Guide' },
        { label: 'Build Reading Fluency', q: 'Daily 10 minute habits to improve reading fluency', subj: 'English' },
      ];
    }
    if (band === '1-3') {
      return [
        { label: '🍕 Explain Fractions', q: 'Explain fractions using pizza slices', subj: 'Mathematics' },
        { label: '🌿 How Plants Eat', q: 'Explain photosynthesis simply for Grade 2', subj: 'Science' },
        { label: '📖 Sound Out Words', q: 'Break down the word family using phonics', subj: 'Reading' },
      ];
    }
    return [
      { label: 'Fractions & Ratios', q: 'Explain fractions and ratios step by step', subj: 'Mathematics' },
      { label: 'Strong Paragraphs', q: 'How to write a clear topic sentence and paragraph', subj: 'English' },
      { label: 'Osmosis & Cells', q: 'Explain osmosis clearly with everyday examples', subj: 'Science' },
    ];
  }, [band, learnerTrack, role]);

  const welcomeMessage = useMemo(() => {
    if (learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing') {
      return `Hello ${firstName}! I am Tutor Edina. Tap any button below or type any word you want to read, spell, or break down from 2-letter and 3-letter sounds.`;
    }
    if (role === 'tutor') {
      return `Hello ${firstName}! I am Tutor Edina. Ask for teaching analogies, remediation tips, worked examples, or use "Draft with Tutor Edina" inside Lesson Notes.`;
    }
    if (role === 'parent') {
      return `Hello ${firstName}! I am Tutor Edina. Ask how to support your child's reading, math concepts, or study routine at home.`;
    }
    return `Hello ${firstName}! I am Tutor Edina. Ask me to explain any topic across Math, English, Science, or Reading step by step!`;
  }, [firstName, learnerTrack, role]);

  const [messages, setMessages] = useState<CompanionMessage[]>([
    { id: 'edina-welcome', sender: 'edina', text: welcomeMessage, spoken: welcomeMessage },
  ]);

  const askEdina = async (customText?: string, customSubject?: string) => {
    const promptText = (customText ?? question).trim();
    const activeSubject = customSubject ?? subject;
    if (!promptText || loading) return;

    if (!customText) setQuestion('');
    setMessages((prev) => [
      ...prev.slice(-14),
      { id: `${Date.now()}-u`, sender: 'user', text: promptText },
    ]);
    setLoading(true);

    try {
      const res = await fetch('/api/edina/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'teach',
          question: promptText,
          subject: activeSubject,
          gradeLevel: gradeLabel,
          learnerTrack: learnerTrack || 'k12_ward',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        answer?: string;
        spokenSummary?: string;
      };
      const answer =
        json.answer ||
        `Let us work through "${promptText}" step by step. Break it into small clear parts and check one step at a time.`;
      const spoken = json.spokenSummary || answer;

      const msgId = `${Date.now()}-e`;
      setMessages((prev) => [
        ...prev.slice(-14),
        { id: msgId, sender: 'edina', text: answer, spoken },
      ]);

      if (learnerTrack === 'adult_literacy') {
        setSpeakingId(msgId);
        speakGuidanceText(spoken, {
          rate: 0.9,
          onDone: () => setSpeakingId((curr) => (curr === msgId ? null : curr)),
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Subtle Bottom-Right Tutor Edina Pill */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask Tutor Edina"
          className="fixed bottom-20 lg:bottom-5 right-4 z-40 inline-flex items-center gap-2.5 rounded-full border-[3px] border-dark bg-white pr-4 pl-1.5 py-1.5 shadow-[4px_4px_0px_#060E1C] hover:translate-y-[-2px] transition-all cursor-pointer"
        >
          <img
            src={TUTOR_EDINA_AVATAR.src}
            alt="Tutor Edina"
            className="w-9 h-9 rounded-full object-cover object-top border-2 border-[#F5C518]"
          />
          <span className="text-left">
            <span className="block text-[11px] font-black text-dark leading-tight">
              Ask Tutor Edina
            </span>
            <span className="block text-[9px] font-bold text-emerald-700 leading-tight">
              ● Live Teaching Guide
            </span>
          </span>
          <MessageCircle className="w-4 h-4 text-blue-700 ml-0.5" />
        </button>
      )}

      {/* Clean Interactive Study Desk Panel */}
      {open && (
        <section
          aria-label="Tutor Edina Study Companion"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[410px] max-h-[82vh] z-50 rounded-[24px] border-[3px] border-dark bg-white shadow-[8px_8px_0px_#060E1C] flex flex-col overflow-hidden"
        >
          <div className="bg-[#0A1628] text-white px-4 py-3 flex items-center justify-between gap-2 border-b-[3px] border-dark">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={TUTOR_EDINA_AVATAR.src}
                alt="Tutor Edina"
                className="w-10 h-10 rounded-full object-cover object-top border-2 border-[#F5C518] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-black text-yellow truncate">Tutor Edina</p>
                <p className="text-[10px] font-bold text-slate-300 truncate">
                  Master Educator · {gradeLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopGuidanceAudio();
                setSpeakingId(null);
                setOpen(false);
              }}
              aria-label="Close Tutor Edina panel"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Subject Picker */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-[10px] font-black uppercase text-slate-500">Subject:</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="text-xs font-extrabold text-dark bg-white border border-slate-300 rounded-lg px-2 py-1 flex-1"
            >
              <option value="General Studies">All Subjects</option>
              <option value="Mathematics">Mathematics</option>
              <option value="English & Reading">English &amp; Reading</option>
              <option value="Phonics & Word Formation">Phonics &amp; Word Formation</option>
              <option value="Sciences">Basic Science / Biology / Chemistry / Physics</option>
              <option value="Writing">Writing &amp; Grammar</option>
            </select>
          </div>

          {/* Conversation History */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAF7F0]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-line border-2 ${
                  m.sender === 'edina'
                    ? 'bg-white border-dark/15 text-dark shadow-sm'
                    : 'bg-[#0A1628] border-[#0A1628] text-white ml-8'
                }`}
              >
                <p>{m.text}</p>
                {m.sender === 'edina' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (speakingId === m.id) {
                        stopGuidanceAudio();
                        setSpeakingId(null);
                      } else {
                        setSpeakingId(m.id);
                        speakGuidanceText(m.spoken || m.text, {
                          rate: 0.94,
                          onDone: () => setSpeakingId((curr) => (curr === m.id ? null : curr)),
                        });
                      }
                    }}
                    className={`mt-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-black cursor-pointer ${
                      speakingId === m.id
                        ? 'bg-rose-100 text-rose-900 hover:bg-rose-200'
                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-950'
                    }`}
                  >
                    {speakingId === m.id ? (
                      <>
                        <Square className="w-3 h-3" /> Stop Speaking
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" /> Listen
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
            {loading && (
              <div className="rounded-2xl bg-white border-2 border-dark/15 p-3 text-xs font-bold text-slate-500">
                Tutor Edina is preparing a clear explanation...
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-200 flex flex-wrap gap-1.5">
            {quickPrompts.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => void askEdina(chip.q, chip.subj)}
                className="inline-flex items-center gap-1 rounded-full border border-dark/25 bg-amber-50 hover:bg-yellow px-2.5 py-1 text-[10px] font-black text-dark cursor-pointer"
              >
                <Sparkles className="w-2.5 h-2.5" /> {chip.label}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askEdina();
            }}
            className="p-3 bg-white border-t-2 border-dark flex gap-2"
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask any topic or type a word to break down..."
              className="flex-1 rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold text-dark outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-3.5 py-2 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 text-dark font-black text-xs flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </form>
        </section>
      )}
    </>
  );
}
