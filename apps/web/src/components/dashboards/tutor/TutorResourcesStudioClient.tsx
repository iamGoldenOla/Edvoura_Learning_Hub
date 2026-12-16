'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Cog,
  Compass,
  LockOpen,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { VocabularyAtlasExplorer } from '@/components/curriculum/VocabularyAtlasExplorer';
import MathStudioExplorer from '@/components/curriculum/MathStudioExplorer';
import AnatomyLabExplorer from '@/components/curriculum/AnatomyLabExplorer';
import { SkillRoadmapExplorer } from '@/components/curriculum/SkillRoadmapExplorer';
import type { VocabularyWord } from '@/lib/curriculum/vocabulary/vocabularyEngine';
import type { TaxonomyTopic } from '@/lib/curriculum/taxonomy/skillGraph';

type ToolTab = 'vocabulary' | 'math-studio' | 'anatomy-lab' | 'roadmap';

interface StudentTarget {
  userId: string;
  fullName: string;
  gradeCode: string;
  gradeName: string;
}

interface TutorResourcesStudioClientProps {
  initialTool?: string;
  students: StudentTarget[];
  vocabInitialWords: VocabularyWord[];
  vocabTotalWords: number;
  vocabTopics: string[];
  vocabLevels: string[];
  vocabDailyWord: VocabularyWord;
  roadmapTopics: TaxonomyTopic[];
  roadmapSubjects: { subject: string; domains: string[] }[];
}

const TOOL_TABS: Array<{
  id: ToolTab;
  resourceKey: 'lexicore' | 'math_studio' | 'stem_mechlab' | 'curriculum_matrix';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'vocabulary',
    resourceKey: 'lexicore',
    label: 'LexiCore™ Word Atlas',
    desc: 'Preview & unlock A1–C2 word packs directly into student dashboards.',
    icon: Sparkles,
  },
  {
    id: 'math-studio',
    resourceKey: 'math_studio',
    label: 'MathMotion Studio™',
    desc: 'Demonstrate 60 FPS geometry/calculus proofs & push them to class.',
    icon: Calculator,
  },
  {
    id: 'anatomy-lab',
    resourceKey: 'stem_mechlab',
    label: 'STEM MechLab™',
    desc: 'Run mechanical & physics simulations & push to student labs.',
    icon: Cog,
  },
  {
    id: 'roadmap',
    resourceKey: 'curriculum_matrix',
    label: 'Curriculum Matrix™',
    desc: 'Inspect 1,860+ micro-topics & assign skill tree milestones.',
    icon: Compass,
  },
];

const GRADE_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  code: `grade_${i + 1}`,
  label: `Grade ${i + 1}`,
}));

