import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

const CURRENCY_BY_REGION: Record<string, string> = {
  NG: 'NGN',
  UK: 'GBP',
  GB: 'GBP',
  EU: 'EUR',
  US: 'USD',
  GLOBAL: 'USD',
};

/**
 * Standardized on Paystack per ADR-009 (no unauthenticated mock external gateway URLs).
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const rawRegion = String(body?.curriculum_region ?? 'NG').trim().toUpperCase();
    const planId = typeof body?.planId === 'string' && body.planId.trim() ? body.planId.trim() : null;
    const currency = CURRENCY_BY_REGION[rawRegion] ?? CURRENCY_BY_REGION.GLOBAL;

    return NextResponse.json({
      success: true,
      region: rawRegion,
      gateway: 'Paystack',
      currency,
      merchantRole: 'Edvoura Unified Paystack Checkout (ADR-009)',
      billingUrl: '/dash/parent/billing',
      checkoutEndpoint: '/api/billing/checkout',
      planId,
      notes: 'Paystack handles Nigerian and international cards seamlessly via /api/billing/checkout.',
    });
  } catch (err) {
    console.error('[PAYMENT ROUTER API ERROR]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    );
  }
}
