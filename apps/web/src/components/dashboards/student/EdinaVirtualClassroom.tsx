'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Captions,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Flame,
  Hammer,
  Hand,
  HelpCircle,
  ImageIcon,
  Lightbulb,
  Lock,
  LogOut,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  NotebookPen,
  Pause,
  Play,
  Podcast,
  RotateCcw,
  Send,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Smile,
  Sparkles,
  Target,
  Trophy,
  Users,
  Video,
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
  type SlideQuizQuestion,
} from '@/lib/edina/virtualLessonEngine';
import {
  generateConceptIllustrationSvg,
  svgToDataUrl,
} from '@/lib/edina/conceptImageGenerator';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import AnimatedTutorAvatar from './AnimatedTutorAvatar';
import AnimatedWhiteboardStage from './AnimatedWhiteboardStage';
import MathAnimationCanvas from '@/components/curriculum/MathAnimationCanvas';
import { MANIMGX_PRESETS } from '@/lib/math-engine/manimgxPresets';
import { detectTopicDomain } from '@/lib/edina/mathWorkingsEngine';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { useSpeechInput } from '@/lib/voice/useSpeechInput';
import { ClassroomQuizModal } from '@/components/dashboards/student/ClassroomQuizModal';

type ScreenGate = 'style_pick' | 'style_confirm' | 'session_plan' | 'classroom';

type ClassroomStopId =
  | 'welcome'
  | 'walkthrough'
  | 'video'
  | 'reading'
  | 'practical'
  | 'podcast'
  | 'final_quiz'
  | 'qa';

type ClassroomStopSpec = {
  id: ClassroomStopId;
  code: string;
  title: string;
  minutes: number;
  summary: string;
  alwaysOn?: boolean;
};

type ClassroomVideoItem = {
  videoId: string;
  title: string;
  channel: string;
  durationLabel: string;
};

type WeeklyCurriculumItem = {
  id: string;
  gradeCode: string;
  gradeName: string;
  subjectName: string;
  title: string;
  weeklyTopic: string;
  description: string;
  weekNumber: number;
  termNumber: number;
  pdfSliceUrl: string | null;
  source: 'official_205_library' | 'tutor_published';
};

function deriveGradeCode(gradeLevel: string): string {
  const match = gradeLevel.match(/(\d+)/);
  if (match && match[1]) {
    const num = Math.max(1, Math.min(12, Number.parseInt(match[1], 10)));
    return `grade_${num}`;
  }
  return 'grade_1';
}

