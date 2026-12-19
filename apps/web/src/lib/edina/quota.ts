import { supabaseAdmin } from '@/utils/supabase/admin';

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_MINUTE = 20;
const MAX_DAILY_REQUESTS = 200;
const MAX_DAILY_TOKENS = 120_000;

const minuteBuckets = new Map<string, { count: number; resetAt: number }>();

export type QuotaCheckResult =
  | { allowed: true; remainingDailyRequests: number }
  | { allowed: false; retryAfterSeconds: number; reason: string };

export async function checkAndConsumeAiQuota(
  userId: string,
  estimatedTokens = 1200,
): Promise<QuotaCheckResult> {
  const now = Date.now();
  const bucket = minuteBuckets.get(userId);
  if (!bucket || now >= bucket.resetAt) {
    minuteBuckets.set(userId, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    if (bucket.count >= MAX_REQUESTS_PER_MINUTE) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        reason: 'Too many requests in one minute. Please pause briefly and try again.',
      };
    }
    bucket.count += 1;
  }

  const today = new Date().toISOString().slice(0, 10);
  try {
    const { data: row, error } = await supabaseAdmin
      .from('ai_usage_quotas')
      .select('request_count, tokens_used')
      .eq('user_id', userId)
      .eq('usage_date', today)
      .maybeSingle();

    if (!error) {
      const reqCount = Number(row?.request_count ?? 0);
      const tokCount = Number(row?.tokens_used ?? 0);
      if (reqCount >= MAX_DAILY_REQUESTS || tokCount >= MAX_DAILY_TOKENS) {
        return {
          allowed: false,
          retryAfterSeconds: 3600,
          reason: 'Daily AI tutor quota reached for today. You can still review saved lesson notes and flashcards.',
        };
      }

      await supabaseAdmin.from('ai_usage_quotas').upsert(
        {
          user_id: userId,
          usage_date: today,
          request_count: reqCount + 1,
          tokens_used: tokCount + estimatedTokens,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,usage_date' },
      );

      return {
        allowed: true,
        remainingDailyRequests: Math.max(0, MAX_DAILY_REQUESTS - (reqCount + 1)),
      };
    }
  } catch {
    // Table may not be migrated yet; in-memory rate limit still protects the route
  }

  return { allowed: true, remainingDailyRequests: MAX_DAILY_REQUESTS - 1 };
}
