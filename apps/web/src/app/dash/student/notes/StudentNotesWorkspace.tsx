'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, BookOpen, ChevronDown, Volume2, Square, Play, Pause, Lock, GraduationCap, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { PRIMARY_1_OFFICIAL_NOTES, PRIMARY_2_OFFICIAL_NOTES, PRIMARY_3_OFFICIAL_NOTES, PRIMARY_4_OFFICIAL_NOTES, PRIMARY_5_OFFICIAL_NOTES, PRIMARY_6_OFFICIAL_NOTES, JSS_1_OFFICIAL_NOTES, JSS_2_OFFICIAL_NOTES, JSS_3_OFFICIAL_NOTES, SS_1_OFFICIAL_NOTES, SS_2_OFFICIAL_NOTES, SS_3_OFFICIAL_NOTES, OFFICIAL_CURRICULUM_DATABASE } from '@/lib/curriculumNotes';
import type { CurriculumSubjectPack } from '@/lib/curriculumPackLoader';
import type { CurriculumUnlockState } from '@/lib/curriculumUnlockStore';
import StudentAITutorWidget from '@/components/dashboards/ai/StudentAITutorWidget';

type ResourceCard = {
  id: string;
  subject: string;
  title: string;
  tutor: string;
};

type RevisionCard = {
  id: string;
  subject: string;
  note: string;
};

type AILessonNote = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  grade: string;
  content: Record<string, unknown>;
  createdAt: string;
};

type LessonExplainerMode =
  | 'simple'
  | 'harder_examples'
  | 'checks_for_understanding'
  | 'revision_notes';

type LessonExplainerResult = {
  title: string;
  explanation: string;
  examples: string[];
  checks: Array<{ question: string; answerHint: string }>;
  revisionNotes: string[];
  nextStep: string;
};

const EXPLAINER_OPTIONS: Array<{ value: LessonExplainerMode; label: string }> = [
  { value: 'simple', label: 'Explain Simply' },
  { value: 'harder_examples', label: 'Harder Examples' },
  { value: 'checks_for_understanding', label: '5 Checks' },
  { value: 'revision_notes', label: 'Revision Notes' },
];

