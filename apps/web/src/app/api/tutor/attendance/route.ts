import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const lessonId = searchParams.get('lessonId');

    if (!lessonId) {
      // Load real scheduled lessons + active classes for this tutor so the attendance register uses real data only
      const [{ data: classes }, { data: lessons }] = await Promise.all([
        supabaseAdmin
          .from('classes')
          .select('id, title, grade_level:grade_levels(display_name)')
          .eq('primary_tutor_user_id', user.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
        supabaseAdmin
          .from('lessons')
          .select('id, class_id, title, scheduled_start_at, status')
          .eq('tutor_user_id', user.id)
          .order('scheduled_start_at', { ascending: false })
          .limit(30),
      ]);

      const classIds = (classes ?? []).map((c) => c.id);
      const { data: enrollments } = classIds.length
        ? await supabaseAdmin
            .from('class_enrollments')
            .select('class_id, student_user_id')
            .in('class_id', classIds)
            .eq('status', 'active')
        : { data: [] as Array<{ class_id: string; student_user_id: string }> };

      const studentIds = [...new Set((enrollments ?? []).map((e) => e.student_user_id))];
      const { data: studentProfiles } = studentIds.length
        ? await supabaseAdmin.from('profiles').select('id, full_name').in('id', studentIds)
        : { data: [] as Array<{ id: string; full_name: string | null }> };

      const nameMap = new Map((studentProfiles ?? []).map((p) => [p.id, p.full_name || 'Scholar']));

      return NextResponse.json({
        success: true,
        classes: (classes ?? []).map((c: any) => ({
          id: c.id,
          name: c.title,
          gradeName: c.grade_level?.display_name ?? '',
        })),
        lessons: lessons ?? [],
        enrollments: (enrollments ?? []).map((e) => ({
          classId: e.class_id,
          studentId: e.student_user_id,
          name: nameMap.get(e.student_user_id) ?? 'Scholar',
        })),
      });
    }

    const { data: attendance, error } = await supabaseAdmin
      .from('lesson_attendance')
      .select('id, lesson_id, student_user_id, status, joined_at, left_at')
      .eq('lesson_id', lessonId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, attendance: attendance || [] });
  } catch (err: any) {
    console.error('[ATTENDANCE API GET ERROR]', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { lessonId, records } = body;

    if (!lessonId || !Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ error: 'Select a valid lesson and at least one student record.' }, { status: 400 });
    }

    const { data: lessonRow } = await supabaseAdmin
      .from('lessons')
      .select('id, tutor_user_id')
      .eq('id', lessonId)
      .maybeSingle();

    if (!lessonRow || (lessonRow.tutor_user_id && lessonRow.tutor_user_id !== user.id)) {
      return NextResponse.json({ error: 'Lesson not found for this tutor.' }, { status: 403 });
    }

    const upsertRows = records.map((r: { studentId: string; status: string }) => ({
      lesson_id: lessonId,
      student_user_id: r.studentId,
      status: r.status || 'present',
      recorded_by_user_id: user.id,
      updated_at: new Date().toISOString(),
    }));

    const { data, error } = await supabaseAdmin
      .from('lesson_attendance')
      .upsert(upsertRows, { onConflict: 'lesson_id,student_user_id' })
      .select('id');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Attendance saved to database.',
      count: data?.length || records.length,
    });
  } catch (err: any) {
    console.error('[ATTENDANCE API POST ERROR]', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