export default function TutorResourcesStudioClient({
  initialTool,
  students,
  vocabInitialWords,
  vocabTotalWords,
  vocabTopics,
  vocabLevels,
  vocabDailyWord,
  roadmapTopics,
  roadmapSubjects,
}: TutorResourcesStudioClientProps) {
  const normalizedInitial: ToolTab =
    initialTool === 'math-studio' ||
    initialTool === 'anatomy-lab' ||
    initialTool === 'roadmap' ||
    initialTool === 'vocabulary'
      ? initialTool
      : 'vocabulary';

  const [activeTab, setActiveTab] = useState<ToolTab>(normalizedInitial);
  const [gradeCode, setGradeCode] = useState('grade_1');
  const [targetScope, setTargetScope] = useState<'all_class' | 'one_on_one'>('all_class');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [cefrLevel, setCefrLevel] = useState<string>('A2');
  const [vocabTopic, setVocabTopic] = useState<string>('all');
  const [customTitle, setCustomTitle] = useState('');
  const [teacherNote, setTeacherNote] = useState('');
  const [notifyParents, setNotifyParents] = useState(true);
  const [pushing, setPushing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const activeToolMeta = useMemo(
    () => TOOL_TABS.find((t) => t.id === activeTab) ?? TOOL_TABS[0],
    [activeTab],
  );

  const gradeStudents = useMemo(
    () => students.filter((s) => !s.gradeCode || s.gradeCode === gradeCode),
    [students, gradeCode],
  );

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handlePushResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setPushing(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/tutor/push-resource', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resourceKey: activeToolMeta.resourceKey,
          title: customTitle.trim() || undefined,
          gradeCode,
          targetScope,
          targetStudentIds: targetScope === 'one_on_one' ? selectedStudentIds : [],
          cefrLevel: activeTab === 'vocabulary' ? cefrLevel : undefined,
          topic: activeTab === 'vocabulary' ? vocabTopic : undefined,
          notes: teacherNote.trim() || undefined,
          notifyParents,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatusMessage({ ok: false, text: data.error || 'Could not push resource.' });
      } else {
        setStatusMessage({ ok: true, text: data.message || 'Resource pushed to student dashboard!' });
        setCustomTitle('');
        setTeacherNote('');
      }
    } catch {
      setStatusMessage({ ok: false, text: 'Network error while pushing resource.' });
    } finally {
      setPushing(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* Header + Studio Selector */}
      <div className="rounded-[28px] border-[4px] border-dark bg-navy p-6 sm:p-8 text-white shadow-[8px_8px_0px_#060E1C] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow text-dark text-[10px] font-black uppercase tracking-widest border-2 border-dark">
              <BookOpen className="w-3.5 h-3.5" /> Tutor Teaching Resources Hub
            </span>
            <h1 className="mt-2 font-heading text-2xl sm:text-4xl font-black text-white">
              Teach Live &amp; Push Tools to Students
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/75 max-w-2xl font-medium">
              Open LexiCore™ Word Atlas, MathMotion Studio™, STEM MechLab™, or Curriculum Matrix™ to teach live — and unlock or push any module straight to your pupils&apos; dashboards.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TOOL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setStatusMessage(null);
                }}
                className={`rounded-2xl border-[3px] p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-yellow border-white text-dark shadow-[4px_4px_0px_#FFFFFF]'
                    : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                }`}
              >
                <div className="flex items-center gap-2 font-heading font-black text-sm">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </div>
                <p
                  className={`mt-1.5 text-[11px] font-medium leading-snug ${
                    isSelected ? 'text-dark/80' : 'text-white/70'
                  }`}
                >
                  {tab.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Push & Unlock Control Bar */}
      <form
        onSubmit={handlePushResource}
        className="rounded-[24px] border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#060E1C] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            {activeTab === 'vocabulary' ? (
              <LockOpen className="w-5 h-5 text-emerald-700" />
            ) : (
              <Send className="w-5 h-5 text-navy" />
            )}
            <h2 className="font-heading text-lg font-black text-dark">
              {activeTab === 'vocabulary'
                ? 'Unlock Word Atlas Level / Topic for Student Dashboard'
                : `Push ${activeToolMeta.label} to Student Dashboard`}
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-dark cursor-pointer">
            <input
              type="checkbox"
              checked={notifyParents}
              onChange={(e) => setNotifyParents(e.target.checked)}
              className="rounded border-dark"
            />
            Also notify Parent Portal
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-dark/60 mb-1">
              Target Grade
            </label>
            <select
              value={gradeCode}
              onChange={(e) => {
                setGradeCode(e.target.value);
                setSelectedStudentIds([]);
              }}
              className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-dark/60 mb-1">
              Audience
            </label>
            <select
              value={targetScope}
              onChange={(e) => setTargetScope(e.target.value as 'all_class' | 'one_on_one')}
              className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
            >
              <option value="all_class">Entire {gradeCode.replace('_', ' ').toUpperCase()} Class</option>
              <option value="one_on_one">Specific Student(s) (1-on-1)</option>
            </select>
          </div>

          {activeTab === 'vocabulary' ? (
            <>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-dark/60 mb-1">
                  Word Level to Unlock
                </label>
                <select
                  value={cefrLevel}
                  onChange={(e) => setCefrLevel(e.target.value)}
                  className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
                >
                  {vocabLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level {lvl} {lvl === 'A1' ? '(Grade 1 Starter)' : ''}
                    </option>
                  ))}
                  <option value="ALL">Unlock All Levels (A1–C2)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-dark/60 mb-1">
                  Topic Focus
                </label>
                <select
                  value={vocabTopic}
                  onChange={(e) => setVocabTopic(e.target.value)}
                  className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark capitalize"
                >
                  <option value="all">All Topics in Level</option>
                  {vocabTopics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-wider text-dark/60 mb-1">
                Custom Module Title / Instruction
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={`e.g. Today's ${activeToolMeta.label} Activity`}
                className="w-full rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs font-bold text-dark"
              />
            </div>
          )}
        </div>

        {targetScope === 'one_on_one' && (
          <div className="rounded-xl border-2 border-slate-200 bg-slate-50 p-3 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-wider text-dark/70 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Select Enrolled Pupils ({gradeStudents.length} in view)
            </p>
            {gradeStudents.length === 0 ? (
              <p className="text-xs font-semibold text-slate-500">
                No pupils found for {gradeCode.replace('_', ' ')}. Try &ldquo;Entire Class&rdquo; or switch grade.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {gradeStudents.map((st) => {
                  const picked = selectedStudentIds.includes(st.userId);
                  return (
                    <button
                      key={st.userId}
                      type="button"
                      onClick={() => toggleStudent(st.userId)}
                      className={`px-3 py-1.5 rounded-lg border-2 text-xs font-bold cursor-pointer transition-all ${
                        picked
                          ? 'bg-navy text-yellow border-dark'
                          : 'bg-white text-dark border-slate-300 hover:border-dark'
                      }`}
                    >
                      {picked ? '✓ ' : ''}
                      {st.fullName} ({st.gradeName})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={teacherNote}
            onChange={(e) => setTeacherNote(e.target.value)}
            placeholder="Optional note for student & parent (e.g. Practice these 10 animal words before Friday)..."
            className="flex-1 rounded-xl border-2 border-dark bg-off-white px-3.5 py-2.5 text-xs font-bold text-dark"
          />
          <button
            type="submit"
            disabled={pushing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dark bg-yellow px-5 py-2.5 text-xs font-heading font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all cursor-pointer disabled:opacity-60 shrink-0"
          >
            <Send className="w-4 h-4" />
            {pushing
              ? 'Pushing...'
              : activeTab === 'vocabulary'
              ? `Unlock Level ${cefrLevel} & Notify`
              : 'Push to Student Dashboard'}
          </button>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl border-2 p-3 text-xs font-extrabold flex items-center gap-2 ${
              statusMessage.ok
                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                : 'border-rose-400 bg-rose-50 text-rose-900'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}
      </form>

      {/* Embedded Live Interactive Teaching Studio */}
      <div className="rounded-[28px] border-[4px] border-dark bg-white p-5 sm:p-8 shadow-[8px_8px_0px_#060E1C]">
        {activeTab === 'vocabulary' && (
          <VocabularyAtlasExplorer
            initialWords={vocabInitialWords}
            totalWords={vocabTotalWords}
            topics={vocabTopics}
            levels={vocabLevels}
            dailyWord={vocabDailyWord}
          />
        )}
        {activeTab === 'math-studio' && <MathStudioExplorer />}
        {activeTab === 'anatomy-lab' && <AnatomyLabExplorer />}
        {activeTab === 'roadmap' && (
          <SkillRoadmapExplorer initialTopics={roadmapTopics} subjects={roadmapSubjects} />
        )}
      </div>
    </div>
  );
}
