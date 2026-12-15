import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/utils/supabase/admin';

type ChatChannelDescriptor = {
  id: string;
  label: string;
  description: string;
  recipientIds: string[];
  actionUrl: string;
};

function makeDmChannelId(uidA: string, uidB: string): string {
  return uidA < uidB ? `dm:${uidA}:${uidB}` : `dm:${uidB}:${uidA}`;
}

async function resolveCallerRole(userId: string, preferredRole?: string | null): Promise<'admin' | 'tutor' | 'parent' | 'student'> {
  const { data: roleRows } = await supabaseAdmin
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .is('revoked_at', null);

  const roles = new Set((roleRows ?? []).map((r) => String(r.role).toLowerCase()));
  if (roles.has('super_admin') || roles.has('admin')) {
    if (preferredRole === 'tutor' && roles.has('tutor')) return 'tutor';
    if (preferredRole === 'parent' && roles.has('parent')) return 'parent';
    if (preferredRole === 'student' && roles.has('student')) return 'student';
    return 'admin';
  }
  if (preferredRole && roles.has(preferredRole)) {
    return preferredRole as 'tutor' | 'parent' | 'student';
  }
  if (roles.has('tutor')) return 'tutor';
  if (roles.has('parent')) return 'parent';
  return 'student';
}

async function resolveAuthorizedChannels(
  userId: string,
  role: 'admin' | 'tutor' | 'parent' | 'student',
): Promise<ChatChannelDescriptor[]> {
  const channels: ChatChannelDescriptor[] = [];
  const seen = new Set<string>();
  const addChannel = (c: ChatChannelDescriptor) => {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      channels.push(c);
    }
  };

  if (role === 'tutor') {
    const { data: classes } = await supabaseAdmin
      .from('classes')
      .select('id, title')
      .eq('primary_tutor_user_id', userId);
    const classIds = (classes ?? []).map((c) => c.id);

    const { data: enrollments } = classIds.length
      ? await supabaseAdmin
          .from('class_enrollments')
          .select('student_user_id, class_id')
          .in('class_id', classIds)
          .eq('status', 'active')
      : { data: [] as Array<{ student_user_id: string; class_id: string }> };

    const studentIds = [...new Set((enrollments ?? []).map((e) => e.student_user_id).filter(Boolean))];
    const { data: parentLinks } = studentIds.length
      ? await supabaseAdmin
          .from('parent_student_links')
          .select('parent_user_id, student_user_id')
          .in('student_user_id', studentIds)
          .eq('is_active', true)
      : { data: [] as Array<{ parent_user_id: string; student_user_id: string }> };

    const parentIds = [...new Set((parentLinks ?? []).map((l) => l.parent_user_id).filter(Boolean))];
    const allContactIds = [...new Set([...studentIds, ...parentIds])];

    const { data: profiles } = allContactIds.length
      ? await supabaseAdmin.from('profiles').select('id, full_name').in('id', allContactIds)
      : { data: [] as Array<{ id: string; full_name: string | null }> };
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name || 'Member']));

    for (const stId of studentIds) {
      addChannel({
        id: makeDmChannelId(userId, stId),
        label: `Student: ${nameMap.get(stId) ?? 'Scholar'}`,
        description: 'Direct tutor-to-student academic messages',
        recipientIds: [stId],
        actionUrl: '/dash/student/tutor-chat',
      });
    }

    for (const pId of parentIds) {
      const wardNames = (parentLinks ?? [])
        .filter((l) => l.parent_user_id === pId)
        .map((l) => nameMap.get(l.student_user_id) ?? 'Child')
        .join(', ');
      addChannel({
        id: makeDmChannelId(userId, pId),
        label: `Parent: ${nameMap.get(pId) ?? 'Guardian'}`,
        description: `Guardian of ${wardNames}`,
        recipientIds: [pId],
        actionUrl: '/dash/parent/messages',
      });
    }

    addChannel({
      id: `support:${userId}`,
      label: 'Edvoura Admin Support',
      description: 'Direct support & schedule help from Edvoura Administration',
      recipientIds: [],
      actionUrl: '/dash/admin/support',
    });
  } else if (role === 'parent') {
    const { data: links } = await supabaseAdmin
      .from('parent_student_links')
      .select('student_user_id')
      .eq('parent_user_id', userId)
      .eq('is_active', true);
    const childIds = [...new Set((links ?? []).map((l) => l.student_user_id).filter(Boolean))];

    const { data: enrollments } = childIds.length
      ? await supabaseAdmin
          .from('class_enrollments')
          .select('class_id, student_user_id')
          .in('student_user_id', childIds)
          .eq('status', 'active')
      : { data: [] as Array<{ class_id: string; student_user_id: string }> };
    const classIds = [...new Set((enrollments ?? []).map((e) => e.class_id).filter(Boolean))];

    const { data: classes } = classIds.length
      ? await supabaseAdmin
          .from('classes')
          .select('id, primary_tutor_user_id, title')
          .in('id', classIds)
      : { data: [] as Array<{ id: string; primary_tutor_user_id: string | null; title: string | null }> };

    const tutorIds = [...new Set((classes ?? []).map((c) => c.primary_tutor_user_id).filter(Boolean) as string[])];
    const allContactIds = [...new Set([...childIds, ...tutorIds])];

    const { data: profiles } = allContactIds.length
      ? await supabaseAdmin.from('profiles').select('id, full_name').in('id', allContactIds)
      : { data: [] as Array<{ id: string; full_name: string | null }> };
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name || 'Member']));

    for (const tId of tutorIds) {
      addChannel({
        id: makeDmChannelId(userId, tId),
        label: `Tutor: ${nameMap.get(tId) ?? 'Class Tutor'}`,
        description: 'Direct guardian-to-tutor progress & class conversation',
        recipientIds: [tId],
        actionUrl: '/dash/tutor/messages',
      });
    }

    for (const stId of childIds) {
      addChannel({
        id: makeDmChannelId(userId, stId),
        label: `Child: ${nameMap.get(stId) ?? 'Ward'}`,
        description: 'Direct encouragement & check-in message with your child',
        recipientIds: [stId],
        actionUrl: '/dash/student/tutor-chat',
      });
    }

    addChannel({
      id: `support:${userId}`,
      label: 'Edvoura Admin Support',
      description: 'Billing, onboarding & guardian support desk',
      recipientIds: [],
      actionUrl: '/dash/admin/support',
    });
  } else if (role === 'student') {
    const [{ data: enrollments }, { data: links }] = await Promise.all([
      supabaseAdmin
        .from('class_enrollments')
        .select('class_id')
        .eq('student_user_id', userId)
        .eq('status', 'active'),
      supabaseAdmin
        .from('parent_student_links')
        .select('parent_user_id')
        .eq('student_user_id', userId)
        .eq('is_active', true),
    ]);

    const classIds = [...new Set((enrollments ?? []).map((e) => e.class_id).filter(Boolean))];
    const { data: classes } = classIds.length
      ? await supabaseAdmin.from('classes').select('id, primary_tutor_user_id, title').in('id', classIds)
      : { data: [] as Array<{ id: string; primary_tutor_user_id: string | null; title: string | null }> };

    const tutorIds = [...new Set((classes ?? []).map((c) => c.primary_tutor_user_id).filter(Boolean) as string[])];
    const parentIds = [...new Set((links ?? []).map((l) => l.parent_user_id).filter(Boolean))];
    const allContactIds = [...new Set([...tutorIds, ...parentIds])];

    const { data: profiles } = allContactIds.length
      ? await supabaseAdmin.from('profiles').select('id, full_name').in('id', allContactIds)
      : { data: [] as Array<{ id: string; full_name: string | null }> };
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name || 'Member']));

    for (const tId of tutorIds) {
      addChannel({
        id: makeDmChannelId(userId, tId),
        label: `Tutor: ${nameMap.get(tId) ?? 'Assigned Tutor'}`,
        description: 'Ask your tutor about lessons, homework, and quizzes',
        recipientIds: [tId],
        actionUrl: '/dash/tutor/messages',
      });
    }

    for (const pId of parentIds) {
      addChannel({
        id: makeDmChannelId(userId, pId),
        label: `Parent: ${nameMap.get(pId) ?? 'Parent/Guardian'}`,
        description: 'Direct messages with your parent or guardian',
        recipientIds: [pId],
        actionUrl: '/dash/parent/messages',
      });
    }

    addChannel({
      id: `support:${userId}`,
      label: 'Edvoura Support',
      description: 'Help from Edvoura Administration',
      recipientIds: [],
      actionUrl: '/dash/admin/support',
    });
  } else {
    // Admin: list active support threads plus recent parents & tutors
    const [{ data: supportMsgs }, { data: roleRows }] = await Promise.all([
      supabaseAdmin
        .from('dashboard_chat_messages')
        .select('channel_id')
        .ilike('channel_id', 'support:%')
        .order('created_at', { ascending: false })
        .limit(60),
      supabaseAdmin
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['tutor', 'parent', 'student'])
        .is('revoked_at', null)
        .limit(40),
    ]);

    const supportUserIds = [
      ...new Set(
        (supportMsgs ?? [])
          .map((m) => String(m.channel_id).replace(/^support:/, ''))
          .filter(Boolean),
      ),
    ];
    const memberIds = [...new Set([...supportUserIds, ...(roleRows ?? []).map((r) => r.user_id)])];
    const { data: profiles } = memberIds.length
      ? await supabaseAdmin.from('profiles').select('id, full_name').in('id', memberIds)
      : { data: [] as Array<{ id: string; full_name: string | null }> };
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name || 'User']));
    const roleMap = new Map((roleRows ?? []).map((r) => [r.user_id, String(r.role)]));

    for (const uid of memberIds) {
      if (uid === userId) continue;
      const memberRole = roleMap.get(uid) ?? 'user';
      const targetRoute =
        memberRole === 'tutor'
          ? '/dash/tutor/messages'
          : memberRole === 'parent'
            ? '/dash/parent/messages'
            : '/dash/student/tutor-chat';
      addChannel({
        id: `support:${uid}`,
        label: `${memberRole.toUpperCase()}: ${nameMap.get(uid) ?? 'Member'}`,
        description: `Direct support thread with ${nameMap.get(uid) ?? 'user'}`,
        recipientIds: [uid],
        actionUrl: targetRoute,
      });
    }
  }

  return channels;
}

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
    const requestedRole = searchParams.get('role');
    const channelId = searchParams.get('channelId');

    const role = await resolveCallerRole(user.id, requestedRole);
    const channels = await resolveAuthorizedChannels(user.id, role);

    const activeChannelId =
      channelId && (channels.some((c) => c.id === channelId) || role === 'admin')
        ? channelId
        : channels[0]?.id ?? null;

    if (!activeChannelId) {
      return NextResponse.json({ channels: [], messages: [] });
    }

    const { data: messages, error } = await supabaseAdmin
      .from('dashboard_chat_messages')
      .select('id, channel_id, sender_user_id, sender_role, sender_name, text, created_at')
      .eq('channel_id', activeChannelId)
      .order('created_at', { ascending: true })
      .limit(120);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      channels,
      activeChannelId,
      messages: (messages ?? []).map((m) => ({
        id: m.id,
        channelId: m.channel_id,
        senderRole: m.sender_role,
        senderName: m.sender_name,
        text: m.text,
        createdAt: m.created_at,
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to load messages.' },
      { status: 500 },
    );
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

    const body = await req.json().catch(() => null);
    const channelId = typeof body?.channelId === 'string' ? body.channelId.trim() : '';
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const requestedRole = typeof body?.senderRole === 'string' ? body.senderRole : null;

    if (!channelId || !text) {
      return NextResponse.json({ error: 'channelId and text are required.' }, { status: 400 });
    }

    const role = await resolveCallerRole(user.id, requestedRole);
    const channels = await resolveAuthorizedChannels(user.id, role);
    const targetChannel = channels.find((c) => c.id === channelId);

    if (!targetChannel && role !== 'admin') {
      return NextResponse.json({ error: 'You are not authorized to post in this conversation.' }, { status: 403 });
    }

    const { data: senderProfile } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle();

    const senderName =
      (typeof body?.senderName === 'string' && body.senderName.trim()) ||
      senderProfile?.full_name ||
      role.toUpperCase();

    const { data: created, error } = await supabaseAdmin
      .from('dashboard_chat_messages')
      .insert({
        channel_id: channelId,
        sender_user_id: user.id,
        sender_role: role,
        sender_name: senderName,
        text,
      })
      .select('id, channel_id, sender_role, sender_name, text, created_at')
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message || 'Unable to send message.' }, { status: 500 });
    }

    // Dispatch live in-app notifications to the exact recipient(s)
    try {
      let recipientIds = targetChannel?.recipientIds ?? [];
      if (channelId.startsWith('support:') && role !== 'admin') {
        const { data: admins } = await supabaseAdmin
          .from('user_roles')
          .select('user_id')
          .in('role', ['admin', 'super_admin'])
          .is('revoked_at', null);
        recipientIds = (admins ?? []).map((a) => a.user_id).filter(Boolean);
      } else if (channelId.startsWith('support:') && role === 'admin') {
        const uid = channelId.replace(/^support:/, '');
        if (uid) recipientIds = [uid];
      }

      if (recipientIds.length > 0) {
        const actionUrl = targetChannel?.actionUrl || '/dash';
        await supabaseAdmin.from('notifications').insert(
          recipientIds.map((rid) => ({
            recipient_user_id: rid,
            type: 'direct_message',
            title: `New message from ${senderName}`,
            body: text.slice(0, 140),
            payload: { action_url: actionUrl, channel_id: channelId },
            status: 'unread',
          })),
        );
      }
    } catch (notifyErr) {
      console.warn('[POST /api/messages] notification warning:', notifyErr);
    }

    return NextResponse.json({
      message: {
        id: created.id,
        channelId: created.channel_id,
        senderRole: created.sender_role,
        senderName: created.sender_name,
        text: created.text,
        createdAt: created.created_at,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to send message.' },
      { status: 500 },
    );
  }
}
