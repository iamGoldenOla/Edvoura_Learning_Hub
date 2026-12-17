'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  Flame,
  Hammer,
  Hand,
  HelpCircle,
  Layers,
  LogOut,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  NotebookPen,
  Play,
  Send,
  Smile,
  Sparkles,
  Square,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EDVOURA_AVATARS,
  TUTOR_EDINA_AVATAR,
  getDefaultAvatar,
} from '@/lib/avatars';
import {
  buildCuratedVirtualLesson,
  type EdinaVirtualLesson,
  type LearningStyleId,
} from '@/lib/edina/virtualLessonEngine';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import { useSpeechInput } from '@/lib/voice/useSpeechInput';

type ScreenGate = 'style_pick' | 'style_confirm' | 'session_plan' | 'classroom';

type ClassroomStopId =
  | 'welcome'
  | 'walkthrough'
  | 'visual'
  | 'reading'
  | 'practical'
  | 'roundup'
  | 'qa';

type ClassroomStopSpec = {
  id: ClassroomStopId;
  code: string;
  title: string;
  minutes: number;
  summary: string;
  alwaysOn?: boolean;
};

const ALL_STOPS: ClassroomStopSpec[] = [
  {
    id: 'welcome',
    code: '01 Intro',
    title: 'Welcome',
    minutes: 2,
    summary: 'Tutor Edina greets you and explains what today’s concept means.',
    alwaysOn: true,
  },
  {
    id: 'walkthrough',
    code: '02 Slides',
    title: 'The Walkthrough',
    minutes: 5,
    summary: 'Step-by-step whiteboard slides with crystal-clear worked examples.',
  },
  {
    id: 'visual',
    code: '03 Visuals',
    title: 'Watch It Happen',
    minutes: 4,
    summary: 'Break the concept into visual building blocks you can tap to hear.',
  },
  {
    id: 'reading',
    code: '04 Read',
    title: 'A Short Read',
    minutes: 3,
    summary: 'Focused reading summary followed by an instant mastery check.',
  },
  {
    id: 'practical',
    code: '05 Practical',
    title: 'The Lab',
    minutes: 5,
    summary: 'Apply the concept yourself and let Tutor Edina review your answer.',
  },
  {
    id: 'roundup',
    code: '06 Round-Up',
    title: 'The Round-Up',
    minutes: 2,
    summary: 'Closing spoken summary locking in the big takeaways.',
    alwaysOn: true,
  },
  {
    id: 'qa',
    code: '07 Q&A',
    title: 'Ask Anything',
    minutes: 3,
    summary: 'Ask Tutor Edina any follow-up question right inside the classroom.',
    alwaysOn: true,
  },
];

const LEARNING_STYLES: Array<{
  id: LearningStyleId;
  name: string;
  tagline: string;
  quote: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  speed: number;
  depth: number;
  practice: number;
  icon: typeof Brain;
}> = [
  {
    id: 'theorist',
    name: 'Theorist',
    tagline: 'You want the why before the how',
    quote: 'When the big picture makes sense first, every example falls straight into place.',
    accentBg: 'bg-sky-500/15',
    accentBorder: 'border-sky-400',
    accentText: 'text-sky-400',
    speed: 3,
    depth: 6,
    practice: 3,
    icon: Brain,
  },
  {
    id: 'builder',
    name: 'Builder',
    tagline: 'You build examples and learn by doing',
    quote: 'The idea you test and try today becomes second nature tomorrow.',
    accentBg: 'bg-amber-400/15',
    accentBorder: 'border-amber-400',
    accentText: 'text-amber-400',
    speed: 6,
    depth: 3,
    practice: 5,
    icon: Hammer,
  },
  {
    id: 'practitioner',
    name: 'Practitioner',
    tagline: 'You drill until it becomes instinct',
    quote: 'Steady practice turns tricky exam concepts into fast, calm confidence.',
    accentBg: 'bg-emerald-500/15',
    accentBorder: 'border-emerald-400',
    accentText: 'text-emerald-400',
    speed: 4,
    depth: 4,
    practice: 6,
    icon: Target,
  },
];

function RatingBars({ value, barColor }: { value: number; barColor: string }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <span
          key={n}
          className={`h-1.5 flex-1 rounded-full ${n <= value ? barColor : 'bg-white/10'}`}
        />
      ))}
    </div>
  );
}