const ALL_STOPS: ClassroomStopSpec[] = [
  {
    id: 'welcome',
    code: '01 Intro · S',
    title: 'Story & Read-Ahead',
    minutes: 2,
    summary: 'SNAP Story Hook: Tutor Edina greets you, opens the Read-Ahead pack, and sets the stage.',
    alwaysOn: true,
  },
  {
    id: 'walkthrough',
    code: '02 Slides · N',
    title: 'Need & Whiteboard Slides',
    minutes: 5,
    summary: 'SNAP Need & Guided Steps: illustrated whiteboard slides + 5-question check.',
  },
  {
    id: 'video',
    code: '03 Video · N',
    title: 'Video Lesson',
    minutes: 5,
    summary: 'Dual-coding YouTube lesson selected for today’s topic + comprehension check.',
  },
  {
    id: 'reading',
    code: '04 Read · A',
    title: 'Reading Notebook',
    minutes: 6,
    summary: 'SNAP Answer Deep-Dive: lined study notebook with custom timer & reading checks.',
  },
  {
    id: 'practical',
    code: '05 Practical · A',
    title: 'Guided Practical',
    minutes: 5,
    summary: 'Hands-on application & teach-back with voice mic reply and Tutor Edina review.',
  },
  {
    id: 'podcast',
    code: '06 Podcast · A',
    title: 'Edina & Eddy Podcast',
    minutes: 4,
    summary: 'Eddy (Thinker Boss) asks Tutor Edina clarifying questions to deepen understanding.',
    alwaysOn: true,
  },
  {
    id: 'final_quiz',
    code: '07 Mastery · P',
    title: '10-Question Proof Quiz',
    minutes: 6,
    summary: 'SNAP Proof Exit Ticket: 10 auto-graded capstone questions to record mastery (+250 SP).',
    alwaysOn: true,
  },
  {
    id: 'qa',
    code: '08 Ask Edina · P',
    title: 'Ask Tutor Edina',
    minutes: 3,
    summary: 'One safe channel to ask Tutor Edina follow-up questions by typing or speaking.',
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

const EDDY_AVATAR_SRC = '/images/avatars/avatar-mentor-tech.jpg';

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
  initialNoteId = '',
  initialTerm,
  initialWeek,
  studentName,
  studentAvatarSrc,
  gradeLevel,
  learnerTrack,
  initialSp,
  initialStreak,
}: {
  initialTopic: string;
  initialSubject: string;
  initialNoteId?: string;
  initialTerm?: number;
  initialWeek?: number;
  studentName: string;
  studentAvatarSrc?: string | null;
  gradeLevel: string;
  learnerTrack: string | null;
  initialSp: number;
  initialStreak: number;
}) {
  const router = useRouter();
  const cleanInitialTopic = initialTopic.trim();
  const [hasExplicitTopic, setHasExplicitTopic] = useState(Boolean(cleanInitialTopic));
  const [topicInput, setTopicInput] = useState(cleanInitialTopic);
  const [activeTopicQuery, setActiveTopicQuery] = useState(cleanInitialTopic);
  const [activeSubject, setActiveSubject] = useState(initialSubject.trim() || 'General Studies');
  const [activeNoteId, setActiveNoteId] = useState(initialNoteId.trim());

  const [gate, setGate] = useState<ScreenGate>('style_pick');
  const [selectedStyle, setSelectedStyle] = useState<LearningStyleId>('builder');
  const [showWhyClass, setShowWhyClass] = useState(false);

  // Synced 205+ Official Weekly Curriculum & Tutor Lesson Notes state
  const [selectedTerm, setSelectedTerm] = useState(
    initialTerm && initialTerm >= 1 && initialTerm <= 3 ? initialTerm : 1
  );
  const [selectedWeek, setSelectedWeek] = useState(
    initialWeek && initialWeek >= 1 && initialWeek <= 12 ? initialWeek : 1
  );
  const [weeklyLessons, setWeeklyLessons] = useState<WeeklyCurriculumItem[]>([]);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [activePdfSliceUrl, setActivePdfSliceUrl] = useState<string | null>(null);

  const [lesson, setLesson] = useState<EdinaVirtualLesson>(() =>
    buildCuratedVirtualLesson({
      question: cleanInitialTopic || `${gradeLevel} Core Foundations`,
      subject: initialSubject.trim() || 'General Studies',
      gradeLevel,
      style: 'builder',
    })
  );
  const [lessonLoading, setLessonLoading] = useState(false);

  const [activeStop, setActiveStop] = useState<ClassroomStopId>('welcome');
  const [completedStops, setCompletedStops] = useState<Record<string, boolean>>({});
  const [awardedStops, setAwardedStops] = useState<Record<string, boolean>>({});
  const [inlinePdfOpen, setInlinePdfOpen] = useState(false);

  // Auto-playing Intro & Whiteboard Slides state
  const [introCardIdx, setIntroCardIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [maxSlideReached, setMaxSlideReached] = useState(0);
  const [whiteboardComplete, setWhiteboardComplete] = useState(false);
  const captionTimerRef = useRef<number | null>(null);
  const [autoPlayOn, setAutoPlayOn] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.25 | 1.5>(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [liveCaption, setLiveCaption] = useState('');
  const [slideImageUrl, setSlideImageUrl] = useState<string>(() =>
    svgToDataUrl(
      generateConceptIllustrationSvg({
        topic: cleanInitialTopic || `${gradeLevel} Core Foundations`,
        concept: cleanInitialTopic || `${gradeLevel} Core Foundations`,
      })
    )
  );
  const autoAdvanceTokenRef = useRef(0);

  // Quiz modal state (shared across Slide Quiz, Video Check, Reading Quiz, and 10-Q Final Quiz)
  const [quizModalConfig, setQuizModalConfig] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    questions: SlideQuizQuestion[];
    continueLabel: string;
    spPerCorrect: number;
    nextStop: ClassroomStopId | null;
    markStop: ClassroomStopId;
  } | null>(null);

  // Video Lesson & Video-Grounded Quiz state
  const [videos, setVideos] = useState<ClassroomVideoItem[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [videoQuizQuestions, setVideoQuizQuestions] = useState<SlideQuizQuestion[]>([]);
  const [videoQuizLoading, setVideoQuizLoading] = useState(false);
  const [videoQuizTranscriptUsed, setVideoQuizTranscriptUsed] = useState(false);

  // Reading Notebook & Timer state
  const [readingTimerModalOpen, setReadingTimerModalOpen] = useState(true);
  const [readingSecondsLeft, setReadingSecondsLeft] = useState(300);
  const [readingTimerRunning, setReadingTimerRunning] = useState(false);
  const [customReadMinutes, setCustomReadMinutes] = useState('');

  // Practical Lab state
  const [practicalText, setPracticalText] = useState('');
  const [practicalFeedback, setPracticalFeedback] = useState<string | null>(null);

  // Podcast Studio (Tutor Edina + Eddy) state
  const [podcastPlaying, setPodcastPlaying] = useState(false);
  const [podcastTurnIdx, setPodcastTurnIdx] = useState(0);
  const [podcastComplete, setPodcastComplete] = useState(false);
  const [podcastHistoryOpen, setPodcastHistoryOpen] = useState(false);
  const [quickAskOpen, setQuickAskOpen] = useState(false);
  const podcastTokenRef = useRef(0);

  // Ask Anything Q&A state
  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ id: string; role: 'edina' | 'student'; text: string }>>([]);

  // Shared Studio Chrome state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenWordIdx, setSpokenWordIdx] = useState(0);
  const [cascadeIdx, setCascadeIdx] = useState(-1);
  const [mathStudioOpen, setMathStudioOpen] = useState(false);
  const [mathLabParams, setMathLabParams] = useState<Record<string, number>>({});
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [reactionBurst, setReactionBurst] = useState<string | null>(null);
  const [reactMenuOpen, setReactMenuOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [readAheadOpen, setReadAheadOpen] = useState(false);
  const [dyslexiaMode, setDyslexiaMode] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [topicModalOpen, setTopicModalOpen] = useState(false);

  const [sp, setSp] = useState(initialSp);
  const [xp, setXp] = useState(50);
  const [streak] = useState(initialStreak);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const qaSpeech = useSpeechInput((transcript) => {
    setFollowUpInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });
  const practicalSpeech = useSpeechInput((transcript) => {
    setPracticalText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const studentAvatar = studentAvatarSrc || getDefaultAvatar('student', studentName).src;
  const classmates = useMemo(
    () => EDVOURA_AVATARS.filter((a) => a.src !== TUTOR_EDINA_AVATAR.src).slice(0, 4),
    []
  );

  const enabledStops = ALL_STOPS;
  const maxSessionSp = 600;
  const totalMinutes = enabledStops.reduce((sum, s) => sum + s.minutes, 0);
  const highestUnlockedIdx = useMemo(() => {
    const currentIdx = enabledStops.findIndex((s) => s.id === activeStop);
    let reached = Math.max(0, currentIdx);
    for (let i = 0; i < enabledStops.length - 1; i++) {
      if (completedStops[enabledStops[i].id]) {
        reached = Math.max(reached, i + 1);
      }
    }
    return reached;
  }, [activeStop, completedStops, enabledStops]);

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

  const domainInfo = useMemo(
    () => detectTopicDomain(lesson.cleanConcept || activeTopicQuery, activeSubject),
    [lesson.cleanConcept, activeTopicQuery, activeSubject]
  );

  const matchedMathPreset = useMemo(() => {
    if (!domainInfo.mathSolution) return null;
    return (
      MANIMGX_PRESETS.find((p) => p.id === domainInfo.mathSolution!.mathMotionPresetId) ||
      MANIMGX_PRESETS[0]
    );
  }, [domainInfo]);

  const resolvedMathParams = useMemo(() => {
    if (!matchedMathPreset) return {};
    const out: Record<string, number> = {};
    matchedMathPreset.parameters.forEach((p) => {
      out[p.id] =
        mathLabParams[p.id] ??
        domainInfo.mathSolution?.mathMotionDefaultParams?.[p.id] ??
        p.default;
    });
    return out;
  }, [matchedMathPreset, mathLabParams, domainInfo]);

  // Elapsed clock
  useEffect(() => {
    if (gate !== 'classroom') return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [gate]);

  // Reading countdown timer
  useEffect(() => {
    if (gate !== 'classroom' || activeStop !== 'reading' || !readingTimerRunning) return;
    const timer = setInterval(() => {
      setReadingSecondsLeft((prev) => {
        if (prev <= 1) {
          setReadingTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gate, activeStop, readingTimerRunning]);

  useEffect(() => {
    return () => {
      autoAdvanceTokenRef.current += 1;
      podcastTokenRef.current += 1;
      if (captionTimerRef.current !== null) {
        window.clearInterval(captionTimerRef.current);
        captionTimerRef.current = null;
      }
      stopGuidanceAudio();
    };
  }, []);

  // Load weekly curriculum notes (Official 205+ Library + Tutor Published) for the student's grade
  useEffect(() => {
    let cancelled = false;
    const loadWeekly = async () => {
      setWeeklyLoading(true);
      try {
        const gCode = deriveGradeCode(gradeLevel);
        const res = await fetch(
          `/api/edina/weekly-curriculum?gradeCode=${encodeURIComponent(gCode)}&week=${selectedWeek}&term=${selectedTerm}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { items?: WeeklyCurriculumItem[] };
        if (!cancelled && Array.isArray(data.items)) {
          setWeeklyLessons(data.items);
          if (!hasExplicitTopic && data.items.length > 0) {
            const first =
              data.items.find((it) => (it as { isUnlocked?: boolean }).isUnlocked !== false) ||
              data.items[0];
            const firstTopic = first.weeklyTopic || first.title;
            if (firstTopic) {
              setActiveNoteId(first.id);
              setActiveSubject(first.subjectName);
              setActiveTopicQuery(firstTopic);
              setActivePdfSliceUrl(first.pdfSliceUrl);
            }
          }
        }
      } catch {
        // Non-blocking curriculum sync
      } finally {
        if (!cancelled) setWeeklyLoading(false);
      }
    };
    void loadWeekly();
    return () => {
      cancelled = true;
    };
  }, [gradeLevel, selectedWeek, selectedTerm, hasExplicitTopic]);

  // Pre-generate quiz questions grounded in the selected YouTube video & transcript
  useEffect(() => {
    const activeVid = videos[activeVideoIdx] || videos[0] || null;
    if (!activeVid) {
      setVideoQuizQuestions([]);
      setVideoQuizTranscriptUsed(false);
      return;
    }
    let cancelled = false;
    const loadVideoQuiz = async () => {
      setVideoQuizLoading(true);
      try {
        const res = await fetch('/api/edina/video-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoId: activeVid.videoId,
            videoTitle: activeVid.title,
            videoChannel: activeVid.channel,
            topic: lesson.cleanConcept || activeTopicQuery,
            subject: activeSubject,
            gradeLevel,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          questions?: SlideQuizQuestion[];
          transcriptUsed?: boolean;
        };
        if (!cancelled && Array.isArray(data.questions)) {
          setVideoQuizQuestions(data.questions);
          setVideoQuizTranscriptUsed(Boolean(data.transcriptUsed));
        }
      } catch {
        // Non-blocking quiz fallback
      } finally {
        if (!cancelled) setVideoQuizLoading(false);
      }
    };
    void loadVideoQuiz();
    return () => {
      cancelled = true;
    };
  }, [videos, activeVideoIdx, lesson.cleanConcept, activeTopicQuery, activeSubject, gradeLevel]);

  const persistClassroomProgress = useCallback(
    async (patch: {
      completedStops?: Record<string, boolean>;
      awardedStops?: Record<string, boolean>;
      notesDraft?: string;
      lastQuizPercent?: number | null;
    }) => {
      try {
        await fetch('/api/student/classroom-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: lesson.cleanConcept || activeTopicQuery,
            ...patch,
          }),
        });
      } catch {
        // Non-blocking cloud sync
      }
    },
    [lesson.cleanConcept, activeTopicQuery]
  );

  // Restore saved progress & study notes for the active topic from Supabase
  useEffect(() => {
    let cancelled = false;
    const loadSaved = async () => {
      try {
        const res = await fetch(
          `/api/student/classroom-progress?topic=${encodeURIComponent(
            lesson.cleanConcept || activeTopicQuery
          )}`
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          progress?: {
            completedStops?: Record<string, boolean>;
            awardedStops?: Record<string, boolean>;
            notesDraft?: string;
          } | null;
        };
        if (cancelled || !json.progress) return;
        if (json.progress.completedStops) {
          setCompletedStops(json.progress.completedStops);
        }
        if (json.progress.awardedStops) {
          setAwardedStops(json.progress.awardedStops);
        }
        if (json.progress.notesDraft) {
          setNotesDraft(json.progress.notesDraft);
        }
      } catch {
        // Ignore offline fallback
      }
    };
    void loadSaved();
    return () => {
      cancelled = true;
    };
  }, [lesson.cleanConcept, activeTopicQuery]);

  const formatClock = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const awardSp = async (deltaSp: number, deltaXp = 40, stopKey?: string) => {
    if (stopKey && awardedStops[stopKey]) {
      // Prevent duplicate SP farming on already-awarded checkpoints
      return;
    }
    const nextAwarded = stopKey ? { ...awardedStops, [stopKey]: true } : awardedStops;
    if (stopKey) setAwardedStops(nextAwarded);
    if (deltaSp > 0) setSp((curr) => curr + deltaSp);
    if (deltaXp > 0) setXp((curr) => curr + deltaXp);
    if (stopKey) {
      void persistClassroomProgress({
        completedStops: { ...completedStops, [stopKey]: true },
        awardedStops: nextAwarded,
      });
    }
    if (deltaSp <= 0) return;
    try {
      await fetch('/api/student/pods', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deltaSp }),
      });
    } catch {
      // Non-blocking SP sync
    }
  };

  // Generate slide illustration whenever slideIdx or lesson changes
  const refreshSlideIllustration = useCallback(
    async (targetLesson: EdinaVirtualLesson, idx: number) => {
      const slide = targetLesson.slides[idx] || targetLesson.slides[0];
      const instantLocal = svgToDataUrl(
        generateConceptIllustrationSvg({
          topic: targetLesson.topic,
          concept: targetLesson.cleanConcept,
          slideTitle: slide?.title,
          corePoint: slide?.corePoint,
          examples: [slide?.workedExample || '', ...(slide?.bullets || []).slice(0, 2)],
        })
      );
      setSlideImageUrl(instantLocal);

      try {
        const res = await fetch('/api/edina/illustrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: targetLesson.topic,
            concept: targetLesson.cleanConcept,
            slideTitle: slide?.title,
            corePoint: slide?.corePoint,
            examples: [slide?.workedExample || '', ...(slide?.bullets || []).slice(0, 2)],
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as { imageUrl?: string };
          if (json.imageUrl) setSlideImageUrl(json.imageUrl);
        }
      } catch {
        // Already hydrated immediately above
      }
    },
    []
  );

  // Fetch matching YouTube concept videos
  const fetchTopicVideos = useCallback(async (topicStr: string, subjStr: string) => {
    setVideosLoading(true);
    try {
      const res = await fetch('/api/edina/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicStr, subject: subjStr }),
      });
      if (res.ok) {
        const json = (await res.json()) as { videos?: ClassroomVideoItem[] };
        if (Array.isArray(json.videos)) {
          setVideos(json.videos);
          setActiveVideoIdx(0);
        }
      }
    } catch {
      // Keep clean empty state fallback link
    } finally {
      setVideosLoading(false);
    }
  }, []);

  const loadVirtualLesson = async (
    topicStr: string,
    subjectStr: string,
    styleId: LearningStyleId,
    noteIdOverride?: string
  ) => {
    setLessonLoading(true);
    const localBuilt = buildCuratedVirtualLesson({
      question: topicStr,
      subject: subjectStr,
      gradeLevel,
      style: styleId,
    });
    setLesson(localBuilt);
    void refreshSlideIllustration(localBuilt, 0);
    void fetchTopicVideos(localBuilt.cleanConcept || topicStr, subjectStr);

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
          noteId: noteIdOverride ?? (activeNoteId || undefined),
          term: selectedTerm,
          week: selectedWeek,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { lesson?: EdinaVirtualLesson };
        if (json.lesson) {
          setLesson(json.lesson);
          void refreshSlideIllustration(json.lesson, 0);
          setNotesDraft(
            (prev) =>
              prev ||
              `${json.lesson?.topic}\n• ${json.lesson?.roundUp.takeaways.join('\n• ') || ''}`
          );
        }
      }
    } catch {
      // Local concept lesson already loaded
    } finally {
      setLessonLoading(false);
    }
  };

  const runSilentCaptionCadence = useCallback(
    (line: string, speed: number, onDone: () => void) => {
      if (captionTimerRef.current !== null) {
        window.clearInterval(captionTimerRef.current);
        captionTimerRef.current = null;
      }
      const total = Math.max(1, line.trim().split(/\s+/).filter(Boolean).length);
      let cursor = 0;
      setIsSpeaking(true);
      setSpokenWordIdx(0);
      const msPerWord = Math.max(145, Math.round(235 / Math.max(0.8, speed)));
      captionTimerRef.current = window.setInterval(() => {
        cursor += 1;
        setSpokenWordIdx(cursor);
        if (cursor >= total) {
          if (captionTimerRef.current !== null) {
            window.clearInterval(captionTimerRef.current);
            captionTimerRef.current = null;
          }
          setIsSpeaking(false);
          onDone();
        }
      }, msPerWord);
    },
    []
  );

  // Continuous auto-playing voice engine for Intro Cards & Whiteboard Slides
  const playIntroCardAt = useCallback(
    (idx: number, targetLesson: EdinaVirtualLesson, autoContinue: boolean, speed: number) => {
      const token = ++autoAdvanceTokenRef.current;
      if (idx >= targetLesson.introCards.length) {
        // Auto-advance straight from Intro into Whiteboard Slides!
        setCompletedStops((p) => {
          const updated = { ...p, welcome: true };
          void persistClassroomProgress({ completedStops: updated });
          return updated;
        });
        setActiveStop('walkthrough');
        setSlideIdx(0);
        setMaxSlideReached(0);
        setWhiteboardComplete(false);
        return;
      }

      const line = targetLesson.introCards[idx] || '';
      setIntroCardIdx(idx);
      setLiveCaption(line);
      setSpokenWordIdx(0);

      if (!autoContinue) {
        setIsSpeaking(false);
        return;
      }

      if (voiceMuted) {
        runSilentCaptionCadence(line, speed, () => {
          if (autoAdvanceTokenRef.current !== token) return;
          playIntroCardAt(idx + 1, targetLesson, true, speed);
        });
        return;
      }

      setIsSpeaking(true);
      speakGuidanceText(line, {
        rate: speed,
        voiceRole: 'edina',
        onProgress: (wIdx) => setSpokenWordIdx(wIdx),
        onDone: () => {
          if (autoAdvanceTokenRef.current !== token) return;
          setIsSpeaking(false);
          playIntroCardAt(idx + 1, targetLesson, true, speed);
        },
      });
    },
    [persistClassroomProgress, runSilentCaptionCadence, voiceMuted]
  );

  const playSlideAt = useCallback(
    (idx: number, targetLesson: EdinaVirtualLesson, autoContinue: boolean, speed: number) => {
      const token = ++autoAdvanceTokenRef.current;
      if (idx >= targetLesson.slides.length) {
        setIsSpeaking(false);
        setWhiteboardComplete(true);
        setCompletedStops((p) => {
          const updated = { ...p, walkthrough: true };
          void persistClassroomProgress({ completedStops: updated });
          return updated;
        });
        setLiveCaption(`Whiteboard complete! Take the quick comprehension quiz to unlock your Video Lesson.`);
        return;
      }

      const slide = targetLesson.slides[idx];
      setWhiteboardComplete(false);
      setSlideIdx(idx);
      setMaxSlideReached((m) => Math.max(m, idx));
      const script = slide.spokenScript || `${slide.title}. ${slide.corePoint}`;
      setLiveCaption(script);
      setSpokenWordIdx(0);
      void refreshSlideIllustration(targetLesson, idx);

      if (!autoContinue) {
        setIsSpeaking(false);
        return;
      }

      if (voiceMuted) {
        runSilentCaptionCadence(script, speed, () => {
          if (autoAdvanceTokenRef.current !== token) return;
          playSlideAt(idx + 1, targetLesson, true, speed);
        });
        return;
      }

      setIsSpeaking(true);
      speakGuidanceText(script, {
        rate: speed,
        voiceRole: 'edina',
        onProgress: (wIdx) => setSpokenWordIdx(wIdx),
        onDone: () => {
          if (autoAdvanceTokenRef.current !== token) return;
          setIsSpeaking(false);
          playSlideAt(idx + 1, targetLesson, true, speed);
        },
      });
    },
    [persistClassroomProgress, refreshSlideIllustration, runSilentCaptionCadence, voiceMuted]
  );

  // Trigger sequential option-marking cascade animation when entering Gate 3 (session_plan)
  useEffect(() => {
    if (gate !== 'session_plan') {
      setCascadeIdx(-1);
      return;
    }
    setCascadeIdx(-1);
    let step = 0;
    const timer = window.setInterval(() => {
      setCascadeIdx(step);
      step += 1;
      if (step >= ALL_STOPS.length) {
        window.clearInterval(timer);
      }
    }, 155);
    return () => window.clearInterval(timer);
  }, [gate]);

  // Trigger slide auto-play whenever entering walkthrough cleanly
  useEffect(() => {
    if (gate !== 'classroom' || activeStop !== 'walkthrough' || whiteboardComplete) return;
    if (autoPlayOn) {
      playSlideAt(slideIdx, lesson, true, playbackSpeed);
    }
    // Only trigger on stop switch / autoplay toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate, activeStop]);

  // Two-person Interview Podcast Studio playback (Eddy interviewing Tutor Edina, live CC reveal)
  const playPodcastFromTurn = useCallback(
    (idx: number, targetLesson: EdinaVirtualLesson, speed: number) => {
      const token = ++podcastTokenRef.current;
      const turns = targetLesson.podcastTurns || [];
      if (idx === 0) {
        setPodcastComplete(false);
      }
      if (idx >= turns.length) {
        setPodcastPlaying(false);
        setPodcastComplete(true);
        setIsSpeaking(false);
        setLiveCaption(
          'Studio Interview complete! Proceed to the 10-Question Final Mastery Quiz.'
        );
        setCompletedStops((p) => {
          const updated = { ...p, podcast: true };
          void persistClassroomProgress({ completedStops: updated });
          return updated;
        });
        return;
      }
      const turn = turns[idx];
      setPodcastPlaying(true);
      setPodcastTurnIdx(idx);
      setLiveCaption(turn.text);
      setSpokenWordIdx(0);

      const advanceNext = () => {
        if (podcastTokenRef.current !== token) return;
        window.setTimeout(() => {
          if (podcastTokenRef.current !== token) return;
          playPodcastFromTurn(idx + 1, targetLesson, speed);
        }, 220);
      };

      if (voiceMuted) {
        runSilentCaptionCadence(turn.text, speed, advanceNext);
        return;
      }

      setIsSpeaking(true);
      speakGuidanceText(turn.text, {
        rate: speed,
        voiceRole: turn.speaker,
        onProgress: (wIdx) => setSpokenWordIdx(wIdx),
        onDone: advanceNext,
      });
    },
    [persistClassroomProgress, runSilentCaptionCadence, voiceMuted]
  );

  const stopAllAudio = () => {
    autoAdvanceTokenRef.current += 1;
    podcastTokenRef.current += 1;
    if (captionTimerRef.current !== null) {
      window.clearInterval(captionTimerRef.current);
      captionTimerRef.current = null;
    }
    stopGuidanceAudio();
    setIsSpeaking(false);
    setSpokenWordIdx(0);
    setPodcastPlaying(false);
  };

  const enterClassroom = () => {
    setGate('classroom');
    setActiveStop('welcome');
    setIntroCardIdx(0);
    setSlideIdx(0);
    setMaxSlideReached(0);
    setWhiteboardComplete(false);
    setPodcastTurnIdx(0);
    setPodcastComplete(false);
    setCompletedStops({});
    setAutoPlayOn(true);
    setTimeout(() => {
      playIntroCardAt(0, lesson, true, playbackSpeed);
    }, 120);
  };

  const jumpToStop = (stopId: ClassroomStopId, forceAdvance = false) => {
    const targetIdx = enabledStops.findIndex((s) => s.id === stopId);
    if (!forceAdvance && targetIdx > highestUnlockedIdx) {
      // Strictly sequential flow: students cannot jump ahead of uncompleted stages
      return;
    }
    stopAllAudio();
    if (forceAdvance) {
      setCompletedStops((prev) => ({ ...prev, [activeStop]: true }));
    }
    setActiveStop(stopId);

    if (stopId === 'welcome') {
      playIntroCardAt(0, lesson, autoPlayOn, playbackSpeed);
    } else if (stopId === 'walkthrough') {
      setWhiteboardComplete(false);
      setSlideIdx(0);
      playSlideAt(0, lesson, autoPlayOn, playbackSpeed);
    } else if (stopId === 'video') {
      const videoNote =
        'Watch this video carefully — right after watching, you will answer questions from what you saw!';
      setLiveCaption(videoNote);
      if (!voiceMuted) {
        setIsSpeaking(true);
        speakGuidanceText(videoNote, {
          rate: playbackSpeed,
          voiceRole: 'edina',
          onDone: () => setIsSpeaking(false),
        });
      }
    } else if (stopId === 'reading') {
      setReadingTimerModalOpen(true);
      setReadingTimerRunning(false);
    } else if (stopId === 'podcast') {
      setPodcastHistoryOpen(false);
      playPodcastFromTurn(0, lesson, playbackSpeed);
    } else if (stopId === 'final_quiz') {
      setQuizModalConfig({
        open: true,
        title: 'Final Mastery Quiz',
        subtitle: `${lesson.topic} · 10-QUESTION ASSESSMENT`,
        questions: lesson.finalQuizQuestions,
        continueLabel: 'COMPLETE LESSON & CLAIM SP →',
        spPerCorrect: 25,
        nextStop: 'qa',
        markStop: 'final_quiz',
      });
    }
  };

  const openSlideQuizModal = () => {
    stopAllAudio();
    setQuizModalConfig({
      open: true,
      title: 'Slide Quiz',
      subtitle: 'WHITEBOARD COMPREHENSION CHECK',
      questions: lesson.slideQuizQuestions,
      continueLabel: 'CONTINUE TO VIDEO →',
      spPerCorrect: 25,
      nextStop: 'video',
      markStop: 'walkthrough',
    });
  };

  const openVideoQuizModal = () => {
    stopAllAudio();
    const vid = videos[activeVideoIdx] || videos[0] || null;
    const qs =
      videoQuizQuestions.length > 0
        ? videoQuizQuestions
        : lesson.slideQuizQuestions.slice(0, 4);
    setQuizModalConfig({
      open: true,
      title: 'Video Comprehension Quiz',
      subtitle: vid
        ? `${vid.title} · QUESTIONS FROM THIS VIDEO`
        : `${lesson.topic} · VIDEO CHECK`,
      questions: qs,
      continueLabel: 'CONTINUE TO READING →',
      spPerCorrect: 25,
      nextStop: 'reading',
      markStop: 'video',
    });
  };

  const openReadingQuizModal = () => {
    stopAllAudio();
    setReadingTimerRunning(false);
    setQuizModalConfig({
      open: true,
      title: 'Reading Check Quiz',
      subtitle: `${lesson.topic} · NOTEBOOK CHECK`,
      questions: lesson.notebook.readingQuizQuestions,
      continueLabel: 'CONTINUE TO PRACTICAL →',
      spPerCorrect: 25,
      nextStop: 'practical',
      markStop: 'reading',
    });
  };

  const handleImLost = (modality: 'simpler' | 'example' = 'simpler') => {
    stopAllAudio();
    setAutoPlayOn(false);
    const simpleMsg =
      modality === 'example'
        ? `Let us picture ${lesson.cleanConcept} with an everyday example: ${lesson.slides[slideIdx]?.workedExample || lesson.practicalLab.sampleAnswer}`
        : `No worry, ${studentName.split(' ')[0]}! Think of ${lesson.cleanConcept} in one plain sentence: ${lesson.slides[slideIdx]?.corePoint || lesson.introCards[2]}. Look at this easy example: ${lesson.slides[slideIdx]?.workedExample || lesson.practicalLab.sampleAnswer}`;
    setLiveCaption(simpleMsg);
    setIsSpeaking(true);
    speakGuidanceText(simpleMsg, {
      rate: 0.94,
      voiceRole: 'edina',
      onDone: () => setIsSpeaking(false),
    });

    // Log anonymized struggle signal & fetch adaptive explanation in background
    void fetch('/api/edina/virtual-class', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'confused_signal',
        subject: activeSubject,
        topic: lesson.topic,
        snapStage: activeStop === 'welcome' ? 'story' : activeStop === 'walkthrough' ? 'need' : 'answer',
        modality,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.answer && typeof data.answer === 'string') {
          setQaHistory((prev) => [...prev, { id: `${Date.now()}-adapt`, role: 'edina', text: data.answer }]);
        }
      })
      .catch(() => {});
  };

  const submitFollowUp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = followUpInput.trim();
    if (!q || followUpBusy) return;
    setFollowUpInput('');
    setQaHistory((prev) => [...prev, { id: `${Date.now()}-u`, role: 'student', text: q }]);
    setFollowUpBusy(true);
    try {
      let ans: string | undefined;
      let spoken: string | undefined;

      // Primary: safety-hardened SNAP Virtual Class pipeline (safeguarding, injection, quota, space separation, Ownership Rule)
      const vcRes = await fetch('/api/edina/virtual-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ask_edina',
          subject: activeSubject,
          topic: lesson.topic,
          snapStage: activeStop === 'welcome' ? 'story' : activeStop === 'walkthrough' ? 'need' : activeStop === 'final_quiz' || activeStop === 'qa' ? 'proof' : 'answer',
          message: q,
          intendedRecipient: 'edina',
        }),
      }).catch(() => null);

      if (vcRes?.ok) {
        const vcJson = (await vcRes.json().catch(() => ({}))) as {
          answer?: string;
          helplines?: Array<{ label: string; contact: string }>;
        };
        if (vcJson.answer) {
          ans = vcJson.answer;
          spoken = vcJson.answer;
        }
      }

      if (!ans) {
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
        ans =
          json.answer ||
          `Here is the simple answer for "${q}": focus directly on how ${lesson.cleanConcept} works in real examples.`;
        spoken = json.spokenSummary || ans;
      }

      setQaHistory((prev) => [...prev, { id: `${Date.now()}-e`, role: 'edina', text: ans! }]);
      if (!voiceMuted) {
        setIsSpeaking(true);
        speakGuidanceText(spoken || ans, {
          rate: playbackSpeed,
          onDone: () => setIsSpeaking(false),
        });
      }
    } finally {
      setFollowUpBusy(false);
    }
  };

  const handleSwitchTopic = async (
    newTopic: string,
    newSubj = activeSubject,
    pdfUrlOverride: string | null = null
  ) => {
    const trimmed = newTopic.trim();
    if (!trimmed) return;
    stopAllAudio();
    setTopicModalOpen(false);
    setActiveTopicQuery(trimmed);
    setActiveSubject(newSubj);
    setActivePdfSliceUrl(pdfUrlOverride);
    setTopicInput(trimmed);
    setQaHistory([]);
    setPracticalFeedback(null);
    setPracticalText('');
    setWhiteboardComplete(false);
    await loadVirtualLesson(trimmed, newSubj, selectedStyle);
    setCompletedStops({});
    setActiveStop('welcome');
    setIntroCardIdx(0);
    setSlideIdx(0);
    setMaxSlideReached(0);
    setPodcastTurnIdx(0);
    setPodcastComplete(false);
  };

  // =========================================================================
  // SCREEN 1: Learning Style Gate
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
              {activeTopicQuery
                ? `PERSONAL LESSON FLOW ON “${activeTopicQuery.toUpperCase()}” · PICK YOUR LEARNING STYLE BELOW`
                : `PERSONAL LESSON FLOW FOR ${gradeLevel.toUpperCase()} · PICK A WEEKLY TOPIC OR ASK ANY QUESTION (OPTIONAL)`}
            </p>
          </div>

          <div className="mx-auto max-w-xl flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-2">
            <input
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="Optional: Ask Tutor Edina any custom question or topic..."
              className="flex-1 min-w-[180px] bg-transparent px-3 py-1.5 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-400 outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const typed = topicInput.trim();
                if (typed) {
                  setHasExplicitTopic(true);
                  setActivePdfSliceUrl(null);
                  setActiveTopicQuery(typed);
                } else if (weeklyLessons.length > 0) {
                  const first = weeklyLessons[0];
                  setHasExplicitTopic(false);
                  setActiveSubject(first.subjectName);
                  setActiveTopicQuery(first.weeklyTopic || first.title);
                  setActivePdfSliceUrl(first.pdfSliceUrl);
                }
              }}
              className="rounded-xl bg-sky-500/20 border border-sky-400/40 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
            >
              Ask Custom Question
            </button>
          </div>

          <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                Or pick this week&apos;s lesson note ({gradeLevel})
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Select Term"
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(Number(e.target.value))}
                  className="rounded-lg border border-white/15 bg-[#0D1627] px-2 py-1 text-[11px] font-bold text-white outline-none"
                >
                  {[1, 2, 3].map((t) => (
                    <option key={t} value={t}>
                      Term {t}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select Week"
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(Number(e.target.value))}
                  className="rounded-lg border border-white/15 bg-[#0D1627] px-2 py-1 text-[11px] font-bold text-white outline-none"
                >
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((w) => (
                    <option key={w} value={w}>
                      Week {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {weeklyLoading ? (
              <p className="text-[11px] text-slate-400">Syncing weekly lesson notes...</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {weeklyLessons.map((item) => {
                  const itemUnlocked = (item as { isUnlocked?: boolean }).isUnlocked !== false;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!itemUnlocked}
                      onClick={() => {
                        if (!itemUnlocked) return;
                        const nextTopic = item.weeklyTopic || item.title;
                        setHasExplicitTopic(true);
                        setActiveNoteId(item.id);
                        setActiveSubject(item.subjectName);
                        setTopicInput(nextTopic);
                        setActiveTopicQuery(nextTopic);
                        setActivePdfSliceUrl(item.pdfSliceUrl);
                      }}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        !itemUnlocked
                          ? 'border-white/10 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                          : activeTopicQuery.toLowerCase() === (item.weeklyTopic || item.title).toLowerCase()
                          ? 'border-amber-400 bg-amber-400/20 text-amber-200 cursor-pointer'
                          : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer'
                      }`}
                    >
                      {!itemUnlocked ? '🔒 ' : ''}{item.subjectName}: {item.weeklyTopic}
                    </button>
                  );
                })}
              </div>
            )}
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
                Tutor Edina teaches automatically on an illustrated whiteboard, plays a curated YouTube video lesson, opens a timed reading notebook, hosts a two-person Podcast studio with Eddy, and ends with a 10-question quiz awarding Skill Points!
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
                    const resolvedTopic =
                      topicInput.trim() ||
                      activeTopicQuery.trim() ||
                      weeklyLessons[0]?.weeklyTopic ||
                      weeklyLessons[0]?.title ||
                      `${gradeLevel} Core Foundations`;
                    setActiveTopicQuery(resolvedTopic);
                    setSelectedStyle(style.id);
                    setGate('style_confirm');
                    void loadVirtualLesson(resolvedTopic, activeSubject, style.id);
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
  // SCREEN 2: Style Confirmation
  // =========================================================================
  if (gate === 'style_confirm') {
    return (
      <div className="min-h-[82vh] rounded-[28px] border-[3px] border-dark bg-[#090C12] text-white p-6 sm:p-10 flex flex-col items-center justify-center shadow-[8px_8px_0px_#060E1C]">
        <div className="w-full max-w-3xl space-y-6">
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
  // SCREEN 3: 8-Stop Session Planner
  // =========================================================================
  if (gate === 'session_plan') {
    return (
      <div className="min-h-[82vh] rounded-[28px] border-[3px] border-dark bg-[#EEF2F7] text-dark p-5 sm:p-10 flex flex-col items-center justify-center shadow-[8px_8px_0px_#060E1C]">
        <div className="w-full max-w-4xl space-y-5">
          <div className="bg-white rounded-[26px] border-[3px] border-dark shadow-[8px_8px_0px_#060E1C] overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-yellow to-emerald-500" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8 relative">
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
                      Includes auto-playing whiteboard illustrations, YouTube lesson, timed reading notebook, Tutor Edina &amp; Eddy Podcast Studio, and the 10-question Mastery Quiz!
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

              <div className="md:col-span-7 space-y-2.5 relative">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span className="uppercase tracking-wider font-black">
                    TODAY&apos;S FULL JOURNEY ({enabledStops.length} STEPS)
                  </span>
                  <span>About {totalMinutes} min</span>
                </div>

                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {ALL_STOPS.map((stop, stopOrderIdx) => {
                    const isStampingNow = cascadeIdx === stopOrderIdx;
                    const visibleAsChecked =
                      cascadeIdx === -1 || stopOrderIdx <= cascadeIdx;
                    return (
                      <div
                        key={stop.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 transition-all duration-300 ${
                          isStampingNow
                            ? 'border-blue-600 bg-blue-50/90 scale-[1.015] shadow-md ring-2 ring-blue-300'
                            : visibleAsChecked
                            ? 'border-slate-200 bg-white'
                            : 'border-slate-100 bg-slate-50 opacity-65'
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

                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                            visibleAsChecked
                              ? `bg-emerald-600 text-white ${isStampingNow ? 'scale-125' : 'scale-100'}`
                              : 'border-2 border-slate-300 bg-white text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </span>
                      </div>
                    );
                  })}
                </div>

                {cascadeIdx >= ALL_STOPS.length - 1 && (
                  <div className="rounded-2xl bg-[#0F172A] text-white px-4 py-3 shadow-xl border border-slate-700 flex items-center justify-between gap-2 animate-fadeIn">
                    <p className="text-xs font-extrabold">
                      Natural Guided Sequence Locked (+{maxSessionSp} SP) — each step unlocks as you finish the one before!
                    </p>
                    <span className="shrink-0 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
                      GUIDED FLOW
                    </span>
                  </div>
                )}

                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black text-blue-700">Up to +{maxSessionSp} SP</p>
                    <p className="text-xs text-slate-600 font-semibold">
                      Auto-graded quizzes + practical + 10-question final check.
                    </p>
                  </div>
                  <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
                </div>
              </div>
            </div>

            <div className="px-6 sm:px-8 py-3 bg-slate-50 border-t border-slate-200 flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-extrabold text-dark">
                {lessonLoading ? 'Preparing illustrations, videos & quiz...' : "Everything's ready for you"}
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
  // SCREEN 4: LIVE VIRTUAL CLASSROOM STUDIO
  // =========================================================================
  const activeStopSpec = enabledStops.find((s) => s.id === activeStop) || enabledStops[0];
  const currentIntroText =
    lesson.introCards[introCardIdx] || lesson.introCards[0] || lesson.spokenWelcome;
  const currentSlide = lesson.slides[slideIdx] || lesson.slides[0];
  const currentVideo = videos[activeVideoIdx] || videos[0] || null;
  const activePodcastTurn = lesson.podcastTurns[podcastTurnIdx] || lesson.podcastTurns[0];
  const resolvedPdfSliceUrl =
    activePdfSliceUrl ||
    weeklyLessons.find(
      (item) =>
        item.subjectName.toLowerCase() === activeSubject.toLowerCase() ||
        item.weeklyTopic.toLowerCase().includes(lesson.cleanConcept.toLowerCase())
    )?.pdfSliceUrl ||
    null;

  return (
    <div
      className={`rounded-[26px] border-[3px] border-dark bg-[#090F1A] text-white overflow-hidden shadow-[8px_8px_0px_#060E1C] flex flex-col ${
        fullscreen ? 'fixed inset-2 z-50' : 'min-h-[84vh]'
      } ${largeText ? 'text-base sm:text-lg' : ''} ${
        dyslexiaMode ? 'tracking-wide leading-relaxed' : ''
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
              Edvoura Virtual School · SNAP Flow · {gradeLevel} ({activeStyleObj.name})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-1 text-[10px] font-black text-emerald-300">
            <ShieldCheck className="w-3 h-3" /> AI Tutor · Edina
          </span>
          <button
            type="button"
            onClick={() => setDyslexiaMode((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              dyslexiaMode
                ? 'bg-yellow text-dark border-yellow'
                : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
            }`}
            title="Toggle Dyslexia-Friendly Spacing"
          >
            <Eye className="w-3 h-3" /> Spacing
          </button>
          <button
            type="button"
            onClick={() => setLargeText((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              largeText
                ? 'bg-yellow text-dark border-yellow'
                : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
            }`}
            title="Toggle Large Text"
          >
            A+
          </button>
          <Link
            href="/dash/student/practice"
            className="inline-flex items-center gap-1 rounded-full bg-yellow hover:bg-amber-300 border border-dark px-3 py-1 text-[11px] font-black text-dark"
          >
            Homework &amp; Exam Help →
          </Link>
          <span className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-mono font-bold text-white">
            {formatClock(elapsedSeconds)}
          </span>
          <span className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-black uppercase text-emerald-300">
            {activeStopSpec?.code || '01 Intro · S'}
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
            <Users className="w-3.5 h-3.5 text-emerald-400" /> {classmates.length + 2} in class
          </span>
        </div>
      </header>

      {howItWorksOpen && (
        <div className="px-4 py-2.5 bg-blue-950/70 border-b border-sky-400/30 flex items-center justify-between text-xs text-sky-100">
          <span>
            Tutor Edina plays each card &amp; whiteboard illustration automatically. Complete the Slide Quiz, Video Lesson, Timed Reading Notebook, Practical Lab, Edina &amp; Eddy Studio Podcast, and finish with the 10-Question Final Quiz for maximum Skill Points!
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

      {/* HOST & CLASSMATES STRIP */}
      <div className="px-4 py-2.5 bg-[#0A111E] border-b border-white/10 flex items-center gap-2.5 overflow-x-auto">
        <div
          className={`shrink-0 flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2 bg-[#111D33] transition-all ${
            isSpeaking ? 'border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.35)]' : 'border-white/15'
          }`}
        >
          <AnimatedTutorAvatar
            src={TUTOR_EDINA_AVATAR.src}
            alt="Tutor Edina"
            voiceRole="edina"
            isSpeaking={isSpeaking && (!podcastPlaying || activePodcastTurn?.speaker === 'edina')}
            wordProgress={spokenWordIdx}
            activeText={liveCaption}
            sizeClass="w-10 h-10"
            roundedClass="rounded-xl"
            showEqualizer
          />
          <div>
            <p className="text-xs font-black text-white">Edina · Host</p>
            <p className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
              <Mic className="w-3 h-3" />{' '}
              {isSpeaking && (!podcastPlaying || activePodcastTurn?.speaker === 'edina')
                ? 'Speaking'
                : 'Ready'}
            </p>
          </div>
        </div>

        {/* Eddy Co-Host / Classmate Tile */}
        <div
          className={`shrink-0 flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 bg-[#121B2E] transition-all ${
            isSpeaking && podcastPlaying && activePodcastTurn?.speaker === 'eddy'
              ? 'border-sky-400 shadow-[0_0_14px_rgba(56,189,248,0.35)]'
              : 'border-indigo-400/40'
          }`}
        >
          <AnimatedTutorAvatar
            src={EDDY_AVATAR_SRC}
            alt="Eddy"
            voiceRole="eddy"
            isSpeaking={isSpeaking && podcastPlaying && activePodcastTurn?.speaker === 'eddy'}
            wordProgress={spokenWordIdx}
            activeText={activePodcastTurn?.text || ''}
            sizeClass="w-9 h-9"
            roundedClass="rounded-xl"
            showEqualizer
          />
          <div>
            <p className="text-[11px] font-black text-white">Eddy</p>
            <p className="text-[9px] font-bold text-indigo-300">
              {isSpeaking && podcastPlaying && activePodcastTurn?.speaker === 'eddy'
                ? 'Asking Now'
                : 'Studio Co-Host'}
            </p>
          </div>
        </div>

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

        <div className="shrink-0 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 flex items-center gap-2 text-amber-300">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="text-[10px] font-black leading-tight">
            <p>Top of</p>
            <p>the class</p>
          </div>
        </div>

        {classmates.slice(0, 3).map((mate, idx) => (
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
        {/* CENTER STAGE (9 cols) */}
        <div className="xl:col-span-9 flex flex-col gap-3 min-w-0 relative">
          {reactionBurst && (
            <div className="absolute top-4 right-6 z-20 rounded-full bg-dark border border-white/30 text-white px-3 py-1 text-base font-black animate-bounce shadow-lg">
              {reactionBurst}
            </div>
          )}

          {/* 01 · INTRODUCTION (Auto-Playing + Seamless transition to Slides) */}
          {activeStop === 'welcome' && (
            <div className="flex-1 rounded-3xl border-[3px] border-sky-400/60 bg-gradient-to-br from-[#F8FAFF] via-[#ECF5FF] to-[#E6F4F1] text-dark p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center flex-1">
                <div className="lg:col-span-7 space-y-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-700">
                    <Sparkles className="w-3.5 h-3.5" /> Auto-Playing Live Intro
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-dark leading-tight">
                    Your Teacher is <span className="text-blue-600">Speaking Now.</span>
                  </h2>
                  <div className="rounded-2xl border-2 border-dark/15 bg-white p-5 shadow-sm space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-blue-700">
                      <span>● EDINA · SPEAKING</span>
                      <span className="text-slate-400">
                        {introCardIdx + 1} / {lesson.introCards.length}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-dark leading-relaxed">
                      {currentIntroText}
                    </p>
                  </div>

                  {/* SNAP Read-Ahead Pack (Prepare before diving into slides) */}
                  <div className="rounded-2xl border-2 border-amber-400/70 bg-amber-50/90 p-3.5 text-dark">
                    <button
                      type="button"
                      onClick={() => setReadAheadOpen((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-amber-900 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" /> Read-Ahead Pack &amp; Key Terms
                      </span>
                      {readAheadOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {readAheadOpen && (
                      <div className="mt-2.5 pt-2.5 border-t border-amber-300/70 space-y-2 text-xs">
                        {lesson.notebook.learningObjectives.slice(0, 2).map((obj, idx) => (
                          <p key={idx} className="font-bold text-dark/85">
                            • {obj}
                          </p>
                        ))}
                        {lesson.visualBreakdown[0]?.items?.slice(0, 3).map((term, idx) => (
                          <p key={idx} className="font-semibold text-dark/75">
                            <span className="font-black text-navy">{term.label}:</span> {term.detail}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-3xl bg-gradient-to-b from-[#0A53B3] to-[#083882] text-white p-4 sm:p-5 border-2 border-blue-400/50 shadow-xl space-y-3.5">
                    <div className="relative rounded-2xl overflow-hidden bg-[#061838] border border-white/20 p-4 flex items-center justify-center">
                      <AnimatedTutorAvatar
                        src={TUTOR_EDINA_AVATAR.src}
                        alt="Tutor Edina"
                        voiceRole="edina"
                        isSpeaking={isSpeaking}
                        wordProgress={spokenWordIdx}
                        activeText={currentIntroText}
                        sizeClass="w-36 h-36 sm:w-40 sm:h-40"
                        roundedClass="rounded-2xl"
                      />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-black">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> ON AIR
                      </div>
                    </div>
                    <div className="text-center">
                      <h3 className="text-base font-black">Edina — Virtual Teacher</h3>
                      <p className="text-[10px] font-extrabold uppercase tracking-widest text-sky-200">
                        AUTO-PLAYS INTO WHITEBOARD SLIDES
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (isSpeaking || autoPlayOn) {
                            stopAllAudio();
                            setAutoPlayOn(false);
                          } else {
                            setAutoPlayOn(true);
                            playIntroCardAt(introCardIdx, lesson, true, playbackSpeed);
                          }
                        }}
                        className="rounded-full bg-white text-dark px-4 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        {isSpeaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                        {isSpeaking ? 'Pause' : 'Auto-Play'}
                      </button>
                      <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-extrabold text-sky-100">
                        Flows to Slides →
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 02 · WHITEBOARD SLIDES (Webbo3 Screenshots 2, 3, 4 Aesthetic + Dynamic Illustrations + Auto-Play) */}
          {activeStop === 'walkthrough' && (
            <div className="flex-1 rounded-3xl border-[2.5px] border-emerald-500/70 bg-[#070B12] text-white p-4 sm:p-5 flex flex-col justify-between gap-4">
              {/* Top Horizontal Numbered Slide Pills + MathMotion / LexiCore Switch */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {lesson.slides.map((s, idx) => {
                    const isCurr = !whiteboardComplete && slideIdx === idx;
                    const isDone = whiteboardComplete || idx < slideIdx;
                    const slideLocked = !whiteboardComplete && idx > maxSlideReached;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={slideLocked}
                        onClick={() => {
                          if (slideLocked) return;
                          setMathStudioOpen(false);
                          setWhiteboardComplete(false);
                          playSlideAt(idx, lesson, autoPlayOn, playbackSpeed);
                        }}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                          slideLocked
                            ? 'bg-white/[0.03] border-white/10 text-slate-500 cursor-not-allowed opacity-60'
                            : isCurr
                            ? 'bg-blue-600 border-sky-400 text-white shadow cursor-pointer'
                            : isDone
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 cursor-pointer'
                            : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10 cursor-pointer'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-black/40 text-[10px] font-black flex items-center justify-center">
                          {isDone && !isCurr ? '✓' : slideLocked ? '🔒' : idx + 1}
                        </span>
                        <span className="truncate max-w-[160px]">{s.title.replace(/^\d+\.\s*/, '')}</span>
                      </button>
                    );
                  })}
                </div>

                {domainInfo.isMath && matchedMathPreset && (
                  <button
                    type="button"
                    onClick={() => setMathStudioOpen((v) => !v)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      mathStudioOpen
                        ? 'bg-amber-400 border-amber-300 text-dark shadow'
                        : 'bg-blue-600/25 border-sky-400/60 text-sky-200 hover:bg-blue-600/40'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {mathStudioOpen ? 'Back to Whiteboard' : 'Interactive MathMotion Lab'}
                  </button>
                )}
              </div>

              {/* Center Visual Stage: Interactive MathMotion Lab OR Whiteboard Complete OR Live Marker Whiteboard */}
              <div className="flex-1 flex flex-col items-center justify-center min-h-[260px] gap-3">
                {mathStudioOpen && matchedMathPreset ? (
                  <div className="w-full max-w-4xl space-y-3">
                    <MathAnimationCanvas
                      preset={matchedMathPreset}
                      params={resolvedMathParams}
                      onParamChange={(id, val) =>
                        setMathLabParams((prev) => ({ ...prev, [id]: val }))
                      }
                    />
                    <div className="rounded-2xl border border-white/15 bg-[#0D1627] p-3.5 grid sm:grid-cols-2 gap-3">
                      {matchedMathPreset.parameters.map((param) => (
                        <label key={param.id} className="space-y-1 text-xs">
                          <div className="flex justify-between font-bold text-slate-200">
                            <span>{param.name}</span>
                            <span className="text-amber-300">
                              {resolvedMathParams[param.id]} {param.unit || ''}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={param.min}
                            max={param.max}
                            step={param.step}
                            value={resolvedMathParams[param.id]}
                            onChange={(e) =>
                              setMathLabParams((prev) => ({
                                ...prev,
                                [param.id]: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-amber-400 cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ) : whiteboardComplete ? (
                  <div className="text-center space-y-5 max-w-md py-6">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                      <Award className="w-8 h-8" />
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-2xl sm:text-3xl font-black text-white">
                        Whiteboard Complete!
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-400 font-semibold">
                        Would you like to replay the slides or take the auto-graded Slide Quiz?
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setWhiteboardComplete(false);
                          setAutoPlayOn(true);
                          playSlideAt(0, lesson, true, playbackSpeed);
                        }}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Replay Slides
                      </button>
                      <button
                        type="button"
                        onClick={openSlideQuizModal}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-black text-white cursor-pointer shadow-lg"
                      >
                        <NotebookPen className="w-3.5 h-3.5" /> Take Quiz
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <AnimatedWhiteboardStage
                      slide={currentSlide}
                      slideIdx={slideIdx}
                      slideImageUrl={slideImageUrl}
                      topic={lesson.topic}
                      isSpeaking={isSpeaking}
                      spokenWordIdx={spokenWordIdx}
                      spokenText={liveCaption || currentSlide?.spokenScript || ''}
                      curriculumLabel={`Term ${selectedTerm} · Week ${selectedWeek} · ${activeSubject}`}
                      keyVocabulary={
                        (weeklyLessons.find((w) => w.id === activeNoteId) as { vocabulary?: string[] } | undefined)
                          ?.vocabulary || []
                      }
                    />
                    {domainInfo.isSpellingOrLanguage && domainInfo.spellingInfo && (
                      <div className="w-full max-w-4xl rounded-2xl border border-indigo-400/40 bg-[#111A30] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                            LexiCore Syllables:
                          </span>
                          {domainInfo.spellingInfo.syllables.map((syl, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => speakGuidanceText(syl, { rate: 0.85, voiceRole: 'edina' })}
                              className="rounded-lg border border-indigo-400/50 bg-indigo-500/20 hover:bg-indigo-500/35 px-2.5 py-1 text-xs font-black text-white cursor-pointer"
                            >
                              {syl}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            href="/dash/student/spelling-bee"
                            className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1 text-[11px] font-black text-dark"
                          >
                            Spelling Bee ↗
                          </Link>
                          <Link
                            href="/dash/student/vocabulary"
                            className="rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1 text-[11px] font-bold text-white"
                          >
                            Word Atlas ↗
                          </Link>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Bottom Live Captions (Word-by-Word Highlighting + Speaking Avatar) + Media Controls */}
              <div className="space-y-3">
                {captionsOn && (
                  <div className="rounded-2xl border border-white/15 bg-[#101622] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <AnimatedTutorAvatar
                        src={TUTOR_EDINA_AVATAR.src}
                        alt="Tutor Edina"
                        voiceRole="edina"
                        isSpeaking={isSpeaking}
                        wordProgress={spokenWordIdx}
                        activeText={liveCaption || currentSlide?.spokenScript || lesson.spokenWelcome}
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-full"
                        showEqualizer
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                          EDINA · LIVE CC
                        </p>
                        <p className="text-xs sm:text-sm leading-snug">
                          {(liveCaption || currentSlide?.spokenScript || lesson.spokenWelcome)
                            .split(/\s+/)
                            .filter(Boolean)
                            .map((word, wIdx) => {
                              const spokenHighlight =
                                isSpeaking ? wIdx <= spokenWordIdx : true;
                              return (
                                <span
                                  key={wIdx}
                                  className={`transition-colors duration-150 ${
                                    spokenHighlight
                                      ? 'text-white font-semibold'
                                      : 'text-slate-400 font-normal'
                                  }`}
                                >
                                  {word}{' '}
                                </span>
                              );
                            })}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleImLost('simpler')}
                        className="rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1.5 text-xs font-black text-dark cursor-pointer"
                      >
                        I&apos;m confused
                      </button>
                      <button
                        type="button"
                        onClick={() => handleImLost('example')}
                        className="rounded-lg bg-emerald-400 hover:bg-emerald-500 px-3 py-1.5 text-xs font-black text-dark cursor-pointer"
                      >
                        <Lightbulb className="inline w-3.5 h-3.5 mr-1" /> Example
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickAskOpen(true)}
                        className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                      >
                        Ask Edina
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextSpeed = playbackSpeed === 1 ? 1.25 : playbackSpeed === 1.25 ? 1.5 : 1;
                          setPlaybackSpeed(nextSpeed);
                          if (autoPlayOn && !whiteboardComplete) {
                            playSlideAt(slideIdx, lesson, true, nextSpeed);
                          }
                        }}
                        className="rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 px-2.5 py-1.5 text-xs font-black text-white cursor-pointer"
                      >
                        {playbackSpeed}x
                      </button>
                      <button
                        type="button"
                        onClick={() => setCaptionsOn((v) => !v)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-black cursor-pointer ${
                          captionsOn ? 'bg-blue-600/30 border-sky-400 text-sky-300' : 'bg-white/10 border-white/15 text-slate-300'
                        }`}
                      >
                        CC
                      </button>
                    </div>
                  </div>
                )}

                {/* Centered Play/Pause & Prev/Next Bar */}
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const prev = Math.max(0, slideIdx - 1);
                      playSlideAt(prev, lesson, autoPlayOn, playbackSpeed);
                    }}
                    aria-label="Previous slide"
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isSpeaking || autoPlayOn) {
                        stopAllAudio();
                        setAutoPlayOn(false);
                      } else {
                        setAutoPlayOn(true);
                        playSlideAt(slideIdx, lesson, true, playbackSpeed);
                      }
                    }}
                    aria-label="Play or pause slide narration"
                    className="w-12 h-12 rounded-full bg-white hover:bg-amber-200 text-dark flex items-center justify-center shadow-lg cursor-pointer"
                  >
                    {isSpeaking ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSlideAt(slideIdx + 1, lesson, autoPlayOn, playbackSpeed);
                    }}
                    aria-label="Next slide"
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 03 · VIDEO LESSON (Dynamic YouTube Finder + Player, matches Batch 2 Screenshot #3) */}
          {activeStop === 'video' && (
            <div className="flex-1 rounded-3xl border-[2.5px] border-white/15 bg-[#070B12] text-white p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">
                    ● VIDEO LESSON · {lesson.topic}
                  </span>
                  <h2 className="text-base sm:text-lg font-black text-white">
                    {currentVideo?.title || `${lesson.cleanConcept} Video Lesson`}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-[10px] font-black text-rose-200">
                    {videoQuizLoading
                      ? 'Preparing questions from video...'
                      : videoQuizTranscriptUsed
                      ? 'Video Quiz Ready (From Video)'
                      : 'Video Check Questions Ready'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void fetchTopicVideos(lesson.cleanConcept, activeSubject)}
                    className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    Refresh Videos
                  </button>
                </div>
              </div>

              {videosLoading ? (
                <div className="flex-1 min-h-[260px] rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center text-sm font-bold text-slate-300">
                  Finding educational YouTube lessons on {lesson.cleanConcept}...
                </div>
              ) : currentVideo ? (
                <div className="rounded-2xl overflow-hidden border border-white/15 bg-black aspect-video max-h-[370px] w-full mx-auto">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(currentVideo.videoId)}?rel=0`}
                    title={currentVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              ) : (
                <div className="flex-1 min-h-[240px] rounded-2xl border border-dashed border-white/20 bg-white/5 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <Video className="w-10 h-10 text-rose-400" />
                  <p className="text-sm font-bold text-white">
                    Open related YouTube lessons directly for &ldquo;{lesson.cleanConcept}&rdquo;:
                  </p>
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${lesson.cleanConcept} educational lesson for students`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-black text-white"
                  >
                    Watch on YouTube →
                  </a>
                </div>
              )}

              {videos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {videos.map((v, idx) => (
                    <button
                      key={v.videoId}
                      type="button"
                      onClick={() => setActiveVideoIdx(idx)}
                      className={`shrink-0 max-w-[230px] rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                        idx === activeVideoIdx
                          ? 'border-sky-400 bg-blue-600/25 text-white'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <p className="font-bold truncate">{v.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                        {v.channel} · {v.durationLabel}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] font-semibold text-slate-300">
                  Watch attentively — questions on what you just watched are waiting next.
                </p>
                <button
                  type="button"
                  onClick={openVideoQuizModal}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-black text-white cursor-pointer"
                >
                  Answer Video Quiz (+50 SP) →
                </button>
              </div>
            </div>
          )}

          {/* 04 · LINED-PAPER READING NOTEBOOK + STUDY TIMER + READING QUIZ (Batch 2 Screenshots #5-#10) */}
          {activeStop === 'reading' && (
            <div className="flex-1 rounded-3xl border-[2.5px] border-emerald-500/70 bg-[#0A101B] text-white p-4 sm:p-5 flex flex-col gap-3 relative overflow-hidden">
              {/* Top Notebook Timer Bar */}
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-black text-emerald-300">
                  STUDY NOTEBOOK · {lesson.cleanConcept}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const fullRead = [
                        ...lesson.notebook.learningObjectives,
                        lesson.notebook.calloutText,
                        ...lesson.notebook.pages.flatMap((p) => p.body),
                      ].join(' ');
                      speakGuidanceText(fullRead, { rate: playbackSpeed });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-bold text-emerald-300 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                  </button>
                  <span className="font-mono text-lg sm:text-xl font-black text-emerald-400">
                    {formatClock(readingSecondsLeft)}
                  </span>
                </div>
              </div>

              {/* Timer Setup Modal matching Batch 2 Screenshot #5 */}
              {readingTimerModalOpen ? (
                <div className="flex-1 flex items-center justify-center py-6">
                  <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#151A26] p-6 text-center space-y-5 shadow-2xl">
                    <div>
                      <h3 className="text-xl font-black text-white">How long do you want to read?</h3>
                      <p className="text-xs text-slate-400 font-semibold mt-1">
                        Timer runs gently while you read your study notebook.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[5, 10, 15, 20].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            setReadingSecondsLeft(mins * 60);
                            setReadingTimerModalOpen(false);
                            setReadingTimerRunning(true);
                          }}
                          className="rounded-xl border border-white/15 bg-white/[0.04] hover:bg-blue-600/30 hover:border-sky-400 py-3 text-sm font-black text-white cursor-pointer"
                        >
                          {mins} mins
                        </button>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const parsed = Math.max(1, Number.parseInt(customReadMinutes, 10) || 5);
                        setReadingSecondsLeft(parsed * 60);
                        setReadingTimerModalOpen(false);
                        setReadingTimerRunning(true);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={customReadMinutes}
                        onChange={(e) => setCustomReadMinutes(e.target.value)}
                        type="number"
                        min={1}
                        max={60}
                        placeholder="Custom minutes"
                        className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-black text-white cursor-pointer"
                      >
                        Start
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                /* Lined Cream Notebook Paper matching Batch 2 Screenshots #6-#10 */
                <div
                  className="flex-1 max-h-[430px] overflow-y-auto rounded-2xl border border-amber-200 bg-[#FFFDF7] text-slate-900 p-6 sm:pl-14 sm:pr-8 relative shadow-inner space-y-6"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(transparent, transparent 27px, #E2E8F0 28px)',
                  }}
                >
                  {/* Vertical Pink Notebook Margin Line */}
                  <div className="hidden sm:block absolute top-0 bottom-0 left-9 w-[2px] bg-rose-300/80" />

                  <div className="space-y-1">
                    <p className="text-xs font-bold italic text-blue-700">
                      Topic: {activeSubject} · {gradeLevel}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black text-blue-950 tracking-tight">
                      {lesson.topic}
                    </h2>
                  </div>

                  {/* Yellow "Today I will learn to" checklist */}
                  <div className="rounded-xl border border-amber-300 bg-white/95 p-4 shadow-sm space-y-2">
                    <span className="inline-block bg-yellow/75 px-2 py-0.5 text-sm font-black italic text-dark">
                      Today I will learn to:
                    </span>
                    <ul className="space-y-1.5 text-sm font-semibold text-slate-800">
                      {lesson.notebook.learningObjectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-4 h-4 mt-0.5 rounded border border-slate-400 shrink-0" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Sticky Callout Box */}
                  <div className="rounded-xl border border-sky-200 bg-sky-50/90 p-4 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-700">
                      {lesson.notebook.calloutHeading}
                    </p>
                    <p className="text-sm font-bold text-slate-800 leading-relaxed">
                      {lesson.notebook.calloutText}
                    </p>
                  </div>

                  {/* Multi-page Study Paragraphs + Example Note Boxes */}
                  {lesson.notebook.pages.map((pg, idx) => (
                    <div key={idx} className="space-y-3 border-t border-dashed border-slate-300 pt-4">
                      <h3 className="text-lg font-black italic text-blue-800">{pg.heading}</h3>
                      {pg.body.map((para, pIdx) => (
                        <p key={pIdx} className="text-sm sm:text-base font-medium leading-7 text-slate-800">
                          {para}
                        </p>
                      ))}
                      <div className="rounded-xl border border-rose-200 bg-rose-50/85 p-3.5 space-y-1">
                        <p className="text-xs font-black italic text-rose-800">{pg.exampleTitle}</p>
                        <p className="text-sm font-semibold text-slate-800">{pg.exampleBody}</p>
                      </div>
                      <p className="text-right text-xs italic text-slate-400">page {idx + 1}</p>
                    </div>
                  ))}

                  <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
                    {resolvedPdfSliceUrl ? (
                      <button
                        type="button"
                        onClick={() => setInlinePdfOpen(true)}
                        className="shrink-0 rounded-xl border border-blue-600 bg-blue-50 hover:bg-blue-100 px-4 py-2 text-xs font-black text-blue-800 cursor-pointer"
                      >
                        View Official Weekly PDF Note
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={openReadingQuizModal}
                      className="shrink-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-black text-white shadow cursor-pointer"
                    >
                      Take Auto-Generated Reading Quiz →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 05 · THE PRACTICAL LAB */}
          {activeStop === 'practical' && (
            <div className="flex-1 rounded-3xl border-[2.5px] border-dark bg-white text-dark p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                  HANDS-ON PRACTICAL LAB (+75 SP)
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-dark">
                  {lesson.practicalLab.title}
                </h2>
                <p className="text-sm font-bold text-slate-700">
                  {lesson.practicalLab.instruction}
                </p>
                <p className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-semibold text-amber-950">
                  💡 Hint: {lesson.practicalLab.hint}
                </p>
                <textarea
                  rows={4}
                  value={practicalText}
                  onChange={(e) => setPracticalText(e.target.value)}
                  placeholder={lesson.practicalLab.starterPrompt}
                  className="w-full rounded-xl border-2 border-dark/25 px-4 py-3 text-sm font-bold text-dark outline-none focus:border-blue-600"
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
                      {practicalSpeech.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {practicalSpeech.isListening ? 'Listening...' : 'Speak Answer'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const txt = practicalText.trim();
                      if (txt.length < 4) {
                        setPracticalFeedback('Write or speak your answer above first!');
                        return;
                      }
                      const lowered = txt.toLowerCase();
                      const requiredTokens = lesson.practicalLab.expectedKeywords || [];
                      const missingRequired =
                        requiredTokens.length > 0 &&
                        !requiredTokens.some((tok) => lowered.includes(tok.toLowerCase()));

                      if (missingRequired) {
                        const retryHint = `Almost there! Double-check your working carefully (hint: ${lesson.practicalLab.hint}) and try updating your answer.`;
                        setPracticalFeedback(retryHint);
                        speakGuidanceText(retryHint, { rate: playbackSpeed });
                        return;
                      }

                      if (requiredTokens.length === 0 && txt.split(/\s+/).filter(Boolean).length < 3) {
                        const moreDetail = `Good start! Add a bit more detail (at least a full phrase or example) so I can check it thoroughly.`;
                        setPracticalFeedback(moreDetail);
                        speakGuidanceText(moreDetail, { rate: playbackSpeed });
                        return;
                      }

                      const msg = `Spot on! Great working on ${lesson.cleanConcept}. Model solution: "${lesson.practicalLab.sampleAnswer}"`;
                      setPracticalFeedback(msg);
                      speakGuidanceText(msg, { rate: playbackSpeed });
                      setCompletedStops((p) => ({ ...p, practical: true }));
                      void awardSp(75, 60, 'practical');
                    }}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-black text-white cursor-pointer"
                  >
                    Check My Answer (+75 SP)
                  </button>
                  <button
                    type="button"
                    disabled={!completedStops.practical}
                    onClick={() => jumpToStop('podcast', true)}
                    className={`rounded-xl border-2 px-4 py-2 text-xs font-black flex items-center gap-1.5 ${
                      completedStops.practical
                        ? 'border-dark bg-yellow text-dark cursor-pointer hover:bg-amber-300'
                        : 'border-slate-300 bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {!completedStops.practical && <Lock className="w-3.5 h-3.5" />}
                    {completedStops.practical
                      ? 'Continue to Edina & Eddy Interview Studio →'
                      : 'Check Answer Above to Unlock Interview Studio'}
                  </button>
                </div>
                {practicalFeedback && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3.5 text-xs font-bold text-emerald-950">
                    {practicalFeedback}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 06 · TWO-PERSON AUDIO INTERVIEW PODCAST STUDIO (EDDY INTERVIEWING TUTOR EDINA) */}
          {activeStop === 'podcast' && (
            <div className="flex-1 rounded-3xl border-[2.5px] border-purple-500/60 bg-gradient-to-br from-[#0F1020] via-[#13182E] to-[#0B0F1A] text-white p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-purple-300">
                    <Podcast className="w-4 h-4" /> EDVOURA INTERVIEW STUDIO · EDDY &amp; TUTOR EDINA
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                    Eddy Interviews Tutor Edina on {lesson.cleanConcept}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (podcastPlaying) {
                        stopAllAudio();
                      } else {
                        const startAt = podcastComplete ? 0 : podcastTurnIdx;
                        playPodcastFromTurn(startAt, lesson, playbackSpeed);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 px-4 py-2 text-xs font-black text-white cursor-pointer"
                  >
                    {podcastPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                    {podcastPlaying ? 'Pause Interview' : podcastComplete ? 'Replay Interview' : 'Play Interview'}
                  </button>
                  <Link
                    href={`/dash/student/podcast?subject=${encodeURIComponent(activeSubject)}&topic=${encodeURIComponent(lesson.topic)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-2 text-xs font-black text-white"
                  >
                    Live Podcast Studio →
                  </Link>
                  <button
                    type="button"
                    disabled={!podcastComplete && !completedStops.podcast}
                    onClick={() => jumpToStop('final_quiz', true)}
                    className={`rounded-xl px-4 py-2 text-xs font-black flex items-center gap-1.5 ${
                      podcastComplete || completedStops.podcast
                        ? 'bg-yellow text-dark cursor-pointer hover:bg-amber-300'
                        : 'bg-white/10 text-slate-400 border border-white/15 cursor-not-allowed'
                    }`}
                  >
                    {!podcastComplete && !completedStops.podcast && <Lock className="w-3.5 h-3.5" />}
                    {podcastComplete || completedStops.podcast
                      ? 'Take 10-Question Final Quiz →'
                      : 'Finish Interview to Unlock Quiz'}
                  </button>
                </div>
              </div>

              {/* Dual Studio Host Stage — Enlarged Jaw-Split Lip-Sync Avatars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    role: 'eddy' as const,
                    name: 'Eddy',
                    subtitle: 'Thinker Boss · Asks Questions Only',
                    img: EDDY_AVATAR_SRC,
                    badge: 'ASKING QUESTION',
                    ring: 'border-sky-400 bg-sky-500/10 shadow-[0_0_26px_rgba(56,189,248,0.28)]',
                  },
                  {
                    role: 'edina' as const,
                    name: 'Tutor Edina',
                    subtitle: 'Master Educator · Deep Answers',
                    img: TUTOR_EDINA_AVATAR.src,
                    badge: 'EXPLAINING',
                    ring: 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_26px_rgba(16,185,129,0.28)]',
                  },
                ].map((host) => {
                  const speakingNow = podcastPlaying && activePodcastTurn?.speaker === host.role;
                  return (
                    <div
                      key={host.role}
                      className={`rounded-2xl border-2 p-4 flex items-center gap-4 transition-all ${
                        speakingNow ? host.ring : 'border-white/10 bg-white/[0.04] opacity-75'
                      }`}
                    >
                      <AnimatedTutorAvatar
                        src={host.img}
                        alt={host.name}
                        voiceRole={host.role}
                        isSpeaking={speakingNow}
                        wordProgress={spokenWordIdx}
                        activeText={speakingNow ? activePodcastTurn?.text || '' : ''}
                        sizeClass="w-24 h-24 sm:w-28 sm:h-28"
                        roundedClass="rounded-2xl"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-base font-black text-white">{host.name}</p>
                          {speakingNow && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                                host.role === 'eddy'
                                  ? 'bg-sky-400 text-dark'
                                  : 'bg-emerald-400 text-dark'
                              }`}
                            >
                              {host.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-slate-300">{host.subtitle}</p>
                        <div className="pt-1 flex items-center gap-1 h-4">
                          {[8, 16, 12, 17, 10].map((h, i) => (
                            <span
                              key={i}
                              style={{ height: speakingNow ? `${h}px` : '4px' }}
                              className={`w-1 rounded-full transition-all ${
                                speakingNow
                                  ? host.role === 'eddy'
                                    ? 'bg-sky-400 animate-pulse'
                                    : 'bg-emerald-400 animate-pulse'
                                  : 'bg-white/20'
                              }`}
                            />
                          ))}
                          <span
                            className={`ml-2 text-[10px] font-black ${
                              speakingNow
                                ? host.role === 'eddy'
                                  ? 'text-sky-300'
                                  : 'text-emerald-300'
                                : 'text-slate-400'
                            }`}
                          >
                            {speakingNow ? 'ON MIC · SPEAKING' : 'LISTENING'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* LIVE STUDIO CLOSED CAPTIONS (Streams Spoken Words Automatically — Never Pre-Pastes Future Dialogue) */}
              <div className="rounded-2xl border-2 border-purple-400/40 bg-[#090D18] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-[10px] font-black uppercase text-rose-200">
                      <span className={`w-1.5 h-1.5 rounded-full bg-rose-400 ${podcastPlaying ? 'animate-ping' : ''}`} />
                      LIVE CC
                    </span>
                    {activePodcastTurn && (
                      <span
                        className={`text-xs font-black uppercase tracking-wider ${
                          activePodcastTurn.speaker === 'eddy' ? 'text-sky-300' : 'text-amber-300'
                        }`}
                      >
                        {activePodcastTurn.speaker === 'eddy'
                          ? 'Eddy · Asking Question'
                          : 'Tutor Edina · Teaching Answer'}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-slate-400">
                    Turn {Math.min(podcastTurnIdx + 1, lesson.podcastTurns.length)} / {lesson.podcastTurns.length}
                  </span>
                </div>

                {/* Live word-by-word revealed caption */}
                <p className="min-h-[68px] text-sm sm:text-base leading-relaxed font-medium text-white">
                  {podcastComplete && !podcastPlaying ? (
                    <span className="text-emerald-300 font-bold">
                      Interview complete! Eddy and Tutor Edina covered every angle of {lesson.cleanConcept}. Click &ldquo;Take 10-Question Final Quiz →&rdquo; above to earn your mastery badge!
                    </span>
                  ) : (
                    (activePodcastTurn?.text || '')
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(
                        0,
                        podcastPlaying
                          ? Math.max(2, spokenWordIdx + 2)
                          : (activePodcastTurn?.text || '').split(/\s+/).filter(Boolean).length
                      )
                      .map((word, wIdx, visibleArr) => {
                        const isLatestWord = podcastPlaying && wIdx >= Math.max(0, visibleArr.length - 2);
                        return (
                          <span
                            key={wIdx}
                            className={`transition-colors duration-150 ${
                              isLatestWord ? 'text-yellow font-black' : 'text-slate-100'
                            }`}
                          >
                            {word}{' '}
                          </span>
                        );
                      })
                  )}
                </p>

                {/* Progress bar across interview turns */}
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-purple-400 to-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (((podcastComplete ? lesson.podcastTurns.length : podcastTurnIdx + 1) /
                          Math.max(1, lesson.podcastTurns.length)) *
                          100)
                      )}%`,
                    }}
                  />
                </div>

                {/* Optional recap ONLY for already-spoken turns (never shows unspoken script!) */}
                {podcastTurnIdx > 0 && (
                  <div className="pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setPodcastHistoryOpen((v) => !v)}
                      className="text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
                    >
                      {podcastHistoryOpen
                        ? `Hide Already-Heard Recap (${podcastTurnIdx})`
                        : `View Already-Heard Captions (${podcastTurnIdx})`}
                    </button>
                    {podcastHistoryOpen && (
                      <div className="mt-2 max-h-36 overflow-y-auto space-y-1.5 pr-1">
                        {lesson.podcastTurns.slice(0, podcastTurnIdx).map((pastTurn, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => playPodcastFromTurn(pIdx, lesson, playbackSpeed)}
                            className="w-full text-left rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] px-3 py-2 text-[11px] text-slate-300 cursor-pointer"
                          >
                            <span
                              className={`font-black uppercase mr-1.5 ${
                                pastTurn.speaker === 'edina' ? 'text-amber-300' : 'text-sky-300'
                              }`}
                            >
                              {pastTurn.name}:
                            </span>
                            {pastTurn.text}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 07 · FINAL 10-QUESTION QUIZ LAUNCH STAGE */}
          {activeStop === 'final_quiz' && (
            <div className="flex-1 rounded-3xl border-[2.5px] border-amber-400/70 bg-[#121622] text-white p-8 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-400 flex items-center justify-center text-amber-300">
                <Trophy className="w-8 h-8" />
              </div>
              <div className="max-w-md space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  Final 10-Question Mastery Quiz
                </h2>
                <p className="text-sm text-slate-300 font-medium">
                  Answer 10 auto-graded questions covering everything you explored in slides, video, notebook, and studio podcast to earn up to <strong>+250 SP</strong>!
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToStop('final_quiz', true)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-6 py-3.5 text-sm font-black text-white cursor-pointer shadow-xl"
              >
                Start 10-Question Quiz →
              </button>
            </div>
          )}

          {/* 08 · ASK ANYTHING Q&A */}
          {activeStop === 'qa' && (
            <div className="flex-1 rounded-3xl border-2 border-dark/15 bg-white text-dark p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                    ASK TUTOR EDINA ANYTHING LIVE
                  </span>
                  <button
                    type="button"
                    onClick={() => setTopicModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-100 hover:bg-yellow px-3 py-1 text-xs font-black text-dark cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Switch Concept Topic
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                  {qaHistory.length === 0 ? (
                    <p className="text-xs sm:text-sm font-semibold text-slate-600">
                      No question is too small! Ask a follow-up about <strong>{lesson.cleanConcept}</strong> or tap Speak below.
                    </p>
                  ) : (
                    qaHistory.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-xl p-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                          item.role === 'edina'
                            ? 'bg-slate-100 text-dark font-semibold'
                            : 'bg-[#0A1628] text-white font-bold ml-8'
                        }`}
                      >
                        {item.text}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={submitFollowUp} className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                <input
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                  placeholder={`Ask Tutor Edina about ${lesson.cleanConcept}...`}
                  className="flex-1 min-w-[180px] rounded-xl border-2 border-dark px-3.5 py-2.5 text-xs sm:text-sm font-bold text-dark outline-none focus:border-blue-600"
                />
                {qaSpeech.supported && (
                  <button
                    type="button"
                    onClick={qaSpeech.toggleListening}
                    aria-label="Ask Tutor Edina by voice"
                    className={`rounded-xl border-2 border-dark px-3.5 py-2 text-xs font-black flex items-center gap-1 cursor-pointer ${
                      qaSpeech.isListening
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-white hover:bg-amber-50 text-dark'
                    }`}
                  >
                    {qaSpeech.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {qaSpeech.isListening ? 'Listening' : 'Speak'}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={followUpBusy || !followUpInput.trim()}
                  className="rounded-xl bg-yellow border-2 border-dark px-4 py-2 text-xs font-black text-dark flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> {followUpBusy ? '...' : 'Ask'}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: SESSION & 8-STEP LESSON FLOW */}
        <aside className="xl:col-span-3 flex flex-col gap-3">
          <div className="rounded-2xl border border-white/10 bg-[#121B2E] p-4 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              SESSION
            </p>
            <h3 className="text-sm font-black text-white">{lesson.topic}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Follow along with Tutor Edina &amp; Eddy through every classroom step.
            </p>
            <button
              type="button"
              onClick={() => setTopicModalOpen(true)}
              className="mt-1 w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Change Concept Topic
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121B2E] p-4 space-y-2 flex-1">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                LESSON FLOW
              </p>
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                Guided Order
              </span>
            </div>
            {enabledStops.map((stop, stopIdx) => {
              const isCurrent = stop.id === activeStop;
              const isDone = !!completedStops[stop.id];
              const isLocked = stopIdx > highestUnlockedIdx;
              return (
                <button
                  key={stop.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) jumpToStop(stop.id);
                  }}
                  title={
                    isLocked
                      ? 'Complete earlier steps in order to unlock this stage'
                      : stop.title
                  }
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs font-extrabold flex items-center justify-between transition-all border ${
                    isLocked
                      ? 'bg-white/[0.02] border-white/5 text-slate-500 cursor-not-allowed opacity-60'
                      : isCurrent
                      ? 'bg-blue-600 border-sky-400 text-white cursor-default'
                      : isDone
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 cursor-pointer hover:bg-emerald-950/80'
                      : 'bg-white/[0.06] border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer'
                  }`}
                >
                  <span className="truncate">{stop.code} · {stop.title}</span>
                  {isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  ) : isDone && !isCurrent ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* PERSONAL NOTES DRAWER */}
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

      {/* BOTTOM CONTROL DOCK */}
      <footer className="px-4 py-3 bg-[#0D1627] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-black">
          <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-amber-300">
            ⚡ {xp} XP
          </span>
          <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-sky-300 flex items-center gap-1.5">
            {sp.toLocaleString()} SP · <Flame className="w-3.5 h-3.5 text-orange-400" /> {streak}d
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={() => {
              const nextMuted = !voiceMuted;
              setVoiceMuted(nextMuted);
              if (nextMuted) stopAllAudio();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {voiceMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            {voiceMuted ? 'Muted' : 'Audio On'}
          </button>

          <button
            type="button"
            onClick={() => {
              setHandRaised(true);
              setQuickAskOpen((v) => !v);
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
            onClick={() => setFullscreen((v) => !v)}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />} Fullscreen
          </button>

          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              router.push('/dash/student');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Leave
          </button>
        </div>
      </footer>

      {/* AUTO-GRADED QUIZ & CIRCULAR % RESULT MODAL (Slides Quiz, Reading Quiz, Final 10-Q Quiz) */}
      {quizModalConfig && (
        <ClassroomQuizModal
          open={quizModalConfig.open}
          quizTitle={quizModalConfig.title}
          quizSubtitle={quizModalConfig.subtitle}
          questions={quizModalConfig.questions}
          continueLabel={quizModalConfig.continueLabel}
          spPerCorrect={quizModalConfig.spPerCorrect}
          onComplete={(correctCount, totalCount, spEarned) => {
            const mark = quizModalConfig.markStop;
            const next = quizModalConfig.nextStop;
            const pct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : null;
            setQuizModalConfig(null);
            setCompletedStops((p) => {
              const updated = { ...p, [mark]: true };
              void persistClassroomProgress({ completedStops: updated, lastQuizPercent: pct });
              return updated;
            });
            if (pct !== null) {
              void fetch('/api/student/topic-mastery/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  subject: activeSubject,
                  topic: lesson.topic,
                  isCorrect: pct >= 70,
                }),
              }).catch(() => {});
            }
            void awardSp(spEarned, 100, `quiz_${mark}`);
            if (next) jumpToStop(next, true);
          }}
          onClose={() => setQuizModalConfig(null)}
        />
      )}

      <PDFViewerModal
        isOpen={inlinePdfOpen && Boolean(resolvedPdfSliceUrl)}
        onClose={() => setInlinePdfOpen(false)}
        pdfUrl={resolvedPdfSliceUrl}
        title={`${lesson.topic} — Weekly Study Note`}
      />

      {/* INLINE QUICK-ASK DRAWER (Raise Hand without skipping Lesson Flow sequence) */}
      {quickAskOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl border-[3px] border-dark bg-white text-dark p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AnimatedTutorAvatar
                  src={TUTOR_EDINA_AVATAR.src}
                  alt="Tutor Edina"
                  voiceRole="edina"
                  isSpeaking={isSpeaking}
                  wordProgress={spokenWordIdx}
                  activeText={qaHistory[qaHistory.length - 1]?.text || ''}
                  sizeClass="w-10 h-10"
                  roundedClass="rounded-full"
                />
                <div>
                  <h3 className="text-sm font-black text-dark">Ask Tutor Edina</h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Hand raised during {activeStopSpec?.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuickAskOpen(false);
                  setHandRaised(false);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {qaHistory.length === 0 ? (
                <p className="text-xs font-semibold text-slate-600">
                  Have a quick question about <strong>{lesson.cleanConcept}</strong>? Ask here and keep your spot in the lesson!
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
            <form onSubmit={submitFollowUp} className="flex gap-2">
              <input
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                placeholder={`Ask Tutor Edina about ${lesson.cleanConcept}...`}
                className="flex-1 rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold text-dark outline-none focus:border-blue-600"
              />
              {qaSpeech.supported && (
                <button
                  type="button"
                  onClick={qaSpeech.toggleListening}
                  className={`rounded-xl border-2 border-dark px-3 py-2 text-xs font-black cursor-pointer ${
                    qaSpeech.isListening ? 'bg-rose-500 text-white' : 'bg-white text-dark'
                  }`}
                >
                  {qaSpeech.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="submit"
                disabled={followUpBusy || !followUpInput.trim()}
                className="rounded-xl bg-yellow border-2 border-dark px-4 py-2 text-xs font-black text-dark disabled:opacity-50 cursor-pointer"
              >
                {followUpBusy ? '...' : 'Ask'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SWITCH CONCEPT MODAL */}
      {topicModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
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
              Ask any topic — Tutor Edina loads illustrated slides, a matching YouTube video, a reading notebook, a podcast with Eddy, and a 10-question mastery quiz!
            </p>
            <input
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="e.g., Explain the term verb, Fractions, Photosynthesis..."
              className="w-full rounded-xl border-2 border-dark px-3.5 py-2.5 text-xs font-bold text-dark outline-none focus:border-blue-600"
            />
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                  Weekly Lesson Notes ({gradeLevel})
                </p>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Modal Term"
                    value={selectedTerm}
                    onChange={(e) => setSelectedTerm(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-dark outline-none"
                  >
                    {[1, 2, 3].map((t) => (
                      <option key={t} value={t}>
                        Term {t}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Modal Week"
                    value={selectedWeek}
                    onChange={(e) => setSelectedWeek(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-dark outline-none"
                  >
                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map((w) => (
                      <option key={w} value={w}>
                        Week {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {weeklyLoading ? (
                <p className="text-[11px] font-semibold text-slate-500">Loading weekly lessons...</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {weeklyLessons.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        void handleSwitchTopic(
                          item.weeklyTopic || item.title,
                          item.subjectName,
                          item.pdfSliceUrl
                        )
                      }
                      className="rounded-full border border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-400 px-2.5 py-1 text-[11px] font-bold text-dark cursor-pointer"
                    >
                      {item.subjectName}: {item.weeklyTopic}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Subtraction (54 - 27)',
                'Explain the term noun',
                'Multiplication',
                'Fractions',
                'Spelling & Syllables',
                'Photosynthesis',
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
