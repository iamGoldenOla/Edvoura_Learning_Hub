import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type CurriculumWeekLesson = {
  term: number;
  week: number;
  absoluteWeek: number;
  startPage: number;
  endPage: number;
  topic: string;
  objectives: string[];
  keyPoints: string[];
  examples: string[];
  vocabulary: string[];
  evaluationQuestions: string[];
  summary: string;
  noteExcerpt: string;
};

export type CurriculumTermGroup = {
  termNumber: number;
  termName: string;
  weeks: CurriculumWeekLesson[];
};

export type CurriculumSubjectPack = {
  noteId: string;
  gradeCode: string;
  gradeName: string;
  subjectName: string;
  title: string;
  fileUrl: string;
  description: string;
  totalPages: number;
  terms: CurriculumTermGroup[];
};

export type GradeCurriculumPack = {
  gradeCode: string;
  subjects: CurriculumSubjectPack[];
};

const cachedByGrade = new Map<string, GradeCurriculumPack>();

export function normalizeGradeCode(raw: string | null | undefined): string {
  const s = String(raw || '').trim().toLowerCase();
  const digits = s.match(/(\d{1,2})/)?.[1];
  const n = digits ? Number.parseInt(digits, 10) : 1;
  const clamped = Number.isFinite(n) && n >= 1 && n <= 12 ? n : 1;
  return `grade_${clamped}`;
}

export function loadGradeCurriculumPack(gradeCodeInput: string | null | undefined): GradeCurriculumPack | null {
  const gradeCode = normalizeGradeCode(gradeCodeInput);
  if (cachedByGrade.has(gradeCode)) {
    return cachedByGrade.get(gradeCode) || null;
  }

  const candidatePaths = [
    path.join(process.cwd(), 'src', 'data', 'curriculum', `${gradeCode}.json`),
    path.join(process.cwd(), 'apps', 'web', 'src', 'data', 'curriculum', `${gradeCode}.json`),
  ];

  for (const filePath of candidatePaths) {
    if (existsSync(filePath)) {
      try {
        const parsed = JSON.parse(readFileSync(filePath, 'utf-8')) as GradeCurriculumPack;
        cachedByGrade.set(gradeCode, parsed);
        return parsed;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function findCurriculumWeekLesson(params: {
  gradeCode: string;
  noteId?: string | null;
  subjectName?: string | null;
  termNumber?: number;
  weekNumber?: number;
  topicQuery?: string | null;
}): { subject: CurriculumSubjectPack; lesson: CurriculumWeekLesson } | null {
  const pack = loadGradeCurriculumPack(params.gradeCode);
  if (!pack || !Array.isArray(pack.subjects) || pack.subjects.length === 0) return null;

  const targetNoteId = (params.noteId || '').trim().toLowerCase();
  const targetSubj = (params.subjectName || '').trim().toLowerCase();
  const targetTopic = (params.topicQuery || '').trim().toLowerCase();

  let matchedSubject = targetNoteId
    ? pack.subjects.find((s) => s.noteId.toLowerCase() === targetNoteId)
    : undefined;

  if (!matchedSubject && targetSubj) {
    matchedSubject = pack.subjects.find(
      (s) =>
        s.subjectName.toLowerCase() === targetSubj ||
        s.subjectName.toLowerCase().includes(targetSubj) ||
        targetSubj.includes(s.subjectName.toLowerCase())
    );
  }

  if (matchedSubject && params.termNumber && params.weekNumber) {
    const termGroup = matchedSubject.terms.find((t) => t.termNumber === params.termNumber);
    const weekLesson = termGroup?.weeks.find((w) => w.week === params.weekNumber);
    if (weekLesson) {
      return { subject: matchedSubject, lesson: weekLesson };
    }
  }

  if (targetTopic) {
    const searchPool = matchedSubject ? [matchedSubject] : pack.subjects;
    for (const subj of searchPool) {
      for (const termGroup of subj.terms) {
        const hit = termGroup.weeks.find(
          (w) =>
            w.topic.toLowerCase() === targetTopic ||
            w.topic.toLowerCase().includes(targetTopic) ||
            targetTopic.includes(w.topic.toLowerCase())
        );
        if (hit) {
          return { subject: subj, lesson: hit };
        }
      }
    }
  }

  if (matchedSubject) {
    const fallbackWeek = matchedSubject.terms[0]?.weeks[0];
    if (fallbackWeek) return { subject: matchedSubject, lesson: fallbackWeek };
  }

  return null;
}
