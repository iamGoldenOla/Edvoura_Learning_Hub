'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { normalizeLoginEmailInput } from '@/lib/auth/childCredentials'

export type FormState = {
  error?: string;
  pendingVerification?: boolean;
  fullName?: string;
  email?: string;
  role?: string;
  uniqueCode?: string;
  redirectTo?: string;
} | null;

function formatLoginError(err: { message?: string | null } | null | undefined, fallback: string): string {
  const msg = (err?.message ?? '').trim();
  if (!msg || msg === '{}' || msg === '[object Object]') {
    return fallback;
  }
  return msg;
}

export async function login(prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const supabase = await createClient()

    const email = normalizeLoginEmailInput((formData.get('email') as string | null) ?? '')
    const password = formData.get('password') as string
    const uniqueCodeInput = ((formData.get('uniqueCode') as string | null) ?? '').trim().toUpperCase()
    const next = formData.get('next') as string | null

    if (!email || !password) {
      return { error: 'Email and password are required' }
    }

    if (!uniqueCodeInput) {
      return { error: 'Unique Security Pass Code is required to sign in. (e.g. EDV-JOHN-20260814-1234 or PAR-MARY-20260814-5678)' }
    }

    let { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return { error: formatLoginError(error, 'Authentication service is temporarily busy. Please try again.') }
    }

    // Mandatory Security Verification Gate
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('parent_unique_code')
        .eq('id', user.id)
        .maybeSingle();

      const metadataCode = ((user.user_metadata?.unique_code as string | undefined) || '').trim().toUpperCase();
      const dbCode = ((profileRow?.parent_unique_code as string | undefined) || '').trim().toUpperCase();
      const assignedCode = metadataCode || dbCode;

      const userRoleMeta = String(user.user_metadata?.role || 'student').toLowerCase();
      const legacyPrefix =
        userRoleMeta === 'admin'
          ? 'ADM'
          : userRoleMeta === 'parent'
            ? 'PAR'
            : userRoleMeta === 'tutor'
              ? 'TUT'
              : 'EDV';
      const cleanId = user.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      const legacyCardCode = `${legacyPrefix}-${cleanId.slice(0, 4) || '8492'}-${cleanId.slice(4, 8) || '3104'}`;

      if (!assignedCode) {
        // First time login for legacy account without pass code: bind entered code as permanent pass code
        await supabase.auth.updateUser({
          data: { ...user.user_metadata, unique_code: uniqueCodeInput },
        });
        await supabase.from('profiles').update({ parent_unique_code: uniqueCodeInput }).eq('id', user.id);
      } else if (
        assignedCode !== uniqueCodeInput &&
        dbCode !== uniqueCodeInput &&
        legacyCardCode !== uniqueCodeInput
      ) {
        await supabase.auth.signOut();
        return {
          error:
            'Invalid Unique Security Pass Code. Please enter the Security Pass Code from your signup confirmation or Parent Portal card.',
        };
      } else if (assignedCode && dbCode !== assignedCode) {
        await supabase.from('profiles').update({ parent_unique_code: assignedCode }).eq('id', user.id);
      }

      const { data: userRolesRows } = await supabase
        .from('user_roles')
        .select('role, revoked_at')
        .eq('user_id', user.id);

      if (
        userRolesRows &&
        userRolesRows.length > 0 &&
        userRolesRows.every((r) => Boolean(r.revoked_at))
      ) {
        await supabase.auth.signOut();
        return { error: 'Your account access has been removed. Please contact Edvoura Support.' };
      }
    }

    revalidatePath('/', 'layout')

    if (next && next.startsWith('/')) {
      redirect(next)
    }

    redirect('/dash')
  } catch (err: any) {
    if (err instanceof Error && err.message === 'NEXT_REDIRECT') {
      throw err;
    }
    console.error('Login action error:', err)
    return {
      error: formatLoginError(err, 'Authentication service is currently unavailable.'),
    }
  }
}
