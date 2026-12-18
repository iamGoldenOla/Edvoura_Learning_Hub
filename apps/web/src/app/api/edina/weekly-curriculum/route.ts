import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import {
  OFFICIAL_CURRICULUM_DATABASE,
  type OfficialCurriculumNote,
} from '@/lib/curriculumNotes';
import {
  loadGradeCurriculumPack,
  normalizeGradeCode,
} from '@/lib/curriculumPackLoader';
import { loadCurriculumUnlockMap } from '@/lib/curriculumUnlockStore';
import { supabaseAdmin } from '@/utils/supabase/admin';

export type WeeklyCurriculumItem = {
  id: string;
  noteId: string;
  gradeCode: string;
  gradeName: string;
  subjectName: string;
  title: string;
  weeklyTopic: string;
  description: string;
  weekNumber: number;
  termNumber: number;
  absoluteWeek: number;
  unlockedWeek: number;
  isUnlocked: boolean;
  startPage: number;
  endPage: number;
  objectives: string[];
  keyPoints: string[];
  examples: string[];
  vocabulary: string[];
  evaluationQuestions: string[];
  noteExcerpt: string;
  pdfSliceUrl: string | null;
  source: 'official_205_library' | 'tutor_published';
};

function deriveFallbackTopic(note: OfficialCurriculumNote, weekNumber: number): string {
  const cleaned = note.description
    .replace(
      /^(Complete|Advanced|Comprehensive|Foundational|Core|Practical|Essential|Introductory)\s+(term-by-term\s+)?(primary|junior|senior|secondary|middle|high)?\s*(school\s+)?(science|mathematics|math|english|computing|curriculum|lesson\s+notes?)?\s*(covering|exploring|introducing|on|for)\s+/i,
      ''
    )
    .replace(/\.$/, '')
    .trim();
  const segments = cleaned
    .split(/,|;|\band\b/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
  if (segments.length === 0) return `${note.subjectName} — Week ${weekNumber}`;
  const picked = segments[(weekNumber - 1) % segments.length];
  return picked.charAt(0).toUpperCase() + picked.slice(1);
}

function matchesStudentGrade(noteGradeRaw: unknown, targetGradeCode: string): boolean {
  const raw = String(noteGradeRaw || '').toLowerCase().trim();
  if (!raw) return false;
  const targetNum = targetGradeCode.match(/(\d+)/)?.[1];
  const noteNum = raw.match(/(\d+)/)?.[1];
  if (raw === targetGradeCode.toLowerCase()) return true;
  if (targetNum && noteNum && targetNum === noteNum) return true;
  const rangeMatch = raw.match(/(\d+)\s*[-_to]+\s*(\d+)/);
  if (targetNum && rangeMatch) {
    const t = Number.parseInt(targetNum, 10);
    const minG = Number.parseInt(rangeMatch[1], 10);
    const maxG = Number.parseInt(rangeMatch[2], 10);
    return t >= minG && t <= maxG;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const gradeCodeParam = normalizeGradeCode(
    req.nextUrl.searchParams.get('gradeCode') ||
      viewer.currentUser.learnerProfile?.gradeLevelCode ||
      'grade_1'
  );
  const weekNum = Math.min(12, Math.max(1, Number(req.nextUrl.searchParams.get('week') || '1')));
  const termNum = Math.min(3, Math.max(1, Number(req.nextUrl.searchParams.get('term') || '1')));
  const absoluteWeek = (termNum - 1) * 12 + weekNum;
  const fullMode = req.nextUrl.searchParams.get('full') === '1';

  const unlockMap = await loadCurriculumUnlockMap(gradeCodeParam);
  const gradePack = await loadGradeCurriculumPack(gradeCodeParam);

  if (fullMode && gradePack) {
    return NextResponse.json({
      gradeCode: gradeCodeParam,
      termNumber: termNum,
      weekNumber: weekNum,
      unlockMap,
      subjects: gradePack.subjects,
    });
  }

  const officialForGrade =
    OFFICIAL_CURRICULUM_DATABASE[gradeCodeParam] || OFFICIAL_CURRICULUM_DATABASE.grade_1 || [];
  const totalCatalogCount = Object.values(OFFICIAL_CURRICULUM_DATABASE).reduce(
    (sum, list) => sum + list.length,
    0
  );

  // Include tutor-published notes matching this learner's grade or band
  const { data: publishedRows } = await supabaseAdmin
    .from('ai_generated_content')
    .select('id, title, subject, topic, grade, content_json')
    .eq('status', 'PUBLISHED')
    .order('created_at', { ascending: false })
    .limit(30);

  const gradeFilteredTutorRows = (publishedRows ?? [])
    .filter((row) => matchesStudentGrade(row.grade, gradeCodeParam))
    .slice(0, 8);

  const tutorItems: WeeklyCurriculumItem[] = gradeFilteredTutorRows.map((row) => {
    const cj = (row.content_json ?? {}) as Record<string, unknown>;
    const keyPoints = Array.isArray(cj.key_points)
      ? cj.key_points.map((x) => String(x)).filter(Boolean)
      : [];
    const objectiveStr = typeof cj.objective === 'string' ? cj.objective : '';
    const explanationStr = typeof cj.explanation === 'string' ? cj.explanation : '';
    return {
      id: `tutor-${row.id}`,
      noteId: `tutor-${row.id}`,
      gradeCode: gradeCodeParam,
      gradeName: String(row.grade || gradeCodeParam),
      subjectName: String(row.subject || 'General Studies'),
      title: String(row.title || row.topic || 'Tutor Lesson Note'),
      weeklyTopic: String(row.topic || row.title || 'Tutor Lesson'),
      description: objectiveStr || explanationStr.slice(0, 180) || 'Live lesson published by your Edvoura tutor.',
      weekNumber: weekNum,
      termNumber: termNum,
      absoluteWeek,
      unlockedWeek: 36,
      isUnlocked: true,
      startPage: 1,
      endPage: 4,
      objectives: objectiveStr ? [objectiveStr] : [],
      keyPoints,
      examples: [],
      vocabulary: [],
      evaluationQuestions: [],
      noteExcerpt: explanationStr.slice(0, 1500),
      pdfSliceUrl:
        typeof cj.official_file_url === 'string'
          ? `/api/pdf-stream?pdfUrl=${encodeURIComponent(cj.official_file_url)}&unlockedWeek=${absoluteWeek}&subjectId=${encodeURIComponent(String(cj.official_note_id || row.id))}`
          : null,
      source: 'tutor_published',
    };
  });

  const officialItems: WeeklyCurriculumItem[] = officialForGrade.map((note) => {
    const extractedSubj = gradePack?.subjects.find((s) => s.noteId === note.id);
    const extractedTerm = extractedSubj?.terms.find((t) => t.termNumber === termNum);
    const extractedWeek = extractedTerm?.weeks.find((w) => w.week === weekNum);
    const unlockedWeek = unlockMap[note.id]?.unlockedWeek ?? 1;
    const isUnlocked =
      viewer.currentUser.primaryRole !== 'student' || absoluteWeek <= unlockedWeek;

    return {
      id: note.id,
      noteId: note.id,
      gradeCode: note.gradeCode,
      gradeName: note.gradeName,
      subjectName: note.subjectName,
      title: note.title,
      weeklyTopic: extractedWeek?.topic || deriveFallbackTopic(note, weekNum),
      description: extractedWeek?.summary || note.description,
      weekNumber: weekNum,
      termNumber: termNum,
      absoluteWeek,
      unlockedWeek,
      isUnlocked,
      startPage: extractedWeek?.startPage ?? 1,
      endPage: extractedWeek?.endPage ?? 6,
      objectives: extractedWeek?.objectives ?? [],
      keyPoints: extractedWeek?.keyPoints ?? [],
      examples: extractedWeek?.examples ?? [],
      vocabulary: extractedWeek?.vocabulary ?? [],
      evaluationQuestions: extractedWeek?.evaluationQuestions ?? [],
      noteExcerpt: extractedWeek?.noteExcerpt ?? note.description,
      pdfSliceUrl: isUnlocked
        ? `/api/pdf-stream?pdfUrl=${encodeURIComponent(note.fileUrl)}&unlockedWeek=${Math.max(absoluteWeek, unlockedWeek)}&subjectId=${encodeURIComponent(note.id)}`
        : null,
      source: 'official_205_library',
    };
  });

  return NextResponse.json({
    gradeCode: gradeCodeParam,
    weekNumber: weekNum,
    termNumber: termNum,
    totalCatalogNotes: totalCatalogCount,
    unlockMap,
    items: [...tutorItems, ...officialItems],
  });
}