function AudioNotePlayer({ textToRead, title }: { textToRead: string; title: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(1.0);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function handlePlay() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = textToRead
      .replace(/[*#_~`]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(`${title}. ${cleanText}`);
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
    setIsPaused(false);
  }

  function handlePause() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
    setIsPlaying(false);
  }

  function handleStop() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border-[2px] border-dark bg-yellow/20 p-2.5 shadow-[2px_2px_0px_#060E1C]">
      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-dark">
        <Volume2 className="h-4 w-4" />
        <span>Audio Reader</span>
      </div>

      <div className="flex items-center gap-1.5 ml-auto">
        {!isPlaying ? (
          <button
            type="button"
            onClick={handlePlay}
            className="flex items-center gap-1 rounded-lg border-[1.5px] border-dark bg-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-dark shadow-[1.5px_1.5px_0px_#060E1C] hover:translate-x-[0.5px] hover:translate-y-[0.5px]"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>{isPaused ? 'Resume' : 'Listen'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePause}
            className="flex items-center gap-1 rounded-lg border-[1.5px] border-dark bg-amber-200 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-dark shadow-[1.5px_1.5px_0px_#060E1C]"
          >
            <Pause className="h-3 w-3 fill-current" />
            <span>Pause</span>
          </button>
        )}

        {(isPlaying || isPaused) && (
          <button
            type="button"
            onClick={handleStop}
            className="flex items-center gap-1 rounded-lg border-[1.5px] border-dark bg-rose-200 px-2 py-1 text-[10px] font-black uppercase text-dark shadow-[1.5px_1.5px_0px_#060E1C]"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop</span>
          </button>
        )}

        <select
          value={rate}
          onChange={(e) => {
            const newRate = parseFloat(e.target.value);
            setRate(newRate);
            if (isPlaying) {
              handleStop();
            }
          }}
          className="rounded-lg border-[1.5px] border-dark bg-white px-1.5 py-1 text-[10px] font-black outline-none"
        >
          <option value={0.8}>0.8x</option>
          <option value={1.0}>1.0x</option>
          <option value={1.2}>1.2x</option>
        </select>
      </div>
    </div>
  );
}

function StudentLessonNoteView({ note, onOpenPdf, studentGradeCode }: { note: AILessonNote; onOpenPdf?: (pdfUrl: string, title: string) => void; studentGradeCode?: string }) {
  const [expanded, setExpanded] = useState(false);
  const content = note.content;
  const explanation = typeof content.explanation === 'string' ? content.explanation : '';
  const lessonSummary = typeof content.lesson_summary === 'string' ? content.lesson_summary : '';
  const typesOrCategories = Array.isArray(content.types_or_categories) ? content.types_or_categories : [];
  const importancePoints = Array.isArray(content.importance_points) ? content.importance_points : [];
  const keyPoints = Array.isArray(content.key_points) ? content.key_points : [];
  const workedExamples = Array.isArray(content.worked_examples) ? content.worked_examples : [];
  const realWorldExamples = Array.isArray(content.real_world_examples) ? content.real_world_examples : [];
  const practiceQuestions = Array.isArray(content.practice_questions) ? content.practice_questions : [];
  const learningChecks = Array.isArray(content.learning_checks) ? content.learning_checks : [];


  const officialFileUrl =
    (typeof content.official_file_url === 'string' && content.official_file_url) ||
    (typeof content.pdf_url === 'string' && content.pdf_url) ||
    (typeof content.fileUrl === 'string' && content.fileUrl) ||
    (note.id.startsWith('official_pub_') || note.id.startsWith('p3_') || note.id.startsWith('p1_') || note.id.startsWith('p2_') || note.id.startsWith('p4_') || note.id.startsWith('p5_') || note.id.startsWith('p6_')
      ? (OFFICIAL_CURRICULUM_DATABASE[studentGradeCode || 'grade_3'] || PRIMARY_3_OFFICIAL_NOTES).find(
          (n) => n.id === note.id || n.id === note.id.replace('official_pub_', '')
        )?.fileUrl || null
      : null);

  const fullTextToRead = useMemo(() => {
    return [
      lessonSummary,
      explanation,
      keyPoints.join('. '),
      importancePoints.join('. '),
    ].filter(Boolean).join('. ');
  }, [lessonSummary, explanation, keyPoints, importancePoints]);

  // Instructional materials for student — YouTube and image search links
  const materials = content.instructional_materials;
  const hasMaterials = materials && typeof materials === 'object' && !Array.isArray(materials);
  const youtubeVideos = hasMaterials && Array.isArray((materials as Record<string, unknown>).youtube_videos)
    ? (materials as Record<string, unknown>).youtube_videos as Array<Record<string, unknown>>
    : [];
  const imageResources = hasMaterials && Array.isArray((materials as Record<string, unknown>).image_resources)
    ? (materials as Record<string, unknown>).image_resources as Array<Record<string, unknown>>
    : [];

  return (
    <article className="border-[3px] border-dark rounded-2xl bg-white overflow-hidden shadow-[4px_4px_0px_#060E1C]">
      {/* Header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-start justify-between gap-3 p-4 text-left transition-colors hover:bg-off-white/50 sm:p-5"
      >
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/40">
              {note.subject} · {note.grade}
            </span>
            {(note.id.startsWith('tutor_res_') || Boolean(note.content?.is_offline_activity) || note.title.toLowerCase().includes('offline')) && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-400 text-[10px] font-black uppercase text-emerald-800 tracking-wider shadow-sm">
                📝 1-on-1 Offline Class Note
              </span>
            )}
          </div>
          <h3 className="mt-1 text-base font-black text-dark break-words sm:text-lg">{note.title}</h3>
          {lessonSummary ? (
            <p className="mt-1 text-sm font-semibold text-dark/60 line-clamp-2">{lessonSummary}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {officialFileUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPdf?.(officialFileUrl, note.title);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow border-[2px] border-dark rounded-xl text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C] hover:bg-yellow-400 active:scale-95 transition-all cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-dark" />
              <span>📖 Read PDF</span>
            </button>
          )}
          <ChevronDown className={`h-5 w-5 mt-1 text-dark/40 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Audio Reader */}
      <div className="px-4 pb-3 sm:px-5">
        <AudioNotePlayer textToRead={fullTextToRead || note.title} title={note.title} />
      </div>

      {/* Expanded content */}
      {expanded ? (
        <div className="border-t-[2px] border-dark p-5 space-y-5">
          {/* Explanation */}
          {explanation ? (
            <div className="rounded-xl border-[2px] border-dark bg-off-white p-4">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">📖 Explanation</p>
              <p className="text-sm font-semibold leading-7 text-dark/80 whitespace-pre-line">{explanation}</p>
            </div>
          ) : null}

          {typesOrCategories.length > 0 ? (
            <div className="rounded-xl border-[2px] border-dark bg-cyan-50 p-4">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">Types / Categories</p>
              <ul className="list-disc space-y-1 pl-5 text-sm font-semibold text-dark/80">
                {typesOrCategories.map((item, index) => (
                  <li key={`type-${index}`}>{String(item)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {importancePoints.length > 0 ? (
            <div className="rounded-xl border-[2px] border-dark bg-amber-50 p-4">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">Importance</p>
              <ul className="list-disc space-y-1 pl-5 text-sm font-semibold text-dark/80">
                {importancePoints.map((item, index) => (
                  <li key={`importance-${index}`}>{String(item)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Key Points */}
          {keyPoints.length > 0 ? (
            <div className="rounded-xl border-[2px] border-dark bg-green-50 p-4">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">💡 Key Points</p>
              <ul className="list-disc space-y-1 pl-5 text-sm font-semibold text-dark/80">
                {keyPoints.map((item, index) => (
                  <li key={`kp-${index}`}>{String(item)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Worked Examples */}
          {workedExamples.length > 0 ? (
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">✏️ Worked Examples</p>
              <div className="space-y-3">
                {workedExamples.map((item, index) => {
                  const row = item && typeof item === 'object' && !Array.isArray(item) ? item as Record<string, unknown> : {};
                  return (
                    <div key={`we-${index}`} className="rounded-xl border-[2px] border-dark bg-blue-50 p-4">
                      <p className="text-sm font-black text-dark">{String(row.title ?? `Example ${index + 1}`)}</p>
                      <p className="mt-2 text-sm font-semibold leading-7 text-dark/80 whitespace-pre-line">{String(row.explanation ?? '')}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Real-World Examples */}
          {realWorldExamples.length > 0 ? (
            <div className="rounded-xl border-[2px] border-dark bg-purple-50 p-4">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">🌍 Real-World Examples</p>
              <ul className="list-disc space-y-1 pl-5 text-sm font-semibold text-dark/80">
                {realWorldExamples.map((item, index) => (
                  <li key={`rwe-${index}`}>{String(item)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Practice Questions — NO answer hints shown to students */}
          {practiceQuestions.length > 0 ? (
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">📝 Practice Questions</p>
              <div className="space-y-2">
                {practiceQuestions.map((item, index) => {
                  const row = item && typeof item === 'object' && !Array.isArray(item) ? item as Record<string, unknown> : {};
                  const difficulty = String(row.difficulty ?? 'medium');
                  const diffColors: Record<string, string> = {
                    easy: 'bg-green-100 text-green-800 border-green-300',
                    medium: 'bg-amber-100 text-amber-800 border-amber-300',
                    hard: 'bg-red-100 text-red-800 border-red-300',
                  };
                  return (
                    <div key={`pq-${index}`} className="flex items-start gap-3 rounded-xl border-[2px] border-dark bg-off-white p-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[2px] border-dark bg-white text-xs font-black text-dark">
                        {index + 1}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-dark">{String(row.question ?? '')}</p>
                        <span className={`mt-1 inline-block rounded-lg border-[1.5px] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${diffColors[difficulty] ?? diffColors.medium}`}>
                          {difficulty}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Learning Checks */}
          {learningChecks.length > 0 ? (
            <div className="rounded-xl border-[2px] border-dark bg-cyan-50 p-4">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">🔍 Check Your Understanding</p>
              <ul className="list-disc space-y-1 pl-5 text-sm font-semibold text-dark/80">
                {learningChecks.map((item, index) => (
                  <li key={`lc-${index}`}>{String(item)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Study Videos and Images */}
          {(youtubeVideos.length > 0 || imageResources.length > 0) ? (
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-dark/60">📚 Study Resources</p>
              <div className="grid gap-3 md:grid-cols-2">
                {youtubeVideos.length > 0 ? (
                  <div className="rounded-xl border-[2px] border-dark bg-off-white p-4">
                    <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-dark/50">📺 Videos</p>
                    <div className="space-y-2">
                      {youtubeVideos.map((item, index) => (
                        <a
                          key={`yt-${index}`}
                          href={String(item.url ?? '#')}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg border border-dark/20 bg-white p-2 text-sm font-bold text-dark underline decoration-yellow underline-offset-2 hover:bg-yellow/10 transition-colors"
                        >
                          {String(item.title ?? 'Study video')}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
                {imageResources.length > 0 ? (
                  <div className="rounded-xl border-[2px] border-dark bg-off-white p-4">
                    <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-dark/50">🖼️ Images</p>
                    <div className="space-y-2">
                      {imageResources.map((item, index) => (
                        <a
                          key={`img-${index}`}
                          href={String(item.url ?? '#')}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg border border-dark/20 bg-white p-2 text-sm font-bold text-dark underline decoration-yellow underline-offset-2 hover:bg-yellow/10 transition-colors"
                        >
                          {String(item.title ?? 'Study image')}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

type StudentNotesWorkspaceProps = {
  resources: ResourceCard[];
  revisionList: RevisionCard[];
  aiLessonNotes: AILessonNote[];
  studentGradeCode?: string;
  studentGradeName?: string;
  curriculumSubjects?: CurriculumSubjectPack[];
  curriculumUnlocks?: Record<string, CurriculumUnlockState>;
};

export default function StudentNotesWorkspace({
  resources,
  revisionList,
  aiLessonNotes,
  studentGradeCode = 'grade_1',
  studentGradeName = 'Grade 1',
  curriculumSubjects = [],
  curriculumUnlocks = {},
}: StudentNotesWorkspaceProps) {
  const [selectedResourceId, setSelectedResourceId] = useState<string>(resources[0]?.id ?? '');
  const [explainerMode, setExplainerMode] = useState<LessonExplainerMode>('simple');
  const [isExplaining, setIsExplaining] = useState(false);
  const [explainerFeedback, setExplainerFeedback] = useState('');
  const [explainerResult, setExplainerResult] = useState<LessonExplainerResult | null>(null);

  const selectedResource = useMemo(
    () => resources.find((entry) => entry.id === selectedResourceId) ?? resources[0] ?? null,
    [resources, selectedResourceId],
  );

  const relatedRevisionNote = useMemo(() => {
    if (!selectedResource) {
      return null;
    }

    return (
      revisionList.find((entry) => entry.subject === selectedResource.subject) ??
      revisionList[0] ??
      null
    );
  }, [revisionList, selectedResource]);

  const runExplainer = async () => {
    if (!selectedResource) {
      setExplainerFeedback('No tutor note is available yet for Edvoura AI to explain.');
      return;
    }

    setIsExplaining(true);
    setExplainerResult(null);
    setExplainerFeedback('Edvoura AI is reworking this study note...');

    try {
      const response = await fetch('/api/ai/explain-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: explainerMode,
          topic: selectedResource.title,
          subject: selectedResource.subject,
          gradeLevel: 'Student Study Hub',
          lessonText: [
            `Subject: ${selectedResource.subject}`,
            `Study note title: ${selectedResource.title}`,
            `Tutor: ${selectedResource.tutor}`,
            `Revision focus: ${relatedRevisionNote?.note ?? 'Review the latest tutor guidance and practice carefully.'}`,
          ].join('\n'),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setExplainerFeedback(data.detail || data.error || 'Unable to explain this note right now.');
        return;
      }

      setExplainerResult(data.explanation);
      setExplainerFeedback(`Edvoura AI prepared a ${explainerMode.replaceAll('_', ' ')} version.`);
    } catch (error: unknown) {
      setExplainerFeedback(
        error instanceof Error ? error.message : 'Unable to explain this note right now.',
      );
    } finally {
      setIsExplaining(false);
    }
  };

  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [activePdfTitle, setActivePdfTitle] = useState<string>('');
  const [publishedOfficialIds, setPublishedOfficialIds] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<'all' | 'offline_tutorial' | 'pdf_master' | 'quizzes' | 'stories' | 'guides'>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCurriculumTerm, setActiveCurriculumTerm] = useState<1 | 2 | 3>(1);
  const [selectedCurriculumNoteId, setSelectedCurriculumNoteId] = useState<string>(
    curriculumSubjects[0]?.noteId ?? ''
  );

  const availableSubjects = useMemo(() => {
    const subjects = new Set<string>();
    aiLessonNotes.forEach((note) => {
      if (note.subject) subjects.add(note.subject.trim());
    });
    return Array.from(subjects);
  }, [aiLessonNotes]);

  const filteredNotes = useMemo(() => {
    return aiLessonNotes.filter((note) => {
      const titleLower = note.title.toLowerCase();
      const subjectLower = note.subject.toLowerCase();
      const qLower = searchQuery.toLowerCase().trim();

      if (qLower && !titleLower.includes(qLower) && !subjectLower.includes(qLower)) {
        return false;
      }

      if (selectedSubjectFilter !== 'all' && subjectLower !== selectedSubjectFilter.toLowerCase()) {
        return false;
      }

      const hasPdf =
        (typeof note.content.official_file_url === 'string' && note.content.official_file_url) ||
        (typeof note.content.pdf_url === 'string' && note.content.pdf_url) ||
        note.id.startsWith('official_pub_') || note.id.startsWith('p') || note.id.startsWith('jss') || note.id.startsWith('ss');

      const isQuiz = titleLower.includes('quiz') || Array.isArray(note.content.quiz_data) || Array.isArray(note.content.questions);
      const isStory = titleLower.includes('lion') || titleLower.includes('story') || titleLower.includes('fable') || Boolean(note.content.story_content);
      const isOffline = note.id.startsWith('tutor_res_') || Boolean(note.content?.is_offline_activity) || titleLower.includes('offline') || (note.topic && note.topic.toLowerCase().includes('offline'));

      if (activeCategory === 'offline_tutorial') return isOffline;
      if (activeCategory === 'pdf_master') return Boolean(hasPdf);
      if (activeCategory === 'quizzes') return isQuiz;
      if (activeCategory === 'stories') return isStory;
      if (activeCategory === 'guides') return !hasPdf && !isQuiz && !isStory;

      return true;
    });
  }, [aiLessonNotes, activeCategory, selectedSubjectFilter, searchQuery]);

  return (
    <div className="w-full max-w-[1320px] space-y-6 sm:space-y-8">
      <section className="rounded-[24px] border-[4px] border-dark bg-white p-5 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-8">
        <h1 className="text-3xl font-heading tracking-tight text-dark sm:text-4xl">Notes and Resources</h1>
        <p className="mt-3 text-sm normal-case text-dark/70 font-semibold">
          Keep study materials, tutor notes, lesson notes, and revision references in one academic base.
        </p>
      </section>

      {/* Grade-by-Grade Structured Term 1-3 Curriculum Hub (Read Ahead in Virtual Class) */}
      {curriculumSubjects.length > 0 && (
        <section className="rounded-[24px] border-[4px] border-dark bg-white p-5 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b-[3px] border-dark/10 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-100 border-[2px] border-dark rounded-lg text-[10px] font-black uppercase text-indigo-950 shadow-[2px_2px_0px_#060E1C]">
                <GraduationCap className="w-3.5 h-3.5" /> {studentGradeName} Complete Syllabus · Terms 1–3
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-dark tracking-tight">
                Weekly Curriculum Roadmap &amp; Pre-Class Study
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-dark/70">
                Select a Term &amp; Subject below. Weeks unlocked by your teacher let you read the lesson note and enter Edina Virtual Class ahead of class!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([1, 2, 3] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActiveCurriculumTerm(t)}
                  className={`rounded-xl border-[2.5px] border-dark px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                    activeCurriculumTerm === t
                      ? 'bg-yellow text-dark shadow-[3px_3px_0px_#060E1C]'
                      : 'bg-slate-100 text-dark/70 hover:bg-slate-200'
                  }`}
                >
                  {t === 1 ? '1st Term' : t === 2 ? '2nd Term' : '3rd Term'}
                </button>
              ))}
            </div>
          </div>

          {/* Subject Pills */}
          <div className="flex flex-wrap gap-2">
            {curriculumSubjects.map((subj) => {
              const active = (selectedCurriculumNoteId || curriculumSubjects[0]?.noteId) === subj.noteId;
              const unlockedWk = curriculumUnlocks[subj.noteId]?.unlockedWeek ?? 1;
              return (
                <button
                  key={subj.noteId}
                  type="button"
                  onClick={() => setSelectedCurriculumNoteId(subj.noteId)}
                  className={`rounded-xl border-2 border-dark px-3.5 py-2 text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-dark text-yellow shadow-[3px_3px_0px_#F5C518]'
                      : 'bg-off-white text-dark hover:bg-yellow/30'
                  }`}
                >
                  <span>{subj.subjectName}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-black ${active ? 'bg-yellow text-dark' : 'bg-emerald-100 text-emerald-900'}`}>
                    Wk {unlockedWk}
                  </span>
                </button>
              );
            })}
          </div>

          {(() => {
            const activeSubjectPack =
              curriculumSubjects.find((s) => s.noteId === selectedCurriculumNoteId) ||
              curriculumSubjects[0];
            if (!activeSubjectPack) return null;
            const activeTermGroup =
              activeSubjectPack.terms.find((t) => t.termNumber === activeCurriculumTerm) ||
              activeSubjectPack.terms[0];
            const unlockedCumulativeWeek =
              curriculumUnlocks[activeSubjectPack.noteId]?.unlockedWeek ?? 1;

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dark bg-sky-50 px-4 py-3">
                  <div>
                    <p className="text-sm font-black text-dark">
                      {activeSubjectPack.subjectName} · {activeTermGroup?.termName}
                    </p>
                    <p className="text-xs font-semibold text-dark/70">
                      Unlocked by Teacher up to Cumulative Week {unlockedCumulativeWeek} ({activeSubjectPack.totalPages} Official Pages)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePdfUrl(
                        `/api/pdf-stream?pdfUrl=${encodeURIComponent(activeSubjectPack.fileUrl)}&unlockedWeek=${unlockedCumulativeWeek}&subjectId=${encodeURIComponent(activeSubjectPack.noteId)}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white hover:bg-yellow px-3.5 py-2 text-xs font-black text-dark cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" /> Open Unlocked PDF Pages
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {(activeTermGroup?.weeks ?? []).map((wk) => {
                    const isUnlocked = wk.absoluteWeek <= unlockedCumulativeWeek;
                    const virtualClassHref = `/dash/student/virtual-class?noteId=${encodeURIComponent(
                      activeSubjectPack.noteId
                    )}&term=${wk.term}&week=${wk.week}&topic=${encodeURIComponent(
                      wk.topic
                    )}&subject=${encodeURIComponent(activeSubjectPack.subjectName)}`;

                    return (
                      <div
                        key={`${activeSubjectPack.noteId}-t${wk.term}-w${wk.week}`}
                        className={`rounded-2xl border-[2.5px] border-dark p-4 flex flex-col justify-between gap-3 transition-all ${
                          isUnlocked
                            ? 'bg-off-white shadow-[4px_4px_0px_#060E1C]'
                            : 'bg-slate-100/80 opacity-80'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-lg border border-dark bg-white px-2.5 py-0.5 text-[10px] font-black uppercase text-dark">
                              Term {wk.term} · Week {wk.week}
                            </span>
                            {isUnlocked ? (
                              <span className="rounded-full bg-emerald-200 border border-emerald-700 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-950">
                                Unlocked
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 border border-slate-400 px-2 py-0.5 text-[9px] font-black uppercase text-slate-700">
                                <Lock className="w-2.5 h-2.5" /> Teacher Lock
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm font-black text-dark leading-snug">{wk.topic}</h3>

                          {isUnlocked ? (
                            <>
                              <p className="text-xs font-semibold text-dark/75 line-clamp-3">
                                {wk.summary}
                              </p>
                              {wk.objectives.length > 0 && (
                                <ul className="space-y-1 text-[11px] font-semibold text-dark/70 list-disc pl-4">
                                  {wk.objectives.slice(0, 2).map((obj, idx) => (
                                    <li key={idx} className="line-clamp-2">{obj}</li>
                                  ))}
                                </ul>
                              )}
                            </>
                          ) : (
                            <p className="text-xs font-semibold text-slate-500">
                              Unlocks automatically once your teacher advances class pacing to Term {wk.term}, Week {wk.week}.
                            </p>
                          )}
                        </div>

                        {isUnlocked ? (
                          <Link
                            href={virtualClassHref}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-dark bg-yellow hover:bg-amber-300 px-3 py-2 text-xs font-black text-dark shadow-[2px_2px_0px_#060E1C]"
                          >
                            <span>Read Ahead in Virtual Class</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-400 px-3 py-2 text-center text-[11px] font-bold text-slate-500">
                            Awaiting Teacher Unlock
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Segmented Kid-Friendly Lesson Notes Viewport */}
      <section className="rounded-[24px] border-[4px] border-dark bg-white p-5 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-7 space-y-6">
        {/* Header & Live Count Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-[3px] border-dark/10 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow border-[2px] border-dark rounded-lg text-[10px] font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C]">
              📚 Segmented Study Hub · Grade {studentGradeName}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-dark tracking-tight">
              Pushed Lesson Notes &amp; Resources
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-dark/70">
              Easily explore your official curriculum PDF notes, interactive quizzes, and story guides.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-xl border-[2.5px] border-dark bg-emerald-300 text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C]">
              🚀 {aiLessonNotes.length} Live Note{aiLessonNotes.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* 1. Category Segment Pills (Tabs) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {[
            { id: 'all', label: '🌟 All Notes', icon: '✨', count: aiLessonNotes.length },
            {
              id: 'offline_tutorial',
              label: '📝 Offline 1-on-1 Class Activities',
              icon: '📝',
              count: aiLessonNotes.filter(n => n.id.startsWith('tutor_res_') || Boolean(n.content?.is_offline_activity) || n.title.toLowerCase().includes('offline') || (n.topic && n.topic.toLowerCase().includes('offline'))).length
            },
            {
              id: 'pdf_master',
              label: '📚 Master PDF Notes',
              icon: '📄',
              count: aiLessonNotes.filter(n => n.id.startsWith('official_pub_') || n.id.startsWith('p') || n.id.startsWith('jss') || n.id.startsWith('ss') || n.content.official_file_url).length
            },
            {
              id: 'quizzes',
              label: '🎯 Quizzes & Practice',
              icon: '🎯',
              count: aiLessonNotes.filter(n => n.title.toLowerCase().includes('quiz') || n.content.quiz_data || n.content.questions).length
            },
            {
              id: 'stories',
              label: '📜 Fables & Stories',
              icon: '📖',
              count: aiLessonNotes.filter(n => n.title.toLowerCase().includes('lion') || n.title.toLowerCase().includes('story') || n.content.story_content).length
            },
          ].map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id as 'all' | 'offline_tutorial' | 'pdf_master' | 'quizzes' | 'stories' | 'guides')}
                className={`px-3.5 py-2 rounded-xl border-[2.5px] border-dark text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-yellow text-dark shadow-[3px_3px_0px_#060E1C] scale-105'
                    : 'bg-slate-100 hover:bg-slate-200 text-dark/70 shadow-[2px_2px_0px_#060E1C]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md border border-dark text-[9px] font-black ${isActive ? 'bg-dark text-yellow' : 'bg-white text-dark'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2. Subject Quick Filter Pills & Search Box */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl border-[2px] border-dark bg-slate-50">
          <div className="flex flex-wrap items-center gap-2 overflow-x-auto">
            <span className="text-[10px] font-black uppercase text-dark/60 shrink-0">Filter Subject:</span>
            <button
              type="button"
              onClick={() => setSelectedSubjectFilter('all')}
              className={`px-3 py-1 rounded-lg border border-dark text-[11px] font-black uppercase transition-all cursor-pointer ${
                selectedSubjectFilter === 'all' ? 'bg-dark text-white' : 'bg-white text-dark hover:bg-gray-100'
              }`}
            >
              All Subjects
            </button>
            {availableSubjects.map((subj) => {
              const isSelected = selectedSubjectFilter.toLowerCase() === subj.toLowerCase();
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubjectFilter(subj)}
                  className={`px-3 py-1 rounded-lg border border-dark text-[11px] font-black uppercase transition-all cursor-pointer ${
                    isSelected ? 'bg-dark text-white' : 'bg-white text-dark hover:bg-gray-100'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <input type="text"
            aria-label="🔍 Search notes..." placeholder="🔍 Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-1.5 rounded-xl border-[2px] border-dark bg-white text-xs font-bold text-dark outline-none focus:border-yellow shrink-0 w-full sm:w-48"
          />
        </div>

        {/* 3. Segmented Responsive Grid Layout (2 Columns to avoid endless vertical scroll) */}
        {filteredNotes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {filteredNotes.map((note) => (
              <StudentLessonNoteView
                key={note.id}
                note={note}
                studentGradeCode={studentGradeCode}
                onOpenPdf={(url, title) => {
                  setActivePdfUrl(url);
                  setActivePdfTitle(title);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center border-[3px] border-dashed border-dark/20 rounded-2xl bg-slate-50 space-y-3">
            <div className="text-3xl">🔍</div>
            <h3 className="text-base font-black text-dark">No Notes Match Your Active Filter</h3>
            <p className="text-xs font-bold text-dark/60">Try selecting &ldquo;🌟 All Notes&rdquo; or clear your search term.</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSelectedSubjectFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-yellow border-[2px] border-dark rounded-xl text-xs font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-[24px] border-[4px] border-dark bg-off-white p-4 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-6 xl:col-span-2">
          <h2 className="text-xl font-black text-dark sm:text-2xl">Tutor Notes and Study Guides</h2>
          <div className="mt-4 space-y-3">
            {resources.length > 0 ? (
              resources.map((resource) => (
                <article key={resource.id} className="border-[3px] border-dark rounded-2xl bg-white p-4">
                  <p className="text-[11px] tracking-[0.25em] text-dark/40">{resource.subject}</p>
                  <h3 className="text-lg font-black text-dark">{resource.title}</h3>
                  <p className="text-sm normal-case text-dark/70 font-semibold">{resource.tutor}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/dash/student/classes"
                      className="inline-flex items-center justify-center px-3 py-2 border-[2px] border-dark bg-yellow text-dark font-black uppercase text-[10px] tracking-widest"
                    >
                      Open Class
                    </Link>
                    <Link
                      href="/dash/student/quiz-bank"
                      className="inline-flex items-center justify-center px-3 py-2 border-[2px] border-dark bg-white text-dark font-black uppercase text-[10px] tracking-widest"
                    >
                      Open Drill
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <div className="border-[3px] border-dashed border-dark/30 rounded-2xl p-6 text-sm normal-case text-dark/60">
                No uploaded resource is available yet.
              </div>
            )}
          </div>
        </section>

        <section className="space-y-6">
          <section className="rounded-[24px] border-[4px] border-dark bg-white p-4 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-6">
            <h2 className="text-xl font-black text-dark sm:text-2xl">Revision Focus</h2>
            <div className="mt-4 space-y-2">
              {revisionList.length > 0 ? (
                revisionList.map((item) => (
                  <div key={item.id} className="rounded-xl border-[2px] border-dark bg-off-white p-3">
                    <p className="text-sm font-black text-dark">{item.subject}</p>
                    <p className="text-xs text-dark/70 font-semibold mt-1">{item.note}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm normal-case text-dark/70 font-semibold">
                  Revision recommendations will appear after progress updates.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-[24px] border-[4px] border-dark bg-yellow/20 p-4 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-dark" />
              <h2 className="text-xl font-black text-dark sm:text-2xl">Edvoura AI Explainer</h2>
            </div>
            <p className="mt-3 text-sm normal-case text-dark/70 font-semibold">
              Turn tutor notes into simpler teaching, harder examples, quick checks, or revision-ready summaries.
            </p>

            <div className="mt-4 space-y-4">
              <select
                value={selectedResourceId}
                onChange={(event) => {
                  setSelectedResourceId(event.target.value);
                  setExplainerResult(null);
                }}
                className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
              >
                {resources.length > 0 ? (
                  resources.map((resource) => (
                    <option key={resource.id} value={resource.id}>
                      {resource.subject} - {resource.title}
                    </option>
                  ))
                ) : (
                  <option value="">No tutor notes yet</option>
                )}
              </select>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EXPLAINER_OPTIONS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setExplainerMode(item.value)}
                    className={`rounded-xl border-[3px] px-3 py-3 text-left text-[11px] font-black uppercase tracking-widest transition-all ${
                      explainerMode === item.value
                        ? 'border-dark bg-dark text-white shadow-[3px_3px_0px_#F5C518]'
                        : 'border-dark bg-white text-dark shadow-[3px_3px_0px_#060E1C]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <Button
                className="w-full bg-yellow border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] h-auto py-4"
                disabled={!selectedResource || isExplaining}
                onClick={() => void runExplainer()}
              >
                {isExplaining ? 'Explaining...' : 'Run Edvoura AI Explainer'}
              </Button>

              {explainerFeedback ? (
                <p className="text-xs font-black uppercase tracking-widest text-dark/60">
                  {explainerFeedback}
                </p>
              ) : null}

              <div className="rounded-2xl border-[3px] border-dark bg-white p-4 shadow-[3px_3px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/50">
                  Explainer Output
                </p>
                {explainerResult ? (
                  <div className="mt-4 space-y-3 text-sm font-semibold text-dark/80">
                    <p className="text-lg font-black text-dark">{explainerResult.title}</p>
                    <p>{explainerResult.explanation}</p>
                    {explainerResult.examples.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-dark/50">Examples</p>
                        {explainerResult.examples.map((item) => (
                          <div key={item} className="rounded-xl border-[2px] border-dark bg-off-white p-3">
                            {item}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {explainerResult.checks.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-dark/50">
                          Checks for Understanding
                        </p>
                        {explainerResult.checks.map((item) => (
                          <div key={item.question} className="rounded-xl border-[2px] border-dark bg-off-white p-3">
                            <p className="font-black text-dark">{item.question}</p>
                            <p className="mt-1 text-xs font-semibold text-dark/70">Hint: {item.answerHint}</p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {explainerResult.revisionNotes.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-dark/50">
                          Revision Notes
                        </p>
                        {explainerResult.revisionNotes.map((item) => (
                          <div key={item} className="rounded-xl border-[2px] border-dark bg-off-white p-3">
                            {item}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <div className="rounded-xl border-[2px] border-dark bg-yellow/20 p-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-dark/50">Next Step</p>
                      <p className="mt-1 font-black text-dark">{explainerResult.nextStep}</p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-semibold text-dark/60">
                    Select a tutor note and let Edvoura AI reframe it for faster understanding and revision.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border-[4px] border-dark bg-off-white p-4 shadow-[8px_8px_0px_#060E1C] sm:rounded-[28px] sm:p-6">
            <h2 className="text-xl font-black text-dark sm:text-2xl">Exam Prep Quick Links</h2>
            <div className="mt-4 grid grid-cols-1 gap-2">
              <Link
                href="/dash/student/exam-prep"
                className="inline-flex items-center justify-center px-4 py-2.5 border-[3px] border-dark bg-yellow text-dark font-black uppercase text-xs tracking-widest"
              >
                Test &amp; Drill Center
              </Link>
              <Link
                href="/dash/student/past-questions"
                className="inline-flex items-center justify-center px-4 py-2.5 border-[3px] border-dark bg-white text-dark font-black uppercase text-xs tracking-widest"
              >
                Revision Hub
              </Link>
            </div>
          </section>
        </section>
      </div>
      <PDFViewerModal
        isOpen={activePdfUrl !== null}
        onClose={() => {
          setActivePdfUrl(null);
          setActivePdfTitle('');
        }}
        pdfUrl={activePdfUrl}
        title={activePdfTitle}
      />
      <StudentAITutorWidget gradeLevel={studentGradeName} />
    </div>
  );
}
