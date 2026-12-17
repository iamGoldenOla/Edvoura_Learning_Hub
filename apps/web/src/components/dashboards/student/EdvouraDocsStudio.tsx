'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CheckCircle2,
  Download,
  FileText,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  Underline,
  Volume2,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { speakGuidanceText } from '@/lib/voice/speak';
import { EdvouraCelebrationModal } from '@/components/dashboards/shared/EdvouraCelebrationModal';
import type { StudentDocumentRecord } from '@/app/api/student/docs/route';

type PendingAssignmentOption = {
  id: string;
  title: string;
  subjectName: string;
  classTitle: string;
};

const DOC_TEMPLATES: Array<{
  id: string;
  label: string;
  subject: string;
  title: string;
  html: string;
}> = [
  {
    id: 'blank',
    label: 'Blank Document',
    subject: 'General Studies',
    title: 'Untitled Study Document',
    html: '<p>Start typing your assignment, essay, or class notes here...</p>',
  },
  {
    id: 'essay',
    label: 'Essay / Composition',
    subject: 'English & Grammar',
    title: 'Essay Draft',
    html: '<h1>Title of My Essay</h1><p><strong>Introduction:</strong> Write your main topic sentence here...</p><h2>Body Paragraphs</h2><p>Explain your main points with clear real-life examples.</p><h2>Conclusion</h2><p>Wrap up your main idea cleanly in 2 sentences.</p>',
  },
  {
    id: 'lab',
    label: 'Science Lab Report',
    subject: 'Sciences',
    title: 'Science Investigation Report',
    html: '<h1>Science Practical Report</h1><p><strong>Aim / Question:</strong> What are we investigating today?</p><h2>Materials Used</h2><ul><li>Item 1</li><li>Item 2</li></ul><h2>Observations &amp; Conclusion</h2><p>Describe what happened and what the result proves.</p>',
  },
  {
    id: 'homework',
    label: 'Assignment Sheet',
    subject: 'General Studies',
    title: 'Assignment Response Sheet',
    html: '<h1>Assignment Solutions</h1><p><strong>Question 1:</strong> Write your clear step-by-step working here...</p><p><strong>Question 2:</strong> Write your answer here...</p>',
  },
];

function wrapTextLines(text: string, maxChars = 78): string[] {
  const lines: string[] = [];
  for (const rawPara of text.split(/\r?\n/)) {
    const trimmed = rawPara.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let buffer = '';
    for (const word of words) {
      const candidate = buffer ? `${buffer} ${word}` : word;
      if (candidate.length <= maxChars) {
        buffer = candidate;
      } else {
        if (buffer) lines.push(buffer);
        buffer = word;
      }
    }
    if (buffer) lines.push(buffer);
  }
  return lines;
}

async function buildStudentDocPdfBytes(params: {
  title: string;
  subject: string;
  studentName: string;
  plainText: string;
}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([595, 842]);
  const margin = 52;
  let y = 785;

  page.drawText('EDVOURA LEARNING HUB — STUDENT DOCUMENT', {
    x: margin,
    y,
    size: 10,
    font: fontBold,
    color: rgb(0.15, 0.32, 0.72),
  });
  y -= 26;

  page.drawText((params.title || 'Untitled Document').slice(0, 75), {
    x: margin,
    y,
    size: 19,
    font: fontBold,
    color: rgb(0.05, 0.08, 0.14),
  });
  y -= 20;

  page.drawText(
    `Student: ${params.studentName}   |   Subject: ${params.subject}   |   ${new Date().toLocaleDateString()}`,
    {
      x: margin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.35, 0.4, 0.48),
    }
  );
  y -= 16;

  page.drawLine({
    start: { x: margin, y },
    end: { x: 595 - margin, y },
    thickness: 1.2,
    color: rgb(0.8, 0.84, 0.9),
  });
  y -= 24;

  const lines = wrapTextLines(params.plainText || 'No document text provided.', 78);
  for (const line of lines) {
    if (y < 60) {
      page = pdf.addPage([595, 842]);
      y = 785;
    }
    if (line) {
      page.drawText(line.replace(/[^\x20-\x7E]/g, ' '), {
        x: margin,
        y,
        size: 11.5,
        font: fontRegular,
        color: rgb(0.1, 0.12, 0.18),
      });
    }
    y -= 17;
  }

  return pdf.save();
}

