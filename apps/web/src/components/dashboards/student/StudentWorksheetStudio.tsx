'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Inbox,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import BrandedWorksheetSheet from '@/components/curriculum/BrandedWorksheetSheet';
import {
  generateCurriculumWorksheet,
  type GeneratedWorksheet,
} from '@/lib/curriculum/worksheetGenerator';
import {
  exportWorksheetToBrandedPdf,
  triggerPdfDownload,
} from '@/lib/curriculum/worksheetPdfExporter';

export interface PushedWorksheetItem {
  id: string;
  title: string;
  subject: string;
  grade: string;
  tutorName: string;
  createdAt: string;
  worksheet: GeneratedWorksheet;
  submittedScore?: number | null;
}

export default function StudentWorksheetStudio({
  studentName,
  gradeLevel,
  pushedWorksheets,
}: {
  studentName: string;
  gradeLevel: string;
  pushedWorksheets: PushedWorksheetItem[];
}) {
  const [tab, setTab] = useState<'assigned' | 'practice'>(
    pushedWorksheets.length > 0 ? 'assigned' : 'practice'
  );
  const [selectedItem, setSelectedItem] = useState<PushedWorksheetItem | null>(
    pushedWorksheets[0] || null
  );

  // Self-practice generator state
  const [practiceSubject, setPracticeSubject] = useState('Mathematics');
  const [practiceTopic, setPracticeTopic] = useState('Subtraction & Regrouping');
  const [practiceSheet, setPracticeSheet] = useState<GeneratedWorksheet>(() =>
    generateCurriculumWorksheet({
      topic: 'Subtraction & Regrouping',
      subject: 'Mathematics',
      gradeLevel,
      difficulty: 'Standard',
      questionCount: 5,
      pupilName: studentName,
    })
  );
  const [generatingPractice, setGeneratingPractice] = useState(false);

  // Interactive submission & grading state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [gradedFeedback, setGradedFeedback] = useState<{
    autoCorrect: number;
    totalQuestions: number;
    percentScore: number;
    spEarned: number;
    results: Array<{ number: number; isCorrect: boolean; expectedAnswer: string }>;
  } | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const activeWorksheet: GeneratedWorksheet | null =
    tab === 'assigned' ? selectedItem?.worksheet || null : practiceSheet;

  const handleGeneratePractice = async () => {
    setGeneratingPractice(true);
    setAnswers({});
    setGradedFeedback(null);
    try {
      const res = await fetch('/api/ai/worksheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: practiceTopic,
          subject: practiceSubject,
          gradeLevel,
          difficulty: 'Standard',
          questionCount: 5,
          pupilName: studentName,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { worksheet?: GeneratedWorksheet };
        if (json.worksheet) {
          setPracticeSheet(json.worksheet);
          setGeneratingPractice(false);
          return;
        }
      }
    } catch {
      // Clean fallback below
    }
    setPracticeSheet(
      generateCurriculumWorksheet({
        topic: practiceTopic,
        subject: practiceSubject,
        gradeLevel,
        difficulty: 'Standard',
        questionCount: 5,
        pupilName: studentName,
      })
    );
    setGeneratingPractice(false);
  };

  const handleSubmitWorksheet = async () => {
    if (!activeWorksheet) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/worksheets/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worksheetEventId: tab === 'assigned' ? selectedItem?.id : undefined,
          worksheet: activeWorksheet,
          answers,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          autoCorrect: number;
          totalQuestions: number;
          percentScore: number;
          spEarned: number;
          results: Array<{ number: number; isCorrect: boolean; expectedAnswer: string }>;
        };
        setGradedFeedback(json);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!activeWorksheet) return;
    setDownloadingPdf(true);
    try {
      const bytes = await exportWorksheetToBrandedPdf(activeWorksheet, {
        includeAnswerKey: false,
        studentName,
      });
      triggerPdfDownload(bytes, `edvoura-${activeWorksheet.title}`);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1640px] p-4 sm:p-8 space-y-6 pb-20">
      {/* Header */}
      <div className="rounded-[26px] border-[3px] border-dark bg-white shadow-[8px_8px_0px_#060E1C] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 border border-sky-400 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-blue-900">
            <FileText className="w-3.5 h-3.5" /> Edvoura Branded Worksheets · {gradeLevel}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-dark tracking-tight">
            Interactive Worksheets &amp; Printables
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Fill in your worksheet right on screen for instant auto-grading &amp; Skill Points, or download as a clean A4 printable PDF.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('assigned');
              setAnswers({});
              setGradedFeedback(null);
            }}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black cursor-pointer ${
              tab === 'assigned' ? 'bg-yellow text-dark' : 'bg-white text-slate-700'
            }`}
          >
            Assigned by Tutor ({pushedWorksheets.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('practice');
              setAnswers({});
              setGradedFeedback(null);
            }}
            className={`rounded-xl border-2 border-dark px-4 py-2 text-xs font-black cursor-pointer ${
              tab === 'practice' ? 'bg-yellow text-dark' : 'bg-white text-slate-700'
            }`}
          >
            Self-Practice Sheet
          </button>
        </div>
      </div>

      {tab === 'assigned' && pushedWorksheets.length === 0 ? (
        <div className="rounded-[24px] border-[3px] border-dark bg-white p-10 text-center space-y-3 shadow-[6px_6px_0px_#060E1C]">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-100 border-2 border-dark flex items-center justify-center text-blue-700">
            <Inbox className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-dark">No Tutor Worksheets Assigned Yet</h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-600 max-w-md mx-auto">
            When your tutor pushes a worksheet from their studio, it will appear right here automatically. Want extra practice right now? Open Self-Practice Sheet!
          </p>
          <button
            type="button"
            onClick={() => setTab('practice')}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow px-5 py-2.5 text-xs font-black text-dark cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Create Self-Practice Sheet →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Assigned List OR Practice Controls */}
          <div className="xl:col-span-4 rounded-[24px] border-[3px] border-dark bg-white p-5 space-y-4 shadow-[6px_6px_0px_#060E1C]">
            {tab === 'assigned' ? (
              <div className="space-y-3">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Pushed From Your Tutor
                </h2>
                {pushedWorksheets.map((item) => {
                  const active = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setAnswers({});
                        setGradedFeedback(null);
                      }}
                      className={`w-full text-left rounded-xl border-2 p-3.5 space-y-1 cursor-pointer transition-all ${
                        active
                          ? 'border-dark bg-yellow/40'
                          : 'border-slate-200 bg-slate-50 hover:border-dark'
                      }`}
                    >
                      <p className="text-xs font-black text-dark">{item.title}</p>
                      <p className="text-[11px] font-semibold text-slate-600">
                        {item.subject} · {item.tutorName}
                      </p>
                      {typeof item.submittedScore === 'number' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> Score: {item.submittedScore}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Self-Practice Builder ({gradeLevel})
                </h2>
                <select
                  value={practiceSubject}
                  onChange={(e) => setPracticeSubject(e.target.value)}
                  className="w-full rounded-xl border-2 border-dark bg-slate-50 px-3 py-2 text-xs font-bold text-dark"
                >
                  <option value="Mathematics">Mathematics</option>
                  <option value="English & Phonics">English &amp; Phonics</option>
                  <option value="Science">Science</option>
                  <option value="General Studies">General Studies</option>
                </select>
                <input
                  value={practiceTopic}
                  onChange={(e) => setPracticeTopic(e.target.value)}
                  placeholder="Enter a topic (e.g., Fractions, Nouns, Ecosystems)"
                  className="w-full rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs font-bold text-dark outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleGeneratePractice()}
                  disabled={generatingPractice}
                  className="w-full rounded-xl border-2 border-dark bg-yellow hover:bg-amber-300 py-2.5 text-xs font-black text-dark flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {generatingPractice ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Generate Practice Sheet
                </button>
              </div>
            )}

            {activeWorksheet && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <button
                  type="button"
                  onClick={() => void handleSubmitWorksheet()}
                  disabled={submitting}
                  className="w-full rounded-xl border-2 border-dark bg-emerald-600 hover:bg-emerald-700 py-3 text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Submit &amp; Auto-Grade Worksheet
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  disabled={downloadingPdf}
                  className="w-full rounded-xl border-2 border-dark bg-white hover:bg-slate-100 py-2.5 text-xs font-black text-dark flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  Download Branded A4 PDF
                </button>
              </div>
            )}

            {gradedFeedback && (
              <div className="rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4 space-y-1 text-emerald-950">
                <p className="text-sm font-black">
                  Score: {gradedFeedback.autoCorrect} / {gradedFeedback.totalQuestions} ({gradedFeedback.percentScore}%)
                </p>
                {gradedFeedback.spEarned > 0 && (
                  <p className="text-xs font-bold">
                    +{gradedFeedback.spEarned} SP added to your scholar profile!
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Interactive Branded Worksheet */}
          <div className="xl:col-span-8">
            {activeWorksheet && (
              <BrandedWorksheetSheet
                worksheet={activeWorksheet}
                studentName={studentName}
                interactive
                answers={answers}
                onAnswerChange={(qNum, val) =>
                  setAnswers((prev) => ({ ...prev, [String(qNum)]: val }))
                }
                gradedResults={gradedFeedback?.results || null}
                showAnswerKey={false}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
