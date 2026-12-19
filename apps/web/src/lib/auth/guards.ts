import { NextResponse } from 'next/server';
import type { AppRole } from '@edvoura/contracts';
import { getAppViewer, type AppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export type GuardResult =
  | { ok: true; viewer: AppViewer }
  | { ok: false; response: NextResponse };

export async function requireApiViewer(): Promise<GuardResult> {
  const viewer = await getAppViewer();
  if (!viewer) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  return { ok: true, viewer };
}

export function viewerHasAnyRole(viewer: AppViewer, allowed: AppRole[]): boolean {
  const roles = viewer.currentUser.roles ?? [viewer.currentUser.primaryRole];
  return roles.some((r) => allowed.includes(r)) || allowed.includes(viewer.currentUser.primaryRole);
}

export async function requireApiRole(allowed: AppRole[]): Promise<GuardResult> {
  const base = await requireApiViewer();
  if (!base.ok) return base;
  if (!viewerHasAnyRole(base.viewer, allowed)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }
  return base;
}

export async function isApprovedTutorOrAdmin(viewer: AppViewer): Promise<boolean> {
  if (viewerHasAnyRole(viewer, ['admin', 'super_admin'])) {
    return true;
  }
  if (!viewerHasAnyRole(viewer, ['tutor'])) {
    return false;
  }
  const { data } = await supabaseAdmin
    .from('tutor_profiles')
    .select('approval_status')
    .eq('user_id', viewer.currentUser.userId)
    .maybeSingle();

  return data?.approval_status === 'approved';
}

export async function requireApiApprovedTutorOrAdmin(): Promise<GuardResult> {
  const base = await requireApiViewer();
  if (!base.ok) return base;
  const approved = await isApprovedTutorOrAdmin(base.viewer);
  if (!approved) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Approved tutor or administrator access required.' },
        { status: 403 },
      ),
    };
  }
  return base;
}

export async function requireServerActionApprovedTutorOrAdmin(): Promise<AppViewer> {
  const viewer = await getAppViewer();
  if (!viewer) {
    throw new Error('Authentication required.');
  }
  const approved = await isApprovedTutorOrAdmin(viewer);
  if (!approved) {
    throw new Error('Your tutor account is pending approval. Publishing and scheduling actions require approval.');
  }
  return viewer;
}

export async function canViewerAccessStudent(
  viewer: AppViewer,
  targetStudentId: string,
): Promise<boolean> {
  if (!targetStudentId) return false;
  if (viewer.currentUser.userId === targetStudentId) return true;
  if (viewerHasAnyRole(viewer, ['admin', 'super_admin'])) return true;

  if (viewerHasAnyRole(viewer, ['parent'])) {
    const { data: link } = await supabaseAdmin
      .from('parent_student_links')
      .select('id')
      .eq('parent_user_id', viewer.currentUser.userId)
      .eq('student_user_id', targetStudentId)
      .eq('is_active', true)
      .maybeSingle();
    if (link) return true;
  }

  if (viewerHasAnyRole(viewer, ['tutor']) && (await isApprovedTutorOrAdmin(viewer))) {
    const { data: tutorClasses } = await supabaseAdmin
      .from('classes')
      .select('id')
      .eq('primary_tutor_user_id', viewer.currentUser.userId);
    const classIds = (tutorClasses ?? []).map((c) => c.id);
    if (classIds.length > 0) {
      const { data: enrollment } = await supabaseAdmin
        .from('class_enrollments')
        .select('id')
        .in('class_id', classIds)
        .eq('student_user_id', targetStudentId)
        .eq('status', 'active')
        .maybeSingle();
      if (enrollment) return true;
    }
  }

  return false;
}
