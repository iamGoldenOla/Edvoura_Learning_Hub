import type { SupabaseClient } from '@supabase/supabase-js';

function sanitizeEmailToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Generate a clean, human-friendly ward login email (e.g. `victoria@edvoura.internal`,
 * falling back to `victoria.adewale@edvoura.internal` if `victoria` is taken),
 * replacing random timestamp/hex emails.
 */
export async function generateFriendlyWardEmail(
  adminClient: SupabaseClient,
  childFullName: string,
  parentFullName?: string | null,
): Promise<string> {
  const parts = childFullName
    .trim()
    .split(/\s+/)
    .map(sanitizeEmailToken)
    .filter(Boolean);

  const first = parts[0] || 'scholar';
  const surname =
    parts.length > 1
      ? parts[parts.length - 1]
      : (parentFullName ?? '')
          .trim()
          .split(/\s+/)
          .map(sanitizeEmailToken)
          .filter(Boolean)
          .pop() || '';

  const candidates: string[] = [`${first}@edvoura.internal`];
  if (surname && surname !== first) {
    candidates.push(`${first}.${surname}@edvoura.internal`);
  }
  for (let i = 2; i <= 30; i += 1) {
    if (surname && surname !== first) {
      candidates.push(`${first}.${surname}${i}@edvoura.internal`);
    } else {
      candidates.push(`${first}${i}@edvoura.internal`);
    }
  }

  const { data: existingRows } = await adminClient
    .from('profiles')
    .select('email')
    .in('email', candidates);

  const taken = new Set(
    (existingRows ?? [])
      .map((row) => (typeof row.email === 'string' ? row.email.trim().toLowerCase() : ''))
      .filter(Boolean),
  );

  for (const candidate of candidates) {
    if (!taken.has(candidate)) {
      return candidate;
    }
  }

  return `${first}.${Math.floor(100 + Math.random() * 900)}@edvoura.internal`;
}

/**
 * Generate a clean unique security pass code.
 * Grades 1–6 wards receive a short kid-friendly code (`EDV-VICTORIA-4821`).
 */
export function generateCleanUniqueCode(
  fullName: string,
  role = 'student',
  gradeNumber?: number | null,
): string {
  const prefix = role === 'admin' ? 'ADM' : role === 'parent' ? 'PAR' : role === 'tutor' ? 'TUT' : 'EDV';
  const firstToken = (fullName || 'USER').trim().split(/\s+/)[0] || 'USER';
  const cleanName = firstToken.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'SCHOLAR';
  const randEntropy = Math.floor(1000 + Math.random() * 9000);

  if (role === 'student' && gradeNumber && gradeNumber >= 1 && gradeNumber <= 6) {
    return `${prefix}-${cleanName}-${randEntropy}`;
  }

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefix}-${cleanName.slice(0, 5)}-${datePart}-${randEntropy}`;
}

/**
 * Allow Grade 1–6 pupils and parents typing `victoria.edvoura.internal` (dot form)
 * to sign in smoothly by normalizing to `victoria@edvoura.internal`.
 */
export function normalizeLoginEmailInput(rawEmail: string): string {
  const clean = rawEmail.trim().toLowerCase();
  if (!clean) return '';
  if (!clean.includes('@') && clean.endsWith('.edvoura.internal')) {
    const localPart = clean.slice(0, -'.edvoura.internal'.length).replace(/\.+$/, '');
    if (localPart) {
      return `${localPart}@edvoura.internal`;
    }
  }
  return clean;
}
