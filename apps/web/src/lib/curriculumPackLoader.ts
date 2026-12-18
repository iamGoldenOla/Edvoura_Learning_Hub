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

async function importGradePackModule(gradeCode: string): Promise<GradeCurriculumPack | null> {
  switch (gradeCode) {
    case 'grade_1':
      return (await import('@/data/curriculum/grade_1.json')).default as GradeCurriculumPack;
    case 'grade_2':
      return (await import('@/data/curriculum/grade_2.json')).default as GradeCurriculumPack;
    case 'grade_3':
      return (await import('@/data/curriculum/grade_3.json')).default as GradeCurriculumPack;
    case 'grade_4':
      return (await import('@/data/curriculum/grade_4.json')).default as GradeCurriculumPack;
    case 'grade_5':
      return (await import('@/data/curriculum/grade_5.json')).default as GradeCurriculumPack;
    case 'grade_6':
      return (await import('@/data/curriculum/grade_6.json')).default as GradeCurriculumPack;
    case 'grade_7':
      return (await import('@/data/curriculum/grade_7.json')).default as GradeCurriculumPack;
    case 'grade_8':
      return (await import('@/data/curriculum/grade_8.json')).default as GradeCurriculumPack;
    case 'grade_9':
      return (await import('@/data/curriculum/grade_9.json')).default as GradeCurriculumPack;
    case 'grade_10':
      return (await import('@/data/curriculum/grade_10.json')).default as GradeCurriculumPack;
    case 'grade_11':
      return (await import('@/data/curriculum/grade_11.json')).default as GradeCurriculumPack;
    case 'grade_12':
      return (await import('@/data/curriculum/grade_12.json')).default as GradeCurriculumPack;
    default:
      return null;
  }
}

export async function loadGradeCurriculumPack(
  gradeCodeInput: string | null | undefined
): Promise<GradeCurriculumPack | null> {
  const gradeCode = normalizeGradeCode(gradeCodeInput);
  if (cachedByGrade.has(gradeCode)) {
    return cachedByGrade.get(gradeCode) || null;
  }

  try {
    const parsed = await importGradePackModule(gradeCode);
    if (parsed) {
      cachedByGrade.set(gradeCode, parsed);
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function findCurriculumWeekLesson(params: {
  gradeCode: string;
  noteId?: string | null;
  subjectName?: string | null;
  termNumber?: number;
  weekNumber?: number;
  topicQuery?: string | null;
}): Promise<{ subject: CurriculumSubjectPack; lesson: CurriculumWeekLesson } | null> {
  const pack = await loadGradeCurriculumPack(params.gradeCode);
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
    const fallback = matchedSubject.terms[0]?.weeks[0];
    if (fallback) {
      return { subject: matchedSubject, lesson: fallback };
    }
  }

  return null;
}
