'use server'

import crypto from 'crypto'
import { redirect } from 'next/navigation'
import { createClient as createAdminSupabaseClient } from '@supabase/supabase-js'

import { createClient } from '@/utils/supabase/server'

export type FormState = { error: string } | null

function verifySuperAdminBootstrapToken(submittedToken: string): boolean {
  const configuredToken = (
    process.env.SUPER_ADMIN_BOOTSTRAP_TOKEN ||
    process.env.ADMIN_BOOTSTRAP_TOKEN ||
    ''
  ).trim()
  const candidate = submittedToken.trim()
  if (!configuredToken || !candidate) return false
  const a = Buffer.from(configuredToken, 'utf8')
  const b = Buffer.from(candidate, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function getAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!serviceKey || !url) return null
  return createAdminSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function superAdminSignIn(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient()

  const email = (formData.get('email') as string | null ?? '').trim().toLowerCase()
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    return { error: error.message }
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null)
    const isSuperAdmin = (roles ?? []).some((r) => r.role === 'super_admin')
    if (!isSuperAdmin) {
      await supabase.auth.signOut()
      return { error: 'Forbidden: verified super_admin role required.' }
    }
  }

  redirect('/me')
}

export async function superAdminSignUp(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient()

  const bootstrapToken = ((formData.get('bootstrapToken') as string | null) ?? '').trim()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  let authorizedBySession = false
  if (!authError && user) {
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null)
    authorizedBySession = (roles ?? []).some((r) => r.role === 'super_admin')
  }

  const authorizedByToken = verifySuperAdminBootstrapToken(bootstrapToken)
  if (!authorizedBySession && !authorizedByToken) {
    return {
      error: 'Super admin registration is locked. An existing verified super_admin session or valid bootstrap token is required.',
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
    return { error: 'Super admin provisioning requires server configuration.' }
  }

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role: 'super_admin',
    },
  })

  if (createError || !created?.user) {
    return { error: createError?.message || 'Failed to create super admin user' }
  }

  await adminClient.from('user_roles').upsert({ user_id: created.user.id, role: 'super_admin' })
  await adminClient.from('admin_profiles').upsert({
    user_id: created.user.id,
    full_name: fullName,
    access_level: 'super_admin',
  })

  redirect('/me')
}