export default function EdinaVirtualClassroom({
  initialTopic,
  initialSubject,
  studentName,
  studentAvatarSrc,
  gradeLevel,
  learnerTrack,
  initialSp,
  initialStreak,
}: {
  initialTopic: string;
  initialSubject: string;
  studentName: string;
  studentAvatarSrc?: string | null;
  gradeLevel: string;
  learnerTrack: string | null;
  initialSp: number;
  initialStreak: number;
}) {
  const router = useRouter();
  const cleanInitialTopic = initialTopic.trim() || 'Explain the term noun';
  const [topicInput, setTopicInput] = useState(cleanInitialTopic);
  const [activeTopicQuery, setActiveTopicQuery] = useState(cleanInitialTopic);
  const [activeSubject, setActiveSubject] = useState(initialSubject.trim() || 'General Studies');

  const [gate, setGate] = useState<ScreenGate>('style_pick');
  const [selectedStyle, setSelectedStyle] = useState<LearningStyleId>('builder');
  const [showWhyClass, setShowWhyClass] = useState(false);

  const [pickedOptional, setPickedOptional] = useState<Record<ClassroomStopId, boolean>>({
    welcome: true,
    walkthrough: true,
    visual: true,
    reading: true,
    practical: true,
    roundup: true,
    qa: true,
  });
  const [showPickHint, setShowPickHint] = useState(true);

  const [lesson, setLesson] = useState<EdinaVirtualLesson>(() =>
    buildCuratedVirtualLesson({
      question: cleanInitialTopic,
      subject: initialSubject.trim() || 'General Studies',
      gradeLevel,
      style: 'builder',
    })
  );
  const [lessonLoading, setLessonLoading] = useState(false);

  const [activeStop, setActiveStop] = useState<ClassroomStopId>('welcome');
  const [completedStops, setCompletedStops] = useState<Record<string, boolean>>({});
  const [introCardIdx, setIntroCardIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizClaimed, setQuizClaimed] = useState(false);

  const [practicalText, setPracticalText] = useState('');
  const [practicalFeedback, setPracticalFeedback] = useState<string | null>(null);

  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ id: string; role: 'edina' | 'student'; text: string }>>([]);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [activeBoardKey, setActiveBoardKey] = useState<string | null>(null);
  const boardRunIdRef = useRef(0);
  const [handRaised, setHandRaised] = useState(false);
  const [reactionBurst, setReactionBurst] = useState<string | null>(null);
  const [reactMenuOpen, setReactMenuOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [topicModalOpen, setTopicModalOpen] = useState(false);

  const [sp, setSp] = useState(initialSp);
  const [streak] = useState(initialStreak);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const spokenOnceRef = useRef(false);

  const studentAvatar = studentAvatarSrc || getDefaultAvatar('student', studentName).src;
  const classmates = useMemo(
    () => EDVOURA_AVATARS.filter((a) => a.src !== TUTOR_EDINA_AVATAR.src).slice(0, 4),
    []
  );

  const enabledStops = useMemo(
    () => ALL_STOPS.filter((s) => s.alwaysOn || pickedOptional[s.id]),
    [pickedOptional]
  );

  const optionalCount = ['walkthrough', 'visual', 'reading', 'practical'].filter(
    (id) => pickedOptional[id as ClassroomStopId]
  ).length;
  const maxSessionSp = 150 + optionalCount * 75;
  const totalMinutes = enabledStops.reduce((sum, s) => sum + s.minutes, 0);

  const activeStyleObj = useMemo(
    () => LEARNING_STYLES.find((s) => s.id === selectedStyle) || LEARNING_STYLES[1],
    [selectedStyle]
  );

  const greetingTime = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  useEffect(() => {
    if (gate !== 'classroom') return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [gate]);

  useEffect(() => {
    return () => {
      stopGuidanceAudio();
    };
  }, []);

  const formatClock = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const awardSp = async (delta: number) => {
    setSp((curr) => curr + delta);
    try {
      await fetch('/api/student/pods', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deltaSp: delta }),
      });
    } catch {
      // Non-blocking SP update
    }
  };

  const qaSpeech = useSpeechInput((transcript) => {
    setFollowUpInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });
  const practicalSpeech = useSpeechInput((transcript) => {
    setPracticalText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const speakClassroomLine = (text: string) => {
    boardRunIdRef.current += 1;
    setActiveBoardKey(null);
    if (voiceMuted || !text.trim()) return;
    setIsSpeaking(true);
    speakGuidanceText(text, {
      rate: 0.94,
      onDone: () => setIsSpeaking(false),
    });
  };

  const teachSequenceOnBoard = (steps: Array<{ key: string; text: string }>) => {
    if (voiceMuted || steps.length === 0) return;
    const runId = ++boardRunIdRef.current;
    const playIndex = (idx: number) => {
      if (boardRunIdRef.current !== runId) return;
      if (idx >= steps.length) {
        setActiveBoardKey(null);
        setIsSpeaking(false);
        return;
      }
      const item = steps[idx];
      setActiveBoardKey(item.key);
      setIsSpeaking(true);
      speakGuidanceText(item.text, {
        rate: 0.92,
        onDone: () => {
          if (boardRunIdRef.current === runId) {
            playIndex(idx + 1);
          }
        },
      });
    };
    playIndex(0);
  };

  const loadVirtualLesson = async (
    topicStr: string,
    subjectStr: string,
    styleId: LearningStyleId
  ) => {
    setLessonLoading(true);
    // Instant local concept preview so student never waits on blank state
    setLesson(
      buildCuratedVirtualLesson({
        question: topicStr,
        subject: subjectStr,
        gradeLevel,
        style: styleId,
      })
    );
    try {
      const res = await fetch('/api/edina/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'virtual_classroom',
          topic: topicStr,
          question: topicStr,
          subject: subjectStr,
          gradeLevel,
          learnerTrack: learnerTrack || 'k12_ward',
          learningStyle: styleId,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { lesson?: EdinaVirtualLesson };
        if (json.lesson) {
          setLesson(json.lesson);
          setNotesDraft(
            (prev) =>
              prev ||
              `${json.lesson?.topic}\n• ${json.lesson?.roundUp.takeaways.join('\n• ') || ''}`
          );
        }
      }
    } catch {
      // Local concept engine already hydrated above
    } finally {
      setLessonLoading(false);
    }
  };

  const enterClassroom = () => {
    setGate('classroom');
    setActiveStop('welcome');
    setIntroCardIdx(0);
    setSlideIdx(0);
    setSelectedQuizOption(null);
    setQuizClaimed(false);
    setCompletedStops({});
    spokenOnceRef.current = false;
    setTimeout(() => {
      if (!spokenOnceRef.current && !voiceMuted) {
        spokenOnceRef.current = true;
        speakClassroomLine(lesson.spokenWelcome);
      }
    }, 250);
  };

  const jumpToStop = (stopId: ClassroomStopId) => {
    setCompletedStops((prev) => ({ ...prev, [activeStop]: true }));
    setActiveStop(stopId);
    stopGuidanceAudio();
    setIsSpeaking(false);

    if (stopId === 'welcome') {
      speakClassroomLine(lesson.introCards[introCardIdx] || lesson.spokenWelcome);
    } else if (stopId === 'walkthrough') {
      const slide = lesson.slides[slideIdx] || lesson.slides[0];
      if (slide) speakClassroomLine(slide.spokenScript);
    } else if (stopId === 'roundup') {
      speakClassroomLine(lesson.roundUp.closingSpoken);
    } else if (stopId === 'reading') {
      speakClassroomLine(lesson.shortRead.passage.join(' '));
    }
  };

  const goToNextStop = () => {
    const idx = enabledStops.findIndex((s) => s.id === activeStop);
    if (idx >= 0 && idx < enabledStops.length - 1) {
      jumpToStop(enabledStops[idx + 1].id);
    } else {
      setCompletedStops((prev) => ({ ...prev, [activeStop]: true }));
      void awardSp(50);
      speakClassroomLine(
        `Fantastic job ${studentName.split(' ')[0]}! You completed the full virtual lesson on ${lesson.topic} and earned bonus skill points.`
      );
    }
  };

  const submitFollowUp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = followUpInput.trim();
    if (!q || followUpBusy) return;
    setFollowUpInput('');
    setQaHistory((prev) => [...prev, { id: `${Date.now()}-u`, role: 'student', text: q }]);
    setFollowUpBusy(true);
    try {
      const res = await fetch('/api/edina/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'teach',
          question: `${q} (context: ${lesson.topic})`,
          subject: activeSubject,
          gradeLevel,
          learnerTrack: learnerTrack || 'k12_ward',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        answer?: string;
        spokenSummary?: string;
      };
      const ans =
        json.answer ||
        `Here is the simple answer for "${q}": focus directly on how ${lesson.cleanConcept} works in real sentences or examples.`;
      setQaHistory((prev) => [...prev, { id: `${Date.now()}-e`, role: 'edina', text: ans }]);
      speakClassroomLine(json.spokenSummary || ans);
    } finally {
      setFollowUpBusy(false);
    }
  };

  const handleSwitchTopic = async (newTopic: string, newSubj = activeSubject) => {
    const trimmed = newTopic.trim();
    if (!trimmed) return;
    stopGuidanceAudio();
    setIsSpeaking(false);
    setTopicModalOpen(false);
    setActiveTopicQuery(trimmed);
    setActiveSubject(newSubj);
    setTopicInput(trimmed);
    setQaHistory([]);
    setPracticalFeedback(null);
    setPracticalText('');
    setSelectedQuizOption(null);
    setQuizClaimed(false);
    await loadVirtualLesson(trimmed, newSubj, selectedStyle);
    setActiveStop('welcome');
    setIntroCardIdx(0);
    setSlideIdx(0);
  };

  // =========================================================================
  // SCREEN 1 (Screenshot 2): Learning Style Gate
  // =========================================================================
  if (gate === 'style_pick') {
    return (
      <div className="min-h-[82vh] rounded-[28px] border-[3px] border-dark bg-[#090C12] text-white p-6 sm:p-10 flex flex-col items-center justify-center relative overflow-hidden shadow-[8px_8px_0px_#060E1C]">
        <div className="w-full max-w-4xl space-y-7 text-center">
          <div className="flex items-center justify-between">
            <Link
              href="/dash/student"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/15 px-3 py-1 text-[11px] font-bold text-yellow">
              <Sparkles className="w-3.5 h-3.5" /> {gradeLevel} Virtual Class
            </span>
          </div>

          <div className="space-y-2.5 pt-2">
            <p className="text-2xl sm:text-3xl font-black tracking-tight">
              Edvoura <span className="text-sky-400">Classroom</span>
            </p>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              Before we start — how do you learn best?
            </h1>
            <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.18em] text-slate-400">
              TUTOR EDINA PACES TODAY&apos;S LESSON ON &ldquo;{activeTopicQuery.toUpperCase()}&rdquo; AROUND YOUR ANSWER
            </p>
          </div>

          {/* Topic quick edit before entering */}
          <div className="mx-auto max-w-xl flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-2">
            <input
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="Enter any concept (e.g., Explain the term noun)..."
              className="flex-1 min-w-[180px] bg-transparent px-3 py-1.5 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
            />
            <button
              type="button"
              onClick={() => setActiveTopicQuery(topicInput.trim() || 'Explain the term noun')}
              className="rounded-xl bg-sky-500/20 border border-sky-400/40 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
            >
              Set Concept
            </button>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowWhyClass((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-4 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/20 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Why do we learn in a virtual class?
            </button>
            {showWhyClass && (
              <p className="mt-3 mx-auto max-w-xl rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-300 leading-relaxed">
                Instead of reading plain wall-of-text replies, Tutor Edina brings your concept onto a live whiteboard, speaks each step aloud clearly, tests your understanding, and answers follow-up questions in real time.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left pt-2">
            {LEARNING_STYLES.map((style) => {
              const Icon = style.icon;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => {
                    setSelectedStyle(style.id);
                    setGate('style_confirm');
                    void loadVirtualLesson(activeTopicQuery, activeSubject, style.id);
                  }}
                  className="group rounded-2xl border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/35 p-6 text-left transition-all cursor-pointer flex flex-col justify-between gap-6"
                >
                  <div>
                    <div className={`w-10 h-10 rounded-xl ${style.accentBg} border ${style.accentBorder}/40 flex items-center justify-center mb-4`}>
                      <Icon className={`w-5 h-5 ${style.accentText}`} />
                    </div>
                    <h2 className="text-lg font-extrabold text-white">{style.name}</h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{style.tagline}</p>
                  </div>

                  <div className="space-y-2.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-4">Speed</span>
                      <div className="col-span-8">
                        <RatingBars value={style.speed} barColor={style.id === 'theorist' ? 'bg-sky-400' : style.id === 'builder' ? 'bg-amber-400' : 'bg-emerald-400'} />
                      </div>
                    </div>
                    <div className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-4">Depth</span>
                      <div className="col-span-8">
                        <RatingBars value={style.depth} barColor={style.id === 'theorist' ? 'bg-sky-400' : style.id === 'builder' ? 'bg-amber-400' : 'bg-emerald-400'} />
                      </div>
                    </div>
                    <div className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-4">Practice</span>
                      <div className="col-span-8">
                        <RatingBars value={style.practice} barColor={style.id === 'theorist' ? 'bg-sky-400' : style.id === 'builder' ? 'bg-amber-400' : 'bg-emerald-400'} />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2 (Screenshot 3): Confirm Learning Style with Tutor Edina
  // =========================================================================
  if (gate === 'style_confirm') {
    return (
      <div className="min-h-[82vh] rounded-[28px] border-[3px] border-dark bg-[#090C12] text-white p-6 sm:p-10 flex flex-col items-center justify-center shadow-[8px_8px_0px_#060E1C]">
        <div className="w-full max-w-3xl space-y-6">
          {/* Top 3 Segmented Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {LEARNING_STYLES.map((style) => {
              const Icon = style.icon;
              const isSelected = style.id === selectedStyle;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => {
                    setSelectedStyle(style.id);
                    void loadVirtualLesson(activeTopicQuery, activeSubject, style.id);
                  }}
                  className={`rounded-2xl border px-4 py-3 flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? `${style.accentBg} ${style.accentBorder} text-white`
                      : 'border-white/15 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold">
                    <Icon className={`w-4 h-4 ${style.accentText}`} /> {style.name}
                  </span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-amber-400 text-dark flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Highlighted Edina Spotlight Card */}
          <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#1C170D] via-[#121620] to-[#0D111A] p-7 sm:p-9 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src={TUTOR_EDINA_AVATAR.src}
                alt="Tutor Edina"
                className="w-11 h-11 rounded-full object-cover object-top border-2 border-amber-400"
              />
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-400">
                  EDINA · YOUR GUIDE
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  You&apos;re a <span className={activeStyleObj.accentText}>{activeStyleObj.name}</span>.
                </h2>
              </div>
            </div>

            <blockquote className="text-base sm:text-lg font-medium text-slate-200 pl-2 border-l-2 border-amber-400/60">
              &ldquo;{activeStyleObj.quote}&rdquo;
            </blockquote>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => setGate('style_pick')}
                className="rounded-xl border border-white/20 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Choose a different style
              </button>
              <span className="text-xs text-slate-400 font-semibold">
                Topic ready: <strong className="text-white">{lesson.topic}</strong>
              </span>
            </div>
          </div>

          {/* This is me CTA */}
          <button
            type="button"
            onClick={() => setGate('session_plan')}
            className="w-full rounded-2xl bg-[#FDB022] hover:bg-[#F59E0B] text-dark font-black text-base py-4 shadow-[0_10px_28px_rgba(253,176,34,0.25)] transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            This is me <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 3 (Screenshots 4 & 5): Setting Up Your Session / Lesson Flow Checklist
  // =========================================================================
  if (gate === 'session_plan') {
    return (
      <div className="min-h-[82vh] rounded-[28px] border-[3px] border-dark bg-[#EEF2F7] text-dark p-5 sm:p-10 flex flex-col items-center justify-center shadow-[8px_8px_0px_#060E1C]">
        <div className="w-full max-w-4xl space-y-5">
          <div className="bg-white rounded-[26px] border-[3px] border-dark shadow-[8px_8px_0px_#060E1C] overflow-hidden">
            {/* Subtle rainbow top accent matching clean Webbo3 polish */}
            <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-yellow to-emerald-500" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8 relative">
              {/* Left Greeting Column */}
              <div className="md:col-span-5 flex flex-col justify-between gap-6 border-b md:border-b-0 md:border-r border-slate-200 pb-6 md:pb-0 md:pr-6">
                <div className="space-y-4">
                  <img
                    src={TUTOR_EDINA_AVATAR.src}
                    alt="Tutor Edina"
                    className="w-12 h-12 rounded-full object-cover object-top border-2 border-dark"
                  />
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700">
                      ● SETTING UP YOUR SESSION
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-dark mt-1 leading-tight">
                      {greetingTime}. <span className="text-blue-700 block">Let&apos;s get into it.</span>
                    </h2>
                    <p className="text-sm font-medium text-slate-600 mt-3 leading-relaxed">
                      Tap a part to leave it out or put it back. Welcome, the Round-Up and Ask Anything are always on. The more you pick, the more SP you earn.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    TODAY&apos;S CONCEPT
                  </p>
                  <p className="text-sm font-black text-dark">{lesson.topic}</p>
                  <p className="text-xs font-semibold text-slate-600">
                    {activeSubject} · {activeStyleObj.name} pace
                  </p>
                </div>
              </div>

              {/* Right 7 Lesson Stops Checklist */}
              <div className="md:col-span-7 space-y-3 relative">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span className="uppercase tracking-wider font-black">
                    TODAY&apos;S SEVEN STOPS
                  </span>
                  <span>About {totalMinutes} min together</span>
                </div>

                <div className="space-y-2.5">
                  {ALL_STOPS.map((stop) => {
                    const checked = stop.alwaysOn || !!pickedOptional[stop.id];
                    return (
                      <div
                        key={stop.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-all ${
                          checked ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50 opacity-65'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-extrabold text-dark">{stop.title}</p>
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                              {stop.minutes} MIN
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 truncate sm:whitespace-normal">
                            {stop.summary}
                          </p>
                        </div>

                        {stop.alwaysOn ? (
                          <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                            ALWAYS ON
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setShowPickHint(false);
                              setPickedOptional((prev) => ({ ...prev, [stop.id]: !prev[stop.id] }));
                            }}
                            aria-label={`Toggle ${stop.title}`}
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              checked
                                ? 'bg-blue-600 text-white'
                                : 'border-2 border-slate-300 bg-white text-transparent'
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Floating Webbo3-style Helper Tooltip */}
                {showPickHint && (
                  <div className="rounded-2xl bg-[#0F172A] text-white p-4 shadow-xl space-y-3 border border-slate-700">
                    <div className="flex items-start gap-3">
                      <img
                        src={TUTOR_EDINA_AVATAR.src}
                        alt="Tutor Edina"
                        className="w-8 h-8 rounded-full object-cover object-top shrink-0"
                      />
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                          TUTOR EDINA
                        </p>
                        <p className="text-sm font-extrabold">How do you want to learn today?</p>
                        <p className="text-xs text-slate-300 mt-1">
                          Keep all 7 stops for maximum Skill Points, or tap any blue checkmark to focus only on what you need.
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPickedOptional({
                            welcome: true,
                            walkthrough: true,
                            visual: true,
                            reading: true,
                            practical: true,
                            roundup: true,
                            qa: true,
                          });
                          setShowPickHint(false);
                        }}
                        className="rounded-full bg-blue-600 hover:bg-blue-700 px-4 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        Pick all
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPickHint(false)}
                        className="rounded-full bg-white text-dark hover:bg-slate-100 px-4 py-1.5 text-xs font-extrabold cursor-pointer"
                      >
                        Let me choose
                      </button>
                    </div>
                  </div>
                )}

                {/* Up to SP box */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black text-blue-700">Up to {maxSessionSp} SP</p>
                    <p className="text-xs text-slate-600 font-semibold">
                      {optionalCount} of 4 optional parts picked, plus bonus SP as you finish.
                    </p>
                  </div>
                  <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
                </div>
              </div>
            </div>

            {/* Ready Bar Footer */}
            <div className="px-6 sm:px-8 py-3 bg-slate-50 border-t border-slate-200 flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-extrabold text-dark">
                {lessonLoading ? 'Preparing lesson materials...' : "Everything's ready for you"}
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-emerald-500" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setGate('style_confirm')}
              className="rounded-xl border-2 border-dark bg-white px-4 py-3 text-xs font-black text-dark cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={enterClassroom}
              className="flex-1 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm sm:text-base py-4 shadow-[0_10px_25px_rgba(37,99,235,0.28)] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              Start the full lesson <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 4 (Screenshot 1): LIVE VIRTUAL CLASSROOM STUDIO
  // =========================================================================
  const activeStopSpec = enabledStops.find((s) => s.id === activeStop) || enabledStops[0];
  const currentIntroText =
    lesson.introCards[introCardIdx] || lesson.introCards[0] || lesson.spokenWelcome;
  const currentSlide = lesson.slides[slideIdx] || lesson.slides[0];

  return (
    <div
      className={`rounded-[26px] border-[3px] border-dark bg-[#090F1A] text-white overflow-hidden shadow-[8px_8px_0px_#060E1C] flex flex-col ${
        fullscreen ? 'fixed inset-2 z-50' : 'min-h-[84vh]'
      }`}
    >
      {/* TOP BAR */}
      <header className="px-4 py-3 bg-[#0D1627] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 border border-sky-400/50 flex items-center justify-center text-xs font-black shrink-0">
            EDV
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black text-white truncate">
              {lesson.topic}
            </h1>
            <p className="text-[11px] font-semibold text-slate-400 truncate">
              Edvoura Virtual School · {gradeLevel} ({activeStyleObj.name})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-mono font-bold text-white">
            {formatClock(elapsedSeconds)}
          </span>
          <span className="rounded-lg bg-blue-600/30 border border-sky-400/50 px-2.5 py-1 text-[11px] font-black uppercase text-sky-300">
            {activeStopSpec?.code || '01 Intro'}
          </span>
          <button
            type="button"
            onClick={() => setHowItWorksOpen((v) => !v)}
            className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-sky-400" /> How this class works
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-950 border border-rose-500/40 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
            LIVE
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-bold text-slate-200">
            <Users className="w-3.5 h-3.5 text-emerald-400" /> {classmates.length + 1} in class
          </span>
        </div>
      </header>

      {howItWorksOpen && (
        <div className="px-4 py-2.5 bg-blue-950/70 border-b border-sky-400/30 flex items-center justify-between text-xs text-sky-100">
          <span>
            Move through the steps at the bottom or right panel: Tutor Edina explains the concept aloud, shows whiteboard slides &amp; visual breakdowns, checks comprehension, and answers your follow-up questions live.
          </span>
          <button
            type="button"
            onClick={() => setHowItWorksOpen(false)}
            className="p-1 text-sky-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HOST & CLASSMATES STRIP (Screenshot 1 Top Row) */}
      <div className="px-4 py-2.5 bg-[#0A111E] border-b border-white/10 flex items-center gap-2.5 overflow-x-auto">
        {/* Tutor Edina Host Card */}
        <div
          className={`shrink-0 flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2 bg-[#111D33] transition-all ${
            isSpeaking ? 'border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.35)]' : 'border-white/15'
          }`}
        >
          <img
            src={TUTOR_EDINA_AVATAR.src}
            alt="Tutor Edina"
            className="w-10 h-10 rounded-xl object-cover object-top border border-amber-400"
          />
          <div>
            <p className="text-xs font-black text-white">Edina · Host</p>
            <p className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
              <Mic className="w-3 h-3" /> {isSpeaking ? 'Speaking now' : 'Ready'}
            </p>
          </div>
        </div>

        {/* You Card */}
        <div className="shrink-0 flex items-center gap-2.5 rounded-2xl border border-sky-400/40 bg-[#121B2E] px-3 py-2">
          <img
            src={studentAvatar}
            alt={studentName}
            className="w-10 h-10 rounded-xl object-cover object-top border border-sky-400"
          />
          <div>
            <p className="text-xs font-black text-white">{studentName.split(' ')[0]} · You</p>
            <p className="text-[10px] font-bold text-yellow">{sp.toLocaleString()} SP</p>
          </div>
        </div>

        {/* Top of the class Award */}
        <div className="shrink-0 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 flex items-center gap-2 text-amber-300">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="text-[10px] font-black leading-tight">
            <p>Top of</p>
            <p>the class</p>
          </div>
        </div>

        {/* Sample / Pod Classmates */}
        {classmates.map((mate, idx) => (
          <div
            key={mate.id}
            className="shrink-0 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-2.5 py-2"
          >
            <img
              src={mate.src}
              alt={mate.label}
              className="w-9 h-9 rounded-xl object-cover object-top"
            />
            <div>
              <p className="text-[11px] font-bold text-slate-200">{mate.label.split(' ')[0]}</p>
              <p className="text-[9px] font-bold text-slate-400">#{idx + 1} Seat</p>
            </div>
          </div>
        ))}
      </div>

      {/* MAIN WORKSPACE SPLIT */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-4 p-4 min-h-0">
        {/* LEFT + CENTER MAIN CLASSROOM STAGE */}
        <div className="xl:col-span-9 flex flex-col gap-3 min-w-0">
          <div className="flex-1 rounded-3xl border-[3px] border-sky-400/60 bg-gradient-to-br from-[#F8FAFF] via-[#ECF5FF] to-[#E6F4F1] text-dark overflow-hidden flex flex-col justify-between p-4 sm:p-6 relative">
            {reactionBurst && (
              <div className="absolute top-4 right-6 z-20 rounded-full bg-dark text-white px-3 py-1 text-base font-black animate-bounce shadow-lg">
                {reactionBurst}
              </div>
            )}

            {/* Split Content Area + Right Edina ON AIR Box */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start flex-1">
              {/* LEFT BOARD CONTENT FOR ACTIVE STOP */}
              <div className="lg:col-span-7 space-y-4">
                {activeStop === 'welcome' && (
                  <>
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-700">
                        <Sparkles className="w-3.5 h-3.5" /> Edvoura Live Teaching
                      </span>
                      <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-dark mt-1 leading-tight">
                        Tutor Edina is <span className="text-blue-600">Teaching Now.</span>
                      </h2>
                    </div>

                    <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-blue-700">
                        <span>● EDINA · SPEAKING</span>
                        <span className="text-slate-400">
                          {introCardIdx + 1} / {lesson.introCards.length}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-bold text-dark leading-relaxed">
                        {currentIntroText}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={introCardIdx === 0}
                            onClick={() => {
                              const nextIdx = Math.max(0, introCardIdx - 1);
                              setIntroCardIdx(nextIdx);
                              speakClassroomLine(lesson.introCards[nextIdx] || '');
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-dark disabled:opacity-40 cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" /> Prev
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (introCardIdx < lesson.introCards.length - 1) {
                                const nextIdx = introCardIdx + 1;
                                setIntroCardIdx(nextIdx);
                                speakClassroomLine(lesson.introCards[nextIdx] || '');
                              } else {
                                goToNextStop();
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
                          >
                            {introCardIdx < lesson.introCards.length - 1 ? (
                              <>
                                Next Point <ChevronRight className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                Open Whiteboard Slides <ArrowRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => speakClassroomLine(currentIntroText)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 hover:bg-emerald-200 px-3 py-1.5 text-xs font-black text-emerald-900 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Replay Voice
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {activeStop === 'walkthrough' && currentSlide && (
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                        WHITEBOARD SLIDE {slideIdx + 1} OF {lesson.slides.length}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            teachSequenceOnBoard([
                              { key: `slide-core-${slideIdx}`, text: currentSlide.corePoint },
                              ...currentSlide.bullets.map((b, i) => ({
                                key: `slide-bullet-${slideIdx}-${i}`,
                                text: `Step ${i + 1}: ${b}`,
                              })),
                              { key: `slide-ex-${slideIdx}`, text: currentSlide.workedExample },
                            ])
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 hover:bg-yellow px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Teach Step-by-Step on Board
                        </button>
                        <button
                          type="button"
                          onClick={() => speakClassroomLine(currentSlide.spokenScript)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Hear Slide
                        </button>
                      </div>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-black text-dark">
                      {currentSlide.title}
                    </h3>
                    <p
                      className={`rounded-xl border px-4 py-3 text-sm font-extrabold text-dark transition-all ${
                        activeBoardKey === `slide-core-${slideIdx}`
                          ? 'bg-yellow/35 border-blue-600 ring-2 ring-blue-500/40 scale-[1.01]'
                          : 'bg-amber-50 border-amber-300'
                      }`}
                    >
                      {currentSlide.corePoint}
                    </p>

                    <ul className="space-y-2">
                      {currentSlide.bullets.map((b, i) => {
                        const isLit = activeBoardKey === `slide-bullet-${slideIdx}-${i}`;
                        return (
                          <li
                            key={i}
                            className={`flex items-start gap-2.5 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-bold transition-all ${
                              isLit
                                ? 'bg-blue-50 text-blue-950 ring-2 ring-blue-500 shadow-sm'
                                : 'text-slate-700'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5 ${
                                isLit ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {i + 1}
                            </span>
                            <span>{b}</span>
                          </li>
                        );
                      })}
                    </ul>

                    <div
                      className={`rounded-xl border px-4 py-3 transition-all ${
                        activeBoardKey === `slide-ex-${slideIdx}`
                          ? 'bg-emerald-100 border-emerald-600 ring-2 ring-emerald-500/40'
                          : 'bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <p className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                        WORKED EXAMPLE
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-dark mt-1">
                        {currentSlide.workedExample}
                      </p>
                    </div>

                    <div className="flex justify-between pt-2">
                      <button
                        type="button"
                        disabled={slideIdx === 0}
                        onClick={() => {
                          const next = Math.max(0, slideIdx - 1);
                          setSlideIdx(next);
                          speakClassroomLine(lesson.slides[next]?.spokenScript || '');
                        }}
                        className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Previous Slide
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (slideIdx < lesson.slides.length - 1) {
                            const next = slideIdx + 1;
                            setSlideIdx(next);
                            speakClassroomLine(lesson.slides[next]?.spokenScript || '');
                          } else {
                            goToNextStop();
                          }
                        }}
                        className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-1.5 text-xs font-black text-white cursor-pointer"
                      >
                        {slideIdx < lesson.slides.length - 1 ? 'Next Slide →' : 'Continue →'}
                      </button>
                    </div>
                  </div>
                )}

                {activeStop === 'visual' && (
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                        CONCEPT VISUAL BREAKDOWN — TAP ANY TILE TO HEAR
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const tileSteps = lesson.visualBreakdown.flatMap((group) =>
                            group.items.map((item) => ({
                              key: `tile-${group.category}-${item.label}`,
                              text: `${item.label}. ${item.detail}. For example, ${item.example}.`,
                            }))
                          );
                          teachSequenceOnBoard(tileSteps);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-100 hover:bg-yellow px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Walk Through All Tiles
                      </button>
                    </div>
                    <div className="space-y-4">
                      {lesson.visualBreakdown.map((group) => (
                        <div key={group.category} className="space-y-2">
                          <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                            {group.category}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {group.items.map((item) => {
                              const tileKey = `tile-${group.category}-${item.label}`;
                              const isLit = activeBoardKey === tileKey;
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  onClick={() => {
                                    boardRunIdRef.current += 1;
                                    setActiveBoardKey(tileKey);
                                    setIsSpeaking(true);
                                    speakGuidanceText(
                                      `${item.label}. ${item.detail}. For example: ${item.example}`,
                                      {
                                        rate: 0.94,
                                        onDone: () => {
                                          setActiveBoardKey((curr) => (curr === tileKey ? null : curr));
                                          setIsSpeaking(false);
                                        },
                                      }
                                    );
                                  }}
                                  className={`rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                                    isLit
                                      ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/40 scale-[1.02] shadow-md'
                                      : 'border-dark/15 hover:border-blue-600 bg-slate-50 hover:bg-blue-50/60'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-black text-dark">{item.label}</span>
                                    <Volume2 className={`w-3.5 h-3.5 ${isLit ? 'text-blue-700 animate-pulse' : 'text-blue-600'}`} />
                                  </div>
                                  <p className="text-[11px] font-bold text-blue-700 mt-0.5">
                                    {item.detail}
                                  </p>
                                  <p className="text-xs font-semibold text-slate-700 mt-1">
                                    e.g. {item.example}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={goToNextStop}
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-black text-white cursor-pointer"
                    >
                      Continue to Short Reading →
                    </button>
                  </div>
                )}

                {activeStop === 'reading' && (
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                        A SHORT READ &amp; QUICK CHECK
                      </span>
                      <button
                        type="button"
                        onClick={() => speakClassroomLine(lesson.shortRead.passage.join(' '))}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                      </button>
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-dark">
                      {lesson.shortRead.title}
                    </h3>
                    <div className="space-y-2.5 text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                      {lesson.shortRead.passage.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>

                    <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
                      <p className="text-xs font-black text-dark">
                        Quick Comprehension Check (+75 SP): {lesson.shortRead.checkQuestion}
                      </p>
                      <div className="space-y-2">
                        {lesson.shortRead.options.map((opt, idx) => {
                          const picked = selectedQuizOption === idx;
                          const isCorrect = idx === lesson.shortRead.correctIndex;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setSelectedQuizOption(idx);
                                if (isCorrect) {
                                  speakClassroomLine(`Correct! ${lesson.shortRead.explanation}`);
                                  if (!quizClaimed) {
                                    setQuizClaimed(true);
                                    void awardSp(75);
                                  }
                                } else {
                                  speakClassroomLine(
                                    'Not quite that one — look carefully at what each word does and try again!'
                                  );
                                }
                              }}
                              className={`w-full text-left rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                                picked
                                  ? isCorrect
                                    ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                                    : 'border-rose-400 bg-rose-100 text-rose-950'
                                  : 'border-slate-200 bg-white hover:border-blue-400 text-dark'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {selectedQuizOption !== null && (
                        <p className="text-xs font-bold text-slate-700 pt-1">
                          {selectedQuizOption === lesson.shortRead.correctIndex
                            ? `✅ ${lesson.shortRead.explanation}`
                            : 'Try another option above!'}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {activeStop === 'practical' && (
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                    <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                      HANDS-ON PRACTICAL LAB (+75 SP)
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-dark">
                      {lesson.practicalLab.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-slate-700">
                      {lesson.practicalLab.instruction}
                    </p>
                    <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-950">
                      💡 Hint: {lesson.practicalLab.hint}
                    </p>
                    <textarea
                      rows={3}
                      value={practicalText}
                      onChange={(e) => setPracticalText(e.target.value)}
                      placeholder={lesson.practicalLab.starterPrompt}
                      className="w-full rounded-xl border-2 border-dark/20 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-dark outline-none focus:border-blue-600"
                    />
                    <div className="flex flex-wrap gap-2">
                      {practicalSpeech.supported && (
                        <button
                          type="button"
                          onClick={practicalSpeech.toggleListening}
                          className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-dark px-3.5 py-2 text-xs font-black cursor-pointer ${
                            practicalSpeech.isListening
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'bg-white hover:bg-amber-50 text-dark'
                          }`}
                        >
                          {practicalSpeech.isListening ? (
                            <>
                              <MicOff className="w-3.5 h-3.5" /> Listening...
                            </>
                          ) : (
                            <>
                              <Mic className="w-3.5 h-3.5" /> Speak Answer
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const txt = practicalText.trim();
                          if (txt.length < 4) {
                            setPracticalFeedback('Write a short answer above first so Tutor Edina can check it!');
                            return;
                          }
                          const msg = `Well done! Great effort applying ${lesson.cleanConcept}. Compare with Tutor Edina’s model answer: "${lesson.practicalLab.sampleAnswer}"`;
                          setPracticalFeedback(msg);
                          speakClassroomLine(msg);
                          void awardSp(75);
                        }}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-black text-white cursor-pointer"
                      >
                        Check My Answer (+75 SP)
                      </button>
                      <button
                        type="button"
                        onClick={goToNextStop}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-dark cursor-pointer"
                      >
                        Next Step →
                      </button>
                    </div>
                    {practicalFeedback && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 text-xs font-bold text-emerald-950">
                        {practicalFeedback}
                      </div>
                    )}
                  </div>
                )}

                {activeStop === 'roundup' && (
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                        CLOSING ROUND-UP
                      </span>
                      <button
                        type="button"
                        onClick={() => speakClassroomLine(lesson.roundUp.closingSpoken)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Play Recap
                      </button>
                    </div>
                    <h3 className="text-xl font-black text-dark">
                      What You Mastered Today in {lesson.topic}
                    </h3>
                    <ul className="space-y-2.5">
                      {lesson.roundUp.takeaways.map((t, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm font-bold text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => jumpToStop('qa')}
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-black text-white cursor-pointer"
                    >
                      Open Ask Anything Q&amp;A →
                    </button>
                  </div>
                )}

                {activeStop === 'qa' && (
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-4">
                    <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                      ASK TUTOR EDINA ANYTHING LIVE
                    </span>
                    <div className="max-h-52 overflow-y-auto space-y-2.5 pr-1">
                      {qaHistory.length === 0 ? (
                        <p className="text-xs font-semibold text-slate-600">
                          No question is too small! Ask a follow-up about <strong>{lesson.cleanConcept}</strong> or test yourself with a fresh example below.
                        </p>
                      ) : (
                        qaHistory.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                              item.role === 'edina'
                                ? 'bg-slate-100 text-dark font-semibold'
                                : 'bg-[#0A1628] text-white font-bold ml-6'
                            }`}
                          >
                            {item.text}
                          </div>
                        ))
                      )}
                    </div>
                    <form onSubmit={submitFollowUp} className="flex flex-wrap gap-2">
                      <input
                        value={followUpInput}
                        onChange={(e) => setFollowUpInput(e.target.value)}
                        placeholder={`Ask Tutor Edina about ${lesson.cleanConcept}...`}
                        className="flex-1 min-w-[180px] rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold text-dark outline-none focus:border-blue-600"
                      />
                      {qaSpeech.supported && (
                        <button
                          type="button"
                          onClick={qaSpeech.toggleListening}
                          aria-label="Ask Tutor Edina by voice"
                          className={`rounded-xl border-2 border-dark px-3 py-2 text-xs font-black flex items-center gap-1 cursor-pointer ${
                            qaSpeech.isListening
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'bg-white hover:bg-amber-50 text-dark'
                          }`}
                        >
                          {qaSpeech.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                          {qaSpeech.isListening ? 'Listening' : 'Speak'}
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={followUpBusy || !followUpInput.trim()}
                        className="rounded-xl bg-yellow border-2 border-dark px-3.5 py-2 text-xs font-black text-dark flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> {followUpBusy ? '...' : 'Ask'}
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* RIGHT: TUTOR EDINA ON AIR VIDEO CARD (Screenshot 1) */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="rounded-3xl bg-gradient-to-b from-[#0A53B3] to-[#083882] text-white p-4 sm:p-5 border-2 border-blue-400/50 shadow-xl space-y-4">
                  <div className="relative rounded-2xl overflow-hidden bg-[#061838] border border-white/20 aspect-[16/10] flex items-center justify-center">
                    <img
                      src={TUTOR_EDINA_AVATAR.src}
                      alt="Tutor Edina on air"
                      className="w-full h-full object-cover object-top opacity-95"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#061838]/85 via-transparent to-[#061838]/55" />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-black tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      ON AIR
                    </div>
                    <div className="absolute top-2.5 right-2.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-mono font-bold text-slate-200">
                      {formatClock(elapsedSeconds)}
                    </div>
                  </div>

                  <div className="text-center space-y-1">
                    <h3 className="text-base font-black text-white">Edina — Virtual Teacher</h3>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-sky-200">
                      TEACHES · EXPLAINS · GUIDES
                    </p>
                  </div>

                  {/* Animated Voice Waveform Bars */}
                  <div className="flex items-center justify-center gap-1.5 h-6">
                    {[12, 20, 14, 24, 16, 10].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: isSpeaking ? `${h}px` : '6px' }}
                        className={`w-1 rounded-full transition-all duration-300 ${
                          isSpeaking ? 'bg-amber-300 animate-pulse' : 'bg-white/30'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isSpeaking) {
                          stopGuidanceAudio();
                          setIsSpeaking(false);
                        } else {
                          const targetText =
                            activeStop === 'walkthrough'
                              ? currentSlide?.spokenScript || lesson.spokenWelcome
                              : activeStop === 'roundup'
                              ? lesson.roundUp.closingSpoken
                              : currentIntroText;
                          speakClassroomLine(targetText);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white text-dark hover:bg-amber-100 px-3.5 py-1.5 text-xs font-black cursor-pointer"
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-3 h-3" /> Stop Voice
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current" /> Listen
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const nextMuted = !voiceMuted;
                        setVoiceMuted(nextMuted);
                        if (nextMuted) {
                          stopGuidanceAudio();
                          setIsSpeaking(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      {voiceMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={goToNextStop}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                    >
                      Skip step <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Ask New Concept Trigger */}
                <button
                  type="button"
                  onClick={() => setTopicModalOpen(true)}
                  className="rounded-2xl border-2 border-dark/20 bg-white hover:bg-amber-50 px-4 py-2.5 text-xs font-black text-dark flex items-center justify-between cursor-pointer shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-700" /> Ask Edina a New Topic
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                </button>
              </div>
            </div>

            {/* BOTTOM STEP TABS INSIDE STAGE (Screenshot 1 Stage Pills) */}
            <div className="mt-4 pt-3 border-t border-dark/10 flex flex-wrap gap-1.5">
              {enabledStops.map((stop) => {
                const isCurrent = stop.id === activeStop;
                const isDone = !!completedStops[stop.id];
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => jumpToStop(stop.id)}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-black transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-600 text-white shadow-sm'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-white/80 hover:bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {stop.code}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR: SESSION & LESSON FLOW (Screenshot 1 Right Rail) */}
        <aside className="xl:col-span-3 flex flex-col gap-3">
          <div className="rounded-2xl border border-white/10 bg-[#121B2E] p-4 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              SESSION
            </p>
            <h3 className="text-sm font-black text-white">{lesson.topic}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Follow along with Tutor Edina through every classroom step and ask questions anytime.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121B2E] p-4 space-y-2 flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-400 mb-2">
              LESSON FLOW
            </p>
            {enabledStops.map((stop) => {
              const isCurrent = stop.id === activeStop;
              const isDone = !!completedStops[stop.id];
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => jumpToStop(stop.id)}
                  className={`w-full text-left rounded-xl px-3 py-2.5 text-xs font-extrabold flex items-center justify-between transition-all cursor-pointer border ${
                    isCurrent
                      ? 'bg-blue-600 border-sky-400 text-white'
                      : isDone
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{stop.code} · {stop.title}</span>
                  {isDone && !isCurrent && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* SLIDE-OVER NOTES DRAWER */}
      {notesOpen && (
        <div className="px-4 py-3 bg-[#121B2E] border-t border-white/15 flex flex-col sm:flex-row gap-3 items-start">
          <div className="flex-1 w-full">
            <p className="text-[10px] font-black uppercase tracking-widest text-yellow mb-1">
              PERSONAL CLASSROOM NOTEBOOK
            </p>
            <textarea
              rows={2}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs text-white font-semibold outline-none"
              placeholder="Write your notes on today's concept..."
            />
          </div>
          <button
            type="button"
            onClick={() => setNotesOpen(false)}
            className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* BOTTOM CONTROL DOCK (Screenshot 1 Bottom Dock) */}
      <footer className="px-4 py-3 bg-[#0D1627] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-black">
          <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-amber-300">
            ⚡ 50 XP
          </span>
          <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-sky-300 flex items-center gap-1.5">
            {sp.toLocaleString()} SP · <Flame className="w-3.5 h-3.5 text-orange-400" /> {streak}d
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={() => {
              const next = !handRaised;
              setHandRaised(next);
              if (next) {
                jumpToStop('qa');
                speakClassroomLine(
                  `I see your raised hand, ${studentName.split(' ')[0]}! Go ahead and type your question below.`
                );
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              handRaised
                ? 'bg-amber-400 border-amber-300 text-dark'
                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Hand className="w-3.5 h-3.5" /> Raise Hand
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setReactMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <Smile className="w-3.5 h-3.5" /> React
            </button>
            {reactMenuOpen && (
              <div className="absolute bottom-11 left-0 rounded-2xl bg-[#162238] border border-white/20 px-2.5 py-1.5 flex gap-2 shadow-xl z-20">
                {['👏', '💡', '⭐', '🔥'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setReactionBurst(emoji);
                      setReactMenuOpen(false);
                      setTimeout(() => setReactionBurst(null), 1800);
                    }}
                    className="text-lg hover:scale-125 transition-transform cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              notesOpen
                ? 'bg-blue-600 border-sky-400 text-white'
                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5" /> Notes
          </button>

          <button
            type="button"
            onClick={() => jumpToStop('qa')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Ask Edina
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />} Fullscreen
          </button>

          <button
            type="button"
            onClick={() => {
              stopGuidanceAudio();
              router.push('/dash/student');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Leave
          </button>
        </div>
      </footer>

      {/* SWITCH TOPIC MODAL INSIDE CLASSROOM */}
      {topicModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border-[3px] border-dark bg-white text-dark p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">Teach a New Concept</h3>
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-600">
              Type any topic or question and Tutor Edina will open a fresh virtual whiteboard lesson right away.
            </p>
            <input
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="e.g., Explain the term verb, Fractions, Photosynthesis..."
              className="w-full rounded-xl border-2 border-dark px-3.5 py-2.5 text-xs font-bold text-dark outline-none focus:border-blue-600"
            />
            <div className="flex flex-wrap gap-1.5">
              {[
                'Explain the term noun',
                'Explain the term verb',
                'Fractions',
                'Photosynthesis',
                'Osmosis',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void handleSwitchTopic(preset)}
                  className="rounded-full bg-amber-100 hover:bg-yellow px-2.5 py-1 text-[11px] font-bold text-dark cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleSwitchTopic(topicInput)}
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs py-3 cursor-pointer"
            >
              Start Teaching This Topic →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
