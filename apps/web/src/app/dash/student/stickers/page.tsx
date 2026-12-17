'use client';

import { useEffect, useState } from 'react';
import { Trophy, Star, Sparkles, Heart, Zap } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

export default function PrizeBoxPage() {
  const [counts, setCounts] = useState({ submissions: 0, quizzes: 0, streak: 0 });

  useEffect(() => {
    let active = true;
    const loadProgress = async () => {
      try {
        const supabase = createClient();
        const { data: userRes } = await supabase.auth.getUser();
        const uid = userRes?.user?.id;
        if (!uid) return;

        const [{ count: subCount }, { count: quizCount }, { data: profileRow }] = await Promise.all([
          supabase
            .from('assignment_submissions')
            .select('*', { count: 'exact', head: true })
            .eq('student_user_id', uid)
            .in('status', ['submitted', 'graded', 'returned']),
          supabase
            .from('student_ai_practice_scores')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', uid),
          supabase
            .from('student_profiles')
            .select('daily_streak')
            .eq('user_id', uid)
            .maybeSingle(),
        ]);
        if (active) {
          setCounts({
            submissions: subCount ?? 0,
            quizzes: quizCount ?? 0,
            streak: Number(profileRow?.daily_streak ?? 0),
          });
        }
      } catch {}
    };
    void loadProgress();
    return () => {
      active = false;
    };
  }, []);

  const prizes = [
    { name: 'Speed Racer', icon: <Zap />, color: 'bg-yellow', unlocked: counts.quizzes >= 1, goal: 'Complete 1 practice quiz' },
    { name: 'Kind Heart', icon: <Heart />, color: 'bg-red-400', unlocked: counts.streak >= 3, goal: 'Reach a 3-day streak' },
    { name: 'Star Pupil', icon: <Star />, color: 'bg-indigo-400', unlocked: counts.submissions >= 1, goal: 'Submit 1 assignment' },
    { name: 'Mission Master', icon: <Trophy />, color: 'bg-orange-400', unlocked: counts.submissions >= 5, goal: 'Submit 5 assignments' },
  ];

  const unlockedCount = prizes.filter((p) => p.unlocked).length;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16 animate-in fade-in duration-700">
      <header className="text-center bg-white border-[3px] sm:border-[4px] border-dark rounded-[28px] p-6 sm:p-8 shadow-[8px_8px_0px_#060E1C]">
        <h1 className="text-3xl sm:text-5xl font-heading font-black text-dark tracking-tight">My Prize Box</h1>
        <p className="mt-3 text-base sm:text-lg text-dark/65 font-semibold italic">
          {unlockedCount} of {prizes.length} stickers unlocked — collect stickers for every mission you finish!
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
         {prizes.map((prize) => (
           prize.unlocked ? (
             <div key={prize.name} className="bg-white border-[4px] border-dark rounded-[40px] p-8 sm:p-10 shadow-[8px_8px_0px_#060E1C] flex flex-col items-center gap-5 group hover:translate-y-[-6px] transition-all">
                <div className={`h-24 w-24 rounded-3xl ${prize.color} border-[4px] border-dark flex items-center justify-center text-5xl text-white group-hover:rotate-12 transition-transform`}>
                   {prize.icon}
                </div>
                <p className="text-xl font-black text-dark uppercase tracking-tight text-center">{prize.name}</p>
                <div className="flex gap-1">
                   {[1,2,3].map(s => <Star key={s} className="h-4 w-4 text-yellow fill-current" />)}
                </div>
             </div>
           ) : (
             <div key={prize.name} className="bg-slate-50 border-[4px] border-dark border-dashed rounded-[40px] p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-3">
                <div className="h-20 w-20 rounded-3xl bg-slate-200 flex items-center justify-center text-4xl">🔒</div>
                <p className="text-sm font-black text-dark/60 uppercase">{prize.name}</p>
                <p className="text-xs font-bold text-dark/45">{prize.goal}</p>
             </div>
           )
         ))}
      </div>

      <div className="bg-indigo-600 border-[4px] border-dark rounded-[40px] p-12 shadow-[12px_12px_0px_#000] text-center text-white">
         <Sparkles className="h-12 w-12 mx-auto mb-6" />
         <h2 className="text-3xl font-black uppercase tracking-tight">Earn more prizes!</h2>
         <p className="text-lg font-bold opacity-80 mt-2">Check your Homework missions to unlock stickers cleanly as you progress!</p>
      </div>
    </div>
  );
}
