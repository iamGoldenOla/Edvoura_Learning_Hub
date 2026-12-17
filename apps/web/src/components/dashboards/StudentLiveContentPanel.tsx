'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/utils/supabase/client';

type LiveContent = {
  headline: string;
  agenda: string;
  explanation: string;
  classTask: string;
  homework: string;
  resourceUrl: string;
  updatedAt: string;
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function StudentLiveContentPanel({
  studentUserId,
  gradeLevelCode,
}: {
  studentUserId?: string;
  gradeLevelCode?: string;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [content, setContent] = useState<LiveContent | null>(null);

  useEffect(() => {
    const readContent = async () => {
      try {
        const { data: rows } = await supabase
          .from('tutor_live_content_posts')
          .select('headline, agenda, explanation, class_task, homework, resource_url, updated_at, target_student_id, grade_level_code')
          .eq('is_active', true)
          .order('updated_at', { ascending: false })
          .limit(12);

        // Strictly scope to this student or their enrolled grade; ignore legacy unscoped global seed rows
        const matched = (rows ?? []).find((row) => {
          if (studentUserId && row.target_student_id === studentUserId) return true;
          if (!row.target_student_id && gradeLevelCode && row.grade_level_code === gradeLevelCode) return true;
          return false;
        });

        if (matched) {
          setContent({
            headline: matched.headline,
            agenda: matched.agenda,
            explanation: matched.explanation ?? '',
            classTask: matched.class_task,
            homework: matched.homework ?? '',
            resourceUrl: matched.resource_url ?? '',
            updatedAt: matched.updated_at,
          });
        } else {
          setContent(null);
        }
      } catch {
        setContent(null);
      }
    };

    void readContent();
    const timer = setInterval(() => {
      void readContent();
    }, 10000);

    return () => {
      clearInterval(timer);
    };
  }, [supabase, studentUserId, gradeLevelCode]);

  if (!content) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
        No live tutor content published yet for this session.
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">From Your Tutor Now</p>
      <h3 className="text-sm font-semibold text-slate-900">{content.headline}</h3>
      <p className="text-xs text-slate-700"><strong>Agenda:</strong> {content.agenda}</p>
      <p className="text-xs text-slate-700"><strong>Key Point:</strong> {content.explanation}</p>
      <p className="text-xs text-slate-700"><strong>Class Task:</strong> {content.classTask}</p>
      <p className="text-xs text-slate-700"><strong>Homework:</strong> {content.homework}</p>
      {content.resourceUrl ? (
        <a
          href={content.resourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex text-xs font-semibold text-blue-700 hover:underline"
        >
          Open Tutor Resource
        </a>
      ) : null}
      <p className="text-[11px] text-slate-500">Updated: {formatTime(content.updatedAt)}</p>
    </div>
  );
}
