import { NextRequest, NextResponse } from 'next/server';
import { requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function GET(req: NextRequest) {
  try {
    const viewer = await requireAppViewer();
    const { searchParams } = new URL(req.url);
    const classroomId = searchParams.get('classroomId')?.trim() || '';

    // List tutor's real classes (prefer standard `classes` owned by this tutor, fallback to `classrooms`)
    const [{ data: classes }, { data: classrooms }] = await Promise.all([
      supabaseAdmin
        .from('classes')
        .select('id, title')
        .eq('primary_tutor_user_id', viewer.currentUser.userId)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('classrooms')
        .select('id, name')
        .limit(20),
    ]);

    const availableClasses = [
      ...(classes ?? []).map((c: any) => ({ id: c.id, name: c.title, source: 'classes' })),
      ...(classrooms ?? []).map((c: any) => ({ id: c.id, name: c.name || 'Classroom', source: 'classrooms' })),
    ];

    const activeId = classroomId || availableClasses[0]?.id || '';
    if (!activeId) {
      return NextResponse.json({
        success: true,
        classrooms: [],
        selectedClassId: '',
        enrolledCount: 0,
        classWeakSpots: [],
        topicAggregates: [],
      });
    }

    const [{ data: stdEnrollments }, { data: roomEnrollments }] = await Promise.all([
      supabaseAdmin.from('class_enrollments').select('student_user_id').eq('class_id', activeId).eq('status', 'active'),
      supabaseAdmin.from('classroom_enrollments').select('student_id').eq('classroom_id', activeId),
    ]);

    const studentIds = Array.from(
      new Set([
        ...(stdEnrollments ?? []).map((e: any) => e.student_user_id),
        ...(roomEnrollments ?? []).map((e: any) => e.student_id),
      ].filter(Boolean)),
    );

    if (studentIds.length === 0) {
      return NextResponse.json({
        success: true,
        classrooms: availableClasses,
        selectedClassId: activeId,
        enrolledCount: 0,
        classWeakSpots: [],
        topicAggregates: [],
      });
    }

    const { data: masteryRows } = await supabaseAdmin
      .from('topic_mastery')
      .select('student_id, subject, topic, correct_count, attempt_count, mastery_score')
      .in('student_id', studentIds);

    const topicMap = new Map<string, { subject: string; topic: string; totalScore: number; totalAttempts: number; studentCount: number }>();

    (masteryRows || []).forEach((row: any) => {
      const key = `${row.subject}:::${row.topic}`;
      const existing = topicMap.get(key) || {
        subject: row.subject,
        topic: row.topic,
        totalScore: 0,
        totalAttempts: 0,
        studentCount: 0,
      };
      existing.totalScore += Number(row.mastery_score || 0);
      existing.totalAttempts += row.attempt_count || 0;
      existing.studentCount += 1;
      topicMap.set(key, existing);
    });

    const topicAggregates = Array.from(topicMap.values()).map((item) => {
      const classAverageScore = parseFloat((item.totalScore / studentIds.length).toFixed(2));
      return {
        subject: item.subject,
        topic: item.topic,
        classAverageScore,
        totalAttempts: item.totalAttempts,
        studentsStrugglingCount: studentIds.length - Math.round(item.totalScore / 100),
      };
    });

    topicAggregates.sort((a, b) => a.classAverageScore - b.classAverageScore);
    const classWeakSpots = topicAggregates.filter((t) => t.classAverageScore < 70.0);

    return NextResponse.json({
      success: true,
      classrooms: availableClasses,
      selectedClassId: activeId,
      enrolledCount: studentIds.length,
      classWeakSpots,
      topicAggregates,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
