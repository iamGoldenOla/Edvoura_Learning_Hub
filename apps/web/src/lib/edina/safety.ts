import { supabaseAdmin } from '@/utils/supabase/admin';
import type { AgeBand, LearningSpace } from '@/lib/edina/prompts/config';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import type { SafeguardingCategory } from '@/lib/edina/safetyRules';

export {
  HELPLINES_BY_COUNTRY,
  checkSafeguarding,
  detectPromptInjection,
  detectUnsafePersonalData,
  enforceOwnershipRouting,
  sanitizeEdinaOutput,
  type SafeguardingCategory,
  type SafeguardingCheckResult,
} from '@/lib/edina/safetyRules';

export async function recordAndEscalateSafeguarding(params: {
  studentUserId: string;
  sessionId?: string | null;
  space: LearningSpace;
  ageBand: AgeBand;
  category: SafeguardingCategory;
  severity: 'high' | 'critical';
  triggerExcerpt: string;
  countryCode?: string;
}): Promise<void> {
  if (!isEdinaFeatureEnabled('SAFEGUARDING_ESCALATION')) return;

  const isMinor = params.ageBand !== 'adult_18_plus';
  let escalatedToParent = false;

  try {
    const parentIds: string[] = [];
    if (isMinor) {
      const { data: links } = await supabaseAdmin
        .from('parent_student_links')
        .select('parent_user_id')
        .eq('student_user_id', params.studentUserId)
        .eq('is_active', true);

      for (const l of links ?? []) {
        if (l.parent_user_id) parentIds.push(l.parent_user_id);
      }
      escalatedToParent = parentIds.length > 0;
    }

    await supabaseAdmin.from('safeguarding_flags').insert({
      student_user_id: params.studentUserId,
      session_id: params.sessionId ?? null,
      space: params.space,
      age_band: params.ageBand,
      severity: params.severity,
      category: params.category,
      trigger_excerpt: params.triggerExcerpt.slice(0, 320),
      country_code: (params.countryCode || 'NG').toUpperCase(),
      escalated_to_parent: escalatedToParent,
      escalated_to_contact: true,
      status: 'open',
    });

    const { data: admins } = await supabaseAdmin
      .from('user_roles')
      .select('user_id')
      .in('role', ['super_admin', 'admin'])
      .is('revoked_at', null)
      .limit(10);

    const recipients = new Set<string>([
      ...parentIds,
      ...(admins ?? []).map((a) => a.user_id).filter(Boolean),
    ]);

    if (recipients.size > 0) {
      const rows = Array.from(recipients).map((recipientId) => ({
        recipient_user_id: recipientId,
        kind: 'safeguarding_alert',
        title: isMinor
          ? 'Urgent Learner Safeguarding Check-In Needed'
          : 'Safeguarding Support Alert',
        body: isMinor
          ? 'Tutor Edina detected a safety concern during a learning session and provided local helpline info. Please check in promptly.'
          : 'A learner session triggered a safeguarding support escalation.',
        status: 'unread',
        data: {
          category: params.category,
          severity: params.severity,
          space: params.space,
          studentUserId: params.studentUserId,
          surfaceTargets: ['notifications'],
          feedKeys: ['child_progress_alerts', 'platform_announcements'],
        },
      }));
      await supabaseAdmin.from('notifications').insert(rows);
    }
  } catch (err) {
    console.error('[SAFEGUARDING ESCALATION ERROR]', err);
  }
}
