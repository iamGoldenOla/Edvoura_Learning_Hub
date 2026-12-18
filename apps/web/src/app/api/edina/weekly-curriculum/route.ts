import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import {
  OFFICIAL_CURRICULUM_DATABASE,
  type OfficialCurriculumNote,
} from '@/lib/curriculumNotes';
import { supabaseAdmin } from '@/utils/supabase/admin';

export type WeeklyCurriculumItem = {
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

function deriveWeeklyTopicFromNote(note: OfficialCurriculumNote, weekNumber: number): string {
  // Strip verbose curriculum preamble so Tutor Edina receives crisp real concepts (e.g. "Ecosystems & Habitats")
  const cleaned = note.description
    .replace(
      /^(Complete|Advanced|Comprehensive|Foundational|Core|Practical|Essential|Introductory)\s+(term-by-term\s+)?(primary|junior|senior|secondary|middle|high)?\s*(school\s+)?(science|mathematics|math|english|computing|curriculum|lesson\s+notes?)?\s*(covering|exploring|introducing|on|for)\s+/i,
      ''
    )
    .replace(/^Introduction\s+to\s+/i, '')
    .replace(/\.$/, '')
    .trim();

  const segments = cleaned
    .split(/,|;|\band\b/i)
    .map((s) =>
      s
        .replace(/^(covering|including|exploring|for\s+grade\s+\d+)\s+/i, '')
        .replace(/\(.*?\)/g, '')
        .trim()
    )
    .filter((s) => s.length >= 3);

  if (segments.length === 0) {
    return `${note.subjectName} — Week ${weekNumber}`;
  }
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
  // Support grade-band ranges such as "grades_4_6" or "grade_4_6"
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

  const gradeCodeParam =
    req.nextUrl.searchParams.get('gradeCode') ||
    viewer.currentUser.learnerProfile?.gradeLevelCode ||
    'grade_1';
  const weekNum = Math.min(12, Math.max(1, Number(req.nextUrl.searchParams.get('week') || '1')));
  const termNum = Math.min(3, Math.max(1, Number(req.nextUrl.searchParams.get('term') || '1')));
  const absoluteWeek = (termNum - 1) * 12 + weekNum;

  const officialForGrade =
    OFFICIAL_CURRICULUM_DATABASE[gradeCodeParam] || OFFICIAL_CURRICULUM_DATABASE.grade_1 || [];
  const totalCatalogCount = Object.values(OFFICIAL_CURRICULUM_DATABASE).reduce(
    (sum, list) => sum + list.length,
    0
  );

  // Include ONLY tutor-published notes matching this learner's grade or band (strict grade boundary)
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
    return {
      id: `tutor-${row.id}`,
      gradeCode: gradeCodeParam,
      gradeName: String(row.grade || gradeCodeParam),
      subjectName: String(row.subject || 'General Studies'),
      title: String(row.title || row.topic || 'Tutor Lesson Note'),
      weeklyTopic: String(row.topic || row.title || 'Tutor Lesson'),
      description:
        typeof cj.objective === 'string'
          ? cj.objective
          : typeof cj.explanation === 'string'
          ? cj.explanation.slice(0, 180)
          : 'Live lesson published by your Edvoura tutor.',
      weekNumber: weekNum,
      termNumber: termNum,
      pdfSliceUrl: null,
      source: 'tutor_published',
    };
  });

  const officialItems: WeeklyCurriculumItem[] = officialForGrade.map((note) => ({
    id: note.id,
    gradeCode: note.gradeCode,
    gradeName: note.gradeName,
    subjectName: note.subjectName,
    title: note.title,
    weeklyTopic: deriveWeeklyTopicFromNote(note, weekNum),
    description: note.description,
    weekNumber: weekNum,
    termNumber: termNum,
    pdfSliceUrl: `/api/pdf-stream?pdfUrl=${encodeURIComponent(note.fileUrl)}&unlockedWeek=${absoluteWeek}&subjectId=${encodeURIComponent(note.id)}`,
    source: 'official_205_library',
  }));

  return NextResponse.json({
    gradeCode: gradeCodeParam,
    weekNumber: weekNum,
    termNumber: termNum,
    totalCatalogNotes: totalCatalogCount,
    items: [...tutorItems, ...officialItems],
  });
}
