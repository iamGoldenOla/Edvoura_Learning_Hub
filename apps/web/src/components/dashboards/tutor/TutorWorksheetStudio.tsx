'use client';

import React, { useEffect, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Loader2,
  Printer,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import BrandedWorksheetSheet from '@/components/curriculum/BrandedWorksheetSheet';
import {
  generateCurriculumWorksheet,
  generateThreeStarWorksheetPack,
  type GeneratedWorksheet,
  type GeneratorParams,
} from '@/lib/curriculum/worksheetGenerator';
import {
  exportWorksheetToBrandedPdf,
  triggerPdfDownload,
} from '@/lib/curriculum/worksheetPdfExporter';

interface TutorStudentOption {
  userId: string;
  fullName: string;
  gradeCode: string;
  gradeName: string;
}

interface WeeklyTopicOption {
  id: string;
  subjectName: string;
  weeklyTopic: string;
  title: string;
}

const GRADE_OPTIONS = [
  { code: 'grade_1', label: 'Grade 1 · Emerald' },
  { code: 'grade_2', label: 'Grade 2 · Amber' },
  { code: 'grade_3', label: 'Grade 3 · Sapphire' },
  { code: 'grade_4', label: 'Grade 4 · Ruby' },
  { code: 'grade_5', label: 'Grade 5 · Amethyst' },
  { code: 'grade_6', label: 'Grade 6 · Topaz' },
  { code: 'grade_7', label: 'Grade 7 · JSS 1 Opal' },
  { code: 'grade_8', label: 'Grade 8 · JSS 2 Turquoise' },
  { code: 'grade_9', label: 'Grade 9 · JSS 3 Onyx' },
  { code: 'grade_10', label: 'Grade 10 · SS 1 Garnet' },
  { code: 'grade_11', label: 'Grade 11 · SS 2 Pearl' },
  { code: 'grade_12', label: 'Grade 12 · SS 3 Diamond' },
  { code: 'exam_prep', label: 'Exam Prep (WAEC / IGCSE / JAMB / SAT)' },
  { code: 'adult_literacy', label: 'Adult Literacy Studio' },
];

const SUBJECT_PRESETS: Record<string, string[]> = {
  Mathematics: [
    'Subtraction & Regrouping',
    'Long Multiplication & Word Problems',
    'Fractions & Equivalence',
    'Division with Remainders',
    'Area, Perimeter & Geometry',
    'Percentages & Money',
  ],
  'English & Phonics': [
    'Nouns (Common, Proper & Abstract)',
    'Phonics Digraphs & Word Building',
    'Reading Comprehension & Inference',
    'Punctuation & Direct Speech',
    'Prefixes, Suffixes & Vocabulary',
  ],
  Science: [
    'Ecosystems, Habitats & Food Chains',
    'States of Matter',
    'Photosynthesis & Plants',
    'Forces, Friction & Gravity',
    'Electricity & Simple Circuits',
  ],
  'Verbal & Logic Reasoning': [
    'Word Codes & Analogies',
    'Pattern & Number Sequences',
    'Critical Thinking & Logic Puzzles',
  ],
};

export default function TutorWorksheetStudio({
  students,
}: {
  students: TutorStudentOption[];
}) {
  const [gradeCode, setGradeCode] = useState('grade_1');
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('Subtraction & Regrouping');
  const [difficulty, setDifficulty] = useState<'Foundation' | 'Standard' | 'Advanced'>('Standard');
  const [questionCount, setQuestionCount] = useState(6);
  const [currencySymbol, setCurrencySymbol] = useState<'$' | '£' | 'NGN '>('$');
  const [activityStyle, setActivityStyle] = useState<GeneratorParams['activityStyle']>('mixed');
  const [showAnswerKey, setShowAnswerKey] = useState(true);

  const [packMode, setPackMode] = useState(false);
  const [packSheets, setPackSheets] = useState<GeneratedWorksheet[]>([]);
  const [activeTierIdx, setActiveTierIdx] = useState(1);

  const [worksheet, setWorksheet] = useState<GeneratedWorksheet>(() =>
    generateCurriculumWorksheet({
      topic: 'Subtraction & Regrouping',
      subject: 'Mathematics',
      gradeLevel: 'Grade 1 · Emerald',
      difficulty: 'Standard',
      questionCount: 6,
      currencySymbol: '$',
    })
  );

  const [generating, setGenerating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);

  const [targetScope, setTargetScope] = useState<'all_class' | 'one_on_one'>('all_class');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.userId || '');
  const [weeklyTopics, setWeeklyTopics] = useState<WeeklyTopicOption[]>([]);

  const selectedGradeLabel =
    GRADE_OPTIONS.find((g) => g.code === gradeCode)?.label || 'Grade 1 · Emerald';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/edina/weekly-curriculum?gradeCode=${encodeURIComponent(gradeCode)}&week=1&term=1`
        );
        if (!res.ok) return;
        const json = (await res.json()) as { items?: WeeklyTopicOption[] };
        if (!cancelled && Array.isArray(json.items)) {
          setWeeklyTopics(json.items.slice(0, 8));
        }
      } catch {
        // Non-blocking curriculum sync
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gradeCode]);

  const handleGenerate = async (isThreeStarPack = false) => {
    setGenerating(true);
    setPublishMessage(null);
    setPackMode(isThreeStarPack);

    try {
      const res = await fetch('/api/ai/worksheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          subject,
          gradeLevel: selectedGradeLabel,
          difficulty,
          questionCount,
          currencySymbol,
          activityStyle,
          generatePack: isThreeStarPack,
          pupilName:
            targetScope === 'one_on_one'
              ? students.find((s) => s.userId === selectedStudentId)?.fullName || 'Scholar'
              : 'Scholar',
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          worksheet?: GeneratedWorksheet;
          pack?: GeneratedWorksheet[];
        };
        if (isThreeStarPack && Array.isArray(json.pack) && json.pack.length === 3) {
          setPackSheets(json.pack);
          setActiveTierIdx(1);
          setWorksheet(json.pack[1]);
          setGenerating(false);
          return;
        }
        if (json.worksheet) {
          setWorksheet(json.worksheet);
          setPackSheets([]);
          setGenerating(false);
          return;
        }
      }
    } catch {
      // Fallback cleanly to local procedural generator below
    }

    if (isThreeStarPack) {
      const pack = generateThreeStarWorksheetPack({
        topic,
        subject,
        gradeLevel: selectedGradeLabel,
        questionCount,
        currencySymbol,
        activityStyle,
      });
      setPackSheets(pack);
      setActiveTierIdx(1);
      setWorksheet(pack[1]);
    } else {
      setPackSheets([]);
      setWorksheet(
        generateCurriculumWorksheet({
          topic,
          subject,
          gradeLevel: selectedGradeLabel,
          difficulty,
          questionCount,
          currencySymbol,
          activityStyle,
        })
      );
    }
    setGenerating(false);
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const bytes = await exportWorksheetToBrandedPdf(worksheet, {
        includeAnswerKey: showAnswerKey,
        studentName:
          targetScope === 'one_on_one'
            ? students.find((s) => s.userId === selectedStudentId)?.fullName
            : undefined,
      });
      triggerPdfDownload(bytes, `edvoura-${worksheet.grade}-${worksheet.title}`);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePushToStudent = async () => {
    setPublishing(true);
    setPublishMessage(null);
    try {
      const pickedStudent = students.find((s) => s.userId === selectedStudentId);
      const res = await fetch('/api/ai/worksheet/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worksheet,
          gradeCode,
          targetScope,
          targetStudentIds: targetScope === 'one_on_one' && selectedStudentId ? [selectedStudentId] : [],
          pupilName: targetScope === 'one_on_one' ? pickedStudent?.fullName : selectedGradeLabel,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      setPublishMessage(
        res.ok
          ? json.message || 'Worksheet published to Student Worksheets Studio!'
          : json.error || 'Could not publish worksheet.'
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1680px] p-4 sm:p-8 space-y-6 pb-20">
      {/* Studio Banner */}
      <div className="rounded-[26px] border-[3px] border-dark bg-white shadow-[8px_8px_0px_#060E1C] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-400 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-dark">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Twinkl-Style Branded Worksheet Generator
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-dark tracking-tight">
            Edvoura Worksheet Studio
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Generate differentiated 1-Star to 3-Star illustrated worksheets across all Grades (1–12), Exam Prep, and Adult Literacy — download branded A4 PDFs or push directly to students.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow hover:bg-amber-300 px-4 py-2.5 text-xs font-black text-dark shadow-[3px_3px_0px_#060E1C] cursor-pointer disabled:opacity-60"
          >
            {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download Branded PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white hover:bg-slate-100 px-4 py-2.5 text-xs font-black text-dark cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            type="button"
            onClick={() => void handlePushToStudent()}
            disabled={publishing}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-black text-white shadow-[3px_3px_0px_#060E1C] cursor-pointer disabled:opacity-60"
          >
            {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Push to Student Dashboard
          </button>
        </div>
      </div>

      {publishMessage && (
        <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50 px-5 py-3 text-xs sm:text-sm font-black text-emerald-950">
          {publishMessage}
        </div>
      )}

      {/* Main Split: Left Studio Controls + Right Live Branded A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 rounded-[24px] border-[3px] border-dark bg-white p-5 space-y-4 shadow-[6px_6px_0px_#060E1C]">
          <h2 className="text-sm font-black uppercase tracking-wider text-dark flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-700" />
            Configure Sheet
          </h2>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase text-slate-600">Target Grade / Track</label>
            <select
              value={gradeCode}
              onChange={(e) => setGradeCode(e.target.value)}
              className="w-full rounded-xl border-2 border-dark bg-slate-50 px-3 py-2 text-xs font-bold text-dark outline-none"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600">Subject</label>
              <select
                value={subject}
                onChange={(e) => {
                  const next = e.target.value;
                  setSubject(next);
                  const first = SUBJECT_PRESETS[next]?.[0];
                  if (first) setTopic(first);
                }}
                className="w-full rounded-xl border-2 border-dark bg-slate-50 px-3 py-2 text-xs font-bold text-dark outline-none"
              >
                {Object.keys(SUBJECT_PRESETS).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600">Questions</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full rounded-xl border-2 border-dark bg-slate-50 px-3 py-2 text-xs font-bold text-dark outline-none"
              >
                {[4, 6, 8, 10].map((c) => (
                  <option key={c} value={c}>
                    {c} Questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase text-slate-600">Topic or Concept</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Fractions, Ecosystems, Phonics..."
              className="w-full rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs font-bold text-dark outline-none focus:border-blue-600"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(SUBJECT_PRESETS[subject] || []).slice(0, 4).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTopic(preset)}
                  className="rounded-full border border-slate-300 bg-slate-100 hover:bg-yellow/50 px-2.5 py-0.5 text-[10px] font-bold text-dark cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {weeklyTopics.length > 0 && (
            <div className="space-y-1.5 rounded-xl bg-sky-50 border border-sky-200 p-3">
              <p className="text-[10px] font-black uppercase tracking-wider text-blue-800">
                Official Weekly Syllabus Quick-Pick
              </p>
              <div className="flex flex-wrap gap-1">
                {weeklyTopics.map((wt) => (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => {
                      setTopic(wt.weeklyTopic || wt.title);
                      if (/math/i.test(wt.subjectName)) setSubject('Mathematics');
                      else if (/english|literacy/i.test(wt.subjectName)) setSubject('English & Phonics');
                      else if (/science|tech/i.test(wt.subjectName)) setSubject('Science');
                    }}
                    className="rounded-full bg-white border border-sky-300 hover:border-blue-600 px-2 py-0.5 text-[10px] font-bold text-slate-800 cursor-pointer"
                  >
                    {wt.weeklyTopic}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600">Star Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Foundation' | 'Standard' | 'Advanced')
                }
                className="w-full rounded-xl border-2 border-dark bg-slate-50 px-2.5 py-2 text-xs font-bold text-dark outline-none"
              >
                <option value="Foundation">★ Emerging</option>
                <option value="Standard">★★ Expected</option>
                <option value="Advanced">★★★ Challenge</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600">Format &amp; Currency</label>
              <div className="flex gap-1.5">
                <select
                  value={activityStyle}
                  onChange={(e) =>
                    setActivityStyle(e.target.value as GeneratorParams['activityStyle'])
                  }
                  className="flex-1 rounded-xl border-2 border-dark bg-slate-50 px-2 py-2 text-[11px] font-bold text-dark outline-none"
                >
                  <option value="mixed">Twinkl Mix</option>
                  <option value="column_math">Math Drills</option>
                  <option value="phonics_trace">Phonics Trace</option>
                  <option value="comprehension">Reading</option>
                </select>
                <select
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value as '$' | '£' | 'NGN ')}
                  className="w-16 rounded-xl border-2 border-dark bg-slate-50 px-1.5 py-2 text-[11px] font-bold text-dark outline-none"
                >
                  <option value="$">$</option>
                  <option value="£">£</option>
                  <option value="NGN ">₦</option>
                </select>
              </div>
            </div>
          </div>

          {/* Push Audience */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-600">
              Publish Audience
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTargetScope('all_class')}
                className={`rounded-lg py-1.5 text-xs font-black border cursor-pointer ${
                  targetScope === 'all_class'
                    ? 'bg-dark text-yellow border-dark'
                    : 'bg-white text-dark border-slate-300'
                }`}
              >
                Whole Grade Class
              </button>
              <button
                type="button"
                onClick={() => setTargetScope('one_on_one')}
                className={`rounded-lg py-1.5 text-xs font-black border cursor-pointer ${
                  targetScope === 'one_on_one'
                    ? 'bg-dark text-yellow border-dark'
                    : 'bg-white text-dark border-slate-300'
                }`}
              >
                1-on-1 Student
              </button>
            </div>
            {targetScope === 'one_on_one' && (
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full rounded-lg border border-dark/30 bg-white px-2.5 py-1.5 text-xs font-bold text-dark outline-none"
              >
                {students.map((st) => (
                  <option key={st.userId} value={st.userId}>
                    {st.fullName} ({st.gradeName})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Generate Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => void handleGenerate(false)}
              disabled={generating}
              className="w-full rounded-xl border-2 border-dark bg-yellow hover:bg-amber-300 py-3 text-xs font-black uppercase tracking-wider text-dark flex items-center justify-center gap-2 shadow-[3px_3px_0px_#060E1C] cursor-pointer disabled:opacity-60"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Branded Worksheet
            </button>

            <button
              type="button"
              onClick={() => void handleGenerate(true)}
              disabled={generating}
              className="w-full rounded-xl border-2 border-dark bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Layers className="w-4 h-4" />
              Generate 3-Star Differentiated Pack (★ · ★★ · ★★★)
            </button>

            <button
              type="button"
              onClick={() => setShowAnswerKey((v) => !v)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 py-2 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {showAnswerKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showAnswerKey ? 'Hide Teacher Answer Key' : 'Show Teacher Answer Key'}
            </button>
          </div>
        </div>

        {/* Right Live A4 Preview */}
        <div className="xl:col-span-8 space-y-4">
          {packMode && packSheets.length === 3 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-dark bg-amber-50 p-3">
              <span className="text-xs font-black text-dark mr-2">3-Star Pack Tier:</span>
              {packSheets.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveTierIdx(idx);
                    setWorksheet(s);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-black cursor-pointer ${
                    activeTierIdx === idx
                      ? 'border-dark bg-yellow text-dark'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
                  {idx === 0 ? '★ Emerging' : idx === 1 ? '★★ Expected' : '★★★ Challenge'}
                </button>
              ))}
            </div>
          )}

          <BrandedWorksheetSheet
            worksheet={worksheet}
            studentName={
              targetScope === 'one_on_one'
                ? students.find((s) => s.userId === selectedStudentId)?.fullName || 'Scholar'
                : 'Class Copy'
            }
            showAnswerKey={showAnswerKey}
          />
        </div>
      </div>
    </div>
  );
}
