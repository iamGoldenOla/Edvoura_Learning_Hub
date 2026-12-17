import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export type StudentDocumentRecord = {
  id: string;
  title: string;
  subject: string;
  htmlContent: string;
  plainText: string;
  updatedAt: string;
};

const DOC_EVENT_TYPE = 'student_doc_saved';

export async function GET() {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from('learning_activity_events')
    .select('id, payload, created_at')
    .eq('event_type', DOC_EVENT_TYPE)
    .eq('actor_user_id', viewer.currentUser.userId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error) {
    return NextResponse.json({ docs: [], error: error.message }, { status: 200 });
  }

  const docs: StudentDocumentRecord[] = (data ?? []).map((row) => {
    const p = (row.payload ?? {}) as Record<string, unknown>;
    return {
      id: row.id,
      title: String(p.title || 'Untitled Document'),
      subject: String(p.subject || 'General Studies'),
      htmlContent: String(p.htmlContent || '<p></p>'),
      plainText: String(p.plainText || ''),
      updatedAt: String(p.updatedAt || row.created_at),
    };
  });

  return NextResponse.json({ docs });
}

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    title?: string;
    subject?: string;
    htmlContent?: string;
    plainText?: string;
  };

  const title = (body.title || 'Untitled Document').trim().slice(0, 140);
  const subject = (body.subject || 'General Studies').trim().slice(0, 80);
  const htmlContent = (body.htmlContent || '<p></p>').slice(0, 60000);
  const plainText = (body.plainText || '').slice(0, 30000);
  const updatedAt = new Date().toISOString();

  const payload = {
    title,
    subject,
    htmlContent,
    plainText,
    updatedAt,
  };

  if (body.id && /^[0-9a-f-]{36}$/i.test(body.id)) {
    const { data: updated, error } = await supabaseAdmin
      .from('learning_activity_events')
      .update({ payload })
      .eq('id', body.id)
      .eq('actor_user_id', viewer.currentUser.userId)
      .eq('event_type', DOC_EVENT_TYPE)
      .select('id')
      .maybeSingle();

    if (!error && updated) {
      return NextResponse.json({
        doc: { id: updated.id, ...payload },
      });
    }
  }

  const { data: inserted, error } = await supabaseAdmin
    .from('learning_activity_events')
    .insert({
      event_type: DOC_EVENT_TYPE,
      actor_user_id: viewer.currentUser.userId,
      payload,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return NextResponse.json(
      { error: error?.message || 'Unable to save document' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    doc: { id: inserted.id, ...payload },
  });
}

export async function DELETE(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ error: 'Missing document id' }, { status: 400 });
  }

  await supabaseAdmin
    .from('learning_activity_events')
    .delete()
    .eq('id', id)
    .eq('actor_user_id', viewer.currentUser.userId)
    .eq('event_type', DOC_EVENT_TYPE);

  return NextResponse.json({ ok: true });
}
