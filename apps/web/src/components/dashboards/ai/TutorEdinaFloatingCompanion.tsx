'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, MessageCircle, Mic, MicOff, Send, Sparkles, Square, Volume2, X } from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import { useSpeechInput } from '@/lib/voice/useSpeechInput';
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
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('General Studies');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const micSpeech = useSpeechInput((transcript) => {
    setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const firstName = viewerName.trim().split(' ')[0] || 'Friend';

  const quickPrompts = useMemo(() => {
    if (learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing') {
      return [
        { label: 'Explain the term Noun', q: 'Explain the term noun', subj: 'English & Reading' },
        { label: 'Sound out "market"', q: 'Break down the word market', subj: 'Phonics & Word Formation' },
        { label: '2 & 3 letter words', q: 'Show me how 2 letter sounds form 3 letter words like cat and sun', subj: 'Phonics & Word Formation' },
      ];
    }
    if (learnerTrack === 'exam_pod') {
      return [
        { label: 'Explain the term Noun', q: 'Explain the term noun', subj: 'English & Reading' },
        { label: 'Fractions & Percentages', q: 'Fractions and percentages exam strategy', subj: 'Mathematics' },
        { label: 'Osmosis & Cells', q: 'Explain Osmosis clearly', subj: 'Sciences' },
      ];
    }
    if (role === 'tutor') {
      return [
        { label: 'Teach Fractions Visually', q: 'Best classroom analogy to teach fractions cleanly', subj: 'Mathematics' },
        { label: 'Phonics Blending Steps', q: 'How to guide learners from 2 letter sounds to 3 letter words', subj: 'Phonics & Word Formation' },
        { label: 'Explain Noun Types', q: 'Explain the term noun cleanly', subj: 'English & Reading' },
      ];
    }
    if (role === 'parent') {
      return [
        { label: 'Support Homework Calmly', q: 'How can I guide my child during reading and math homework?', subj: 'General Studies' },
        { label: 'Explain the term Noun', q: 'Explain the term noun', subj: 'English & Reading' },
      ];
    }
    if (band === '1-3') {
      return [
        { label: '📘 What is a Noun?', q: 'Explain the term noun', subj: 'English & Reading' },
        { label: '🍕 Explain Fractions', q: 'Explain fractions using equal slices', subj: 'Mathematics' },
        { label: '🌿 Photosynthesis', q: 'Explain photosynthesis', subj: 'Sciences' },
      ];
    }
    return [
      { label: 'Explain the term Noun', q: 'Explain the term noun', subj: 'English & Reading' },
      { label: 'Fractions & Ratios', q: 'Explain fractions step by step', subj: 'Mathematics' },
      { label: 'Osmosis & Cells', q: 'Explain osmosis clearly', subj: 'Sciences' },
    ];
  }, [band, learnerTrack, role]);

  const welcomeMessage = useMemo(() => {
    if (learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing') {
      return `Hello ${firstName}! Ask me any word, spelling, or topic below and we will step straight into your Virtual Classroom together.`;
    }
    if (role === 'tutor') {
      return `Hello ${firstName}! I am Tutor Edina. Ask for teaching analogies, concept breakdowns, or worked classroom examples.`;
    }
    if (role === 'parent') {
      return `Hello ${firstName}! I am Tutor Edina. Ask how to support your child's reading, math concepts, or study routine at home.`;
    }
    return `Hello ${firstName}! Ask me any concept (for example: "Explain the term noun") or pick a topic below — I will take you straight into the Virtual Classroom to teach you live!`;
  }, [firstName, learnerTrack, role]);

  const [messages, setMessages] = useState<CompanionMessage[]>([
    { id: 'edina-welcome', sender: 'edina', text: welcomeMessage, spoken: welcomeMessage },
  ]);

  const routeStudentToVirtualClassroom = (topicText: string, subjText: string) => {
    stopGuidanceAudio();
    setSpeakingId(null);
    setOpen(false);
    const params = new URLSearchParams({
      topic: topicText.trim() || 'Explain the term noun',
      subject: subjText || 'General Studies',
    });
    router.push(`/dash/student/virtual-class?${params.toString()}`);
  };

  const askEdina = async (customText?: string, customSubject?: string) => {
    const promptText = (customText ?? question).trim();
    const activeSubject = customSubject ?? subject;
    if (!promptText || loading) return;

    if (role === 'student') {
      if (!customText) setQuestion('');
      routeStudentToVirtualClassroom(promptText, activeSubject);
      return;
    }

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
    } finally {
      setLoading(false);
    }
  };

  if (pathname?.startsWith('/dash/student/virtual-class')) {
    return null;
  }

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
              {role === 'student' ? 'Learn with Tutor Edina' : 'Ask Tutor Edina'}
            </span>
            <span className="block text-[9px] font-bold text-emerald-700 leading-tight">
              ● {role === 'student' ? 'Enter Virtual Class' : 'Live Teaching Guide'}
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

          {role === 'student' && (
            <div className="px-3 pt-2 bg-white border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  routeStudentToVirtualClassroom(
                    question.trim() || 'Explain the term noun',
                    subject
                  )
                }
                className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px] py-2 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Enter Tutor Edina&apos;s Virtual Classroom <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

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
              placeholder={
                role === 'student'
                  ? 'Ask or tap Mic to learn with Edina...'
                  : 'Ask any topic or type a word to break down...'
              }
              className="flex-1 min-w-0 rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold text-dark outline-none focus:border-blue-600"
            />
            {micSpeech.supported && (
              <button
                type="button"
                onClick={micSpeech.toggleListening}
                aria-label="Speak question to Tutor Edina"
                title={micSpeech.isListening ? 'Stop listening' : 'Speak question'}
                className={`px-2.5 py-2 rounded-xl border-2 border-dark font-black text-xs flex items-center justify-center cursor-pointer ${
                  micSpeech.isListening
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-slate-50 hover:bg-amber-50 text-dark'
                }`}
              >
                {micSpeech.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-3.5 py-2 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 text-dark font-black text-xs flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> {role === 'student' ? 'Go' : 'Ask'}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
