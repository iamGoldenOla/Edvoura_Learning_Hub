'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { StoryViewerModal, type StoryContent } from '@/components/ui/StoryViewerModal';

interface StorybookRow {
  id: string;
  title: string;
  author: string;
  content_body: string;
  genre?: string | null;
}

export default function StoriesPage() {
  const [books, setBooks] = useState<StorybookRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStory, setActiveStory] = useState<StoryContent | null>(null);

  useEffect(() => {
    let active = true;
    const loadStories = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('storybooks')
          .select('id, title, author, content_body, genre')
          .eq('status', 'approved')
          .order('created_at', { ascending: false })
          .limit(24);
        if (active) {
          setBooks((data ?? []) as StorybookRow[]);
        }
      } catch {}
      if (active) setLoading(false);
    };
    void loadStories();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-8 sm:space-y-12 pb-12 w-full min-w-0">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl font-heading font-black text-dark flex items-center gap-3 break-words">
            <BookOpen className="h-8 w-8 sm:h-10 sm:w-10 text-indigo-600 shrink-0" />
            Story Time &amp; Audio Reader
          </h1>
          <p className="mt-2 text-sm sm:text-base text-dark/60 font-semibold">
            Read approved storybooks and tutor-assigned reading passages with audio narration.
          </p>
        </div>

        <Link
          href="/dash/student/read"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border-[3px] border-dark bg-yellow text-dark font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_#060E1C]"
        >
          <Sparkles className="h-4 w-4" /> Open Reading Corner
        </Link>
      </header>

      {loading ? (
        <div className="bg-white border-[4px] border-dark rounded-[32px] p-10 text-center font-bold text-dark/50">
          Loading approved stories...
        </div>
      ) : books.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() =>
                setActiveStory({
                  title: book.title,
                  moralLesson: book.genre ? `Genre: ${book.genre}` : 'Story Reading Session',
                  ageSuitability: book.author || 'Edvoura Reading Library',
                  content: book.content_body || '',
                  vocabulary: [],
                  contentType: 'story',
                })
              }
              className="text-left group bg-white border-[4px] border-dark rounded-[32px] shadow-[8px_8px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all overflow-hidden"
            >
              <div className="bg-amber-100 h-40 flex items-center justify-center text-6xl">
                📖
              </div>
              <div className="p-6 border-t-[4px] border-dark">
                <h3 className="text-xl font-black text-dark">{book.title}</h3>
                <p className="text-xs font-bold text-dark/50 mt-1">By {book.author || 'Edvoura Library'}</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-white border-[4px] border-dashed border-dark/25 rounded-[32px] p-12 text-center space-y-3">
          <p className="text-xl font-black text-dark/65">No Approved Storybooks Published Yet</p>
          <p className="text-sm font-bold text-dark/45 max-w-xl mx-auto">
            Stories published by your tutor or approved in the library will appear here automatically. You can also visit the Reading Corner to create a custom practice story.
          </p>
        </div>
      )}

      {activeStory && (
        <StoryViewerModal
          isOpen={activeStory !== null}
          onClose={() => setActiveStory(null)}
          story={activeStory}
        />
      )}
    </div>
  );
}
