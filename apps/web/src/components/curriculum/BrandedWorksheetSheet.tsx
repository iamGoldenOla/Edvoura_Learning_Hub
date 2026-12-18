'use client';

import React from 'react';
import { CheckCircle2, HelpCircle, Lightbulb, Sparkles, Star, XCircle } from 'lucide-react';
import type { GeneratedWorksheet, WorksheetDiagramKind } from '@/lib/curriculum/worksheetGenerator';

interface QuestionResult {
  number: number;
  isCorrect: boolean;
  expectedAnswer: string;
}

interface BrandedWorksheetSheetProps {
  worksheet: GeneratedWorksheet;
  studentName?: string;
  interactive?: boolean;
  answers?: Record<string, string>;
  onAnswerChange?: (qNum: number, value: string) => void;
  gradedResults?: QuestionResult[] | null;
  showAnswerKey?: boolean;
}

function WorksheetDiagramSvg({ kind }: { kind?: WorksheetDiagramKind | null }) {
  if (!kind) return null;

  if (kind === 'fractions') {
    return (
      <svg viewBox="0 0 560 110" className="w-full h-auto rounded-xl border border-slate-200 bg-sky-50/60 p-2">
        <text x="16" y="20" fontSize="11" fontWeight="800" fill="#0A1628">
          FRACTION EQUIVALENCE BAR (1 WHOLE = 2/2 = 4/4)
        </text>
        <rect x="16" y="30" width="520" height="20" rx="4" fill="#1D4ED8" />
        <text x="276" y="44" fontSize="10" fontWeight="800" fill="#FFFFFF" textAnchor="middle">
          1 WHOLE
        </text>
        <rect x="16" y="56" width="258" height="20" rx="4" fill="#F5C518" stroke="#0A1628" strokeWidth="1" />
        <rect x="278" y="56" width="258" height="20" rx="4" fill="#FFFFFF" stroke="#0A1628" strokeWidth="1" />
        <text x="145" y="70" fontSize="10" fontWeight="800" fill="#0A1628" textAnchor="middle">1/2</text>
        <text x="407" y="70" fontSize="10" fontWeight="800" fill="#0A1628" textAnchor="middle">1/2</text>

        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect
              x={16 + i * 130.5}
              y="82"
              width="127"
              height="20"
              rx="4"
              fill={i < 3 ? '#10B981' : '#FFFFFF'}
              stroke="#0A1628"
              strokeWidth="1"
            />
            <text
              x={16 + i * 130.5 + 63}
              y="96"
              fontSize="10"
              fontWeight="800"
              fill={i < 3 ? '#FFFFFF' : '#0A1628'}
              textAnchor="middle"
            >
              1/4
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (kind === 'food_chain') {
    const nodes = [
      { label: 'Sunlight', sub: 'Energy', bg: '#FDE68A' },
      { label: 'Producer', sub: 'Green Plant', bg: '#BBF7D0' },
      { label: 'Consumer', sub: 'Herbivore', bg: '#BFDBFE' },
      { label: 'Decomposer', sub: 'Fungi / Soil', bg: '#E9D5FF' },
    ];
    return (
      <svg viewBox="0 0 560 88" className="w-full h-auto rounded-xl border border-slate-200 bg-emerald-50/50 p-2">
        {nodes.map((n, i) => {
          const x = 14 + i * 138;
          return (
            <g key={n.label}>
              <rect x={x} y="16" width="112" height="54" rx="10" fill={n.bg} stroke="#0A1628" strokeWidth="1.5" />
              <text x={x + 56} y="38" fontSize="11" fontWeight="900" fill="#0A1628" textAnchor="middle">
                {n.label}
              </text>
              <text x={x + 56} y="56" fontSize="9.5" fontWeight="700" fill="#334155" textAnchor="middle">
                {n.sub}
              </text>
              {i < nodes.length - 1 && (
                <text x={x + 125} y="48" fontSize="16" fontWeight="900" fill="#0A1628" textAnchor="middle">
                  →
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  if (kind === 'parts_of_speech') {
    const cols = [
      { t: 'PERSON', ex: 'Doctor, Maya', c: '#DBEAFE' },
      { t: 'PLACE', ex: 'London, Park', c: '#DCFCE7' },
      { t: 'ANIMAL', ex: 'Eagle, Puppy', c: '#FEF3C7' },
      { t: 'THING', ex: 'Book, Compass', c: '#FCE7F3' },
      { t: 'IDEA', ex: 'Honesty, Joy', c: '#EDE9FE' },
    ];
    return (
      <svg viewBox="0 0 560 82" className="w-full h-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
        {cols.map((c, i) => (
          <g key={c.t}>
            <rect x={8 + i * 110} y="10" width="102" height="62" rx="9" fill={c.c} stroke="#0A1628" strokeWidth="1.3" />
            <text x={59 + i * 110} y="33" fontSize="11" fontWeight="900" fill="#0A1628" textAnchor="middle">
              {c.t}
            </text>
            <text x={59 + i * 110} y="53" fontSize="9" fontWeight="700" fill="#334155" textAnchor="middle">
              {c.ex}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (kind === 'phonics_tiles') {
    const tiles = [
      { pat: 'b + ag', out: 'BAG', bg: '#FEF3C7' },
      { pat: 'c + up', out: 'CUP', bg: '#DBEAFE' },
      { pat: 's + un', out: 'SUN', bg: '#DCFCE7' },
      { pat: 'ea / oa', out: 'READ / BOAT', bg: '#FCE7F3' },
    ];
    return (
      <svg viewBox="0 0 560 82" className="w-full h-auto rounded-xl border border-slate-200 bg-amber-50/40 p-1.5">
        {tiles.map((t, i) => (
          <g key={t.pat}>
            <rect x={10 + i * 136} y="10" width="126" height="62" rx="10" fill={t.bg} stroke="#0A1628" strokeWidth="1.4" />
            <text x={73 + i * 136} y="33" fontSize="11" fontWeight="800" fill="#334155" textAnchor="middle">
              {t.pat}
            </text>
            <text x={73 + i * 136} y="55" fontSize="12" fontWeight="900" fill="#0A1628" textAnchor="middle">
              {t.out}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (kind === 'place_value') {
    return (
      <svg viewBox="0 0 560 82" className="w-full h-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
        <rect x="14" y="10" width="166" height="62" rx="8" fill="#EDE9FE" stroke="#0A1628" strokeWidth="1.3" />
        <text x="97" y="34" fontSize="11" fontWeight="900" fill="#0A1628" textAnchor="middle">HUNDREDS (100s)</text>
        <text x="97" y="54" fontSize="9.5" fontWeight="700" fill="#475569" textAnchor="middle">1 Hundred = 10 Tens</text>

        <rect x="196" y="10" width="166" height="62" rx="8" fill="#DBEAFE" stroke="#0A1628" strokeWidth="1.3" />
        <text x="279" y="34" fontSize="11" fontWeight="900" fill="#0A1628" textAnchor="middle">TENS (10s)</text>
        <text x="279" y="54" fontSize="9.5" fontWeight="700" fill="#475569" textAnchor="middle">1 Ten = 10 Ones</text>

        <rect x="378" y="10" width="166" height="62" rx="8" fill="#FEF3C7" stroke="#0A1628" strokeWidth="1.3" />
        <text x="461" y="34" fontSize="11" fontWeight="900" fill="#0A1628" textAnchor="middle">ONES (1s)</text>
        <text x="461" y="54" fontSize="9.5" fontWeight="700" fill="#475569" textAnchor="middle">Single units (0–9)</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 560 82" className="w-full h-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
      <rect x="180" y="16" width="200" height="50" fill="#DBEAFE" stroke="#0A1628" strokeWidth="2" />
      <text x="280" y="45" fontSize="11" fontWeight="900" fill="#0A1628" textAnchor="middle">
        Area = L x W  |  Perimeter = 2(L + W)
      </text>
    </svg>
  );
}

export default function BrandedWorksheetSheet({
  worksheet,
  studentName = 'Scholar',
  interactive = false,
  answers = {},
  onAnswerChange,
  gradedResults = null,
  showAnswerKey = false,
}: BrandedWorksheetSheetProps) {
  const stars = worksheet.starLevel || 2;
  const resultMap = new Map((gradedResults || []).map((r) => [r.number, r]));

  return (
    <div className="rounded-2xl border-[3px] border-dark bg-white text-dark shadow-[8px_8px_0px_#060E1C] overflow-hidden">
      {/* TWINKL-STYLE EDVOURA BRANDED HEADER BANNER */}
      <div className="bg-[#0A1628] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-yellow px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-dark">
            EDVOURA LEARNING HUB
          </span>
          <span className="text-[11px] font-bold text-sky-200">
            www.edvouralearninghub.com
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-yellow text-xs font-black">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`w-3.5 h-3.5 ${n <= stars ? 'fill-current text-yellow' : 'text-white/25'}`}
            />
          ))}
          <span className="ml-1 text-[11px] uppercase tracking-wider text-white">
            {worksheet.starLabel || 'Expected Level'}
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-5 bg-[#FFFDF9]">
        {/* Sheet Title + Student Info Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-dark/15 pb-4">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
              {worksheet.subject} · {worksheet.grade}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-dark tracking-tight">
              {worksheet.title}
            </h2>
          </div>
          <div className="rounded-xl border-2 border-dark bg-white px-4 py-2.5 text-xs font-bold space-y-1 min-w-[230px]">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Name:</span>
              <span className="font-black text-dark border-b border-dark/40 min-w-[120px] text-right">
                {studentName}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Score:</span>
              <span className="font-black text-dark">
                {gradedResults
                  ? `${gradedResults.filter((r) => r.isCorrect).length} / ${worksheet.questions.length}`
                  : `____ / ${worksheet.questions.length}`}
              </span>
            </div>
          </div>
        </div>

        {/* "Today I Will Learn" Objective + Instructions */}
        <div className="rounded-xl border-2 border-sky-300 bg-sky-50 px-4 py-3 space-y-1">
          {worksheet.learningObjective && (
            <p className="text-xs sm:text-sm font-black text-blue-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              I Can Statement: {worksheet.learningObjective}
            </p>
          )}
          <p className="text-xs font-semibold text-slate-700">{worksheet.instructions}</p>
        </div>

        {/* Visual Diagram */}
        <WorksheetDiagramSvg kind={worksheet.diagramKind} />

        {/* "How To Do It" Worked Example Callout */}
        {worksheet.workedExample && (
          <div className="rounded-xl border-2 border-amber-300 bg-amber-50/90 p-4 space-y-2">
            <p className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-600" />
              Worked Guide · {worksheet.workedExample.title}
            </p>
            <ol className="space-y-1 text-xs font-semibold text-slate-800 list-decimal pl-4">
              {worksheet.workedExample.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
            <p className="text-[11px] font-bold text-amber-950 italic">
              Tip: {worksheet.workedExample.tip}
            </p>
          </div>
        )}

        {/* Word Bank */}
        {worksheet.wordBank && worksheet.wordBank.length > 0 && (
          <div className="rounded-xl border-2 border-dark bg-white p-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-dark mr-2">
              Word Bank:
            </span>
            {worksheet.wordBank.map((w) => (
              <span
                key={w}
                className="rounded-lg border border-dark/30 bg-yellow/40 px-2.5 py-1 text-xs font-black text-dark"
              >
                {w}
              </span>
            ))}
          </div>
        )}

        {/* Matching Pairs Activity */}
        {worksheet.matchingPairs && worksheet.matchingPairs.length > 0 && (
          <div className="rounded-xl border-2 border-slate-300 bg-white p-4 space-y-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-700">
              Warm-Up Match · Connect Each Pair
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {worksheet.matchingPairs.map((pair, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
                >
                  <span className="text-dark font-black">{pair.left}</span>
                  <span className="text-slate-400 px-2">↔</span>
                  <span className="text-blue-800">{pair.right}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-4">
          {worksheet.questions.map((q) => {
            const res = resultMap.get(q.number);
            const currentAns = answers[String(q.number)] || '';

            return (
              <div
                key={q.number}
                className={`rounded-xl border-2 p-4 space-y-3 bg-white ${
                  res
                    ? res.isCorrect
                      ? 'border-emerald-500 bg-emerald-50/40'
                      : 'border-rose-400 bg-rose-50/40'
                    : 'border-dark'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-dark text-yellow text-xs font-black flex items-center justify-center shrink-0">
                        {q.number}
                      </span>
                      {q.badge && (
                        <span className="rounded-full bg-slate-100 border border-slate-300 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-700">
                          {q.badge}
                        </span>
                      )}
                      {res && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-black ${
                            res.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {res.isCorrect ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" /> Check Answer
                            </>
                          )}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-dark whitespace-pre-line leading-relaxed">
                      {q.question}
                    </p>
                    {q.hint && (
                      <p className="text-[11px] font-semibold text-blue-700 flex items-center gap-1">
                        <HelpCircle className="w-3.5 h-3.5 shrink-0" /> Hint: {q.hint}
                      </p>
                    )}
                  </div>

                  {q.columnFormat && (
                    <div className="shrink-0 rounded-xl border-2 border-dark bg-sky-50 px-4 py-2.5 font-mono text-base font-black text-dark min-w-[106px] text-right">
                      <div>{q.columnFormat.topNumber}</div>
                      <div className="border-b-2 border-dark pb-1">
                        <span className="mr-3">{q.columnFormat.operator}</span>
                        <span>{q.columnFormat.bottomNumber}</span>
                      </div>
                      <div className="h-5" />
                    </div>
                  )}
                </div>

                {/* Options (MCQ) OR Interactive Input OR Printable Lined Space */}
                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt, idx) => {
                      const picked = currentAns === opt;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!interactive}
                          onClick={() => interactive && onAnswerChange?.(q.number, opt)}
                          className={`text-left rounded-xl border-2 px-3 py-2 text-xs font-bold flex items-center gap-2 transition-all ${
                            interactive ? 'cursor-pointer' : 'cursor-default'
                          } ${
                            picked
                              ? 'border-blue-600 bg-blue-50 text-blue-950'
                              : 'border-slate-200 bg-slate-50 text-dark hover:border-slate-400'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full border border-dark/40 text-[10px] font-black flex items-center justify-center shrink-0 bg-white">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : interactive ? (
                  <input
                    value={currentAns}
                    onChange={(e) => onAnswerChange?.(q.number, e.target.value)}
                    placeholder="Type your working or final answer here..."
                    className="w-full rounded-xl border-2 border-dark/25 bg-slate-50 focus:bg-white focus:border-blue-600 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-dark outline-none"
                  />
                ) : (
                  <div className="space-y-3 pt-2">
                    {Array.from({ length: Math.min(4, q.answerSpaceLines || 3) }).map((_, lIdx) => (
                      <div
                        key={lIdx}
                        className={`h-5 border-b ${
                          worksheet.handwritingLines || q.questionType === 'trace'
                            ? 'border-dashed border-slate-400'
                            : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                )}

                {res && !res.isCorrect && (
                  <div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-950">
                    Expected Answer: {res.expectedAnswer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bonus Challenge */}
        {worksheet.bonusChallenge && (
          <div className="rounded-xl border-2 border-amber-400 bg-yellow/25 p-4 text-xs sm:text-sm font-extrabold text-dark">
            {worksheet.bonusChallenge}
          </div>
        )}

        {/* Teacher Answer Key */}
        {showAnswerKey && worksheet.answerKey && worksheet.answerKey.length > 0 && (
          <div className="rounded-xl border-2 border-dark bg-[#0A1628] text-white p-5 space-y-2.5">
            <p className="text-xs font-black uppercase tracking-widest text-yellow">
              Edvoura Teacher Marking &amp; Step-by-Step Answer Key
            </p>
            <ul className="space-y-1.5 text-xs font-semibold text-slate-200">
              {worksheet.answerKey.map((ans, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 font-black">✓</span>
                  <span>{ans}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
