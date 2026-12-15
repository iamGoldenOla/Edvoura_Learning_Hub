'use client';

import React, { useState } from 'react';
import { FileText, Download, Eye, BookOpen, Target, Library as LibraryIcon } from 'lucide-react';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { StoryViewerModal, type StoryContent } from '@/components/ui/StoryViewerModal';

interface LibraryClientProps {
  resources: Array<{
    id: string;
    event_type: string;
    content_type?: string;
    payload: {
      title?: string;
      description?: string;
      content_json?: Record<string, unknown> | null;
      content_type?: string;
    };
    created_at: string;
    files: Array<{
      id: string;
      object_path: string;
      downloadUrl?: string;
    }>;
  }>;
}

export default function LibraryClient({ resources }: LibraryClientProps) {
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [activePdfTitle, setActivePdfTitle] = useState<string>('');
  const [activeStory, setActiveStory] = useState<StoryContent | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'offline' | 'story' | 'quiz' | 'resource'>('all');

  const filteredResources = resources.filter((resource) => {
    const isOffline = (resource.payload as any)?.resource_category === 'offline_class_notes' || (resource.payload as any)?.is_offline_activity || resource.payload.title?.toLowerCase().includes('offline');
    const isStory = resource.content_type === 'story' || resource.payload.content_type === 'story' || resource.payload.title?.toLowerCase().includes('story') || resource.payload.title?.toLowerCase().includes('lion');
    const isQuiz = resource.content_type === 'quiz' || resource.payload.content_type === 'quiz' || resource.payload.title?.toLowerCase().includes('quiz') || resource.payload.title?.toLowerCase().includes('test');

    if (activeFilter === 'offline') return isOffline;
    if (activeFilter === 'story') return isStory;
    if (activeFilter === 'quiz') return isQuiz;
    if (activeFilter === 'resource') return !isOffline && !isStory && !isQuiz;
    return true;
  });

  const handleOpenPdf = (url: string, title: string) => {
    setActivePdfUrl(url);
    setActivePdfTitle(title);
  };

  const handleClosePdf = () => {
    setActivePdfUrl(null);
    setActivePdfTitle('');
  };

  const handleOpenStory = (resource: LibraryClientProps['resources'][0]) => {
    const json = resource.payload.content_json || {};
    const ws = (resource.payload as Record<string, unknown>).worksheet_data as Record<string, unknown> | undefined;
    const title = resource.payload.title || String(json.title || 'Learning Resource');
    const moralLesson = String(json.moralLesson || json.moral_lesson || '');
    const ageSuitability = String(json.ageSuitability || json.age_suitability || '');
    let content = (json.content || json.passage || json.explanation || resource.payload.description || '') as string | string[];
    if (ws && typeof ws === 'object') {
      const qs = Array.isArray(ws.questions) ? ws.questions : Array.isArray(ws.tasks) ? ws.tasks : [];
      if (qs.length > 0) {
        content = qs.map((q: any, idx: number) => `${idx + 1}. ${typeof q === 'string' ? q : q.question || q.prompt || JSON.stringify(q)}`);
      }
    }
    const vocabulary = (json.vocabulary || []) as Array<{ word: string; meaning: string }>;

    setActiveStory({
      title,
      moralLesson,
      ageSuitability,
      content,
      vocabulary,
      contentType: resource.content_type || resource.payload.content_type || 'story',
    });
  };

  return (
    <div className="mx-auto max-w-[1680px] space-y-10 p-6 sm:p-8 pb-24">
      <div className="border-[4px] border-dark rounded-[28px] bg-white shadow-[10px_10px_0px_#060E1C] overflow-hidden">
        <div className="p-8 border-b-[4px] border-dark bg-sky-100">
          <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-[0.92] text-dark flex items-center gap-4">
            <LibraryIcon className="h-10 w-10" /> Resource Library
          </h1>
          <p className="mt-4 text-sm md:text-base font-bold text-dark/70 max-w-xl">
            Access general lesson resources, study guides, stories, and worksheets uploaded by your tutors.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        {[
          { id: 'all', label: '🌟 All Resources', count: resources.length },
          {
            id: 'offline',
            label: '📝 Offline 1-on-1 Class Activities',
            count: resources.filter((r) => (r.payload as any)?.resource_category === 'offline_class_notes' || (r.payload as any)?.is_offline_activity || r.payload.title?.toLowerCase().includes('offline')).length,
          },
          {
            id: 'story',
            label: '📖 Stories & Readers',
            count: resources.filter((r) => r.content_type === 'story' || r.payload.content_type === 'story' || r.payload.title?.toLowerCase().includes('story') || r.payload.title?.toLowerCase().includes('lion')).length,
          },
          {
            id: 'quiz',
            label: '🎯 Practice & Quizzes',
            count: resources.filter((r) => r.content_type === 'quiz' || r.payload.content_type === 'quiz' || r.payload.title?.toLowerCase().includes('quiz') || r.payload.title?.toLowerCase().includes('test')).length,
          },
        ].map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl border-[2.5px] border-dark text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-yellow text-dark shadow-[3px_3px_0px_#060E1C] scale-105'
                  : 'bg-white hover:bg-slate-100 text-dark/70 shadow-[2px_2px_0px_#060E1C]'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-md border border-dark text-[9px] font-black ${isActive ? 'bg-dark text-yellow' : 'bg-slate-100 text-dark'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {filteredResources.length > 0 ? (
          filteredResources.map((resource) => {
            const isOffline =
              (resource.payload as any)?.resource_category === 'offline_class_notes' ||
              (resource.payload as any)?.is_offline_activity ||
              resource.payload.title?.toLowerCase().includes('offline');

            const isStory = 
              resource.content_type === 'story' || 
              resource.payload.content_type === 'story' ||
              resource.payload.title?.toLowerCase().includes('story') ||
              resource.payload.title?.toLowerCase().includes('lion');

            const isQuiz =
              resource.content_type === 'quiz' ||
              resource.payload.content_type === 'quiz' ||
              resource.payload.title?.toLowerCase().includes('quiz') ||
              resource.payload.title?.toLowerCase().includes('test');

            return (
              <div key={resource.id} className="flex flex-col gap-6 rounded-[28px] border-[4px] border-dark bg-white p-6 shadow-[10px_10px_0px_#060E1C] transition-all hover:-translate-y-1 hover:shadow-[12px_12px_0px_#060E1C]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="flex items-start gap-5 min-w-0">
                    <div className={`rounded-2xl border-[3px] border-dark p-4 shadow-[3px_3px_0px_#060E1C] shrink-0 ${isQuiz ? 'bg-purple-200' : isStory ? 'bg-amber-300' : resource.event_type === 'spelling_bee_created' ? 'bg-amber-100' : 'bg-blue-100'}`}>
                      {isQuiz ? <Target className="h-7 w-7 text-dark" /> : isStory ? <BookOpen className="h-7 w-7 text-dark" /> : <FileText className="h-7 w-7 text-dark" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-xl font-black text-dark truncate">{resource.payload.title}</h3>
                        {isOffline && (
                          <span className="inline-flex rounded-xl border-[2px] border-dark bg-emerald-200 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-950 shadow-[2px_2px_0px_#060E1C]">
                            📝 1-on-1 Offline Class Activity
                          </span>
                        )}
                        {isQuiz && (
                          <span className="inline-flex rounded-xl border-[2px] border-dark bg-purple-200 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-dark shadow-[2px_2px_0px_#060E1C]">
                            Assessment
                          </span>
                        )}
                        <span className="inline-flex rounded-xl border-[2px] border-dark bg-yellow px-3 py-1 text-[10px] font-black uppercase tracking-widest text-dark shadow-[2px_2px_0px_#060E1C]">
                          {new Date(resource.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-dark/70 leading-relaxed">
                        {resource.payload.description || 'Curriculum resource available for study and review.'}
                      </p>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="flex items-center gap-3 shrink-0">
                    {isQuiz ? (
                      <a href="/dash/student/quiz">
                        <button className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border-[3px] border-dark bg-purple-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-dark shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 cursor-pointer">
                          <Target className="h-4 w-4 text-dark" />
                          Take Interactive Quiz
                        </button>
                      </a>
                    ) : (
                      <button
                        onClick={() => handleOpenStory(resource)}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border-[3px] border-dark bg-yellow px-5 py-3 text-xs font-black uppercase tracking-wider text-dark shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4 text-dark" />
                        {isStory ? 'Read Story' : 'Open Resource'}
                      </button>
                    )}
                  </div>
                </div>

                {resource.files.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mt-2 border-t-[2px] border-dark/10 pt-4">
                    {resource.files.map((file) => {
                      const rawName = file.object_path.split('/').pop() || 'resource';
                      const cleanFileName = rawName.replace(/^\d+[-_]/, '').replace(/\.{2,}/g, '.');
                      const isPdf = rawName.toLowerCase().endsWith('.pdf');
                      const isDocx = rawName.toLowerCase().endsWith('.doc') || rawName.toLowerCase().endsWith('.docx');
                      const isImage = /\.(png|jpe?g|webp|gif)$/i.test(rawName);
                      const canPreview = isPdf || isDocx || isImage;

                      return (
                        <div 
                          key={file.id} 
                          className="flex flex-col gap-2 rounded-xl border-[3px] border-dark bg-off-white p-3.5 shadow-[4px_4px_0px_#060E1C]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-yellow border border-dark text-[9px] font-black uppercase tracking-wider text-dark shrink-0">
                              {isDocx ? 'Word' : isPdf ? 'PDF' : isImage ? 'Image' : 'File'}
                            </span>
                            <span className="truncate text-xs font-black text-dark" title={cleanFileName}>
                              {cleanFileName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-1">
                            {canPreview && file.downloadUrl && (
                              <button
                                onClick={() => handleOpenPdf(file.downloadUrl!, cleanFileName)}
                                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border-[2px] border-dark bg-yellow px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-dark hover:translate-y-[-1px] transition-all cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                {isDocx ? 'Open Doc' : 'View'}
                              </button>
                            )}
                            <a 
                              href={file.downloadUrl}
                              download
                              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border-[2px] border-dark bg-white px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-dark hover:translate-y-[-1px] transition-all"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="rounded-[28px] border-[4px] border-dashed border-dark/20 bg-slate-50 p-12 text-center flex flex-col items-center">
            <LibraryIcon className="h-10 w-10 text-dark/30 mb-4" />
            <p className="text-sm font-bold text-dark/60 italic">No resources available yet. When a tutor uploads a resource, it will appear here.</p>
          </div>
        )}
      </div>

      <PDFViewerModal
        isOpen={activePdfUrl !== null}
        onClose={handleClosePdf}
        pdfUrl={activePdfUrl}
        title={activePdfTitle}
        unlockedWeek={36}
      />

      <StoryViewerModal
        isOpen={activeStory !== null}
        onClose={() => setActiveStory(null)}
        story={activeStory}
      />
    </div>
  );
}
