import { supabaseAdmin } from '@/utils/supabase/admin';
import type { AppViewer } from '@/lib/app-context';
import type { AgeBand, LearningSpace } from '@/lib/edina/prompts/config';
import { isEdinaFeatureEnabled } from '@/lib/edina/featureFlags';
import { evaluateSpaceSeparation, type SpaceSeparationCheck } from '@/lib/edina/safetyRules';

export type { SpaceSeparationCheck };

export type ResolvedLearnerSpace = {
  space: LearningSpace;
  ageBand: AgeBand;
  isMinor: boolean;
  gradeLevelCode: string;
  gradeLevelName: string;
  learnerTrack: string;
  requiresParentalConsent: boolean;
  hasParentalConsent: boolean;
  countryCode: string;
};

function computeAgeFromDob(dob: string | null | undefined): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - parsed.getUTCFullYear();
  const m = now.getUTCMonth() - parsed.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < parsed.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

function deriveGradeNumber(gradeLevelCode: string): number {
  const m = gradeLevelCode.match(/(\d{1,2})/);
  return m ? Math.max(1, Math.min(12, Number.parseInt(m[1], 10))) : 5;
}

export async function resolveAuthoritativeLearnerSpace(
  viewer: AppViewer,
): Promise<ResolvedLearnerSpace> {
  const userId = viewer.currentUser.userId;
  const fallbackGradeCode = viewer.currentUser.learnerProfile?.gradeLevelCode || 'grade_5';
  const fallbackGradeName = viewer.currentUser.learnerProfile?.gradeLevelName || 'Grade 5';

  let dob = viewer.currentUser.profile.dateOfBirth ?? null;
  let countryCode = 'NG';
  let learnerTrack = 'k12_ward';
  let hasParentalConsent = false;

  try {
    const [{ data: profileRow }, { data: studentRow }, { data: consentRow }] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select('date_of_birth, preferred_locale')
        .eq('id', userId)
        .maybeSingle(),
      supabaseAdmin
        .from('student_profiles')
        .select('learner_track')
        .eq('user_id', userId)
        .maybeSingle(),
      supabaseAdmin
        .from('consent_records')
        .select('id, region_at_consent')
        .eq('student_id', userId)
        .limit(1)
        .maybeSingle(),
    ]);

    if (profileRow?.date_of_birth) dob = profileRow.date_of_birth;
    if (studentRow?.learner_track) learnerTrack = studentRow.learner_track;
    if (consentRow?.id) {
      hasParentalConsent = true;
      if (consentRow.region_at_consent) countryCode = consentRow.region_at_consent;
    }
  } catch {
    // Graceful fallback when optional tables/columns aren't migrated yet
  }

  const age = computeAgeFromDob(dob);
  const gradeNum = deriveGradeNumber(fallbackGradeCode);
  const isAdultTrack =
    learnerTrack === 'adult_literacy' || learnerTrack === 'adult_continuing';

  let ageBand: AgeBand;
  if (age !== null) {
    ageBand = age < 13 ? 'minor_under_13' : age < 18 ? 'minor_13_17' : 'adult_18_plus';
  } else if (isAdultTrack) {
    ageBand = 'adult_18_plus';
  } else if (gradeNum <= 6) {
    ageBand = 'minor_under_13';
  } else {
    ageBand = 'minor_13_17';
  }

  const isMinor = ageBand !== 'adult_18_plus';

  let space: LearningSpace;
  if (!isMinor && isAdultTrack) {
    space = 'adult_education';
  } else if (learnerTrack === 'exam_pod') {
    space = 'exam_prep';
  } else if (!isMinor && viewer.currentUser.primaryRole === 'student') {
    space = 'adult_education';
  } else if (gradeNum <= 3) {
    space = 'explorer';
  } else if (gradeNum <= 6) {
    space = 'builder';
  } else {
    space = 'achiever';
  }

  return {
    space,
    ageBand,
    isMinor,
    gradeLevelCode: fallbackGradeCode,
    gradeLevelName: fallbackGradeName,
    learnerTrack,
    requiresParentalConsent: ageBand === 'minor_under_13',
    hasParentalConsent,
    countryCode,
  };
}

export function checkSpaceSeparation(params: {
  resolved: ResolvedLearnerSpace;
  requestedSpace?: string | null;
  role: string;
}): SpaceSeparationCheck {
  return evaluateSpaceSeparation({
    resolvedSpace: params.resolved.space,
    ageBand: params.resolved.ageBand,
    isMinor: params.resolved.isMinor,
    requestedSpace: params.requestedSpace,
    role: params.role,
    strictEnabled: isEdinaFeatureEnabled('STRICT_AGE_SPACE_SEPARATION'),
  });
}
