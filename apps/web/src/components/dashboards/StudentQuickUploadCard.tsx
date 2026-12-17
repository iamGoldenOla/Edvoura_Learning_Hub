'use client';

import { useState } from 'react';
import { Upload, Sparkles, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

interface AutoGradeFeedback {
  score: number;
  band: string;
  feedback: string;
  strengths: string[];
  nextSteps: string[];
  awardedSp: number;
  tutorReviewStatus: string;
}

export default function StudentQuickUploadCard({ childFriendly = false }: { childFriendly?: boolean }) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [answerText, setAnswerText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AutoGradeFeedback | null>(null);

  const handleUploadAndGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !answerText.trim()) {
      setError('Please choose a file (PDF, photo, or document) or write your answer first.');
      return;
    }

    setSubmitting(true);
    setError('');
    setResult(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      let uploadedPath: string | undefined;
      if (selectedFile && user?.id) {
        const safeName = `${Date.now()}-${selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const objectPath = `standalone/${user.id}/${safeName}`;
        const upload = await supabase.storage
          .from('student-work')
          .upload(objectPath, selectedFile, { cacheControl: '3600', upsert: false });
        if (!upload.error) {
          uploadedPath = objectPath;
        }
      }

      const res = await fetch('/api/ai/grade-assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || selectedFile?.name || `${subject} Practice Work`,
          subject,
          submissionText: answerText.trim(),
          fileName: selectedFile?.name || '',
          fileUrl: uploadedPath,
          mode: childFriendly ? 'child' : 'standard',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit assignment.');
      }

      setResult(data as AutoGradeFeedback);
      setTitle('');
      setAnswerText('');
      setSelectedFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while uploading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-[24px] sm:rounded-[28px] border-[3px] sm:border-[4px] border-dark bg-white shadow-[6px_6px_0px_#060E1C] overflow-hidden">
      <div className="p-4 sm:p-6 border-b-[3px] border-dark bg-emerald-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-dark bg-yellow px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-dark mb-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Instant Upload &amp; Auto-Grader
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-dark tracking-tight">
            {childFriendly ? 'Upload Homework & Check Score' : 'Upload Assignment or Classwork'}
          </h2>
          <p className="text-xs font-bold text-dark/65 mt-0.5">
            Attach a worksheet photo/PDF or type your solution for instant automated feedback and tutor review.
          </p>
        </div>
      </div>

      <form onSubmit={handleUploadAndGrade} className="p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-dark/60">Subject</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border-[2.5px] border-dark bg-off-white px-3 py-2.5 text-sm font-bold text-dark outline-none focus:border-yellow"
            >
              <option value="Mathematics">Mathematics</option>
              <option value="English Language">English Language</option>
              <option value="Basic Science">Basic Science &amp; Tech</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Biology">Biology</option>
              <option value="Social Studies">Social Studies / Civic</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-dark/60">Assignment / Topic Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Week 2 Fractions Practice"
              className="w-full rounded-xl border-[2.5px] border-dark bg-off-white px-3 py-2.5 text-sm font-bold text-dark outline-none focus:border-yellow"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-dark/60">
            Written Answer or Working Steps
          </span>
          <textarea
            rows={3}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Write your answers or steps here..."
            className="w-full rounded-xl border-[2.5px] border-dark bg-white px-3.5 py-2.5 text-sm font-semibold text-dark outline-none focus:border-yellow"
          />
        </label>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border-[2.5px] border-dashed border-dark/40 bg-off-white p-3.5">
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-black text-dark">
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white px-3.5 py-2 shadow-[2px_2px_0px_#060E1C] hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              {selectedFile ? 'Change File' : 'Choose Worksheet / Photo / PDF'}
            </span>
            <input
              type="file"
              accept=".pdf,image/*,.doc,.docx,.txt"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
            {selectedFile && (
              <span className="inline-flex items-center gap-1 text-emerald-800 truncate max-w-[200px]">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                {selectedFile.name}
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-[3px] border-dark bg-yellow hover:bg-yellow-light px-5 py-2.5 text-xs font-black uppercase tracking-wider text-dark shadow-[3px_3px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Grading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" /> Upload &amp; Auto-Grade
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-2xl border-[3px] border-dark bg-emerald-50 p-4 space-y-2.5 shadow-[4px_4px_0px_#060E1C]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                <span className="text-sm font-black text-dark">
                  Auto-Graded Score: {result.score}% · {result.band}
                </span>
              </div>
              <span className="rounded-full border border-dark bg-yellow px-2.5 py-0.5 text-[10px] font-black text-dark">
                +{result.awardedSp} SP · {result.tutorReviewStatus}
              </span>
            </div>
            <p className="text-xs font-bold text-dark/80">{result.feedback}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
              <div className="rounded-xl bg-white border border-dark/20 p-2.5">
                <p className="text-[10px] font-black uppercase text-emerald-700 mb-1">Strengths</p>
                <ul className="list-disc pl-4 space-y-0.5 font-semibold text-dark/80">
                  {result.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-white border border-dark/20 p-2.5">
                <p className="text-[10px] font-black uppercase text-indigo-700 mb-1">Next Step</p>
                <ul className="list-disc pl-4 space-y-0.5 font-semibold text-dark/80">
                  {result.nextSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
