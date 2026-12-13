import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const planId = typeof body?.planId === 'string' ? body.planId.trim() : '';
    if (!planId) {
      return NextResponse.json({ error: 'planId is required' }, { status: 400 });
    }

    const paystackSecret = process.env.PAYSTACK_LIVE_SECRET_KEY_EDVOURA || process.env.PAYSTACK_SECRET_KEY || '';
    if (!paystackSecret) {
      return NextResponse.json({ error: 'Paystack checkout is not configured on this server' }, { status: 503 });
    }

    // 1. Fetch Plan details from DB
    const { data: plan, error: planError } = await supabase
      .schema('billing')
      .from('plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError || !plan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    }

    // 2. Initialize Paystack Transaction
    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: plan.amount_minor,
        plan: plan.paystack_plan_code,
        callback_url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://www.edvouralearninghub.com'}/dash/parent/billing/success`,
        metadata: {
          userId: user.id,
          planId: plan.id,
        },
      }),
    });

    const paystackData = await paystackRes.json();

    if (!paystackData?.status || !paystackData?.data?.authorization_url) {
      throw new Error(paystackData?.message || 'Unable to initialize Paystack checkout');
    }

    return NextResponse.json({ authorization_url: paystackData.data.authorization_url });
  } catch (error) {
    console.error('Checkout Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Checkout failed' },
      { status: 500 },
    );
  }
}
