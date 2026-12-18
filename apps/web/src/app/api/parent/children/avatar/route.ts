import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const viewer = await getAppViewer();
    if (!viewer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (viewer.currentUser.primaryRole !== 'parent') {
      return NextResponse.json({ error: 'Only parents can update linked child photos.' }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      studentUserId?: string;
      avatarPath?: string;
    } | null;

    const studentUserId = body?.studentUserId?.trim();
    const avatarPath = body?.avatarPath?.trim();
    if (!studentUserId || !avatarPath) {
      return NextResponse.json({ error: 'Missing studentUserId or avatarPath.' }, { status: 400 });
    }

    const isAllowedPath =
      avatarPath.startsWith('/images/avatars/') ||
      avatarPath.startsWith('child-avatars/') ||
      avatarPath.startsWith('https://');
    if (!isAllowedPath) {
      return NextResponse.json({ error: 'Invalid avatar path format.' }, { status: 400 });
    }

    const parentUserId = viewer.currentUser.userId;
    const { data: linkRow } = await supabaseAdmin
      .from('parent_student_links')
      .select('id')
      .eq('parent_user_id', parentUserId)
      .eq('student_user_id', studentUserId)
      .eq('is_active', true)
      .maybeSingle();

    if (!linkRow) {
      return NextResponse.json({ error: 'Child link not found for your account.' }, { status: 403 });
    }

    let resolvedUrl = avatarPath;
    if (!avatarPath.startsWith('/') && !avatarPath.startsWith('http')) {
      const { data: signed } = await supabaseAdmin.storage
        .from('avatars')
        .createSignedUrl(avatarPath, 60 * 60 * 24 * 7);
      const { data: pub } = supabaseAdmin.storage.from('avatars').getPublicUrl(avatarPath);
      resolvedUrl = signed?.signedUrl || pub?.publicUrl || avatarPath;
    }

    const now = new Date().toISOString();

    if (studentUserId !== parentUserId) {
      await supabaseAdmin
        .from('profiles')
        .update({ avatar_path: avatarPath, updated_at: now })
        .eq('id', studentUserId);

      await supabaseAdmin.auth.admin.updateUserById(studentUserId, {
        user_metadata: { avatar_path: avatarPath },
      }).catch(() => null);
    }

    await supabaseAdmin
      .from('student_profiles')
      .update({
        avatar_config: {
          shirtColor: '#F5C518',
          hairColor: '#1E293B',
          portraitSrc: resolvedUrl,
          isCustomPhoto: !avatarPath.startsWith('/images/avatars/'),
        },
        updated_at: now,
      })
      .eq('user_id', studentUserId);

    return NextResponse.json({ success: true, avatarUrl: resolvedUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update child photo.' },
      { status: 500 },
    );
  }
}
