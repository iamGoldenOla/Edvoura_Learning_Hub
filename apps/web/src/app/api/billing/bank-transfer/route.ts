import { NextResponse } from 'next/server';
import { requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(request: Request) {
  try {
    const viewer = await requireAppViewer();
    const body = await request.json().catch(() => ({}));
    const amount = Number(body.amount ?? 0);
    const senderName = String(body.senderName ?? '').trim() || viewer.currentUser.profile.fullName || 'Parent';
    const plan = String(body.plan ?? '').trim() || 'Monthly Lesson Plan';
    const reference = String(body.reference ?? '').trim();
    const invoiceId = String(body.invoiceId ?? '').trim();

    if (!Number.isFinite(amount) || amount <= 0 || !invoiceId) {
      return NextResponse.json({ error: 'Valid amount and invoice reference are required.' }, { status: 400 });
    }

    const { data: adminUsers } = await supabaseAdmin
      .from('user_roles')
      .select('user_id')
      .in('role', ['admin', 'super_admin']);

    const recipientIds = Array.from(new Set((adminUsers ?? []).map((r: any) => r.user_id).filter(Boolean)));
    const formattedAmount = amount.toLocaleString('en-NG', { style: 'currency', currency: 'NGN' });

    const notificationsToInsert = [
      {
        recipient_user_id: viewer.currentUser.userId,
        channel: 'billing',
        title: `Transfer proof logged (${invoiceId})`,
        body: `Your transfer report for ${formattedAmount} (${plan}) is pending admin verification.`,
        action_url: '/dash/parent/billing',
        metadata: { invoiceId, reference, amount, plan, status: 'pending_verification' },
      },
      ...recipientIds.map((adminId) => ({
        recipient_user_id: adminId,
        channel: 'billing',
        title: `Bank transfer submitted by ${senderName}`,
        body: `${senderName} (${viewer.currentUser.email}) logged ${formattedAmount} for ${plan}. Ref: ${reference || invoiceId}.`,
        action_url: '/dash/admin/finance',
        metadata: { invoiceId, reference, amount, plan, parentUserId: viewer.currentUser.userId, status: 'pending_verification' },
      })),
    ];

    await supabaseAdmin.from('notifications').insert(notificationsToInsert);

    return NextResponse.json({ success: true, status: 'pending_verification' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to record transfer proof.' },
      { status: 500 },
    );
  }
}
