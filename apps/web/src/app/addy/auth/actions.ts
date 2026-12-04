'use server'

import crypto from 'crypto'
import { redirect } from 'next/navigation'
import { createClient as createAdminSupabaseClient } from '@supabase/supabase-js'

import { createClient } from '@/utils/supabase/server'

function verifyBootstrapToken(submittedToken: string): boolean {
  const configuredToken = (process.env.ADMIN_BOOTSTRAP_TOKEN || process.env.ADMIN_INVITE_TOKEN || '').trim()
  const candidate = submittedToken.trim()
  if (!configuredToken || !candidate) return false
  const a = Buffer.from(configuredToken, 'utf8')
  const b = Buffer.from(candidate, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

async function isVerifiedExistingAdmin(supabase: Awaited<ReturnType<typeof createClient>>): Promise<boolean> {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return false
  const { data: roles } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
  return (roles ?? []).some((r) => r.role === 'admin' || r.role === 'super_admin')
}

export type FormState = {
  error?: string
  pendingVerification?: boolean
  fullName?: string
  email?: string
  role?: string
  uniqueCode?: string
} | null

function getAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!serviceKey || !url) return null
  return createAdminSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function generateGuaranteedUniqueCode(fullName: string, role = 'student'): string {
  const prefix = role === 'admin' ? 'ADM' : role === 'parent' ? 'PAR' : role === 'tutor' ? 'TUT' : 'EDV';
  const namePart = (fullName || 'USER')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 5) || 'EXPLORER';
  
  const dateObj = new Date();
  const datePart = dateObj.toISOString().slice(0, 10).replace(/-/g, '');
  const randEntropy = Math.floor(1000 + Math.random() * 9000);

  return `${prefix}-${namePart}-${datePart}-${randEntropy}`;
}

export async function adminSignIn(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient()

  const email = ((formData.get('email') as string | null) ?? '').trim().toLowerCase()
  const password = formData.get('password') as string
  const uniqueCodeInput = ((formData.get('uniqueCode') as string | null) ?? '').trim().toUpperCase()

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  if (!uniqueCodeInput) {
    return { error: 'Admin Unique Access Pass Code is required to sign in. (e.g. ADM-ADMIN-20260814-1234)' }
  }

  let { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error && error.message.toLowerCase().includes('email not confirmed')) {
    const adminClient = getAdminClient()
    if (adminClient) {
      const { data: usersData } = await adminClient.auth.admin.listUsers()
      const targetUser = usersData?.users?.find((u) => u.email?.toLowerCase() === email)
      if (targetUser) {
        await adminClient.auth.admin.updateUserById(targetUser.id, { email_confirm: true })
        const retry = await supabase.auth.signInWithPassword({ email, password })
        error = retry.error
      }
    }
  }

  if (error) {
    return { error: error.message }
  }

  // Security Gate Verification
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null)
    const isAdmin = (roles ?? []).some((r) => r.role === 'admin' || r.role === 'super_admin')
    if (!isAdmin) {
      await supabase.auth.signOut()
      return { error: 'Forbidden: verified administrator role required.' }
    }

    const assignedCode = (user.user_metadata?.unique_code as string | undefined || '').trim().toUpperCase();
    if (!assignedCode || assignedCode !== uniqueCodeInput) {
      await supabase.auth.signOut()
      return { error: 'Invalid Admin Unique Access Pass Code. Authentication rejected.' }
    }
  }

  redirect('/addy')
}

export async function adminSignUp(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient()

  const bootstrapToken = ((formData.get('bootstrapToken') as string | null) ?? '').trim()
  const authorizedBySession = await isVerifiedExistingAdmin(supabase)
  const authorizedByToken = verifyBootstrapToken(bootstrapToken)

  if (!authorizedBySession && !authorizedByToken) {
    return {
      error: 'Admin registration is locked. Sign in as an existing verified admin or provide a valid bootstrap token.',
    }
  }

  const fullName = ((formData.get('fullName') as string | null) ?? '').trim()
  const email = ((formData.get('email') as string | null) ?? '').trim().toLowerCase()
  const password = formData.get('password') as string

  if (!fullName || !email || !password) {
    return { error: 'Full name, email and password are required' }
  }

  const adminClient = getAdminClient()
  if (!adminClient) {
    return { error: 'Admin provisioning requires server configuration.' }
  }

  const uniqueCode = generateGuaranteedUniqueCode(fullName, 'admin')
  const { data: adminUserData, error: adminCreateErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role: 'admin',
      unique_code: uniqueCode,
    },
  })

  if (adminCreateErr || !adminUserData?.user) {
    return { error: adminCreateErr?.message || 'Failed to create admin account.' }
  }

  const userId = adminUserData.user.id
  await adminClient.from('user_roles').upsert({ user_id: userId, role: 'admin' })
  await adminClient.from('admin_profiles').upsert({ user_id: userId, full_name: fullName, access_level: 'admin' })

  return {
    pendingVerification: true,
    fullName,
    email,
    role: 'admin',
    uniqueCode,
  }
}