export default function EdvouraDocsStudio({
  studentName,
  gradeLevel,
  initialDocs,
  pendingAssignments,
}: {
  studentName: string;
  gradeLevel: string;
  initialDocs: StudentDocumentRecord[];
  pendingAssignments: PendingAssignmentOption[];
}) {
  const [docs, setDocs] = useState<StudentDocumentRecord[]>(initialDocs);
  const [activeDocId, setActiveDocId] = useState<string | null>(initialDocs[0]?.id ?? null);
  const [title, setTitle] = useState(initialDocs[0]?.title || 'Untitled Study Document');
  const [subject, setSubject] = useState(initialDocs[0]?.subject || 'General Studies');
  const [htmlContent, setHtmlContent] = useState(
    initialDocs[0]?.htmlContent || '<p>Start writing your essay, class report, or assignment here...</p>'
  );
  const [plainText, setPlainText] = useState(initialDocs[0]?.plainText || '');
  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState(
    pendingAssignments[0]?.id ?? ''
  );
  const [submittingAssignment, setSubmittingAssignment] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [checkingDraft, setCheckingDraft] = useState(false);
  const [edinaReview, setEdinaReview] = useState<string | null>(null);

  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== htmlContent) {
      editorRef.current.innerHTML = htmlContent;
    }
    // Sync editor DOM only when activeDocId or template loads explicitly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDocId]);

  const wordCount = useMemo(() => {
    const clean = plainText.trim();
    return clean ? clean.split(/\s+/).length : 0;
  }, [plainText]);

  const loadDocumentIntoEditor = (doc: StudentDocumentRecord) => {
    setActiveDocId(doc.id);
    setTitle(doc.title);
    setSubject(doc.subject);
    setHtmlContent(doc.htmlContent);
    setPlainText(doc.plainText);
    setSaveNote(null);
    setEdinaReview(null);
    if (editorRef.current) {
      editorRef.current.innerHTML = doc.htmlContent;
    }
  };

  const startFromTemplate = (tpl: (typeof DOC_TEMPLATES)[number]) => {
    setActiveDocId(null);
    setTitle(tpl.title);
    setSubject(tpl.subject);
    setHtmlContent(tpl.html);
    setEdinaReview(null);
    setSaveNote('Template loaded — remember to click Save Document.');
    if (editorRef.current) {
      editorRef.current.innerHTML = tpl.html;
      setPlainText(editorRef.current.innerText || '');
    }
  };

  const applyFormat = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    setHtmlContent(editorRef.current.innerHTML);
    setPlainText(editorRef.current.innerText || '');
  };

  const saveDocument = async (): Promise<StudentDocumentRecord | null> => {
    const currentHtml = editorRef.current?.innerHTML ?? htmlContent;
    const currentPlain = editorRef.current?.innerText ?? plainText;
    setSaving(true);
    setSaveNote(null);
    try {
      const res = await fetch('/api/student/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeDocId || undefined,
          title: title.trim() || 'Untitled Document',
          subject: subject.trim() || 'General Studies',
          htmlContent: currentHtml,
          plainText: currentPlain,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        doc?: StudentDocumentRecord;
        error?: string;
      };
      if (!res.ok || !json.doc) {
        setSaveNote(json.error || 'Could not save document.');
        return null;
      }
      setActiveDocId(json.doc.id);
      setDocs((prev) => {
        const exists = prev.some((d) => d.id === json.doc!.id);
        return exists
          ? prev.map((d) => (d.id === json.doc!.id ? json.doc! : d))
          : [json.doc!, ...prev];
      });
      setSaveNote(`Saved at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      return json.doc;
    } finally {
      setSaving(false);
    }
  };

  const deleteDoc = async (docId: string) => {
    await fetch(`/api/student/docs?id=${encodeURIComponent(docId)}`, { method: 'DELETE' });
    setDocs((prev) => prev.filter((d) => d.id !== docId));
    if (activeDocId === docId) {
      startFromTemplate(DOC_TEMPLATES[0]);
    }
  };

  const handleDownloadWordDoc = () => {
    const currentHtml = editorRef.current?.innerHTML ?? htmlContent;
    const wordHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Calibri,Arial,sans-serif;line-height:1.6;padding:36px;color:#111}h1{color:#0A1628}h2{color:#1D4ED8}</style></head><body><p style="font-size:11px;color:#475569;"><strong>Edvoura Learning Hub</strong> | ${studentName} (${gradeLevel}) | ${subject}</p><hr/>${currentHtml}</body></html>`;
    const blob = new Blob([wordHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(title || 'edvoura-doc').replace(/[^a-zA-Z0-9_-]+/g, '_')}.doc`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPdf = async () => {
    const currentPlain = editorRef.current?.innerText ?? plainText;
    const bytes = await buildStudentDocPdfBytes({
      title,
      subject,
      studentName,
      plainText: currentPlain,
    });
    const pdfBlob = new Blob([Uint8Array.from(bytes).buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(title || 'edvoura-doc').replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCheckWithEdina = async () => {
    const currentPlain = (editorRef.current?.innerText ?? plainText).trim();
    if (!currentPlain || checkingDraft) return;
    setCheckingDraft(true);
    setEdinaReview(null);
    try {
      const res = await fetch('/api/edina/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'teach',
          subject,
          gradeLevel,
          question: `Please gently review and give 3 quick improvement tips for my student document titled "${title}":\n\n${currentPlain.slice(0, 1800)}`,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        answer?: string;
        spokenSummary?: string;
      };
      if (json.answer) {
        setEdinaReview(json.answer);
        speakGuidanceText(json.spokenSummary || json.answer, { rate: 0.98 });
      }
    } finally {
      setCheckingDraft(false);
    }
  };

  const handleSubmitToAssignment = async () => {
    if (!selectedAssignmentId) {
      setSubmissionStatus('Select a pending assignment first.');
      return;
    }
    const currentPlain = (editorRef.current?.innerText ?? plainText).trim();
    if (currentPlain.length < 5) {
      setSubmissionStatus('Write your response in the document before handing it in.');
      return;
    }

    setSubmittingAssignment(true);
    setSubmissionStatus(null);
    try {
      await saveDocument();
      const bytes = await buildStudentDocPdfBytes({
        title,
        subject,
        studentName,
        plainText: currentPlain,
      });
      const pdfFileName = `${(title || 'edvoura-doc').replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
      const pdfBlob = new Blob([Uint8Array.from(bytes).buffer], { type: 'application/pdf' });

      const supabase = createClient();
      const { data, error } = await supabase.rpc('submit_student_assignment', {
        target_assignment_id: selectedAssignmentId,
        submission_text: `${title}\n\n${currentPlain.slice(0, 1500)}`,
        submission_metadata: {
          draftFileName: pdfFileName,
          submittedFrom: 'edvoura_docs',
        },
      });

      if (error) {
        setSubmissionStatus(error.message);
        return;
      }

      const submission = Array.isArray(data) ? data[0] : null;
      if (submission?.submission_id) {
        const objectPath = `submissions/${submission.submission_id}/${Date.now()}-${pdfFileName}`;
        const upload = await supabase.storage
          .from('student-work')
          .upload(objectPath, pdfBlob, {
            cacheControl: '3600',
            upsert: false,
            contentType: 'application/pdf',
          });
        if (!upload.error) {
          await supabase.rpc('attach_submission_file', {
            target_submission_id: submission.submission_id,
            object_path: objectPath,
            bucket_id: 'student-work',
          });
        }
      }

      setSubmissionStatus('Handed in cleanly as a PDF! Your tutor can review and grade it right away.');
      setShowCelebration(true);
    } finally {
      setSubmittingAssignment(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Studio Header */}
      <header className="rounded-[24px] border-[3px] border-dark bg-gradient-to-r from-[#0A1628] via-[#172554] to-[#0F172A] text-white p-6 shadow-[6px_6px_0px_#F5C518] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] text-dark px-3 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" /> Edvoura Docs · Built-In Word Studio
            </span>
            <span className="rounded-full bg-emerald-400/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
              NEW
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-2">
            Write, Format &amp; Hand In Assignments Inside Edvoura
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-300 mt-1">
            No Microsoft Word or external Google Docs needed — write neatly, export as Word or PDF, or hand straight into your assignments!
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadWordDoc}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-white/30 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Word (.doc)
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-white/30 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            type="button"
            onClick={() => void saveDocument()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 px-4 py-2 text-xs font-black text-dark cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Document'}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDEBAR: My Documents & Templates */}
        <aside className="xl:col-span-3 space-y-5">
          <div className="rounded-2xl border-[3px] border-dark bg-white p-4 shadow-[5px_5px_0px_#060E1C] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-dark">
                Starter Templates
              </h2>
              <button
                type="button"
                onClick={() => startFromTemplate(DOC_TEMPLATES[0])}
                className="inline-flex items-center gap-1 rounded-lg bg-yellow border-2 border-dark px-2.5 py-1 text-[10px] font-black text-dark cursor-pointer"
              >
                <Plus className="w-3 h-3" /> New
              </button>
            </div>
            <div className="grid grid-cols-2 xl:grid-cols-1 gap-2">
              {DOC_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => startFromTemplate(tpl)}
                  className="text-left rounded-xl border-2 border-dark/15 hover:border-dark bg-slate-50 hover:bg-amber-50 px-3 py-2 text-xs font-extrabold text-dark transition-all cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border-[3px] border-dark bg-white p-4 shadow-[5px_5px_0px_#060E1C] space-y-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-dark">
              My Saved Docs ({docs.length})
            </h2>
            {docs.length > 0 ? (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {docs.map((doc) => (
                  <div
                    key={doc.id}
                    className={`rounded-xl border-2 p-2.5 flex items-center justify-between gap-2 ${
                      activeDocId === doc.id
                        ? 'border-dark bg-yellow/40'
                        : 'border-dark/15 bg-off-white hover:border-dark/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadDocumentIntoEditor(doc)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-xs font-black text-dark truncate">{doc.title}</p>
                      <p className="text-[10px] font-bold text-slate-500 truncate">{doc.subject}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteDoc(doc.id)}
                      aria-label={`Delete ${doc.title}`}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs font-semibold text-slate-500">
                No saved docs yet. Write on the page and click Save Document!
              </p>
            )}
          </div>
        </aside>

        {/* CENTER WORD PROCESSOR */}
        <section className="xl:col-span-9 space-y-5">
          <div className="rounded-[24px] border-[3px] border-dark bg-white shadow-[6px_6px_0px_#060E1C] overflow-hidden">
            {/* Title + Subject Row */}
            <div className="p-4 sm:p-5 bg-slate-50 border-b-2 border-dark/15 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Document Title..."
                className="flex-1 text-lg sm:text-xl font-black text-dark bg-white rounded-xl border-2 border-dark/20 px-3.5 py-2 outline-none focus:border-blue-600"
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-xl border-2 border-dark/20 bg-white px-3 py-2 text-xs font-black text-dark"
              >
                <option value="General Studies">General Studies</option>
                <option value="English & Grammar">English &amp; Grammar</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Sciences">Sciences</option>
                <option value="Civic & Social Studies">Civic &amp; Social Studies</option>
              </select>
            </div>

            {/* Formatting Toolbar */}
            <div className="px-4 py-2.5 bg-white border-b-2 border-dark/15 flex flex-wrap items-center gap-1.5">
              {[
                { icon: Bold, label: 'Bold', cmd: 'bold' },
                { icon: Italic, label: 'Italic', cmd: 'italic' },
                { icon: Underline, label: 'Underline', cmd: 'underline' },
                { icon: Heading1, label: 'Heading 1', cmd: 'formatBlock', val: '<h1>' },
                { icon: Heading2, label: 'Heading 2', cmd: 'formatBlock', val: '<h2>' },
                { icon: List, label: 'Bullets', cmd: 'insertUnorderedList' },
                { icon: ListOrdered, label: 'Numbered', cmd: 'insertOrderedList' },
                { icon: AlignLeft, label: 'Left', cmd: 'justifyLeft' },
                { icon: AlignCenter, label: 'Center', cmd: 'justifyCenter' },
                { icon: AlignRight, label: 'Right', cmd: 'justifyRight' },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    type="button"
                    title={btn.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyFormat(btn.cmd, btn.val);
                    }}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-dark cursor-pointer"
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}

              <div className="ml-auto flex items-center gap-3 text-xs font-bold text-slate-500">
                <span>{wordCount} words</span>
                {saveNote && (
                  <span className="text-emerald-700 font-black">{saveNote}</span>
                )}
              </div>
            </div>

            {/* Crisp White Document Paper Canvas */}
            <div className="bg-[#EEF2F6] p-4 sm:p-8">
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => {
                  setHtmlContent(e.currentTarget.innerHTML);
                  setPlainText(e.currentTarget.innerText || '');
                }}
                className="mx-auto max-w-3xl min-h-[380px] rounded-2xl border border-slate-300 bg-white p-6 sm:p-10 text-sm sm:text-base text-slate-900 leading-relaxed shadow-sm outline-none [&_h1]:text-2xl [&_h1]:font-black [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:mt-4 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
              />
            </div>

            {/* Tutor Edina Review + Direct Assignment Hand-In Footer */}
            <div className="p-5 bg-slate-50 border-t-2 border-dark/15 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCheckWithEdina()}
                    disabled={checkingDraft}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-white hover:bg-amber-50 px-4 py-2.5 text-xs font-black text-dark cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-blue-700" />
                    {checkingDraft ? 'Tutor Edina is reading...' : 'Check Draft with Tutor Edina'}
                  </button>
                </div>

                {/* 1-Click Direct Assignment Hand-In */}
                <div className="flex flex-wrap items-center gap-2">
                  {pendingAssignments.length > 0 ? (
                    <>
                      <select
                        value={selectedAssignmentId}
                        onChange={(e) => setSelectedAssignmentId(e.target.value)}
                        className="rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs font-black text-dark max-w-[260px]"
                      >
                        {pendingAssignments.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.subjectName}: {a.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={submittingAssignment}
                        onClick={() => void handleSubmitToAssignment()}
                        className="inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-dark bg-emerald-400 hover:bg-emerald-500 px-4 py-2 text-xs font-black text-dark shadow-[3px_3px_0px_#060E1C] cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {submittingAssignment ? 'Handing In PDF...' : 'Hand In to Assignment →'}
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-slate-500">
                      No pending tutor assignments right now — save or export your Word/PDF anytime!
                    </span>
                  )}
                </div>
              </div>

              {submissionStatus && (
                <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-xs font-black text-emerald-950 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{submissionStatus}</span>
                </div>
              )}

              {edinaReview && (
                <div className="rounded-2xl border-2 border-blue-300 bg-blue-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-blue-800">
                      Tutor Edina&apos;s Feedback on Your Draft
                    </span>
                    <button
                      type="button"
                      onClick={() => speakGuidanceText(edinaReview, { rate: 0.98 })}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-dark px-2.5 py-1 text-[11px] font-black text-dark cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Listen
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-dark whitespace-pre-line leading-relaxed">
                    {edinaReview}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <EdvouraCelebrationModal
        open={showCelebration}
        onClose={() => setShowCelebration(false)}
        studentName={studentName}
        headline="Document Handed In!"
        praiseMessage={`You converted "${title}" into a clean PDF and submitted it directly to your tutor!`}
        starsAwarded={15}
        unlockedSticker="Author's Quill Badge"
      />
    </div>
  );
}
