'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Target } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

interface TopicMasteryItem {
  id: string;
  subject: string;
  topic: string;
  correct_count: number;
  attempt_count: number;
  mastery_score: number;
}

interface LinkedWard {
  id: string;
  fullName: string;
}

export default function ParentAnalyticsDashboardPage() {
  const supabase = useMemo(() => createClient(), []);
  const [wards, setWards] = useState<LinkedWard[]>([]);
  const [childId, setChildId] = useState<string>('');
  const [topics, setTopics] = useState<TopicMasteryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadLinkedWards = async () => {
      setLoading(true);
      try {
        const { data: userRes } = await supabase.auth.getUser();
        const uid = userRes?.user?.id;
        if (!uid) {
          if (active) setLoading(false);
          return;
        }
        const { data: links } = await supabase
          .from('parent_student_links')
          .select('student_user_id')
          .eq('parent_user_id', uid)
          .eq('is_active', true);

        const childIds = (links ?? []).map((l) => l.student_user_id).filter(Boolean);
        if (childIds.length === 0) {
          if (active) {
            setWards([]);
            setChildId('');
            setLoading(false);
          }
          return;
        }

        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', childIds);

        const mapped: LinkedWard[] = (profiles ?? []).map((p) => ({
          id: p.id,
          fullName: p.full_name || 'Learner',
        }));

        if (active) {
          setWards(mapped);
          setChildId((prev) => prev || mapped[0]?.id || '');
          if (!mapped[0]?.id) setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    };
    void loadLinkedWards();
    return () => {
      active = false;
    };
  }, [supabase]);

  useEffect(() => {
    if (!childId) return;
    let active = true;
    const fetchChildAnalytics = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/student/topic-mastery/list?studentId=${encodeURIComponent(childId)}`);
        const data = await res.json();
        if (active && data.topics) {
          setTopics(data.topics);
        }
      } catch (e) {
        console.error('Failed to load parent child analytics:', e);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchChildAnalytics();
    return () => {
      active = false;
    };
  }, [childId]);

  const activeWard = wards.find((w) => w.id === childId);

  return (
    <div className="w-full max-w-[1000px] mx-auto p-4 sm:p-6 space-y-6">
      <div className="rounded-[24px] border-[4px] border-dark bg-white p-6 shadow-[8px_8px_0px_#060E1C] space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow border-[2px] border-dark rounded-lg text-[10px] font-black uppercase text-dark shadow-[2px_2px_0px_#060E1C]">
          ❤️ Guardian Performance Portal
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-dark tracking-tight">
              Child Progress &amp; Mastery Overview
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-dark/70">
              {activeWard
                ? `Scoped performance analytics for ${activeWard.fullName}.`
                : 'Link a child profile to monitor their topic mastery here.'}
            </p>
          </div>
          {wards.length > 1 && (
            <select
              value={childId}
              onChange={(e) => setChildId(e.target.value)}
              className="rounded-xl border-[2px] border-dark bg-white px-3 py-2 text-xs font-black text-dark"
            >
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.fullName}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="rounded-2xl border-[3px] border-dark bg-white p-6 shadow-[5px_5px_0px_#060E1C] space-y-4">
        <h2 className="text-lg font-black text-dark flex items-center gap-2">
          <Target className="h-5 w-5 text-dark" />
          <span>Topic Mastery Breakdown</span>
        </h2>

        {loading ? (
          <div className="py-6 text-center text-xs font-black text-dark/60">Loading progress...</div>
        ) : wards.length === 0 ? (
          <div className="p-4 text-center text-xs font-bold text-dark/60">
            No child accounts linked yet. Add your child from My Children to see mastery insights.
          </div>
        ) : topics.length > 0 ? (
          <div className="space-y-3">
            {topics.map((t) => (
              <div
                key={t.id || t.topic}
                className="p-3.5 rounded-xl border-[2px] border-dark bg-slate-50 flex items-center justify-between"
              >
                <div>
                  <span className="px-2 py-0.5 rounded-md border border-dark bg-yellow text-[10px] font-black uppercase text-dark">
                    {t.subject}
                  </span>
                  <h3 className="text-sm font-black text-dark mt-1">{t.topic}</h3>
                </div>

                <div className="text-right">
                  <span className="text-sm font-black text-dark">{t.mastery_score.toFixed(0)}% Score</span>
                  <p className="text-[10px] font-bold text-dark/60">
                    {t.correct_count} / {t.attempt_count} correct
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 text-center text-xs font-bold text-dark/60">
            No quiz drill records recorded for {activeWard?.fullName ?? 'your child'} yet.
          </div>
        )}
      </div>
    </div>
  );
}
