import { supabaseAdmin } from '@/utils/supabase/admin';

type NotifyInput = {
  studentUserIds?: string[];
  classId?: string | null;
  type: string;
  title: string;
  body: string;
  actionUrl?: string;
  alsoNotifyParents?: boolean;
};

/**
 * Safely insert in-app notifications for targeted students (or all enrolled students
 * in a class) and optionally their active guardian parent accounts.
 */
export async function notifyStudentsAndGuardians(input: NotifyInput) {
  try {
    const targetStudentSet = new Set<string>(
      (input.studentUserIds ?? []).filter((id) => typeof id === 'string' && id.trim().length > 0),
    );

    if (targetStudentSet.size === 0 && input.classId) {
      const { data: enrollments } = await supabaseAdmin
        .from('class_enrollments')
        .select('student_user_id')
        .eq('class_id', input.classId)
        .eq('status', 'active');

      for (const row of enrollments ?? []) {
        if (row.student_user_id) {
          targetStudentSet.add(row.student_user_id);
        }
      }
    }

    const studentIds = [...targetStudentSet];
    if (studentIds.length === 0) return;

    const recipientSet = new Set<string>(studentIds);

    if (input.alsoNotifyParents !== false) {
      const { data: parentLinks } = await supabaseAdmin
        .from('parent_student_links')
        .select('parent_user_id')
        .in('student_user_id', studentIds)
        .eq('is_active', true);

      for (const link of parentLinks ?? []) {
        if (link.parent_user_id) {
          recipientSet.add(link.parent_user_id);
        }
      }
    }

    const now = new Date().toISOString();
    const rows = [...recipientSet].map((recipientUserId) => ({
      recipient_user_id: recipientUserId,
      type: input.type,
      title: input.title,
      body: input.body,
      payload: input.actionUrl ? { action_url: input.actionUrl } : {},
      status: 'unread',
      created_at: now,
    }));

    if (rows.length > 0) {
      await supabaseAdmin.from('notifications').insert(rows);
    }
  } catch (err) {
    console.warn('[notifyStudentsAndGuardians] non-blocking warning:', err);
  }
}
