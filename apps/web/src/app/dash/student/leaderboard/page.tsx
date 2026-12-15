import Link from 'next/link';
import { Trophy, Star, Sparkles, User, Medal } from 'lucide-react';
import { getStudentDashboardData, requireAppViewer } from '@/lib/app-context';
import { supabaseAdmin } from '@/utils/supabase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function LeaderboardPage() {
  const viewer = await requireAppViewer();
  let dashboard;

  try {
    dashboard = await getStudentDashboardData(viewer.accessToken);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load leaderboard.';
    return (
      <div className="max-w-5xl mx-auto bg-white border-[4px] border-dark rounded-[28px] p-10 shadow-[10px_10px_0px_#060E1C]">
        <h1 className="text-3xl font-heading font-black text-dark mb-4">Leaderboard unavailable</h1>
        <p className="text-sm text-dark/70 font-semibold normal-case mb-6">{message}</p>
        <Link
          href="/dash/student"
          className="inline-flex items-center justify-center px-6 py-3 border-[3px] border-dark bg-yellow text-dark font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_#060E1C]"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // 1. Current user's real stats & XP
  const currentUserCompleted = dashboard.stats.completedAssignments;
  const currentUserProgress = dashboard.progress.length;
  const currentUserXp = dashboard.skillPoints || currentUserCompleted * 20 + currentUserProgress * 10;
  const currentUserName = dashboard.profile.fullName ?? 'You';

  // 2. Fetch real classmates in the same grade from Supabase with real skill points
  const [{ data: gradeLevelRow }, { data: allGradeLevels }] = await Promise.all([
    supabaseAdmin
      .from('grade_levels')
      .select('id')
      .eq('code', dashboard.profile.gradeLevelCode)
      .maybeSingle(),
    supabaseAdmin
      .from('grade_levels')
      .select('id, display_name, sort_order')
      .order('sort_order', { ascending: true }),
  ]);

  const { data: peerStudentsData } = gradeLevelRow?.id
    ? await supabaseAdmin
        .from('student_profiles')
        .select('user_id, skill_points, profiles:user_id (id, full_name)')
        .eq('grade_level_id', gradeLevelRow.id)
        .limit(20)
    : { data: [] as any[] };

  const classmates = (peerStudentsData ?? [])
    .filter((s: any) => s.user_id !== viewer.currentUser.userId)
    .map((s: any) => ({
      name: s.profiles?.full_name || 'Classmate',
      xp: Number(s.skill_points ?? 0),
    }));

  // 3. Build ranking list strictly from real students (no mock peers)
  const rankingList = [
    { name: currentUserName, xp: currentUserXp, isCurrentUser: true },
    ...classmates.map((c: { name: string; xp: number }) => ({
      name: c.name,
      xp: c.xp,
      isCurrentUser: false,
    })),
  ];

  rankingList.sort((a, b) => b.xp - a.xp);

  const rankedUsers = rankingList.map((user, index) => ({
    ...user,
    rank: index + 1,
  }));

  // Real grade-level cohort standings aggregated from student_profiles
  const { data: allStudentPoints } = await supabaseAdmin
    .from('student_profiles')
    .select('grade_level_id, skill_points');

  const cohortStatsMap = new Map<string, { xp: number; activeStudents: number }>();
  for (const row of allStudentPoints ?? []) {
    if (!row.grade_level_id) continue;
    const prev = cohortStatsMap.get(row.grade_level_id) ?? { xp: 0, activeStudents: 0 };
    cohortStatsMap.set(row.grade_level_id, {
      xp: prev.xp + Number(row.skill_points ?? 0),
      activeStudents: prev.activeStudents + 1,
    });
  }

  const gradeLeagueRows = (allGradeLevels ?? [])
    .map((gl: { id: string; display_name: string }) => {
      const stats = cohortStatsMap.get(gl.id) ?? { xp: 0, activeStudents: 0 };
      return {
        name: gl.display_name,
        xp: stats.xp,
        activeStudents: stats.activeStudents,
      };
    })
    .filter((g: { activeStudents: number }) => g.activeStudents > 0)
    .sort((a: { xp: number }, b: { xp: number }) => b.xp - a.xp)
    .map((g, idx) => ({ ...g, rank: idx + 1 }));

  // Find current user's rank
  const userRankObj = rankedUsers.find(r => r.isCurrentUser);
  const userRank = userRankObj ? userRankObj.rank : rankedUsers.length;

  return (
    <div className="space-y-8 max-w-[1320px] mx-auto pb-20">
      <section className="border-[4px] border-dark bg-white rounded-[28px] shadow-[8px_8px_0px_#060E1C] p-8">
        <h1 className="text-4xl font-heading tracking-tight text-dark flex items-center gap-3">
          <Trophy className="h-9 w-9 text-yellow" /> Leaderboard
        </h1>
        <p className="mt-3 text-sm normal-case text-dark/70 font-semibold">
          Class ranking snapshot and XP progress in a safe, supportive format.
        </p>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        {/* Leaderboard Table */}
        <section className="border-[4px] border-dark bg-white rounded-[28px] shadow-[8px_8px_0px_#060E1C] p-6 xl:col-span-2 overflow-hidden">
          <h2 className="text-2xl font-black text-dark mb-6 flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-indigo-600" /> Top Scholars
          </h2>
          
          <div className="border-[3px] border-dark rounded-2xl overflow-hidden bg-off-white">
            <div className="grid grid-cols-12 border-b-[3px] border-dark bg-slate-900 text-white p-4 font-black uppercase text-xs tracking-wider">
              <div className="col-span-2 text-center">Rank</div>
              <div className="col-span-7">Student</div>
              <div className="col-span-3 text-right">XP Points</div>
            </div>

            <div className="divide-y-[2px] divide-dark">
              {rankedUsers.map((user) => (
                <div 
                  key={user.name} 
                  className={`grid grid-cols-12 p-4 items-center font-bold text-sm transition-colors ${
                    user.isCurrentUser 
                      ? 'bg-yellow text-dark border-y-[2px] border-dark' 
                      : 'bg-white text-dark hover:bg-slate-50'
                  }`}
                >
                  <div className="col-span-2 text-center flex items-center justify-center">
                    {user.rank === 1 ? (
                      <span className="text-2xl animate-bounce">🥇</span>
                    ) : user.rank === 2 ? (
                      <span className="text-2xl">🥈</span>
                    ) : user.rank === 3 ? (
                      <span className="text-2xl">🥉</span>
                    ) : (
                      <span className="text-sm font-black text-dark/50">#{user.rank}</span>
                    )}
                  </div>
                  <div className="col-span-7 flex items-center gap-3">
                    <div className={`h-8 w-8 rounded-full border-[2px] border-dark flex items-center justify-center shrink-0 ${
                      user.isCurrentUser ? 'bg-white' : 'bg-slate-100'
                    }`}>
                      <User className="h-4 w-4 text-dark/60" />
                    </div>
                    <span className="truncate">{user.name}</span>
                    {user.isCurrentUser && (
                      <span className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded border border-dark uppercase font-black tracking-widest shrink-0">
                        You
                      </span>
                    )}
                  </div>
                  <div className="col-span-3 text-right font-black tracking-tight text-base">
                    {user.xp.toLocaleString()} XP
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grade League Championship standings */}
          <div className="mt-8 border-[4px] border-dark bg-white rounded-[28px] shadow-[8px_8px_0px_#060E1C] p-6 overflow-hidden">
            <h2 className="text-2xl font-black text-dark mb-2 flex items-center gap-2">
              🏆 Grade League Championship
            </h2>
            <p className="text-xs normal-case text-dark/70 font-semibold mb-6">
              Cooperative standings computed across all active student cohorts.
            </p>
            
            <div className="border-[3px] border-dark rounded-2xl overflow-hidden bg-off-white">
              <div className="grid grid-cols-12 border-b-[3px] border-dark bg-slate-900 text-white p-4 font-black uppercase text-xs tracking-wider">
                <div className="col-span-2 text-center">Rank</div>
                <div className="col-span-7">Grade level</div>
                <div className="col-span-3 text-right">Total XP</div>
              </div>

              <div className="divide-y-[2px] divide-dark">
                {gradeLeagueRows.length > 0 ? (
                  gradeLeagueRows.map((g) => (
                    <div key={g.name} className="grid grid-cols-12 p-4 items-center font-bold text-sm bg-white hover:bg-slate-50 text-dark">
                      <div className="col-span-2 text-center flex items-center justify-center">
                        {g.rank === 1 ? '🥇' : g.rank === 2 ? '🥈' : g.rank === 3 ? '🥉' : `#${g.rank}`}
                      </div>
                      <div className="col-span-7 flex items-center gap-3">
                        <span>{g.name}</span>
                        <span className="text-[9px] bg-slate-100 text-dark/70 px-2 py-0.5 rounded border border-dark/20 uppercase font-black tracking-widest shrink-0">
                          {g.activeStudents} active
                        </span>
                      </div>
                      <div className="col-span-3 text-right font-black tracking-tight text-base">
                        {g.xp.toLocaleString()} XP
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-sm font-bold text-dark/50 bg-white">
                    No cohort XP recorded yet. Complete assignments or quizzes to start scoring.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* User Card & Dynamic Guidance */}
        <div className="space-y-6">
          <section className="border-[4px] border-dark bg-white rounded-[28px] shadow-[8px_8px_0px_#060E1C] p-6 text-center">
            <Medal className="h-14 w-14 text-yellow mx-auto mb-4 animate-pulse" />
            <h2 className="text-2xl font-black text-dark">Your Standing</h2>
            <p className="text-dark/60 font-bold mt-1">You are currently ranked</p>
            <p className="text-5xl font-black text-indigo-600 mt-2">#{userRank}</p>
            <div className="mt-4 border-[2px] border-dark rounded-xl bg-off-white px-4 py-3 flex justify-between items-center text-xs font-black uppercase text-dark">
              <span>Total XP</span>
              <span className="text-sm font-black text-indigo-600">{currentUserXp} XP</span>
            </div>
          </section>

          <section className="border-[4px] border-dark bg-off-white rounded-[28px] shadow-[8px_8px_0px_#060E1C] p-6">
            <h2 className="text-xl font-black text-dark mb-4">How to Earn XP</h2>
            <div className="space-y-3">
              <div className="border-[2px] border-dark rounded-xl bg-white p-3 text-xs font-semibold text-dark/80 flex items-start gap-3">
                <span className="text-lg">📝</span>
                <div>
                  <p className="font-black text-dark">Submit Homework</p>
                  <p className="text-[10px] text-dark/60 mt-0.5">+20 XP per completed assignment</p>
                </div>
              </div>
              <div className="border-[2px] border-dark rounded-xl bg-white p-3 text-xs font-semibold text-dark/80 flex items-start gap-3">
                <span className="text-lg">🎯</span>
                <div>
                  <p className="font-black text-dark">Review Performance</p>
                  <p className="text-[10px] text-dark/60 mt-0.5">+10 XP per mastery snapshot</p>
                </div>
              </div>
              <div className="border-[2px] border-dark rounded-xl bg-white p-3 text-xs font-semibold text-dark/80 flex items-start gap-3">
                <span className="text-lg">⚡</span>
                <div>
                  <p className="font-black text-dark">Protect Streaks</p>
                  <p className="text-[10px] text-dark/60 mt-0.5">Keep learning daily to gain multipliers</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
