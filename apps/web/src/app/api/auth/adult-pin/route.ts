import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { createClient } from '@/utils/supabase/server';
import { assignLearnerToPod } from '@/lib/pods/autoAssign';

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function normalizePhoneE164(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return null;

  let candidate = cleaned;
  // Local 11-digit Nigerian format e.g. 08031234567 -> +2348031234567
  if (/^0\d{10}$/.test(candidate)) {
    candidate = `+234${candidate.slice(1)}`;
  } else if (/^234\d{10}$/.test(candidate)) {
    candidate = `+${candidate}`;
  } else if (/^\d{10,15}$/.test(candidate)) {
    candidate = `+${candidate}`;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(candidate)) {
    return null;
  }
  return candidate;
}

function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPin(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function deriveInternalEmail(phoneE164: string): string {
  const digest = crypto.createHash('sha256').update(phoneE164).digest('hex').slice(0, 12);
  return `lit-${digest}@adult.edvoura.internal`;
}

function deriveInternalPassword(phoneE164: string, secret: string): string {
  const mac = crypto
    .createHmac('sha256', secret)
    .update(`edvoura-adult-pin:${phoneE164}`)
    .digest('base64url');
  return `${mac}!Edv9`;
}

function buildLiteracyCode(fullName: string): string {
  const cleanName = fullName.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase().padEnd(4, 'X');
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomInt(1000, 9999);
  return `LIT-${cleanName}-${datePart}-${rand}`;
}

export async function POST(request: NextRequest) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey === 'dummy_key_for_build') {
    return NextResponse.json(
      { error: 'Adult Literacy PIN service is not configured on this server.' },
      { status: 503 }
    );
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json(
      { error: 'Authentication endpoint configuration is incomplete.' },
      { status: 503 }
    );
  }

  let body: { action?: string; fullName?: string; phone?: string; pin?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request format.' }, { status: 400 });
  }

  const action = body.action === 'register' ? 'register' : body.action === 'login' ? 'login' : null;
  if (!action) {
    return NextResponse.json({ error: 'Unsupported PIN action.' }, { status: 400 });
  }

  const phoneE164 = normalizePhoneE164(String(body.phone ?? ''));
  if (!phoneE164) {
    return NextResponse.json(
      { error: 'Please enter a valid phone number (e.g. 0803 123 4567 or +2348031234567).' },
      { status: 400 }
    );
  }

  const pin = String(body.pin ?? '').trim();
  if (!/^\d{4}$/.test(pin)) {
    return NextResponse.json(
      { error: 'Your PIN must be exactly 4 numbers (for example, 2580).' },
      { status: 400 }
    );
  }

  const internalEmail = deriveInternalEmail(phoneE164);
  const internalPassword = deriveInternalPassword(phoneE164, serviceKey);

  if (action === 'register') {
    const fullName = String(body.fullName ?? '').trim();
    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your name so your voice tutor knows how to greet you.' },
        { status: 400 }
      );
    }

    const { data: existingCred } = await supabaseAdmin
      .from('adult_literacy_credentials')
      .select('user_id')
      .eq('phone_e164', phoneE164)
      .maybeSingle();

    if (existingCred) {
      return NextResponse.json(
        { error: 'This phone number already has a 4-digit PIN. Please tap Sign In instead.' },
        { status: 409 }
      );
    }

    const uniqueCode = buildLiteracyCode(fullName);

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: internalEmail,
      password: internalPassword,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: 'student',
        grade: 'G1',
        learner_track: 'adult_literacy',
        audio_guidance_enabled: true,
        preferred_pin_login: true,
        phone_number: phoneE164,
        unique_code: uniqueCode,
        is_verified: true,
        registration_completed: true,
      },
    });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message || 'Could not create your Adult Literacy account right now.' },
        { status: 400 }
      );
    }

    const userId = created.user.id;

    try {
      await supabaseAdmin.from('profiles').upsert(
        {
          id: userId,
          email: internalEmail,
          full_name: fullName,
          phone_number: phoneE164,
        },
        { onConflict: 'id' }
      );

      await supabaseAdmin.from('user_roles').upsert(
        { user_id: userId, role: 'student' },
        { onConflict: 'user_id,role' }
      );

      const [{ data: gradeRow }, { data: bandRow }] = await Promise.all([
        supabaseAdmin
          .from('grade_levels')
          .select('id')
          .order('sort_order', { ascending: true })
          .limit(1)
          .maybeSingle(),
        supabaseAdmin
          .from('learner_bands')
          .select('id')
          .limit(1)
          .maybeSingle(),
      ]);

      await supabaseAdmin.from('student_profiles').upsert(
        {
          user_id: userId,
          grade_level_id: gradeRow?.id ?? null,
          learner_band_id: bandRow?.id ?? null,
          learner_track: 'adult_literacy',
          audio_guidance_enabled: true,
          preferred_pin_login: true,
          skill_points: 50,
          daily_streak: 1,
          last_active_on: new Date().toISOString().slice(0, 10),
        },
        { onConflict: 'user_id' }
      );

      const { error: credInsertError } = await supabaseAdmin
        .from('adult_literacy_credentials')
        .insert({
          user_id: userId,
          phone_e164: phoneE164,
          pin_hash: hashPin(pin),
          failed_attempts: 0,
          locked_until: null,
        });

      if (credInsertError) {
        await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {});
        return NextResponse.json(
          { error: 'Unable to save PIN credentials. Please try again.' },
          { status: 500 }
        );
      }

      await assignLearnerToPod({
        userId,
        fullName,
        trackType: 'adult_literacy',
        gradeLevelId: gradeRow?.id ?? null,
      });
    } catch (setupError) {
      console.error('[Adult PIN] Provisioning error:', setupError);
    }

    const supabase = await createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: internalEmail,
      password: internalPassword,
    });

    if (signInError) {
      return NextResponse.json(
        { error: 'Account created! Please sign in with your phone and 4-digit PIN.' },
        { status: 200 }
      );
    }

    return NextResponse.json({
      ok: true,
      redirectTo: '/dash/student/literacy',
      uniqueCode,
      phoneE164,
    });
  }

  // action === 'login'
  const { data: cred } = await supabaseAdmin
    .from('adult_literacy_credentials')
    .select('user_id, phone_e164, pin_hash, failed_attempts, locked_until')
    .eq('phone_e164', phoneE164)
    .maybeSingle();

  if (!cred) {
    return NextResponse.json(
      { error: 'Phone number or 4-digit PIN is incorrect.' },
      { status: 401 }
    );
  }

  if (cred.locked_until && new Date(cred.locked_until).getTime() > Date.now()) {
    const minsLeft = Math.max(1, Math.ceil((new Date(cred.locked_until).getTime() - Date.now()) / 60000));
    return NextResponse.json(
      {
        error: `Too many wrong PIN tries. Please wait ${minsLeft} minute${minsLeft === 1 ? '' : 's'} and try again.`,
      },
      { status: 429 }
    );
  }

  const validPin = verifyPin(pin, cred.pin_hash);
  if (!validPin) {
    const nextAttempts = (cred.failed_attempts ?? 0) + 1;
    const lockedUntil = nextAttempts >= MAX_PIN_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null;

    await supabaseAdmin
      .from('adult_literacy_credentials')
      .update({
        failed_attempts: nextAttempts,
        locked_until: lockedUntil,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', cred.user_id);

    const remaining = Math.max(0, MAX_PIN_ATTEMPTS - nextAttempts);
    return NextResponse.json(
      {
        error:
          remaining > 0
            ? `Incorrect 4-digit PIN. ${remaining} attempt${remaining === 1 ? '' : 's'} left before a 15-minute pause.`
            : 'Too many wrong PIN tries. Locked for 15 minutes for your safety.',
      },
      { status: remaining > 0 ? 401 : 429 }
    );
  }

  await supabaseAdmin
    .from('adult_literacy_credentials')
    .update({
      failed_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', cred.user_id);

  // Guarantee Auth user password matches derived HMAC secret before cookie session sign-in
  await supabaseAdmin.auth.admin
    .updateUserById(cred.user_id, { password: internalPassword })
    .catch(() => {});

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: internalEmail,
    password: internalPassword,
  });

  if (signInError) {
    return NextResponse.json(
      { error: signInError.message || 'Unable to sign in right now. Please try again.' },
      { status: 401 }
    );
  }

  return NextResponse.json({
    ok: true,
    redirectTo: '/dash/student/literacy',
  });
}
